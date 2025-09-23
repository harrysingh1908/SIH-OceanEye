import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Waves, 
  Activity,
  AlertTriangle,
  Clock,
  MapPin,
  RefreshCw,
  Download,
  Radio,
  Shield,
  Zap
} from "lucide-react";
import { AnalysisResult, AnalysisOverview } from "@/types/oceanAnalysis";
import AnalysisControls from "@/components/ocean-analysis/AnalysisControls";
import { oceanAnalysisApi } from "@/services/oceanAnalysisApi";

const OceanAnalysis = () => {
  const { toast } = useToast();
  const [analysisData, setAnalysisData] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<string>("");

  // Mock initial overview for layout purposes
  const mockOverview: AnalysisOverview = {
    totalAlerts: 0,
    criticalCount: 0,
    warningCount: 0,
    advisoryCount: 0,
    totalSources: 0,
    lastUpdated: "",
    analysisStatus: 'idle'
  };

  const [overview, setOverview] = useState<AnalysisOverview>(mockOverview);

  useEffect(() => {
    // Set initial last update time
    setLastUpdate(new Date().toLocaleTimeString('en-US', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }));
  }, []);

  // Analysis event handlers
  const handleAnalysisStart = () => {
    setIsAnalyzing(true);
    setOverview(prev => ({ ...prev, analysisStatus: 'running' }));
  };

  const handleAnalysisComplete = (result: AnalysisResult) => {
    setIsAnalyzing(false);
    setAnalysisData(result);
    setOverview(result.overview);
    setLastUpdate(new Date().toLocaleTimeString('en-US', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }));
  };

  const handleAnalysisError = (error: string) => {
    setIsAnalyzing(false);
    setOverview(prev => ({ ...prev, analysisStatus: 'error' }));
    console.error('Analysis error:', error);
  };

  // Emergency action handlers
  const handleCoastGuardAlert = async () => {
    if (!analysisData || overview.criticalCount === 0) return;
    
    try {
      const criticalAlert = analysisData.alerts.find(a => a.severity === 'CRITICAL');
      if (!criticalAlert) return;

      const response = await oceanAnalysisApi.sendCoastGuardAlert(criticalAlert.id);
      
      if (response.success) {
        toast({
          title: "Coast Guard Alerted",
          description: `Alert sent for ${criticalAlert.title}`,
        });
      }
    } catch (error) {
      toast({
        title: "Alert Failed",
        description: "Unable to send Coast Guard alert",
        variant: "destructive",
      });
    }
  };

  const handleBroadcastWarning = async () => {
    if (!analysisData || (overview.criticalCount + overview.warningCount) === 0) return;
    
    try {
      const urgentAlert = analysisData.alerts.find(a => 
        a.severity === 'CRITICAL' || a.severity === 'WARNING'
      );
      if (!urgentAlert) return;

      const response = await oceanAnalysisApi.broadcastPublicWarning(urgentAlert.id);
      
      if (response.success) {
        toast({
          title: "Public Warning Broadcasted",
          description: `Warning issued for ${urgentAlert.title}`,
        });
      }
    } catch (error) {
      toast({
        title: "Broadcast Failed",
        description: "Unable to broadcast public warning",
        variant: "destructive",
      });
    }
  };

  const handleGenerateReport = async () => {
    if (!analysisData) return;
    
    try {
      const blob = await oceanAnalysisApi.exportAnalysis(analysisData.id, 'json');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ocean-analysis-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Report Generated",
        description: "Analysis report downloaded successfully",
      });
    } catch (error) {
      toast({
        title: "Export Failed", 
        description: "Unable to generate report",
        variant: "destructive",
      });
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical':
      case 'high': 
        return 'bg-red-500';
      case 'warning':
      case 'medium':
      case 'moderate':
        return 'bg-orange-500';
      case 'advisory':
      case 'low':
        return 'bg-yellow-500';
      default: 
        return 'bg-gray-500';
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'running': return 'bg-blue-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700">
        <div className="px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <Waves className="h-8 w-8 text-blue-400" />
                <div>
                  <h1 className="text-2xl font-bold text-white">Ocean AI Analysis</h1>
                  <p className="text-sm text-slate-400">Real-time hazard detection using AI-powered social media analysis</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-slate-400">Last Updated</p>
                <p className="text-lg font-mono text-white">{lastUpdate}</p>
              </div>
              <Badge 
                className={`${getStatusBadgeColor(overview.analysisStatus)} text-white`}
              >
                <Activity className="h-3 w-3 mr-1" />
                {overview.analysisStatus.toUpperCase()}
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="p-8 space-y-8">
        {/* Analysis Controls Section */}
        <AnalysisControls
          onAnalysisStart={handleAnalysisStart}
          onAnalysisComplete={handleAnalysisComplete}
          onAnalysisError={handleAnalysisError}
          isAnalyzing={isAnalyzing}
          lastResult={analysisData}
        />

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-slate-800 border-slate-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Critical Alerts</p>
                <p className="text-3xl font-bold text-red-400">{overview.criticalCount}</p>
                <p className="text-xs text-slate-500 mt-1">Immediate action required</p>
              </div>
              <AlertTriangle className="h-10 w-10 text-red-400" />
            </div>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Warnings</p>
                <p className="text-3xl font-bold text-orange-400">{overview.warningCount}</p>
                <p className="text-xs text-slate-500 mt-1">Monitor closely</p>
              </div>
              <Shield className="h-10 w-10 text-orange-400" />
            </div>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Advisories</p>
                <p className="text-3xl font-bold text-yellow-400">{overview.advisoryCount}</p>
                <p className="text-xs text-slate-500 mt-1">General awareness</p>
              </div>
              <Clock className="h-10 w-10 text-yellow-400" />
            </div>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Data Sources</p>
                <p className="text-3xl font-bold text-blue-400">{overview.totalSources}</p>
                <p className="text-xs text-slate-500 mt-1">Active monitoring</p>
              </div>
              <Radio className="h-10 w-10 text-blue-400" />
            </div>
          </Card>
        </div>

        {/* Analysis Details Section */}
        {analysisData && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="bg-slate-800 border-slate-700 p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center">
                <Activity className="h-5 w-5 mr-2 text-blue-400" />
                Processing Metrics
              </h4>
              <div className="space-y-3">
                {analysisData.processingTimeMs && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Processing Time</span>
                    <span className="text-white font-mono">{(analysisData.processingTimeMs / 1000).toFixed(1)}s</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Analysis ID</span>
                  <span className="text-white font-mono text-sm">{analysisData.id.split('-')[1]}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Created</span>
                  <span className="text-white text-sm">{new Date(analysisData.createdAt).toLocaleTimeString()}</span>
                </div>
              </div>
            </Card>

            <Card className="bg-slate-800 border-slate-700 p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center">
                <Radio className="h-5 w-5 mr-2 text-green-400" />
                Data Sources
              </h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Total Sources</span>
                  <span className="text-white font-bold">{overview.totalSources}</span>
                </div>
                {analysisData.rawData && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Relevant Reports</span>
                      <span className="text-white">{analysisData.rawData.relevant_reports || 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">API Version</span>
                      <span className="text-white">{analysisData.rawData.version || '2.0.0'}</span>
                    </div>
                  </>
                )}
                <div className="text-xs text-slate-500 mt-2">
                  INCOIS, IMD, and 3 international sources
                </div>
              </div>
            </Card>

            <Card className="bg-slate-800 border-slate-700 p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center">
                <Zap className="h-5 w-5 mr-2 text-yellow-400" />
                System Status
              </h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Analysis Status</span>
                  <Badge className={`${getStatusBadgeColor(overview.analysisStatus)} text-white`}>
                    {overview.analysisStatus.toUpperCase()}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Total Alerts</span>
                  <span className="text-white font-bold">{overview.totalAlerts}</span>
                </div>
                {analysisData.rawData?.status && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Backend Status</span>
                    <Badge className="bg-green-500 text-white">
                      {analysisData.rawData.status.toUpperCase()}
                    </Badge>
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Alerts Feed */}
          <Card className="bg-slate-800 border-slate-700">
            <div className="p-6 border-b border-slate-700">
              <h3 className="font-semibold text-white flex items-center">
                <AlertTriangle className="h-5 w-5 mr-2 text-red-400" />
                Real-time Alerts Feed
                {analysisData && (
                  <Badge className="ml-2 bg-blue-500 text-white">
                    {analysisData.alerts.length} alerts
                  </Badge>
                )}
              </h3>
            </div>
            <div className="p-6">
              {!analysisData || analysisData.alerts.length === 0 ? (
                <div className="text-center py-12">
                  <Waves className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400 mb-2">No analysis data available</p>
                  <p className="text-sm text-slate-500">Click "Run Analysis" to get real-time ocean hazard alerts</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {analysisData.alerts.map((alert) => (
                    <div key={alert.id} className="border border-slate-700 rounded-lg p-4 bg-slate-900">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className={`w-3 h-3 rounded-full ${getSeverityColor(alert.severity)}`}></div>
                          <div>
                            <h4 className="font-semibold text-white">{alert.title}</h4>
                            <div className="flex items-center space-x-4 text-sm text-slate-400 mt-1">
                              <span className="flex items-center">
                                <MapPin className="h-3 w-3 mr-1" />
                                {alert.location}
                              </span>
                              <span className="flex items-center">
                                <Clock className="h-3 w-3 mr-1" />
                                {new Date(alert.timestamp).toLocaleTimeString()}
                              </span>
                            </div>
                          </div>
                        </div>
                        <Badge className={`${getSeverityColor(alert.severity)} text-white`}>
                          {alert.severity}
                        </Badge>
                      </div>
                      <p className="text-slate-300 text-sm mb-3">{alert.description}</p>
                      {alert.metadata?.operationalImpact && (
                        <div className="bg-slate-800 rounded p-3 mt-3">
                          <p className="text-xs text-slate-400 mb-1">Operational Impact</p>
                          <p className="text-sm text-slate-300">{alert.metadata.operationalImpact}</p>
                        </div>
                      )}
                      {alert.coordinates && (
                        <div className="text-xs text-slate-500 mt-2">
                          Coordinates: {alert.coordinates.lat.toFixed(4)}, {alert.coordinates.lng.toFixed(4)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* Threat Map - Placeholder for now */}
          <Card className="bg-slate-800 border-slate-700">
            <div className="p-6 border-b border-slate-700">
              <h3 className="font-semibold text-white flex items-center">
                <MapPin className="h-5 w-5 mr-2 text-green-400" />
                Threat Distribution Map
              </h3>
            </div>
            <div className="p-6">
              <div className="relative h-96 bg-slate-900 rounded-lg overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-400 mb-2">Interactive Threat Map</p>
                    <p className="text-sm text-slate-500">Will display threat locations after analysis</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Emergency Actions Panel */}
        <Card className="bg-slate-800 border-slate-700">
          <div className="p-6 border-b border-slate-700">
            <h3 className="font-semibold text-white">Emergency Response Actions</h3>
            <p className="text-sm text-slate-400 mt-1">Quick actions for critical threat response</p>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button 
              variant="outline" 
              className="border-red-600 text-red-400 hover:bg-red-600 hover:text-white"
              disabled={!analysisData || overview.criticalCount === 0}
              onClick={handleCoastGuardAlert}
            >
              <Radio className="h-4 w-4 mr-2" />
              Alert Coast Guard
            </Button>
            <Button 
              variant="outline" 
              className="border-orange-600 text-orange-400 hover:bg-orange-600 hover:text-white"
              disabled={!analysisData || (overview.criticalCount + overview.warningCount) === 0}
              onClick={handleBroadcastWarning}
            >
              <Zap className="h-4 w-4 mr-2" />
              Broadcast Warning
            </Button>
            <Button 
              variant="outline" 
              className="border-blue-600 text-blue-400 hover:bg-blue-600 hover:text-white"
              disabled={!analysisData}
              onClick={handleGenerateReport}
            >
              <Download className="h-4 w-4 mr-2" />
              Generate Report
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default OceanAnalysis;