import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { 
  Zap, 
  RefreshCw, 
  Download, 
  Settings, 
  CheckCircle, 
  AlertCircle,
  Clock,
  Radio,
  Filter
} from "lucide-react";
import { AnalysisResult, AnalysisFilters } from "@/types/oceanAnalysis";
import { oceanAnalysisApi, downloadFile } from "@/services/oceanAnalysisApi";

interface AnalysisControlsProps {
  onAnalysisStart: () => void;
  onAnalysisComplete: (result: AnalysisResult) => void;
  onAnalysisError: (error: string) => void;
  isAnalyzing: boolean;
  lastResult?: AnalysisResult;
}

const AnalysisControls = ({ 
  onAnalysisStart, 
  onAnalysisComplete, 
  onAnalysisError,
  isAnalyzing,
  lastResult 
}: AnalysisControlsProps) => {
  const { toast } = useToast();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [analysisOptions, setAnalysisOptions] = useState({
    fastMode: false,
    sources: ['all'] as string[],
    region: '',
  });
  
  const [filters, setFilters] = useState<AnalysisFilters>({
    severity: [],
    region: [],
    alertType: [],
    timeRange: '24h'
  });

  const [apiStatus, setApiStatus] = useState<'unknown' | 'healthy' | 'unhealthy'>('unknown');

  const availableSources = [
    { id: 'all', label: 'All Sources', description: 'Twitter, Government, News, YouTube' },
    { id: 'twitter', label: 'Social Media', description: 'Twitter/X analysis' },
    { id: 'government', label: 'Government', description: 'INCOIS, NDMA feeds' },
    { id: 'news', label: 'News Sources', description: 'Regional news outlets' },
    { id: 'youtube', label: 'Video Content', description: 'YouTube analysis' },
  ];

  const indianRegions = [
    { value: '', label: 'All Coastal Regions' },
    { value: 'west-coast', label: 'West Coast (Mumbai, Goa, Kerala)' },
    { value: 'east-coast', label: 'East Coast (Chennai, Kolkata, Vizag)' },
    { value: 'andaman', label: 'Andaman & Nicobar' },
    { value: 'lakshadweep', label: 'Lakshadweep' },
  ];

  // Check API health
  const checkApiHealth = async () => {
    try {
      setApiStatus('unknown');
      const response = await oceanAnalysisApi.checkHealth();
      
      if (response.success) {
        setApiStatus('healthy');
        toast({
          title: "API Connection Successful",
          description: "Ocean analysis service is ready",
        });
      } else {
        setApiStatus('unhealthy');
        toast({
          title: "API Connection Failed",
          description: response.error || "Service unavailable",
          variant: "destructive",
        });
      }
    } catch (error) {
      setApiStatus('unhealthy');
      toast({
        title: "Connection Error",
        description: "Unable to reach analysis service",
        variant: "destructive",
      });
    }
  };

  // Run ocean analysis
  const runAnalysis = async () => {
    try {
      onAnalysisStart();
      
      toast({
        title: "Analysis Started",
        description: "AI is analyzing ocean hazards from multiple sources...",
      });

      const response = await oceanAnalysisApi.runAnalysis({
        fastMode: analysisOptions.fastMode,
        sources: analysisOptions.sources.includes('all') ? undefined : analysisOptions.sources,
        region: analysisOptions.region || undefined,
      });

      if (response.success && response.data) {
        onAnalysisComplete(response.data);
        
        toast({
          title: "Analysis Complete",
          description: `Found ${response.data.alerts.length} alerts from ${response.data.overview.totalSources} sources`,
        });
      } else {
        onAnalysisError(response.error || 'Analysis failed');
        
        toast({
          title: "Analysis Failed",
          description: response.error || "Unknown error occurred",
          variant: "destructive",
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Analysis failed';
      onAnalysisError(errorMessage);
      
      toast({
        title: "Analysis Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  // Export analysis results
  const exportResults = async () => {
    if (!lastResult) {
      toast({
        title: "No Data to Export",
        description: "Run an analysis first to export results",
        variant: "destructive",
      });
      return;
    }

    try {
      const blob = await oceanAnalysisApi.exportAnalysis(lastResult.id, 'json');
      const filename = `ocean-analysis-${new Date().toISOString().split('T')[0]}.json`;
      downloadFile(blob, filename);
      
      toast({
        title: "Export Successful",
        description: `Analysis exported as ${filename}`,
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Unable to export analysis results",
        variant: "destructive",
      });
    }
  };

  const handleSourceToggle = (sourceId: string, checked: boolean) => {
    if (sourceId === 'all') {
      setAnalysisOptions(prev => ({
        ...prev,
        sources: checked ? ['all'] : []
      }));
    } else {
      setAnalysisOptions(prev => {
        const newSources = checked 
          ? [...prev.sources.filter(s => s !== 'all'), sourceId]
          : prev.sources.filter(s => s !== sourceId);
        
        return {
          ...prev,
          sources: newSources.length === 0 ? ['all'] : newSources
        };
      });
    }
  };

  const getApiStatusColor = () => {
    switch (apiStatus) {
      case 'healthy': return 'bg-green-500';
      case 'unhealthy': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getApiStatusIcon = () => {
    switch (apiStatus) {
      case 'healthy': return <CheckCircle className="h-4 w-4" />;
      case 'unhealthy': return <AlertCircle className="h-4 w-4" />;
      default: return <Radio className="h-4 w-4" />;
    }
  };

  return (
    <Card className="bg-slate-800 border-slate-700">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-white mb-2">Analysis Controls</h2>
            <p className="text-sm text-slate-400">Trigger AI analysis of ocean hazards from social media and official sources</p>
          </div>
          
          <div className="flex items-center space-x-3">
            {/* API Status */}
            <div className="flex items-center space-x-2">
              <Badge className={`${getApiStatusColor()} text-white`}>
                {getApiStatusIcon()}
                <span className="ml-1 text-xs">
                  {apiStatus === 'unknown' ? 'Unknown' : apiStatus === 'healthy' ? 'Connected' : 'Offline'}
                </span>
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={checkApiHealth}
                className="text-slate-400 hover:text-white"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* API Status Alert */}
        {apiStatus === 'unhealthy' && (
          <Alert className="mb-4 border-yellow-600 bg-yellow-900/20">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-yellow-200">
              Ocean analysis API is currently unavailable. Results will be simulated for demo purposes.
            </AlertDescription>
          </Alert>
        )}

        {/* Quick Actions */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Button 
              size="lg"
              className="bg-blue-600 hover:bg-blue-700"
              disabled={isAnalyzing}
              onClick={runAnalysis}
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Zap className="h-5 w-5 mr-2" />
                  Run Analysis
                </>
              )}
            </Button>
            
            <div className="flex items-center">
              <Checkbox
                id="fast-mode"
                checked={analysisOptions.fastMode}
                onCheckedChange={(checked) => 
                  setAnalysisOptions(prev => ({ ...prev, fastMode: !!checked }))
                }
              />
              <label htmlFor="fast-mode" className="ml-2 text-sm text-slate-300">
                Fast Mode (10s)
              </label>
            </div>
          </div>

          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              <Settings className="h-4 w-4 mr-2" />
              {showAdvanced ? 'Hide' : 'Show'} Options
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={exportResults}
              disabled={!lastResult}
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Advanced Options */}
        {showAdvanced && (
          <div className="space-y-6 pt-6 border-t border-slate-700">
            {/* Data Sources */}
            <div>
              <label className="text-sm font-medium text-white mb-3 block">Data Sources</label>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {availableSources.map((source) => (
                  <div key={source.id} className="flex items-start space-x-3 p-3 bg-slate-700 rounded-lg">
                    <Checkbox
                      id={`source-${source.id}`}
                      checked={analysisOptions.sources.includes(source.id)}
                      onCheckedChange={(checked) => handleSourceToggle(source.id, !!checked)}
                    />
                    <div className="flex-1">
                      <label 
                        htmlFor={`source-${source.id}`} 
                        className="text-sm font-medium text-white cursor-pointer"
                      >
                        {source.label}
                      </label>
                      <p className="text-xs text-slate-400">{source.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Region Selection */}
            <div>
              <label className="text-sm font-medium text-white mb-3 block">Geographic Focus</label>
              <Select 
                value={analysisOptions.region} 
                onValueChange={(value) => setAnalysisOptions(prev => ({ ...prev, region: value }))}
              >
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Select region to focus analysis" />
                </SelectTrigger>
                <SelectContent>
                  {indianRegions.map((region) => (
                    <SelectItem key={region.value} value={region.value}>
                      {region.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Processing Stats */}
            {lastResult && (
              <div className="flex items-center justify-between p-4 bg-slate-700 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4 text-blue-400" />
                    <span className="text-sm text-slate-300">
                      Last analysis: {lastResult.processingTimeMs ? `${Math.round(lastResult.processingTimeMs / 1000)}s` : 'N/A'}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Radio className="h-4 w-4 text-green-400" />
                    <span className="text-sm text-slate-300">
                      {lastResult.alerts.length} alerts found
                    </span>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs text-slate-300">
                  {new Date(lastResult.createdAt).toLocaleTimeString()}
                </Badge>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};

export default AnalysisControls;