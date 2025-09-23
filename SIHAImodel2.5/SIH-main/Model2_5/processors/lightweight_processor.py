#!/usr/bin/env python3
"""
Lightweight NLP Process        self.severity_keywords = {
            SeverityLevel.CRITICAL: [
                'emergency', 'critical', 'severe', 'extreme', 'dangerous', 'evacuation',
                'life threatening', 'immediate action', 'urgent', 'catastrophic'
            ],
            SeverityLevel.WARNING: [
                'warning', 'alert', 'significant', 'major', 'serious', 'important',
                'caution', 'advisable', 'substantial', 'considerable'
            ],
            SeverityLevel.ADVISORY: [
                'moderate', 'advisory', 'watch', 'possible', 'potential', 'likely',
                'expected', 'forecast', 'predicted', 'anticipated'
            ]
        }ased hazard detection for real-time processing
"""

import asyncio
import json
import re
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Any, Tuple, Optional
import sys
import os

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from utils.models import RawDataRecord, ProcessedAlert, HazardType, SeverityLevel, DataSource
from utils.helpers import generate_analysis_id, clean_text, calculate_confidence_score, classify_severity
from utils.logging_config import get_logger
from config.settings import settings

logger = get_logger(__name__)

class LightweightNLPProcessor:
    """Fast, lightweight NLP processor using keyword-based classification"""
    
    def __init__(self):
        self.hazard_keywords = {
            HazardType.CYCLONE: [
                'cyclone', 'hurricane', 'typhoon', 'storm system', 'tropical storm',
                'wind storm', 'circular storm', 'low pressure area', 'depression'
            ],
            HazardType.TSUNAMI: [
                'tsunami', 'seismic sea wave', 'tidal wave', 'sea wave',
                'underwater earthquake', 'submarine landslide', 'wave height'
            ],
            HazardType.STORM_SURGE: [
                'storm surge', 'coastal flooding', 'sea level rise', 'surge height',
                'tidal surge', 'coastal inundation', 'water level', 'high tide'
            ],
            HazardType.FLOODING: [
                'flood', 'flooding', 'inundation', 'waterlogging', 'overflow',
                'heavy rain', 'precipitation', 'monsoon', 'deluge', 'submersion'
            ],
            HazardType.HIGH_WAVES: [
                'high waves', 'rough sea', 'wave height', 'swell', 'choppy waters',
                'sea conditions', 'wave action', 'turbulent sea', 'heavy seas'
            ]
        }
        
        self.severity_keywords = {
            SeverityLevel.CRITICAL: [
                'emergency', 'critical', 'severe', 'extreme', 'dangerous', 'evacuation',
                'life threatening', 'immediate action', 'urgent', 'catastrophic'
            ],
            SeverityLevel.WARNING: [
                'warning', 'alert', 'significant', 'major', 'serious', 'important',
                'caution', 'advisable', 'substantial', 'considerable'
            ],
            SeverityLevel.ADVISORY: [
                'moderate', 'advisory', 'watch', 'possible', 'potential', 'likely',
                'expected', 'forecast', 'predicted', 'anticipated'
            ]
        }
        
        self.location_patterns = [
            r'\b[A-Z][a-z]+\s+(coast|coastal|state|district|city|town|village)\b',
            r'\b(Bay of Bengal|Arabian Sea|Indian Ocean)\b',
            r'\b[A-Z][a-z]+\s+(Pradesh|State)\b',
            r'\b(North|South|East|West)\s+[A-Z][a-z]+\b'
        ]

    def classify_hazard_type(self, text: str) -> Tuple[HazardType, float]:
        """Fast keyword-based hazard classification"""
        text_lower = text.lower()
        scores = {}
        
        for hazard_type, keywords in self.hazard_keywords.items():
            score = 0
            for keyword in keywords:
                if keyword in text_lower:
                    # Weight longer keywords more heavily
                    score += len(keyword.split()) * text_lower.count(keyword)
            scores[hazard_type] = score
        
        if not scores or max(scores.values()) == 0:
            return HazardType.OTHER, 0.1
        
        # Find best match
        best_type = max(scores.keys(), key=lambda x: scores[x])
        max_score = scores[best_type]
        
        # Calculate confidence (normalize to 0-1)
        confidence = min(0.9, max_score / 10.0 + 0.1)
        
        return best_type, confidence

    def classify_severity(self, text: str) -> Tuple[SeverityLevel, float]:
        """Fast keyword-based severity classification"""
        text_lower = text.lower()
        scores = {}
        
        for severity_level, keywords in self.severity_keywords.items():
            score = 0
            for keyword in keywords:
                if keyword in text_lower:
                    score += len(keyword.split()) * text_lower.count(keyword)
            scores[severity_level] = score
        
        if not scores or max(scores.values()) == 0:
            return SeverityLevel.ADVISORY, 0.5
        
        # Find best match
        best_severity = max(scores.keys(), key=lambda x: scores[x])
        max_score = scores[best_severity]
        
        # Calculate confidence
        confidence = min(0.9, max_score / 5.0 + 0.1)
        
        return best_severity, confidence

    def extract_locations(self, text: str) -> List[str]:
        """Extract location mentions from text"""
        locations = []
        
        for pattern in self.location_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            locations.extend(matches)
        
        # Remove duplicates and empty strings
        return list(set([loc for loc in locations if loc.strip()]))

    def calculate_sentiment_score(self, text: str) -> float:
        """Simple sentiment analysis based on keywords"""
        positive_keywords = ['safe', 'clear', 'normal', 'calm', 'stable', 'good']
        negative_keywords = ['danger', 'risk', 'threat', 'warning', 'alert', 'emergency', 'severe', 'critical']
        
        text_lower = text.lower()
        
        positive_count = sum(text_lower.count(word) for word in positive_keywords)
        negative_count = sum(text_lower.count(word) for word in negative_keywords)
        
        total_count = positive_count + negative_count
        if total_count == 0:
            return 0.5  # Neutral
        
        # Return score between 0 (very negative) and 1 (very positive)
        return positive_count / total_count

    def process_text(self, text: str) -> Dict[str, Any]:
        """Process a single text and return classification results"""
        start_time = datetime.now()
        
        # Clean the text
        cleaned_text = clean_text(text)
        
        # Classify hazard type
        hazard_type, hazard_confidence = self.classify_hazard_type(cleaned_text)
        
        # Classify severity
        severity, severity_confidence = self.classify_severity(cleaned_text)
        
        # Extract locations
        locations = self.extract_locations(cleaned_text)
        
        # Calculate sentiment
        sentiment_score = self.calculate_sentiment_score(cleaned_text)
        
        # Processing time
        processing_time = (datetime.now() - start_time).total_seconds()
        
        return {
            'hazard_type': hazard_type.value,
            'hazard_confidence': hazard_confidence,
            'severity': severity.value,
            'severity_confidence': severity_confidence,
            'locations': locations,
            'sentiment_score': sentiment_score,
            'processing_time_ms': processing_time * 1000,
            'text_length': len(cleaned_text)
        }

    def process_raw_record(self, record: RawDataRecord) -> ProcessedAlert:
        """Process a raw data record into a processed alert"""
        # Combine title and content
        full_text = f"{record.title} {record.content}"
        
        # Process the text
        analysis = self.process_text(full_text)
        
        # Create processed record
        processed_record = ProcessedAlert(
            id=generate_analysis_id(),
            type=HazardType(analysis['hazard_type']),
            severity=SeverityLevel(analysis['severity']),
            confidence_score=analysis['hazard_confidence'],
            title=record.title or 'Untitled Alert',
            description=record.content[:500] + '...' if len(record.content) > 500 else record.content,
            location=', '.join(analysis['locations']) if analysis['locations'] else 'Unknown',
            region=analysis['locations'][0] if analysis['locations'] else 'Unknown',
            timestamp=record.timestamp,
            source=record.source,
            metadata={
                **record.metadata,
                'processing_time_ms': analysis['processing_time_ms'],
                'severity_confidence': analysis['severity_confidence'],
                'locations_extracted': analysis['locations'],
                'nlp_version': 'lightweight_v1',
                'sentiment_score': analysis['sentiment_score'],
                'source_url': record.url,
                'keywords': record.metadata.get('location_keywords', [])
            }
        )
        
        return processed_record

    def process_batch(self, records: List[RawDataRecord]) -> List[ProcessedAlert]:
        """Process multiple records quickly"""
        logger.info(f"Processing batch of {len(records)} records")
        start_time = datetime.now()
        
        processed_records = []
        
        for i, record in enumerate(records):
            try:
                processed = self.process_raw_record(record)
                processed_records.append(processed)
                
                # Log progress every 10 records
                if (i + 1) % 10 == 0:
                    logger.info(f"Processed {i + 1}/{len(records)} records")
                    
            except Exception as e:
                logger.error(f"Error processing record {record.id}: {str(e)}")
                continue
        
        elapsed_time = (datetime.now() - start_time).total_seconds()
        logger.info(f"Successfully processed {len(processed_records)} out of {len(records)} records in {elapsed_time:.2f}s")
        
        return processed_records

