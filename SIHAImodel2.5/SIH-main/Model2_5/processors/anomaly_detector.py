#!/usr/bin/env python3
"""
Ocean Eye Model 2.5 - Anomaly Detection System
Anomaly Detector for Marine Data Analysis
Monitors data streams for anomalies and unusual patterns
"""

import asyncio
import json
import statistics
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional, Tuple
from dataclasses import dataclass
from collections import defaultdict, deque
import numpy as np
import sys
import os

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from utils.models import ProcessedAlert, AnomalyReport, DataSource, SeverityLevel
import logging
from config.settings import settings

# Setup simple logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("anomaly_detector")

@dataclass
class TimeWindowData:
    """Data structure for time window statistics"""
    timestamp: datetime
    count: int
    sources: List[DataSource]
    severity_counts: Dict[str, int]
    confidence_scores: List[float]

class AnomalyDetector:
    """Detects anomalies in alert data streams"""
    
    def __init__(self):
        # Configuration from settings
        self.window_size_hours = settings.ANOMALY_DETECTION["window_size"]
        self.threshold_multiplier = settings.ANOMALY_DETECTION["threshold_multiplier"]
        self.min_reports = settings.ANOMALY_DETECTION["min_reports"]
        
        # Data storage for historical analysis
        self.time_windows: Dict[DataSource, deque] = defaultdict(lambda: deque(maxlen=48))  # 48 hours
        self.alert_history: List[ProcessedAlert] = []
        
        logger.info(f"Anomaly detector initialized with {self.window_size_hours}h window, {self.threshold_multiplier}x threshold")
    
    def add_alerts(self, alerts: List[ProcessedAlert]):
        """Add new alerts to the monitoring system"""
        self.alert_history.extend(alerts)
        logger.info(f"Added {len(alerts)} alerts to anomaly detection system")
    
    def analyze_time_windows(self) -> List[AnomalyReport]:
        """Analyze alerts in time windows to detect anomalies"""
        logger.info("Starting anomaly analysis")
        
        anomalies = []
        current_time = datetime.now()
        
        # Group alerts by source and analyze each source separately
        source_alerts = defaultdict(list)
        for alert in self.alert_history:
            # Only consider alerts from the last 24 hours
            if (current_time - alert.timestamp).total_seconds() < 86400:  # 24 hours
                source_alerts[alert.source].append(alert)
        
        for source, alerts in source_alerts.items():
            if len(alerts) < self.min_reports:
                continue
            
            anomaly = self._detect_source_anomaly(source, alerts, current_time)
            if anomaly:
                anomalies.append(anomaly)
        
        logger.info(f"Anomaly analysis completed: {len(anomalies)} anomalies detected")
        return anomalies
    
    def _detect_source_anomaly(self, source: DataSource, alerts: List[ProcessedAlert], 
                              current_time: datetime) -> Optional[AnomalyReport]:
        """Detect anomaly for a specific data source"""
        
        # Create time windows for the last 24 hours
        window_data = self._create_time_windows(alerts, current_time)
        
        if len(window_data) < 3:  # Need at least 3 windows for meaningful analysis
            return None
        
        # Get current window (last hour)
        current_window = window_data[-1]
        
        # Calculate baseline from historical windows (excluding current)
        historical_counts = [window.count for window in window_data[:-1]]
        
        if not historical_counts:
            return None
        
        # Calculate statistics
        mean_count = statistics.mean(historical_counts)
        
        if len(historical_counts) > 1:
            std_count = statistics.stdev(historical_counts)
        else:
            std_count = mean_count * 0.5  # Assume 50% std dev if only one data point
        
        # Detect anomaly using Z-score
        if std_count == 0:
            std_count = 1  # Avoid division by zero
        
        z_score = (current_window.count - mean_count) / std_count
        threshold = self.threshold_multiplier
        
        is_anomaly = abs(z_score) > threshold and current_window.count >= self.min_reports
        
        if is_anomaly:
            # Check for severity escalation
            severity_anomaly = self._check_severity_escalation(window_data)
            
            description = self._generate_anomaly_description(
                current_window, mean_count, z_score, severity_anomaly
            )
            
            anomaly = AnomalyReport(
                timestamp=current_time,
                source=source,
                anomaly_score=abs(z_score),
                threshold=threshold,
                is_anomaly=True,
                report_count=current_window.count,
                window_average=mean_count,
                description=description
            )
            
            logger.warning(f"Anomaly detected for {source.value}: {description}")
            return anomaly
        
        return None
    
    def _create_time_windows(self, alerts: List[ProcessedAlert], 
                           current_time: datetime) -> List[TimeWindowData]:
        """Create time windows from alerts"""
        window_size = timedelta(hours=1)  # 1-hour windows
        num_windows = 24  # Last 24 hours
        
        windows = []
        
        for i in range(num_windows):
            window_end = current_time - timedelta(hours=i)
            window_start = window_end - window_size
            
            # Get alerts in this window
            window_alerts = [
                alert for alert in alerts
                if window_start <= alert.timestamp < window_end
            ]
            
            # Calculate window statistics
            sources = list(set(alert.source for alert in window_alerts))
            severity_counts = defaultdict(int)
            confidence_scores = []
            
            for alert in window_alerts:
                severity_counts[alert.severity.value] += 1
                confidence_scores.append(alert.confidence_score)
            
            window_data = TimeWindowData(
                timestamp=window_end,
                count=len(window_alerts),
                sources=sources,
                severity_counts=dict(severity_counts),
                confidence_scores=confidence_scores
            )
            
            windows.append(window_data)
        
        # Reverse to have chronological order (oldest first)
        return list(reversed(windows))
    
    def _check_severity_escalation(self, window_data: List[TimeWindowData]) -> bool:
        """Check if there's an escalation in severity over time"""
        if len(window_data) < 3:
            return False
        
        # Look at last 3 windows
        recent_windows = window_data[-3:]
        
        critical_trend = []
        warning_trend = []
        
        for window in recent_windows:
            critical_count = window.severity_counts.get('CRITICAL', 0)
            warning_count = window.severity_counts.get('WARNING', 0)
            
            critical_trend.append(critical_count)
            warning_trend.append(warning_count)
        
        # Check for increasing trend in critical alerts
        critical_increasing = all(
            critical_trend[i] <= critical_trend[i+1] 
            for i in range(len(critical_trend)-1)
        ) and critical_trend[-1] > 0
        
        # Check for increasing trend in warning alerts
        warning_increasing = all(
            warning_trend[i] <= warning_trend[i+1] 
            for i in range(len(warning_trend)-1)
        ) and warning_trend[-1] > 2
        
        return critical_increasing or warning_increasing
    
    def _generate_anomaly_description(self, current_window: TimeWindowData, 
                                    baseline: float, z_score: float, 
                                    severity_escalation: bool) -> str:
        """Generate description for anomaly"""
        descriptions = []
        
        # Report count anomaly
        if current_window.count > baseline:
            descriptions.append(f"Alert volume spike: {current_window.count} vs avg {baseline:.1f}")
        else:
            descriptions.append(f"Alert volume drop: {current_window.count} vs avg {baseline:.1f}")
        
        # Severity information
        if current_window.severity_counts:
            critical = current_window.severity_counts.get('CRITICAL', 0)
            warning = current_window.severity_counts.get('WARNING', 0)
            
            if critical > 0:
                descriptions.append(f"{critical} critical alerts")
            if warning > 0:
                descriptions.append(f"{warning} warning alerts")
        
        # Severity escalation
        if severity_escalation:
            descriptions.append("Severity escalation detected")
        
        # Confidence information
        if current_window.confidence_scores:
            avg_confidence = statistics.mean(current_window.confidence_scores)
            descriptions.append(f"Avg confidence: {avg_confidence:.2f}")
        
        return ". ".join(descriptions)
    
    def process_and_detect(self, alerts: List[ProcessedAlert], 
                          send_sms: bool = True) -> List[AnomalyReport]:
        """Process alerts and detect anomalies, optionally sending SMS"""
        self.add_alerts(alerts)
        anomalies = self.analyze_time_windows()
        
        if send_sms and anomalies:
            logger.info(f"SMS notifications requested for {len(anomalies)} anomalies (SMS disabled in AI model)")
            # SMS functionality is handled by the frontend, not the AI model
        
        return anomalies
    
    def load_alerts_from_file(self, filepath: str) -> List[ProcessedAlert]:
        """Load processed alerts from JSON file"""
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            alerts = []
            for alert_dict in data.get('alerts', []):
                alert = ProcessedAlert(**alert_dict)
                alerts.append(alert)
            
            logger.info(f"Loaded {len(alerts)} alerts from {filepath}")
            return alerts
            
        except Exception as e:
            logger.error(f"Error loading alerts from {filepath}: {str(e)}")
            return []
    
    def save_anomaly_report(self, anomalies: List[AnomalyReport], 
                           filename: Optional[str] = None) -> str:
        """Save anomaly report to file"""
        if not filename:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"anomaly_report_{timestamp}.json"
        
        filepath = settings.DATA_DIR / filename
        
        data = {
            "analysis_timestamp": datetime.now().isoformat(),
            "total_anomalies": len(anomalies),
            "detection_parameters": {
                "window_size_hours": self.window_size_hours,
                "threshold_multiplier": self.threshold_multiplier,
                "min_reports": self.min_reports
            },
            "anomalies": [
                {
                    "timestamp": anomaly.timestamp.isoformat(),
                    "source": anomaly.source.value,
                    "anomaly_score": anomaly.anomaly_score,
                    "threshold": anomaly.threshold,
                    "is_anomaly": anomaly.is_anomaly,
                    "report_count": anomaly.report_count,
                    "window_average": anomaly.window_average,
                    "description": anomaly.description
                }
                for anomaly in anomalies
            ]
        }
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        
        logger.info(f"Saved anomaly report to {filepath}")
        return str(filepath)

