from datetime import datetime
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field
from enum import Enum

class SeverityLevel(str, Enum):
    ADVISORY = "ADVISORY"
    WARNING = "WARNING"
    CRITICAL = "CRITICAL"

class HazardType(str, Enum):
    TSUNAMI = "tsunami"
    CYCLONE = "cyclone"
    STORM_SURGE = "storm_surge"
    FLOODING = "flooding"
    EARTHQUAKE = "earthquake"
    HIGH_WAVES = "high_waves"
    OTHER = "other"

class DataSource(str, Enum):
    SACHET = "sachet"
    INCOIS = "incois"
    IMD = "imd"
    NDMA = "ndma"
    YOUTUBE = "youtube"
    TWITTER = "twitter"
    NEWS = "news"

class Coordinates(BaseModel):
    lat: float
    lng: float

class RawDataRecord(BaseModel):
    """Raw data from crawlers before processing"""
    id: str
    source: DataSource
    url: Optional[str] = None
    title: Optional[str] = None
    content: str
    timestamp: datetime
    metadata: Dict[str, Any] = Field(default_factory=dict)

class ProcessedAlert(BaseModel):
    """Processed alert after NLP analysis"""
    id: str
    type: HazardType
    severity: SeverityLevel
    title: str
    description: str
    location: str
    region: str
    timestamp: datetime
    coordinates: Optional[Coordinates] = None
    confidence_score: float = Field(ge=0.0, le=1.0)
    source: DataSource
    metadata: Dict[str, Any] = Field(default_factory=dict)

class ExportInfo(BaseModel):
    analysisId: str
    format: str = "json"
    exportedAt: datetime
    generatedBy: str = "Model2_5 AI Analysis System"

class AnalysisOverview(BaseModel):
    totalAlerts: int
    criticalAlerts: int
    warningAlerts: int
    advisoryAlerts: int
    dataSources: int
    lastUpdated: datetime
    processingTime: float  # milliseconds
    analysisStatus: str

class SystemInfo(BaseModel):
    platform: str = "Ocean Eye - Model2_5"
    version: str = "1.0.0"
    dataIntegration: str = "Real-time INCOIS + other sources"
    aiAnalysis: str = "Hazard detection and classification"

class OceanEyeExport(BaseModel):
    """Main export schema for Ocean Eye Model2_5"""
    exportInfo: ExportInfo
    analysisOverview: AnalysisOverview
    alerts: List[ProcessedAlert]
    rawModelData: Optional[Dict[str, Any]] = None
    systemInfo: SystemInfo

class AnomalyReport(BaseModel):
    """Anomaly detection result"""
    timestamp: datetime
    source: DataSource
    anomaly_score: float
    threshold: float
    is_anomaly: bool
    report_count: int
    window_average: float
    description: str