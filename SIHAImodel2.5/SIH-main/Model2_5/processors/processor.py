#!/usr/bin/env python3
"""
NLP/LLM Processor
Analyzes scraped data for hazard classification and sentiment analysis
"""

import asyncio
import json
import re
from datetime import datetime
from typing import List, Dict, Any, Optional, Tuple
from transformers import pipeline, AutoTokenizer, AutoModelForSequenceClassification
import torch
from sentence_transformers import SentenceTransformer
import numpy as np
import sys
import os

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from utils.models import RawDataRecord, ProcessedAlert, HazardType, SeverityLevel, Coordinates
from utils.helpers import (
    generate_analysis_id, extract_location_keywords, extract_coordinates_from_text,
    classify_severity, calculate_confidence_score, get_region_from_location, clean_text
)
from utils.logging_config import get_logger
from config.settings import settings

logger = get_logger("nlp_processor")

class HazardClassifier:
    """Hazard classification using NLP models"""
    
    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        logger.info(f"Using device: {self.device}")
        
        # Initialize models
        self.sentiment_pipeline = None
        self.zero_shot_pipeline = None
        self.sentence_model = None
        
        # Hazard classification labels
        self.hazard_labels = [
            "tsunami warning",
            "cyclone alert", 
            "storm surge",
            "coastal flooding",
            "earthquake alert",
            "high waves warning",
            "weather advisory"
        ]
        
        # Keyword mappings for hazard types
        self.hazard_keywords = settings.HAZARD_KEYWORDS
        
        self._initialize_models()
    
    def _initialize_models(self):
        """Initialize NLP models"""
        try:
            # Sentiment analysis pipeline
            logger.info("Loading sentiment analysis model...")
            self.sentiment_pipeline = pipeline(
                "sentiment-analysis",
                model="cardiffnlp/twitter-roberta-base-sentiment-latest",
                device=0 if self.device == "cuda" else -1
            )
            
            # Zero-shot classification pipeline
            logger.info("Loading zero-shot classification model...")
            self.zero_shot_pipeline = pipeline(
                "zero-shot-classification",
                model="facebook/bart-large-mnli",
                device=0 if self.device == "cuda" else -1
            )
            
            # Sentence transformer for similarity
            logger.info("Loading sentence transformer...")
            self.sentence_model = SentenceTransformer('all-MiniLM-L6-v2')
            
            logger.info("All NLP models loaded successfully")
            
        except Exception as e:
            logger.error(f"Error loading NLP models: {str(e)}")
            logger.warning("Falling back to keyword-based classification")
    
    def classify_hazard_type(self, text: str) -> Tuple[HazardType, float]:
        """Classify the type of hazard mentioned in text"""
        text_lower = text.lower()
        
        # Try zero-shot classification first
        if self.zero_shot_pipeline:
            try:
                result = self.zero_shot_pipeline(text, self.hazard_labels)
                top_label = result['labels'][0]
                confidence = result['scores'][0]
                
                # Map label to HazardType
                hazard_type = self._map_label_to_hazard_type(top_label)
                return hazard_type, confidence
                
            except Exception as e:
                logger.warning(f"Zero-shot classification failed: {str(e)}")
        
        # Fallback to keyword-based classification
        return self._keyword_based_classification(text_lower)
    
    def _map_label_to_hazard_type(self, label: str) -> HazardType:
        """Map zero-shot label to HazardType enum"""
        label_lower = label.lower()
        
        if "tsunami" in label_lower:
            return HazardType.TSUNAMI
        elif "cyclone" in label_lower:
            return HazardType.CYCLONE
        elif "storm" in label_lower or "surge" in label_lower:
            return HazardType.STORM_SURGE
        elif "flood" in label_lower:
            return HazardType.FLOODING
        elif "earthquake" in label_lower:
            return HazardType.EARTHQUAKE
        elif "wave" in label_lower:
            return HazardType.HIGH_WAVES
        else:
            return HazardType.OTHER
    
    def _keyword_based_classification(self, text: str) -> Tuple[HazardType, float]:
        """Fallback keyword-based hazard classification"""
        best_match = HazardType.OTHER
        best_score = 0.0
        
        for hazard_type, keywords in self.hazard_keywords.items():
            score = 0
            for keyword in keywords:
                if keyword.lower() in text:
                    score += 1
            
            # Normalize by number of keywords
            normalized_score = score / len(keywords)
            
            if normalized_score > best_score:
                best_score = normalized_score
                try:
                    best_match = HazardType(hazard_type)
                except ValueError:
                    best_match = HazardType.OTHER
        
        return best_match, min(best_score * 2, 1.0)  # Scale confidence
    
    def analyze_sentiment(self, text: str) -> Dict[str, float]:
        """Analyze sentiment of the text"""
        if self.sentiment_pipeline:
            try:
                result = self.sentiment_pipeline(text[:512])  # Limit text length
                
                # Convert to our format
                sentiment = {
                    'label': result[0]['label'],
                    'score': result[0]['score'],
                    'negative': 0.0,
                    'neutral': 0.0,
                    'positive': 0.0
                }
                
                # Map labels to scores
                if result[0]['label'] == 'LABEL_0':  # Negative
                    sentiment['negative'] = result[0]['score']
                elif result[0]['label'] == 'LABEL_1':  # Neutral
                    sentiment['neutral'] = result[0]['score']
                elif result[0]['label'] == 'LABEL_2':  # Positive
                    sentiment['positive'] = result[0]['score']
                
                return sentiment
                
            except Exception as e:
                logger.warning(f"Sentiment analysis failed: {str(e)}")
        
        # Fallback sentiment analysis
        return self._keyword_sentiment_analysis(text)
    
    def _keyword_sentiment_analysis(self, text: str) -> Dict[str, float]:
        """Fallback keyword-based sentiment analysis"""
        text_lower = text.lower()
        
        negative_words = ['danger', 'threat', 'emergency', 'evacuate', 'panic', 'severe', 'critical']
        neutral_words = ['warning', 'alert', 'advisory', 'watch', 'bulletin', 'update']
        positive_words = ['safe', 'clear', 'normal', 'calm', 'stable', 'improved']
        
        neg_score = sum(1 for word in negative_words if word in text_lower)
        neu_score = sum(1 for word in neutral_words if word in text_lower)
        pos_score = sum(1 for word in positive_words if word in text_lower)
        
        total = neg_score + neu_score + pos_score
        if total == 0:
            return {'label': 'neutral', 'score': 0.5, 'negative': 0.33, 'neutral': 0.34, 'positive': 0.33}
        
        neg_norm = neg_score / total
        neu_norm = neu_score / total
        pos_norm = pos_score / total
        
        # Determine primary label
        if neg_norm >= neu_norm and neg_norm >= pos_norm:
            label = 'negative'
        elif pos_norm >= neu_norm:
            label = 'positive'
        else:
            label = 'neutral'
        
        return {
            'label': label,
            'score': max(neg_norm, neu_norm, pos_norm),
            'negative': neg_norm,
            'neutral': neu_norm,
            'positive': pos_norm
        }

