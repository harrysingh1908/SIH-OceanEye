// Mock data generator for Ocean Analysis demo
// This simulates the response format from your AI analysis system

import { AnalysisResult, OceanAlert, AnalysisOverview } from '@/types/oceanAnalysis';

// Sample alerts based on your screenshot
const sampleAlerts: Omit<OceanAlert, 'id' | 'timestamp' | 'timeAgo'>[] = [
  {
    type: 'MARINE_ADVISORY',
    severity: 'WARNING',
    title: 'Squally winds 45-55 kmph over Coromandel area',
    description: 'Fishermen advised to return to harbor immediately',
    location: 'Coromandel Coast',
    region: 'Tamil Nadu',
    coordinates: { lat: 11.0168, lng: 79.8145 },
    metadata: { windSpeed: '45-55 kmph', operationalImpact: 'Fishing suspended' }
  },
  {
    type: 'TSUNAMI_ADVISORY',
    severity: 'WATCH',
    title: 'Minor sea level fluctuations observed along Andaman coast',
    description: 'Exercise caution near shore areas',
    location: 'Andaman Islands',
    region: 'Andaman & Nicobar',
    coordinates: { lat: 11.7401, lng: 92.6586 },
    metadata: { operationalImpact: 'Port operations normal' }
  },
  {
    type: 'TSUNAMI_WATCH',
    severity: 'CRITICAL',
    title: 'Earthquake M6.8 detected in Bay of Bengal',
    description: 'Evaluating tsunami potential for East coast India',
    location: 'Bay of Bengal',
    region: 'East Coast',
    coordinates: { lat: 15.0000, lng: 88.0000 },
    metadata: { operationalImpact: 'Coast watch activated' }
  },
  {
    type: 'MARINE_WARNING',
    severity: 'WARNING',
    title: 'Rough to very rough seas expected off Visakhapatnam',
    description: 'Fishing operations suspended. Storm surge possible',
    location: 'Visakhapatnam',
    region: 'Andhra Pradesh',
    coordinates: { lat: 17.6868, lng: 83.2185 },
    metadata: { waveHeight: '3-4m', operationalImpact: 'All fishing suspended' }
  },
  {
    type: 'SURGE_FORECAST',
    severity: 'ADVISORY',
    title: 'Monsoon surge conditions developing along Karnataka coast',
    description: 'Mangalore port operations may be affected',
    location: 'Karnataka Coast',
    region: 'Karnataka',
    coordinates: { lat: 12.9141, lng: 74.8560 },
    metadata: { operationalImpact: 'Port monitoring increased' }
  },
  {
    type: 'COASTAL_ALERT',
    severity: 'WARNING',
    title: 'Strong onshore winds may cause minor flooding in Kochi',
    description: 'Kozhikode during high tide hours',
    location: 'Kochi, Kozhikode',
    region: 'Kerala',
    coordinates: { lat: 9.9312, lng: 76.2673 },
    metadata: { operationalImpact: 'Coastal road restrictions' }
  },
  {
    type: 'HIGH_WAVE_ALERT',
    severity: 'WARNING',
    title: 'Significant wave heights 3-4m along Konkan coast',
    description: 'Small craft advisory in effect for next 6 hours',
    location: 'Konkan Coast',
    region: 'Maharashtra',
    coordinates: { lat: 18.5204, lng: 73.8567 },
    metadata: { waveHeight: '3-4m', operationalImpact: 'Small craft warning' }
  },
  {
    type: 'OCEAN_STATE',
    severity: 'ADVISORY',
    title: 'Sea surface temperatures above normal in Arabian Sea',
    description: 'Enhanced monsoon activity expected',
    location: 'Arabian Sea',
    region: 'West Coast',
    coordinates: { lat: 15.0000, lng: 68.0000 },
    metadata: { temperature: '+2°C above normal', operationalImpact: 'Enhanced monitoring' }
  },
  {
    type: 'MONSOON_UPDATE',
    severity: 'ADVISORY',
    title: 'Southwest monsoon advancing rapidly',
    description: 'Rough seas expected along west coast. Fishing activity normal',
    location: 'West Coast India',
    region: 'West Coast',
    coordinates: { lat: 14.0000, lng: 74.0000 },
    metadata: { operationalImpact: 'Normal operations with caution' }
  }
];

// Random time generators
const getRandomTimeAgo = (): string => {
  const times = ['30m ago', '1h ago', '2h ago', '3h ago', '4h ago', '6h ago'];
  return times[Math.floor(Math.random() * times.length)];
};

const getRandomProcessingTime = (): number => {
  return Math.floor(Math.random() * 45000) + 15000; // 15-60 seconds
};

export const generateMockAnalysisResult = (): AnalysisResult => {
  // Randomly select 4-8 alerts
  const numAlerts = Math.floor(Math.random() * 5) + 4;
  const selectedAlerts = sampleAlerts
    .sort(() => 0.5 - Math.random())
    .slice(0, numAlerts)
    .map((alert, index) => ({
      ...alert,
      id: `alert_${Date.now()}_${index}`,
      timestamp: new Date(Date.now() - Math.random() * 6 * 60 * 60 * 1000).toISOString(),
      timeAgo: getRandomTimeAgo(),
    }));

  // Calculate overview
  const overview: AnalysisOverview = {
    totalAlerts: selectedAlerts.length,
    criticalCount: selectedAlerts.filter(a => a.severity === 'CRITICAL').length,
    warningCount: selectedAlerts.filter(a => a.severity === 'WARNING').length,
    advisoryCount: selectedAlerts.filter(a => a.severity === 'ADVISORY').length,
    totalSources: Math.floor(Math.random() * 8) + 12, // 12-20 sources
    lastUpdated: new Date().toISOString(),
    analysisStatus: 'completed'
  };

  return {
    id: `analysis_${Date.now()}`,
    overview,
    alerts: selectedAlerts,
    rawData: {
      processingTimeMs: getRandomProcessingTime(),
      mlModelsUsed: ['BERT-based classifier', 'Twitter sentiment analyzer', 'Geographic entity extractor'],
      dataSources: {
        'Twitter/X': 'healthy',
        'INCOIS': 'healthy', 
        'NDMA': 'healthy',
        'Regional News': 'partial',
        'YouTube': 'healthy'
      }
    },
    createdAt: new Date().toISOString(),
    processingTimeMs: getRandomProcessingTime(),
  };
};

// Simulate API delay
export const simulateApiDelay = (fastMode: boolean = false): Promise<void> => {
  const delay = fastMode ? 2000 + Math.random() * 3000 : 8000 + Math.random() * 12000;
  return new Promise(resolve => setTimeout(resolve, delay));
};

// Generate mock emergency action response
export const generateMockEmergencyAction = (type: 'COAST_GUARD_ALERT' | 'PUBLIC_WARNING' | 'PORT_CLOSURE' | 'EVACUATION_NOTICE', alertId: string) => {
  return {
    id: `action_${Date.now()}`,
    type,
    alertId,
    status: 'sent' as const,
    timestamp: new Date().toISOString(),
    recipient: type === 'COAST_GUARD_ALERT' 
      ? 'Indian Coast Guard Operations Center' 
      : 'Emergency Broadcast System'
  };
};