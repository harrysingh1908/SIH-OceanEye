import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import LiveMap from "@/components/LiveMap";
import { SimpleSMSService, type SMSResult } from "@/services/smsService";
import { 
  MapPin, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  Eye,
  Megaphone,
  Home,
  Phone,
  LogOut,
  Waves,
  Activity,
  TrendingUp,
  Users,
  Shield,
  Zap,
  Bell,
  BarChart3,
  MessageSquare,
  Send
} from "lucide-react";
import { signOut } from "@/lib/auth";

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // SMS Service
  const [smsService] = useState(() => new SimpleSMSService());
  const [smsLoading, setSmsLoading] = useState(false);
  const [smsResult, setSmsResult] = useState<SMSResult | null>(null);
  
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('en-US', { 
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }));

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('en-US', { 
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleHomeClick = () => {
    navigate('/');
  };

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const handleEmergencyBroadcast = async () => {
    setSmsLoading(true);
    setSmsResult(null);
    
    try {
      console.log('🚨 Initiating emergency SMS broadcast...');
      const result = await smsService.sendEmergencyAlert();
      setSmsResult(result);
      
      // Show toast notification
      toast({
        title: result.success ? "📱 SMS Alert Sent!" : "❌ SMS Failed",
        description: result.message,
        variant: result.success ? "default" : "destructive"
      });
      
      if (result.success) {
        console.log(`✅ SMS broadcast completed: ${result.sentCount} messages sent`);
      }
      
    } catch (error) {
      console.error('💥 SMS broadcast error:', error);
      const errorResult = {
        success: false,
        message: "Failed to send SMS alerts - check configuration",
        sentCount: 0
      };
      setSmsResult(errorResult);
      
      toast({
        title: "❌ SMS System Error",
        description: "Check Twilio configuration and try again",
        variant: "destructive"
      });
    } finally {
      setSmsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Enhanced Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-8 py-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-500 p-2.5 rounded-xl shadow-md">
                <Waves className="h-7 w-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Ocean Hazard Monitoring</h1>
                <p className="text-sm text-slate-400">Emergency Response Dashboard</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-6">
            <div className="text-right">
              <div className="flex items-center space-x-2 text-slate-300">
                <Clock className="h-4 w-4" />
                <span className="font-mono text-lg">{currentTime}</span>
              </div>
              <p className="text-xs text-slate-400">{currentDate}</p>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button 
                variant="outline" 
                size="sm" 
                className="border-slate-600 text-slate-300 hover:bg-slate-700"
                onClick={handleHomeClick}
              >
                <Home className="h-4 w-4 mr-2" />
                Home
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="border-blue-600 text-blue-300 hover:bg-blue-700"
                onClick={() => navigate('/admin/ocean-analysis')}
              >
                <Waves className="h-4 w-4 mr-2" />
                Ocean AI
              </Button>
              <Button variant="destructive" size="sm" className="bg-red-600 hover:bg-red-700">
                <Phone className="h-4 w-4 mr-2" />
                Emergency
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-slate-300 hover:bg-slate-700"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard Content */}
      <div className="p-8 space-y-8">
        {/* Demo Notice */}
        <div className="bg-blue-900/50 border border-blue-500/30 rounded-lg p-4 mb-6">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
            <p className="text-sm text-blue-300 font-medium">
              Demo Dashboard - Real-time data integration with Ocean AI Analysis system
            </p>
          </div>
        </div>

        {/* Key Metrics Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-slate-800 border-slate-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Active Hazards</p>
                <p className="text-3xl font-bold text-red-400">7</p>
                <p className="text-xs text-red-300 mt-1">+2 in last hour</p>
              </div>
              <AlertTriangle className="h-10 w-10 text-red-400" />
            </div>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Reports Today</p>
                <p className="text-3xl font-bold text-blue-400">24</p>
                <p className="text-xs text-green-300 mt-1">+18% from yesterday</p>
              </div>
              <BarChart3 className="h-10 w-10 text-blue-400" />
            </div>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Response Teams</p>
                <p className="text-3xl font-bold text-green-400">12</p>
                <p className="text-xs text-slate-400 mt-1">9 active, 3 standby</p>
              </div>
              <Shield className="h-10 w-10 text-green-400" />
            </div>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">System Status</p>
                <p className="text-3xl font-bold text-green-400">100%</p>
                <p className="text-xs text-green-300 mt-1">All systems operational</p>
              </div>
              <Zap className="h-10 w-10 text-green-400" />
            </div>
          </Card>
        </div>

        {/* Map and Alerts Section */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Live Map */}
          <div className="xl:col-span-2">
            <LiveMap />
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Critical Alert */}
            <Card className="bg-gradient-to-br from-red-500/20 to-red-600/20 border-red-500/40 shadow-lg">
              <div className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="bg-red-500 p-2 rounded-lg">
                    <AlertTriangle className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-red-300 text-lg">Critical Alert</h3>
                    <p className="text-red-200 mt-1">Rip Current detected near Mumbai Beach</p>
                    <p className="text-xs text-red-300 mt-2">Reported 8 minutes ago • 3 emergency responders dispatched</p>
                    <div className="flex space-x-2 mt-4">
                      <Button size="sm" variant="outline" className="border-blue-400 text-blue-300 hover:bg-blue-400/20 transition-colors">
                        <Eye className="h-3 w-3 mr-1" />
                        Notify Coast Guard
                      </Button>
                      <Button size="sm" variant="outline" className="border-green-400 text-green-300 hover:bg-green-400/20 transition-colors">
                        <Megaphone className="h-3 w-3 mr-1" />
                        Public Alert
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Emergency SMS Broadcast */}
            <Card className="bg-gradient-to-br from-orange-500/20 to-orange-600/20 border-orange-500/40 shadow-lg">
              <div className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="bg-orange-500 p-2 rounded-lg">
                    <MessageSquare className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-orange-300 text-lg">Emergency SMS Broadcast</h3>
                    <p className="text-orange-200 mt-1">Send immediate alert to all registered users</p>
                    
                    {/* Message Preview */}
                    <div className="mt-3 p-3 bg-orange-900/30 border border-orange-500/30 rounded-lg">
                      <p className="text-xs text-orange-200 font-medium">Alert Preview:</p>
                      <p className="text-xs text-orange-100 mt-1">
                        "🌊 OCEAN EYE ALERT - HIGH SEVERITY TSUNAMI WARNING detected. Move to higher ground immediately!"
                      </p>
                    </div>
                    
                    {/* SMS Results */}
                    {smsResult && (
                      <div className={`mt-3 p-3 rounded-lg border ${
                        smsResult.success 
                          ? 'bg-green-900/30 border-green-500/30 text-green-200'
                          : 'bg-red-900/30 border-red-500/30 text-red-200'
                      }`}>
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium">{smsResult.message}</p>
                          {smsResult.success && (
                            <Badge variant="secondary" className="bg-green-500/20 text-green-300 border-green-500/30">
                              {smsResult.sentCount} sent
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                    
                    {/* Action Button */}
                    <div className="mt-4">
                      <Button 
                        onClick={handleEmergencyBroadcast}
                        disabled={smsLoading}
                        className={`w-full ${
                          smsLoading 
                            ? 'bg-orange-600/50 hover:bg-orange-600/50' 
                            : 'bg-orange-600 hover:bg-orange-700'
                        } text-white transition-all duration-200`}
                        size="sm"
                      >
                        {smsLoading ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Sending SMS...
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4 mr-2" />
                            🚨 Send Emergency Alert
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Quick Stats */}
            <Card className="bg-slate-800 border-slate-700">
              <div className="p-6">
                <h3 className="font-semibold text-white mb-4 flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 text-blue-400" />
                  Today's Overview
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-400">Response Time (Avg)</span>
                    <span className="text-sm font-medium text-green-400">4.2 min</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-400">Resolved Incidents</span>
                    <span className="text-sm font-medium text-blue-400">34</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-400">Active Responders</span>
                    <span className="text-sm font-medium text-yellow-400">28</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-400">Coverage Areas</span>
                    <span className="text-sm font-medium text-purple-400">12</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Incident Timeline */}
          <Card className="bg-slate-800 border-slate-700">
            <div className="p-6 border-b border-slate-700">
              <h3 className="font-semibold text-white flex items-center">
                <Clock className="h-5 w-5 mr-2 text-blue-400" />
                Recent Incidents
              </h3>
            </div>
            <div className="p-6 space-y-4 max-h-80 overflow-y-auto">
              {[
                { time: "14:32", location: "Mumbai Coast", type: "Rip Current", status: "active", severity: "critical" },
                { time: "13:45", location: "Goa Beach", type: "High Waves", status: "monitoring", severity: "warning" },
                { time: "12:18", location: "Kochi Port", type: "Oil Spill", status: "contained", severity: "critical" },
                { time: "11:02", location: "Chennai Marina", type: "Marine Debris", status: "cleared", severity: "advisory" },
                { time: "09:33", location: "Kolkata Dock", type: "Storm Warning", status: "resolved", severity: "warning" },
                { time: "08:15", location: "Visakhapatnam", type: "Jellyfish Bloom", status: "monitoring", severity: "advisory" }
              ].map((incident, index) => (
                <div key={index} className="flex items-start space-x-4 p-3 rounded-lg hover:bg-slate-700/50 transition-colors">
                  <div className={`w-3 h-3 rounded-full mt-2 ${
                    incident.severity === 'critical' ? 'bg-red-500' :
                    incident.severity === 'warning' ? 'bg-orange-500' : 'bg-yellow-500'
                  }`}></div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">{incident.type}</span>
                      <span className="text-xs text-slate-400">{incident.time}</span>
                    </div>
                    <p className="text-sm text-slate-400">{incident.location}</p>
                    <Badge 
                      variant="outline" 
                      className={`mt-1 text-xs ${
                        incident.status === 'active' ? 'border-red-400 text-red-400' :
                        incident.status === 'monitoring' ? 'border-yellow-400 text-yellow-400' :
                        incident.status === 'contained' ? 'border-orange-400 text-orange-400' :
                        'border-green-400 text-green-400'
                      }`}
                    >
                      {incident.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* System Health */}
          <Card className="bg-slate-800 border-slate-700">
            <div className="p-6 border-b border-slate-700">
              <h3 className="font-semibold text-white flex items-center">
                <Activity className="h-5 w-5 mr-2 text-green-400" />
                System Health
              </h3>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-300">API Response Time</span>
                  <span className="text-sm font-medium text-green-400">Fast</span>
                </div>
                <Progress value={92} className="h-2" />
                <p className="text-xs text-slate-400 mt-1">Average: 120ms</p>
              </div>
              
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-300">Database Connection</span>
                  <span className="text-sm font-medium text-green-400">Stable</span>
                </div>
                <Progress value={98} className="h-2" />
                <p className="text-xs text-slate-400 mt-1">Uptime: 99.9%</p>
              </div>
              
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-300">Emergency Networks</span>
                  <span className="text-sm font-medium text-yellow-400">Partial</span>
                </div>
                <Progress value={75} className="h-2" />
                <p className="text-xs text-slate-400 mt-1">2 of 8 networks under maintenance</p>
              </div>
              
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-300">Satellite Coverage</span>
                  <span className="text-sm font-medium text-green-400">Optimal</span>
                </div>
                <Progress value={96} className="h-2" />
                <p className="text-xs text-slate-400 mt-1">All regions covered</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
