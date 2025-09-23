import os
from pathlib import Path
from typing import Dict, List

class Settings:
    """Simple configuration settings for Ocean Eye Model2_5"""
    
    def __init__(self):
        # Project paths
        self.PROJECT_ROOT = Path(__file__).parent.parent
        self.DATA_DIR = self.PROJECT_ROOT / "data"
        self.LOGS_DIR = self.PROJECT_ROOT / "logs"
        
        # API Keys (loaded from environment variables)
        self.TWITTER_API_KEY = os.getenv("TWITTER_API_KEY", "")
        self.TWITTER_API_SECRET = os.getenv("TWITTER_API_SECRET", "")
        self.TWITTER_ACCESS_TOKEN = os.getenv("TWITTER_ACCESS_TOKEN", "")
        self.TWITTER_ACCESS_TOKEN_SECRET = os.getenv("TWITTER_ACCESS_TOKEN_SECRET", "")
        self.TWITTER_BEARER_TOKEN = os.getenv("TWITTER_BEARER_TOKEN", "")
        
        self.YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY", "")
        
        self.OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
        
        # Data sources configuration
        self.SOURCES = {
            "sachet": {
                "url": "https://sachet.ndma.gov.in/",
                "enabled": True,
                "update_interval": 300  # 5 minutes
            },
            "incois": {
                "url": "https://incois.gov.in/",
                "enabled": True,
                "update_interval": 600  # 10 minutes
            },
            "imd": {
                "url": "https://mausam.imd.gov.in/",
                "enabled": True,
                "update_interval": 600
            },
            "ndma": {
                "url": "https://ndma.gov.in/",
                "enabled": True,
                "update_interval": 900  # 15 minutes
            },
            "youtube": {
                "enabled": True,
                "search_terms": ["tsunami warning", "cyclone alert", "storm surge", "ocean hazard"],
                "update_interval": 1800  # 30 minutes
            },
            "twitter": {
                "enabled": True,
                "search_terms": ["tsunami", "cyclone", "storm surge", "ocean warning", "#TsunamiAlert"],
                "update_interval": 300
            },
            "news": {
                "enabled": True,
                "sources": [
                    "https://timesofindia.indiatimes.com/",
                    "https://www.hindustantimes.com/",
                    "https://indianexpress.com/"
                ],
                "update_interval": 900
            }
        }
        
        # Hazard keywords for classification
        self.HAZARD_KEYWORDS = {
            "tsunami": ["tsunami", "tidal wave", "seismic wave", "underwater earthquake"],
            "cyclone": ["cyclone", "hurricane", "typhoon", "storm", "wind storm"],
            "storm_surge": ["storm surge", "coastal flooding", "high tide", "wave surge"],
            "flooding": ["flood", "inundation", "waterlogging", "submersion"],
            "earthquake": ["earthquake", "seismic activity", "tremor", "quake"],
            "high_waves": ["high waves", "rough sea", "choppy waters", "wave height"]
        }
        
        # Severity levels
        self.SEVERITY_LEVELS = ["ADVISORY", "WARNING", "CRITICAL"]
        
        # Anomaly detection settings
        self.ANOMALY_DETECTION = {
            "window_size": 24,  # hours
            "threshold_multiplier": 2.5,  # Z-score threshold
            "min_reports": 5  # minimum reports to trigger analysis
        }
        
        # Processing settings
        self.PROCESSING = {
            "max_workers": 4,
            "timeout": 30,  # seconds
            "retry_attempts": 3,
            "batch_size": 10
        }

# Global settings instance
settings = Settings()

# Ensure directories exist
settings.DATA_DIR.mkdir(exist_ok=True)
settings.LOGS_DIR.mkdir(exist_ok=True)