async def main():
    """Standalone execution for testing"""
    detector = AnomalyDetector()
    
    # Look for processed alert files
    processed_files = list(settings.DATA_DIR.glob("processed_alerts_*.json"))
    
    if not processed_files:
        logger.warning("No processed alert files found for anomaly detection")
        
        # Create mock data for testing
        logger.info("Creating mock alerts for testing")
        mock_alerts = create_mock_alerts()
        anomalies = detector.process_and_detect(mock_alerts, send_sms=False)
    else:
        # Use the most recent file
        latest_file = max(processed_files, key=lambda x: x.stat().st_mtime)
        logger.info(f"Using latest processed file: {latest_file}")
        
        alerts = detector.load_alerts_from_file(str(latest_file))
        anomalies = detector.process_and_detect(alerts, send_sms=False)
    
    if anomalies:
        report_path = detector.save_anomaly_report(anomalies)
        print(f"Anomaly detection completed:")
        print(f"  Anomalies detected: {len(anomalies)}")
        print(f"  Report saved to: {report_path}")
        
        for anomaly in anomalies:
            print(f"  - {anomaly.source.value}: {anomaly.description}")
    else:
        print("No anomalies detected")

def create_mock_alerts() -> List[ProcessedAlert]:
    """Create mock alerts for testing anomaly detection"""
    from utils.models import HazardType, Coordinates
    
    mock_alerts = []
    base_time = datetime.now()
    
    # Create a spike in alerts (anomaly)
    for i in range(15):  # Unusual number of alerts
        alert = ProcessedAlert(
            id=f"mock_alert_{i}",
            type=HazardType.CYCLONE,
            severity=SeverityLevel.WARNING if i < 10 else SeverityLevel.CRITICAL,
            title=f"Mock Cyclone Alert {i+1}",
            description="High wind speeds and storm surge expected",
            location="Odisha Coast",
            region="East India",
            timestamp=base_time - timedelta(minutes=i*5),
            coordinates=Coordinates(lat=20.2961, lng=85.8245),
            confidence_score=0.8 + (i * 0.01),
            source=DataSource.INCOIS,
            metadata={"is_mock": True}
        )
        mock_alerts.append(alert)
    
    return mock_alerts

if __name__ == "__main__":
    asyncio.run(main())