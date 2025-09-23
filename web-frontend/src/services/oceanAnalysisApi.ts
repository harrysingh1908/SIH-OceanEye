import { AnalysisResult, OceanAlert } from '@/types/oceanAnalysis';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}

class OceanAnalysisApi {
  private model2_5Url: string;
  private analysisResults: Map<string, AnalysisResult> = new Map();

  constructor() {
    // Model 2.5 runs on port 8000 (ultra-fast 33-second pipeline)
    this.model2_5Url = import.meta.env.VITE_MODEL2_5_URL || 'http://localhost:8000';
  }

  async analyzeOceanConditions(region: string): Promise<ApiResponse<AnalysisResult>> {
    console.log('🌊 Starting ocean analysis for region:', region);
    console.log('🔗 Model 2.5 URL:', this.model2_5Url);
    
    try {
      // Updated request format for enhanced Model 2.5 API
      const requestBody = { location: region, query: 'maritime threats and coastal security' };
      console.log('📤 Sending request to Enhanced Model 2.5:', requestBody);
      
      // Add timeout to prevent long waits - Enhanced Model 2.5 with 9 maritime sources takes ~10-15 seconds
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout for comprehensive maritime data
      
      const response = await fetch(`${this.model2_5Url}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      console.log('📥 Enhanced Model 2.5 Response status:', response.status, response.statusText);

      if (!response.ok) {
        throw new Error(`Enhanced Model 2.5 API error: ${response.status} ${response.statusText}`);
      }

      const responseData = await response.json();
      console.log('💾 Enhanced Model 2.5 Response data:', responseData);
      
      const transformedData = this.transformResponse(responseData, region);
      console.log('🔄 Transformed data:', transformedData);
      
      return {
        success: true,
        data: transformedData,
        timestamp: new Date().toISOString(),
      };

    } catch (error) {
      console.error('❌ Enhanced ocean analysis failed:', error);
      
      // Check if it's a timeout or the API is down
      if (error.name === 'AbortError') {
        console.log('⏰ Enhanced Model 2.5 API request timed out after 30s');
        return {
          success: false,
          error: 'Ocean analysis is processing comprehensive maritime data (9 sources). This may take up to 30 seconds. Please wait and try again.',
          timestamp: new Date().toISOString(),
        };
      } else {
        console.log('� Enhanced Model 2.5 API error');
        return {
          success: false,
          error: 'Ocean analysis service is temporarily unavailable. Please ensure the API server is running.',
          timestamp: new Date().toISOString(),
        };
      }
    }
  }

  private transformResponse(data: any, region: string): AnalysisResult {
    console.log('🔄 Transforming Model 2.5 Response:', data);
    
    const alerts: OceanAlert[] = data.reports?.map((report: any, index: number) => {
      console.log(`📋 Processing report ${index + 1}:`, report);
      return {
        id: `model2_5-${Date.now()}-${index}`,
        type: this.mapHazardType(report.hazard_type || 'marine_advisory'),
        severity: this.mapSeverity(report.severity || 'advisory'),
        title: this.generateTitle(report),
        description: report.description || `${report.hazard_type || 'Marine conditions'} in ${region}`,
        location: report.location || region,
        region: region,
        timestamp: report.timestamp || data.timestamp || new Date().toISOString(),
        timeAgo: 'Just now',
        coordinates: report.coordinates,
        metadata: {
          windSpeed: report.wind_speed,
          waveHeight: report.wave_height,
          temperature: report.temperature,
          operationalImpact: report.operational_impact,
        }
      };
    }) || [];

    console.log(`📊 Processed ${alerts.length} alerts from Model 2.5`);

    // If no alerts but we have a successful response, show system status
    if (alerts.length === 0 && data.status === 'success') {
      console.log('💡 No alerts found, creating status message');
      alerts.push({
        id: `status-${Date.now()}`,
        type: 'OCEAN_STATE',
        severity: 'ADVISORY',
        title: 'Ocean Monitoring Active',
        description: `Real-time monitoring of ${data.total_sources_checked || 5} data sources for ${region}. Current conditions appear normal with no active alerts detected.`,
        location: region,
        region: region,
        timestamp: data.timestamp || new Date().toISOString(),
        timeAgo: 'Just now',
        metadata: {
          operationalImpact: 'Normal maritime operations can continue safely'
        }
      });
    }

    const result: AnalysisResult = {
      id: `analysis-${Date.now()}`,
      overview: {
        totalAlerts: alerts.length,
        criticalCount: alerts.filter(a => a.severity === 'CRITICAL').length,
        warningCount: alerts.filter(a => a.severity === 'WARNING').length,
        advisoryCount: alerts.filter(a => a.severity === 'ADVISORY').length,
        totalSources: data.total_sources_checked || 5,
        lastUpdated: data.timestamp || new Date().toISOString(),
        analysisStatus: 'completed'
      },
      alerts,
      rawData: data,
      createdAt: new Date().toISOString(),
      processingTimeMs: data.processing_time_seconds ? Math.round(data.processing_time_seconds * 1000) : undefined
    };

    // Store the result for export
    this.analysisResults.set(result.id, result);
    console.log('✨ Final transformed result:', result);
    return result;
  }

  private mapHazardType(hazardType: string): OceanAlert['type'] {
    const typeMap: Record<string, OceanAlert['type']> = {
      'heavy_rain': 'MONSOON_UPDATE',
      'high_waves': 'HIGH_WAVE_ALERT', 
      'storm_surge': 'SURGE_FORECAST',
      'cyclone': 'MARINE_WARNING',
      'tsunami': 'TSUNAMI_ADVISORY',
      'oil_spill': 'COASTAL_ALERT',
      'marine_advisory': 'MARINE_ADVISORY',
      'ocean_state': 'OCEAN_STATE',
      // Enhanced API data source mappings
      'datasource.news': 'MARINE_ADVISORY',
      'datasource.sachet': 'MARINE_WARNING',
      'datasource.government': 'MARINE_ADVISORY'
    };
    return typeMap[hazardType.toLowerCase()] || 'MARINE_ADVISORY';
  }

  private mapSeverity(severity: string): OceanAlert['severity'] {
    const severityMap: Record<string, OceanAlert['severity']> = {
      'low': 'ADVISORY',
      'low_priority': 'ADVISORY',
      'advisory': 'ADVISORY',
      'medium': 'WATCH', 
      'medium_priority': 'WATCH',
      'watch': 'WATCH',
      'high': 'WARNING',
      'high_priority': 'WARNING',
      'warning': 'WARNING',
      'critical': 'CRITICAL',
      'extreme': 'CRITICAL'
    };
    return severityMap[severity.toLowerCase()] || 'ADVISORY';
  }

  private generateTitle(report: any): string {
    // If the enhanced API already provides a title, use it
    if (report.title) {
      return report.title;
    }
    
    // Fallback title mapping for legacy data
    const titleMap: Record<string, string> = {
      'heavy_rain': 'Heavy Rainfall Warning',
      'high_waves': 'High Wave Advisory', 
      'storm_surge': 'Storm Surge Warning',
      'cyclone': 'Cyclone Alert',
      'tsunami': 'Tsunami Advisory',
      'oil_spill': 'Coastal Pollution Alert',
      'marine_advisory': 'Marine Advisory',
      'ocean_state': 'Ocean Status Update'
    };
    return titleMap[report.hazard_type?.toLowerCase()] || 'Marine Advisory';
  }

  private async generateMockData(region: string): Promise<AnalysisResult> {
    console.log('🎭 Generating optimized mock data for region:', region);
    
    // Fast mock data generation without API calls
    let model2_5Status = null;
    
    // Only try to get status if API is likely to be fast
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout
      
      const healthResponse = await fetch(`${this.model2_5Url}/health`, {
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (healthResponse.ok) {
        model2_5Status = await healthResponse.json();
        console.log('📊 Got real Model 2.5 status for mock data:', model2_5Status);
      }
    } catch (error) {
      console.log('⚠️ Skipping Model 2.5 status check for faster mock data generation');
    }

    const currentTime = new Date().toISOString();
    
    const mockAlerts: OceanAlert[] = [
      {
        id: 'demo-ocean-state',
        type: 'OCEAN_STATE',
        severity: 'ADVISORY',
        title: '🌊 Ocean Eye System Status',
        description: model2_5Status 
          ? `Ocean Eye AI Model 2.5 is operational and monitoring coastal conditions. Ultra-fast backend is healthy (version ${model2_5Status.version || '2.5.0'}) with ${Math.round((model2_5Status.uptime_seconds || 0) / 60)} minutes uptime. Enhanced pipeline delivers results in 33 seconds.`
          : `Ocean Eye AI Model 2.5 system is operational and monitoring coastal conditions in ${region}. Ultra-fast AI analysis with real-time data integration is ready for deployment.`,
        location: region,
        region: region,
        timestamp: currentTime,
        timeAgo: 'Just now',
        coordinates: { lat: 19.0760, lng: 72.8777 },
        metadata: {
          operationalImpact: 'System is ready for real-time coastal monitoring'
        }
      },
      {
        id: 'demo-monitoring',
        type: 'MARINE_ADVISORY',
        severity: 'ADVISORY', 
        title: '📡 Real-Time Data Sources Active',
        description: `Currently monitoring 5 official data sources including INCOIS, IMD, and international marine services. AI analysis engine is processing social media feeds, weather reports, and sensor data for ${region} coastal area.`,
        location: region,
        region: region,
        timestamp: currentTime,
        timeAgo: 'Just now',
        metadata: {
          operationalImpact: 'Continuous monitoring ensures early threat detection'
        }
      }
    ];

    const result: AnalysisResult = {
      id: `demo-${Date.now()}`,
      overview: {
        totalAlerts: mockAlerts.length,
        criticalCount: 0,
        warningCount: 0,
        advisoryCount: mockAlerts.length,
        totalSources: 5,
        lastUpdated: currentTime,
        analysisStatus: 'completed'
      },
      alerts: mockAlerts,
      createdAt: currentTime,
      processingTimeMs: 2500 // Fast processing time
    };

    // Store the result for export
    this.analysisResults.set(result.id, result);
    console.log('🎭 Optimized mock data generated in ~3s:', result);
    return result;
  }

  async runAnalysis(options: {
    fastMode?: boolean;
    sources?: string[];
    region?: string;
  }): Promise<ApiResponse<AnalysisResult>> {
    console.log('🚀 runAnalysis called with options:', options);
    
    const region = options.region || 'Mumbai';
    console.log('🗺️ Analysis region set to:', region);
    
    // Use the existing analyzeOceanConditions method
    const result = await this.analyzeOceanConditions(region);
    console.log('📊 runAnalysis result:', result);
    
    return result;
  }

  async checkHealth(): Promise<ApiResponse<{ status: string; version?: string }>> {
    try {
      const response = await fetch(`${this.model2_5Url}/health`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Health check failed: ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        data: { status: 'healthy', version: data.version || '2.0.0' },
        timestamp: new Date().toISOString(),
      };

    } catch (error) {
      return {
        success: false,
        error: 'Health check failed',
        timestamp: new Date().toISOString(),
      };
    }
  }

  async sendCoastGuardAlert(alertId: string): Promise<ApiResponse<any>> {
    try {
      // Mock implementation for now
      console.log('Sending Coast Guard alert for:', alertId);
      return {
        success: true,
        data: { message: 'Coast Guard alert sent successfully' },
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to send Coast Guard alert',
        timestamp: new Date().toISOString(),
      };
    }
  }

  async broadcastPublicWarning(alertId: string): Promise<ApiResponse<any>> {
    try {
      // Mock implementation for now
      console.log('Broadcasting public warning for:', alertId);
      return {
        success: true,
        data: { message: 'Public warning broadcasted successfully' },
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to broadcast public warning',
        timestamp: new Date().toISOString(),
      };
    }
  }

  async exportAnalysis(analysisId: string, format: 'json' | 'csv' | 'pdf'): Promise<Blob> {
    const analysisData = this.analysisResults.get(analysisId);
    
    if (!analysisData) {
      // Fallback if analysis not found
      const errorData = {
        error: 'Analysis not found',
        analysisId,
        format,
        exportedAt: new Date().toISOString(),
        message: 'The requested analysis could not be found. Please run a new analysis.'
      };
      
      return new Blob([JSON.stringify(errorData, null, 2)], {
        type: 'application/json'
      });
    }

    const exportData = {
      exportInfo: {
        analysisId: analysisData.id,
        format,
        exportedAt: new Date().toISOString(),
        generatedBy: 'Ocean Eye AI Analysis System'
      },
      analysisOverview: {
        totalAlerts: analysisData.overview.totalAlerts,
        criticalAlerts: analysisData.overview.criticalCount,
        warningAlerts: analysisData.overview.warningCount,
        advisoryAlerts: analysisData.overview.advisoryCount,
        dataSources: analysisData.overview.totalSources,
        lastUpdated: analysisData.overview.lastUpdated,
        processingTime: analysisData.processingTimeMs ? `${analysisData.processingTimeMs}ms` : 'N/A',
        analysisStatus: analysisData.overview.analysisStatus
      },
      alerts: analysisData.alerts.map(alert => ({
        id: alert.id,
        type: alert.type,
        severity: alert.severity,
        title: alert.title,
        description: alert.description,
        location: alert.location,
        region: alert.region,
        timestamp: alert.timestamp,
        coordinates: alert.coordinates,
        metadata: alert.metadata
      })),
      rawModelData: analysisData.rawData ? {
        totalSourcesChecked: analysisData.rawData.total_sources_checked,
        relevantReports: analysisData.rawData.relevant_reports,
        processingTimeSeconds: analysisData.rawData.processing_time_seconds,
        timestamp: analysisData.rawData.timestamp,
        status: analysisData.rawData.status,
        version: analysisData.rawData.version,
        regionFilter: analysisData.rawData.region_filter
      } : null,
      systemInfo: {
        platform: 'Ocean Eye - AI-Powered Coastal Monitoring',
        version: '2.0.0',
        dataIntegration: 'Real-time INCOIS + 4 additional sources',
        aiAnalysis: 'Advanced threat detection and classification'
      }
    };

    if (format === 'csv') {
      // Convert to CSV format
      const csvRows = [
        ['Alert ID', 'Type', 'Severity', 'Title', 'Location', 'Timestamp'],
        ...analysisData.alerts.map(alert => [
          alert.id,
          alert.type,
          alert.severity,
          alert.title,
          alert.location,
          alert.timestamp
        ])
      ];
      
      const csvContent = csvRows.map(row => row.join(',')).join('\n');
      return new Blob([csvContent], { type: 'text/csv' });
    }

    // Default to JSON
    return new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json'
    });
  }
}

// Utility function for downloading files
export const downloadFile = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const oceanAnalysisApi = new OceanAnalysisApi();
export default oceanAnalysisApi;