class NLPProcessor:
    """Main NLP processor for hazard analysis"""
    
    def __init__(self):
        self.classifier = HazardClassifier()
        self.processed_alerts: List[ProcessedAlert] = []
    
    def process_raw_record(self, record: RawDataRecord) -> Optional[ProcessedAlert]:
        """Process a single raw data record"""
        try:
            # Clean and prepare text
            full_text = f"{record.title} {record.content}"
            cleaned_text = clean_text(full_text)
            
            if len(cleaned_text.strip()) < 10:
                logger.warning(f"Skipping record {record.id}: insufficient content")
                return None
            
            # Classify hazard type
            hazard_type, confidence = self.classifier.classify_hazard_type(cleaned_text)
            
            # Skip if confidence is too low
            if confidence < 0.3:
                logger.debug(f"Skipping record {record.id}: low confidence ({confidence:.2f})")
                return None
            
            # Analyze sentiment
            sentiment = self.classifier.analyze_sentiment(cleaned_text)
            
            # Extract location information
            locations = extract_location_keywords(cleaned_text)
            coordinates_dict = extract_coordinates_from_text(cleaned_text)
            
            # Determine primary location and region
            primary_location = locations[0] if locations else "Unknown"
            region = get_region_from_location(primary_location)
            
            # Classify severity
            severity_str = classify_severity([], cleaned_text)
            severity = SeverityLevel(severity_str)
            
            # Create coordinates object if available
            coordinates = None
            if coordinates_dict:
                coordinates = Coordinates(**coordinates_dict)
            
            # Generate title and description
            title = self._generate_alert_title(hazard_type, primary_location, severity)
            description = self._generate_alert_description(cleaned_text, sentiment)
            
            # Calculate final confidence score
            final_confidence = calculate_confidence_score(
                len(locations), 5, len(cleaned_text)
            ) * confidence
            
            # Create processed alert
            alert = ProcessedAlert(
                id=record.id,
                type=hazard_type,
                severity=severity,
                title=title,
                description=description,
                location=primary_location,
                region=region,
                timestamp=record.timestamp,
                coordinates=coordinates,
                confidence_score=final_confidence,
                source=record.source,
                metadata={
                    **record.metadata,
                    'sentiment': sentiment,
                    'original_title': record.title,
                    'processing_timestamp': datetime.now().isoformat(),
                    'confidence_breakdown': {
                        'hazard_classification': confidence,
                        'location_extraction': len(locations) / 5,
                        'content_quality': min(len(cleaned_text) / 100, 1.0)
                    }
                }
            )
            
            logger.debug(f"Processed record {record.id}: {hazard_type.value}, confidence: {final_confidence:.2f}")
            return alert
            
        except Exception as e:
            logger.error(f"Error processing record {record.id}: {str(e)}")
            return None
    
    def _generate_alert_title(self, hazard_type: HazardType, location: str, severity: SeverityLevel) -> str:
        """Generate a standardized alert title"""
        hazard_name = hazard_type.value.replace('_', ' ').title()
        severity_text = severity.value.title()
        
        if location and location != "Unknown":
            return f"{severity_text}: {hazard_name} - {location}"
        else:
            return f"{severity_text}: {hazard_name}"
    
    def _generate_alert_description(self, content: str, sentiment: Dict[str, float]) -> str:
        """Generate a clean alert description"""
        # Truncate and clean content
        description = content[:300]
        
        # Add sentiment context
        if sentiment['label'] == 'negative' and sentiment['score'] > 0.7:
            description += " [High urgency reported]"
        elif sentiment['label'] == 'positive':
            description += " [Situation improving]"
        
        return description
    
    def process_batch(self, records: List[RawDataRecord]) -> List[ProcessedAlert]:
        """Process a batch of raw data records"""
        logger.info(f"Processing batch of {len(records)} records")
        
        processed_alerts = []
        
        for record in records:
            alert = self.process_raw_record(record)
            if alert:
                processed_alerts.append(alert)
        
        logger.info(f"Successfully processed {len(processed_alerts)} out of {len(records)} records")
        
        # Sort by confidence score (highest first)
        processed_alerts.sort(key=lambda x: x.confidence_score, reverse=True)
        
        return processed_alerts
    
    def load_raw_data(self, filepath: str) -> List[RawDataRecord]:
        """Load raw data from JSON file"""
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            records = []
            for record_dict in data.get('records', []):
                record = RawDataRecord(**record_dict)
                records.append(record)
            
            logger.info(f"Loaded {len(records)} raw records from {filepath}")
            return records
            
        except Exception as e:
            logger.error(f"Error loading raw data from {filepath}: {str(e)}")
            return []
    
    def save_processed_data(self, alerts: List[ProcessedAlert], filename: Optional[str] = None) -> str:
        """Save processed alerts to file"""
        if not filename:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"processed_alerts_{timestamp}.json"
        
        filepath = settings.DATA_DIR / filename
        
        data = {
            "analysis_id": generate_analysis_id(),
            "processed_at": datetime.now().isoformat(),
            "total_alerts": len(alerts),
            "critical_alerts": len([a for a in alerts if a.severity == SeverityLevel.CRITICAL]),
            "warning_alerts": len([a for a in alerts if a.severity == SeverityLevel.WARNING]),
            "advisory_alerts": len([a for a in alerts if a.severity == SeverityLevel.ADVISORY]),
            "alerts": [alert.dict() for alert in alerts]
        }
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False, default=str)
        
        logger.info(f"Saved {len(alerts)} processed alerts to {filepath}")
        return str(filepath)

async def main():
    """Standalone execution for testing"""
    processor = NLPProcessor()
    
    # Look for raw data files
    data_files = list(settings.DATA_DIR.glob("*_data_*.json"))
    
    if not data_files:
        logger.warning("No raw data files found for processing")
        return
    
    all_alerts = []
    
    for data_file in data_files:
        logger.info(f"Processing file: {data_file}")
        records = processor.load_raw_data(str(data_file))
        
        if records:
            alerts = processor.process_batch(records)
            all_alerts.extend(alerts)
    
    if all_alerts:
        filepath = processor.save_processed_data(all_alerts)
        print(f"Processed {len(all_alerts)} total alerts")
        print(f"Data saved to: {filepath}")
        
        # Print summary
        critical = len([a for a in all_alerts if a.severity == SeverityLevel.CRITICAL])
        warning = len([a for a in all_alerts if a.severity == SeverityLevel.WARNING])
        advisory = len([a for a in all_alerts if a.severity == SeverityLevel.ADVISORY])
        
        print(f"\nAlert Summary:")
        print(f"Critical: {critical}")
        print(f"Warning: {warning}")
        print(f"Advisory: {advisory}")
    else:
        print("No alerts generated from processing")

if __name__ == "__main__":
    asyncio.run(main())