def quick_nlp_test():
    """Quick test of the lightweight NLP processor"""
    print("🧠 Testing Lightweight NLP Processor")
    print("=" * 40)
    
    processor = LightweightNLPProcessor()
    
    # Test samples
    test_samples = [
        "Cyclone alert issued for Bay of Bengal coastal areas. Severe winds expected.",
        "Tsunami warning from INCOIS for Andaman and Nicobar Islands. Immediate evacuation advised.",
        "Heavy rainfall forecast. Flood warning for low-lying areas in Kerala state.",
        "High waves up to 4 meters expected along Gujarat coast. Fishermen advised not to venture out.",
        "Storm surge warning for Tamil Nadu coast. Sea level may rise by 2 meters."
    ]
    
    start_time = datetime.now()
    
    for i, text in enumerate(test_samples, 1):
        result = processor.process_text(text)
        print(f"\n📝 Sample {i}: {text[:50]}...")
        print(f"   🏷️ Hazard: {result['hazard_type']} (confidence: {result['hazard_confidence']:.2f})")
        print(f"   ⚠️ Severity: {result['severity']} (confidence: {result['severity_confidence']:.2f})")
        print(f"   📍 Locations: {result['locations']}")
        print(f"   ⏱️ Processing: {result['processing_time_ms']:.1f}ms")
    
    total_time = (datetime.now() - start_time).total_seconds()
    print(f"\n✅ Processed {len(test_samples)} samples in {total_time:.2f}s")
    print(f"🚀 Average: {total_time/len(test_samples)*1000:.1f}ms per sample")

if __name__ == "__main__":
    quick_nlp_test()