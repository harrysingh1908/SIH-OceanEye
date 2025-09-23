import hashlib
import uuid
from datetime import datetime
from typing import Dict, Any, List
import re
from urllib.parse import urlparse

def generate_id(source: str, content: str) -> str:
    """Generate unique ID for data records"""
    timestamp = datetime.now().isoformat()
    raw_string = f"{source}_{content[:100]}_{timestamp}"
    return hashlib.md5(raw_string.encode()).hexdigest()

def generate_analysis_id() -> str:
    """Generate unique analysis ID"""
    return f"analysis_{uuid.uuid4().hex[:12]}"

def clean_text(text: str) -> str:
    """Clean and normalize text content"""
    if not text:
        return ""
    
    # Remove extra whitespace
    text = re.sub(r'\s+', ' ', text)
    # Remove special characters but keep basic punctuation
    text = re.sub(r'[^\w\s.,!?-]', '', text)
    # Strip leading/trailing whitespace
    text = text.strip()
    
    return text

def extract_location_keywords(text: str) -> List[str]:
    """Extract location keywords from text"""
    # Common Indian coastal locations and regions
    locations = [
        'andhra pradesh', 'tamil nadu', 'kerala', 'karnataka', 'goa', 'maharashtra',
        'gujarat', 'odisha', 'west bengal', 'andaman', 'nicobar', 'lakshadweep',
        'chennai', 'mumbai', 'kolkata', 'kochi', 'visakhapatnam', 'mangalore',
        'paradip', 'kandla', 'tuticorin', 'ennore', 'bay of bengal', 'arabian sea',
        'indian ocean', 'east coast', 'west coast', 'coastal', 'offshore'
    ]
    
    text_lower = text.lower()
    found_locations = []
    
    for location in locations:
        if location in text_lower:
            found_locations.append(location.title())
    
    return found_locations

def extract_coordinates_from_text(text: str) -> Dict[str, float]:
    """Extract coordinates from text if present"""
    # Pattern for latitude/longitude
    coord_pattern = r'(\d+\.?\d*)[°\s]*([NS])\s*,?\s*(\d+\.?\d*)[°\s]*([EW])'
    match = re.search(coord_pattern, text, re.IGNORECASE)
    
    if match:
        lat_val, lat_dir, lng_val, lng_dir = match.groups()
        lat = float(lat_val) * (1 if lat_dir.upper() == 'N' else -1)
        lng = float(lng_val) * (1 if lng_dir.upper() == 'E' else -1)
        return {"lat": lat, "lng": lng}
    
    return {}

def is_valid_url(url: str) -> bool:
    """Check if URL is valid"""
    try:
        result = urlparse(url)
        return all([result.scheme, result.netloc])
    except:
        return False

def classify_severity(keywords: List[str], content: str) -> str:
    """Classify severity based on keywords and content"""
    content_lower = content.lower()
    
    # Critical indicators
    critical_words = ['immediate', 'urgent', 'critical', 'emergency', 'evacuate', 
                     'life threatening', 'extreme', 'severe warning']
    
    # Warning indicators
    warning_words = ['warning', 'alert', 'caution', 'watch', 'advisory', 'threat']
    
    # Advisory indicators
    advisory_words = ['update', 'information', 'notice', 'bulletin', 'report']
    
    if any(word in content_lower for word in critical_words):
        return "CRITICAL"
    elif any(word in content_lower for word in warning_words):
        return "WARNING"
    else:
        return "ADVISORY"

def calculate_confidence_score(keywords_found: int, total_keywords: int, 
                             content_length: int) -> float:
    """Calculate confidence score for hazard classification"""
    if total_keywords == 0:
        return 0.0
    
    keyword_score = keywords_found / total_keywords
    length_factor = min(content_length / 100, 1.0)  # Normalize by 100 chars
    
    confidence = (keyword_score * 0.7) + (length_factor * 0.3)
    return min(confidence, 1.0)

def get_region_from_location(location: str) -> str:
    """Map location to broader region"""
    location_lower = location.lower()
    
    # Regional mapping
    if any(state in location_lower for state in ['tamil nadu', 'kerala', 'karnataka', 'andhra pradesh']):
        return "South India"
    elif any(state in location_lower for state in ['maharashtra', 'goa', 'gujarat']):
        return "West India"
    elif any(state in location_lower for state in ['odisha', 'west bengal']):
        return "East India"
    elif any(island in location_lower for island in ['andaman', 'nicobar', 'lakshadweep']):
        return "Island Territories"
    elif 'bay of bengal' in location_lower:
        return "Bay of Bengal"
    elif 'arabian sea' in location_lower:
        return "Arabian Sea"
    else:
        return "Indian Ocean Region"