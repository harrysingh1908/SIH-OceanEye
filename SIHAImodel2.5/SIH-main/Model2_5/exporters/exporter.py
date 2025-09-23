#!/usr/bin/env python3
"""
JSON Exporter
Formats processed alerts into the required Ocean Eye JSON schema
"""

import json
from datetime import datetime
from typing import List, Dict, Any, Optional
from pathlib import Path
import sys
import os
from dataclasses import asdict

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from utils.models import (
    ProcessedAlert, OceanEyeExport, ExportInfo, AnalysisOverview, 
    SystemInfo, SeverityLevel, DataSource
)
from utils.helpers import generate_analysis_id
import logging
from config.settings import settings

# Setup simple logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("exporter")

class OceanEyeExporter:
    """Exports processed alerts in the Ocean Eye JSON schema format"""
    
    def __init__(self):
        self.processing_start_time = datetime.now()
    
    def create_export_info(self, analysis_id: Optional[str] = None) -> ExportInfo:
        """Create export information section"""
        return ExportInfo(
            analysisId=analysis_id or generate_analysis_id(),
            format="json",
            exportedAt=datetime.now(),
            generatedBy="Model2_5 AI Analysis System"
        )
    
    def create_analysis_overview(self, alerts: List[ProcessedAlert], 
                               data_sources: List[DataSource]) -> AnalysisOverview:
        """Create analysis overview section"""
        processing_time = (datetime.now() - self.processing_start_time).total_seconds() * 1000
        
        # Count alerts by severity
        critical_count = len([a for a in alerts if a.severity == SeverityLevel.CRITICAL])
        warning_count = len([a for a in alerts if a.severity == SeverityLevel.WARNING])
        advisory_count = len([a for a in alerts if a.severity == SeverityLevel.ADVISORY])
        
        # Determine analysis status
        if critical_count > 0:
            status = "CRITICAL_ALERTS_DETECTED"
        elif warning_count > 0:
            status = "WARNING_ALERTS_ACTIVE"
        elif advisory_count > 0:
            status = "ADVISORY_ALERTS_ACTIVE"
        else:
            status = "NO_ACTIVE_ALERTS"
        
        return AnalysisOverview(
            totalAlerts=len(alerts),
            criticalAlerts=critical_count,
            warningAlerts=warning_count,
            advisoryAlerts=advisory_count,
            dataSources=len(set(data_sources)),
            lastUpdated=datetime.now(),
            processingTime=processing_time,
            analysisStatus=status
        )
    
    def create_system_info(self) -> SystemInfo:
        """Create system information section"""
        return SystemInfo(
            platform="Ocean Eye - Model2_5",
            version="1.0.0",
            dataIntegration="Real-time INCOIS + other sources",
            aiAnalysis="Hazard detection and classification"
        )
    
    def enhance_alert_metadata(self, alert: ProcessedAlert) -> ProcessedAlert:
        """Enhance alert with additional metadata for export"""
        # Add operational impact based on severity and type
        operational_impact = self._calculate_operational_impact(alert)
        
        # Update metadata
        enhanced_metadata = {
            **alert.metadata,
            "operationalImpact": operational_impact
        }
        
        # Create new alert with enhanced metadata
        enhanced_alert = ProcessedAlert(
            id=alert.id,
            type=alert.type,
            severity=alert.severity,
            title=alert.title,
            description=alert.description,
            location=alert.location,
            region=alert.region,
            timestamp=alert.timestamp,
            coordinates=alert.coordinates,
            confidence_score=alert.confidence_score,
            source=alert.source,
            metadata=enhanced_metadata
        )
        
        return enhanced_alert
    
    def _calculate_operational_impact(self, alert: ProcessedAlert) -> str:
        """Calculate operational impact description"""
        impact_factors = []
        
        # Severity impact
        if alert.severity == SeverityLevel.CRITICAL:
            impact_factors.append("Immediate evacuation may be required")
        elif alert.severity == SeverityLevel.WARNING:
            impact_factors.append("Precautionary measures recommended")
        else:
            impact_factors.append("Monitoring situation")
        
        # Hazard type impact
        hazard_impacts = {
            "tsunami": "Coastal areas at high risk, fishing operations suspended",
            "cyclone": "Port operations may be affected, marine traffic restricted",
            "storm_surge": "Coastal flooding possible, low-lying areas vulnerable",
            "flooding": "Infrastructure and transportation may be impacted",
            "earthquake": "Structural damage possible, aftershocks expected",
            "high_waves": "Small vessel operations dangerous, beach activities restricted"
        }
        
        hazard_impact = hazard_impacts.get(alert.type.value, "General precautions advised")
        impact_factors.append(hazard_impact)
        
        # Location-specific impact
        if "coast" in alert.location.lower() or "coastal" in alert.region.lower():
            impact_factors.append("Marine and coastal communities primarily affected")
        
        return ". ".join(impact_factors)
    
    def load_processed_alerts(self, filepath: str) -> List[ProcessedAlert]:
        """Load processed alerts from JSON file"""
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            alerts = []
            for alert_dict in data.get('alerts', []):
                alert = ProcessedAlert(**alert_dict)
                alerts.append(alert)
            
            logger.info(f"Loaded {len(alerts)} processed alerts from {filepath}")
            return alerts
            
        except Exception as e:
            logger.error(f"Error loading processed alerts from {filepath}: {str(e)}")
            return []
    
    def export_to_schema(self, alerts: List[ProcessedAlert], 
                        analysis_id: Optional[str] = None,
                        include_raw_data: bool = False) -> OceanEyeExport:
        """Export alerts to Ocean Eye schema format"""
        logger.info(f"Exporting {len(alerts)} alerts to Ocean Eye schema")
        
        # Enhance alerts with metadata
        enhanced_alerts = [self.enhance_alert_metadata(alert) for alert in alerts]
        
        # Get unique data sources
        data_sources = list(set(alert.source for alert in enhanced_alerts))
        
        # Create schema components
        export_info = self.create_export_info(analysis_id)
        analysis_overview = self.create_analysis_overview(enhanced_alerts, data_sources)
        system_info = self.create_system_info()
        
        # Include raw model data if requested
        raw_model_data = None
        if include_raw_data:
            raw_model_data = {
                "model_versions": {
                    "hazard_classifier": "facebook/bart-large-mnli",
                    "sentiment_analyzer": "cardiffnlp/twitter-roberta-base-sentiment-latest",
                    "sentence_transformer": "all-MiniLM-L6-v2"
                },
                "processing_parameters": {
                    "confidence_threshold": 0.3,
                    "max_alerts_per_source": 100,
                    "location_extraction_enabled": True
                },
                "data_source_statistics": {
                    source.value: len([a for a in enhanced_alerts if a.source == source])
                    for source in data_sources
                }
            }
        
        # Create final export object
        export = OceanEyeExport(
            exportInfo=export_info,
            analysisOverview=analysis_overview,
            alerts=enhanced_alerts,
            rawModelData=raw_model_data,
            systemInfo=system_info
        )
        
        logger.info("Ocean Eye schema export created successfully")
        return export
    
    def save_export(self, export: OceanEyeExport, filename: Optional[str] = None) -> str:
        """Save export to JSON file"""
        if not filename:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            analysis_id = export.exportInfo.analysisId
            filename = f"ocean_eye_export_{analysis_id}_{timestamp}.json"
        
        filepath = settings.DATA_DIR / filename
        
        # Convert to dictionary with proper serialization
        export_dict = export.dict()
        
        # Custom serialization for datetime objects
        def json_serializer(obj):
            if isinstance(obj, datetime):
                return obj.isoformat()
            raise TypeError(f"Object of type {type(obj)} is not JSON serializable")
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(export_dict, f, indent=2, ensure_ascii=False, default=json_serializer)
        
        logger.info(f"Ocean Eye export saved to {filepath}")
        return str(filepath)
    
    def create_summary_report(self, export: OceanEyeExport) -> Dict[str, Any]:
        """Create a summary report of the export"""
        overview = export.analysisOverview
        alerts = export.alerts
        
        # Regional breakdown
        regional_breakdown = {}
        for alert in alerts:
            region = alert.region
            if region not in regional_breakdown:
                regional_breakdown[region] = {
                    'total': 0,
                    'critical': 0,
                    'warning': 0,
                    'advisory': 0
                }
            
            regional_breakdown[region]['total'] += 1
            if alert.severity == SeverityLevel.CRITICAL:
                regional_breakdown[region]['critical'] += 1
            elif alert.severity == SeverityLevel.WARNING:
                regional_breakdown[region]['warning'] += 1
            else:
                regional_breakdown[region]['advisory'] += 1
        
        # Hazard type breakdown
        hazard_breakdown = {}
        for alert in alerts:
            hazard_type = alert.type.value
            if hazard_type not in hazard_breakdown:
                hazard_breakdown[hazard_type] = 0
            hazard_breakdown[hazard_type] += 1
        
        # Source breakdown
        source_breakdown = {}
        for alert in alerts:
            source = alert.source.value
            if source not in source_breakdown:
                source_breakdown[source] = 0
            source_breakdown[source] += 1
        
        # Top confidence alerts
        top_alerts = sorted(alerts, key=lambda x: x.confidence_score, reverse=True)[:5]
        top_alerts_summary = [
            {
                'title': alert.title,
                'severity': alert.severity.value,
                'confidence': alert.confidence_score,
                'region': alert.region
            }
            for alert in top_alerts
        ]
        
        summary = {
            'export_info': {
                'analysis_id': export.exportInfo.analysisId,
                'exported_at': export.exportInfo.exportedAt.isoformat(),
                'total_alerts': overview.totalAlerts,
                'processing_time_ms': overview.processingTime
            },
            'alert_distribution': {
                'critical': overview.criticalAlerts,
                'warning': overview.warningAlerts,
                'advisory': overview.advisoryAlerts
            },
            'regional_breakdown': regional_breakdown,
            'hazard_type_breakdown': hazard_breakdown,
            'data_source_breakdown': source_breakdown,
            'top_confidence_alerts': top_alerts_summary,
            'analysis_status': overview.analysisStatus
        }
        
        return summary
    
    def save_summary_report(self, export: OceanEyeExport, filename: Optional[str] = None) -> str:
        """Save summary report to JSON file"""
        summary = self.create_summary_report(export)
        
        if not filename:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            analysis_id = export.exportInfo.analysisId
            filename = f"ocean_eye_summary_{analysis_id}_{timestamp}.json"
        
        filepath = settings.DATA_DIR / filename
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(summary, f, indent=2, ensure_ascii=False, default=str)
        
        logger.info(f"Summary report saved to {filepath}")
        return str(filepath)

def main():
    """Standalone execution for testing"""
    exporter = OceanEyeExporter()
    
    # Look for processed alert files
    processed_files = list(settings.DATA_DIR.glob("processed_alerts_*.json"))
    
    if not processed_files:
        logger.warning("No processed alert files found for export")
        return
    
    # Use the most recent file
    latest_file = max(processed_files, key=lambda x: x.stat().st_mtime)
    logger.info(f"Using latest processed file: {latest_file}")
    
    # Load alerts
    alerts = exporter.load_processed_alerts(str(latest_file))
    
    if not alerts:
        logger.warning("No alerts found in processed file")
        return
    
    # Create export
    export = exporter.export_to_schema(alerts, include_raw_data=True)
    
    # Save export
    export_path = exporter.save_export(export)
    summary_path = exporter.save_summary_report(export)
    
    print(f"Ocean Eye export completed:")
    print(f"  Main export: {export_path}")
    print(f"  Summary report: {summary_path}")
    print(f"  Total alerts: {len(alerts)}")
    print(f"  Analysis ID: {export.exportInfo.analysisId}")

if __name__ == "__main__":
    main()