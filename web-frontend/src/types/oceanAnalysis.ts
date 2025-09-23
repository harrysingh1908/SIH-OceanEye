// Ocean Analysis TypeScript Interfaces
// Based on the AI scraper output format

export interface OceanAlert {
  id: string;
  type: 'MARINE_ADVISORY' | 'TSUNAMI_ADVISORY' | 'TSUNAMI_WATCH' | 'MARINE_WARNING' | 
        'SURGE_FORECAST' | 'COASTAL_ALERT' | 'HIGH_WAVE_ALERT' | 'OCEAN_STATE' | 'MONSOON_UPDATE';
  severity: 'ADVISORY' | 'WATCH' | 'WARNING' | 'CRITICAL';
  title: string;
  description: string;
  location: string;
  region: string;
  timestamp: string;
  timeAgo: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  metadata?: {
    windSpeed?: string;
    waveHeight?: string;
    temperature?: string;
    operationalImpact?: string;
  };
}

export interface AnalysisOverview {
  totalAlerts: number;
  criticalCount: number;
  warningCount: number;
  advisoryCount: number;
  totalSources: number;
  lastUpdated: string;
  analysisStatus: 'idle' | 'running' | 'completed' | 'error';
}

export interface AnalysisResult {
  id: string;
  overview: AnalysisOverview;
  alerts: OceanAlert[];
  rawData?: any; // Store the complete API response
  createdAt: string;
  processingTimeMs?: number;
}

export interface AnalysisFilters {
  severity?: string[];
  region?: string[];
  alertType?: string[];
  timeRange?: '1h' | '6h' | '24h' | '7d';
}

export interface EmergencyAction {
  id: string;
  type: 'COAST_GUARD_ALERT' | 'PUBLIC_WARNING' | 'PORT_CLOSURE' | 'EVACUATION_NOTICE';
  alertId: string;
  status: 'pending' | 'sent' | 'delivered' | 'failed';
  timestamp: string;
  recipient?: string;
}

// API Response interfaces for FastAPI integration
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}

export interface AnalysisApiResponse {
  overall_threat_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  confidence_score: number;
  last_updated: string;
  data_sources: Record<string, string>;
  total_items_analyzed: number;
  relevant_items_found: number;
  active_alerts: any[];
  emerging_threats: any[];
  affected_regions: any[];
  immediate_actions: string[];
  monitoring_suggestions: string[];
  processing_time_seconds: number;
  ml_models_used: string[];
}