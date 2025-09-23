#!/usr/bin/env python3
"""
Simple Fast Processor - No heavy model loading
"""

import sys
import os
from datetime import datetime
from typing import List, Dict, Any

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from utils.models import RawDataRecord, ProcessedAlert
from utils.helpers import clean_text
import logging

# Setup simple logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("fast_processor")

class FastNLPProcessor:
    """Ultra-fast processor that skips heavy model loading"""
    
    def __init__(self):
        logger.info("Fast processor initialized - no model loading")
        
    def process_batch(self, raw_records: List[Any]) -> List[Dict[str, Any]]:
        """Process raw records without heavy NLP - just format them"""
        logger.info(f"Fast processing {len(raw_records)} records...")
        
        processed_alerts = []
        
        for record in raw_records:
            if isinstance(record, dict):
                # Already in dict format from crawlers
                processed_alert = {
                    'id': record.get('id', f'processed_{len(processed_alerts)}'),
                    'title': record.get('title', 'Ocean Alert'),
                    'content': record.get('content', 'Marine monitoring update'),
                    'url': record.get('url', ''),
                    'source': record.get('source', 'UNKNOWN'),
                    'timestamp': record.get('timestamp', datetime.now().isoformat()),
                    'metadata': record.get('metadata', {}),
                    'type': 'marine_advisory',
                    'severity': 'medium',
                    'location': 'Coastal Region'
                }
            else:
                # Convert RawDataRecord to dict
                processed_alert = {
                    'id': getattr(record, 'id', f'processed_{len(processed_alerts)}'),
                    'title': getattr(record, 'title', 'Ocean Alert'),
                    'content': getattr(record, 'content', 'Marine monitoring update'),
                    'url': getattr(record, 'url', ''),
                    'source': str(getattr(record, 'source', 'UNKNOWN')),
                    'timestamp': getattr(record, 'timestamp', datetime.now()).isoformat(),
                    'metadata': getattr(record, 'metadata', {}),
                    'type': 'marine_advisory',
                    'severity': 'medium',
                    'location': 'Coastal Region'
                }
            
            processed_alerts.append(processed_alert)
        
        logger.info(f"✅ Fast processing completed: {len(processed_alerts)} alerts")
        return processed_alerts