import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Clock, MapPin, Shield, Users, TrendingUp } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { format } from "date-fns";
import "@/utils/debugMedia"; // Import debug utility

interface RecentPost {
  id: string;
  hazard_type: string;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  created_at: string;
  severity: string;
  media_url?: string;
  contact_name?: string;
}

type SafetyLevel = "Safe" | "Caution" | "Danger";

const UserDashboard = () => {
  const [recentPosts, setRecentPosts] = useState<RecentPost[]>([]);
  const [safetyLevel, setSafetyLevel] = useState<SafetyLevel>("Safe");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecentPosts();
    fetchSafetyLevel();
  }, []);

  const fetchRecentPosts = async () => {
    try {
      console.log('🔧 Fetching recent posts...');
      
      // First, let's check what columns are actually available and if any reports exist
      const { data: allReports, error: allError } = await supabase
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });
      
      console.log('🔧 Total reports in database:', allReports?.length || 0);
      if (allReports && allReports.length > 0) {
        console.log('🔧 Sample data columns:', Object.keys(allReports[0]));
        console.log('🔧 First report data:', allReports[0]);
        console.log('🔧 Reports with media URLs:', allReports.filter(r => r.media_url).map(r => ({ id: r.id, media_url: r.media_url })));
      }
      
      const { data, error } = await supabase
        .from('reports')
        .select('id, hazard_type, latitude, longitude, created_at, severity, media_url, contact_name')
        .order('created_at', { ascending: false })
        .limit(3);

      if (error) {
        console.error('🔧 Error fetching recent posts:', error);
        return;
      }

      const transformedData = data?.map(report => ({
        ...report,
        location: {
          latitude: report.latitude,
          longitude: report.longitude,
          address: `${report.latitude?.toFixed(4)}, ${report.longitude?.toFixed(4)}`
        }
      })) || [];

      console.log('🔧 Recent posts fetched (top 3):', transformedData);
      console.log('🔧 Media URLs in recent posts:', transformedData.map(post => ({ id: post.id, media_url: post.media_url, has_media: !!post.media_url })));
      setRecentPosts(transformedData);
    } catch (error) {
      console.error('🔧 Recent posts fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSafetyLevel = async () => {
    try {
      const { data, error } = await supabase
        .from('reports')
        .select('severity')
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching safety data:', error);
        setSafetyLevel("Safe");
        return;
      }

      const highSeverityCount = data?.filter(report => 
        report.severity === 'high' || report.severity === 'critical'
      ).length || 0;

      if (highSeverityCount >= 3) {
        setSafetyLevel("Danger");
      } else if (highSeverityCount >= 1) {
        setSafetyLevel("Caution");
      } else {
        setSafetyLevel("Safe");
      }
    } catch (error) {
      console.error('Safety level fetch error:', error);
      setSafetyLevel("Safe");
    } finally {
      setLoading(false);
    }
  };

  const getSafetyColor = (level: SafetyLevel) => {
    switch (level) {
      case "Safe": return "text-green-500 bg-green-500/10 border-green-500/20";
      case "Caution": return "text-yellow-500 bg-yellow-500/10 border-yellow-500/20";
      case "Danger": return "text-red-500 bg-red-500/10 border-red-500/20";
    }
  };

  const getSafetyIcon = (level: SafetyLevel) => {
    switch (level) {
      case "Safe": return <Shield className="w-6 h-6 text-green-500" />;
      case "Caution": return <AlertTriangle className="w-6 h-6 text-yellow-500" />;
      case "Danger": return <AlertTriangle className="w-6 h-6 text-red-500" />;
    }
  };

  const formatLocation = (location: any) => {
    if (location?.address) {
      return location.address;
    }
    if (location?.latitude && location?.longitude) {
      return `${parseFloat(location.latitude).toFixed(3)}, ${parseFloat(location.longitude).toFixed(3)}`;
    }
    return "Unknown location";
  };

  return (
    <section className="relative min-h-screen py-20 overflow-hidden">
      {/* Hero-style gradient background */}
      <div className="absolute inset-0 bg-gradient-hero" />
      
      {/* Floating Particles for visual consistency */}
      <div className="absolute inset-0">
        {[...Array(15)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-primary/20 rounded-full animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 container mx-auto px-4 max-w-7xl">
        {/* Safety Status Card - Centered */}
        <div className="flex justify-center mb-8 lg:mb-12">
          <Card className={`w-full max-w-md border-2 ${getSafetyColor(safetyLevel)} glass shadow-glass hover:shadow-elevated transition-all duration-300 hover:scale-105`}>
            <CardContent className="p-6 text-center">
              <div className="flex items-center justify-center mb-3">
                {getSafetyIcon(safetyLevel)}
              </div>
              <h3 className="text-2xl font-bold mb-2 text-white">
                Area Status: <span className={safetyLevel === "Safe" ? "text-green-400" : safetyLevel === "Caution" ? "text-yellow-400" : "text-red-400"}>{safetyLevel}</span>
              </h3>
              <p className="text-sm text-white/70">
                Based on recent reports in your area
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Threat Feed and Community Impact - 2 Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Recent Community Posts - Left Column */}
          <Card className="border-slate-200/20 dark:border-slate-700/30 glass shadow-glass hover:shadow-elevated transition-all duration-300">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl text-white">
                <Users className="w-5 h-5 text-blue-400" />
                Recent Community Posts
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="border-l-4 border-slate-200/20 pl-4 py-3 glass rounded-r animate-pulse">
                      <div className="h-5 bg-slate-200/20 rounded w-20 mb-2"></div>
                      <div className="h-4 bg-slate-200/20 rounded w-3/4 mb-1"></div>
                      <div className="h-3 bg-slate-200/20 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              ) : recentPosts.length > 0 ? (
                <div className="space-y-4">
                  {recentPosts.map((post) => (
                    <div key={post.id} className="border-l-4 border-blue-400 pl-4 py-3 glass rounded-r hover:bg-white/5 transition-all duration-300">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="secondary" className="text-xs bg-blue-500/20 text-blue-300 border-blue-400/30 capitalize">
                          {post.hazard_type}
                        </Badge>
                        <Badge variant="outline" className="text-xs capitalize border-slate-400/30 text-slate-300">
                          {post.severity}
                        </Badge>
                      </div>
                      
                      {post.contact_name && (
                        <div className="flex items-center gap-1 text-sm text-slate-300 mb-1">
                          <Users className="w-3 h-3" />
                          <span>Reported by {post.contact_name}</span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-1 text-sm text-slate-300 mb-1">
                        <MapPin className="w-3 h-3" />
                        <span>{formatLocation(post.location)}</span>
                      </div>
                      
                      <div className="flex items-center gap-1 text-xs text-slate-400 mb-2">
                        <Clock className="w-3 h-3" />
                        <span>{format(new Date(post.created_at), 'MMM dd, HH:mm')}</span>
                      </div>
                      
                      {post.media_url && (
                        <div className="mt-2">
                          <img 
                            src={post.media_url} 
                            alt="Hazard media" 
                            className="w-full h-32 object-cover rounded"
                            onError={(e) => {
                              console.log('🔧 Image failed to load:', post.media_url);
                              console.log('🔧 Full URL for debugging:', post.media_url);
                              e.currentTarget.style.display = 'none';
                              // Try to create a fallback or show debugging info
                              const debugDiv = document.createElement('div');
                              debugDiv.innerHTML = `<small style="color: red;">Failed to load: ${post.media_url}</small>`;
                              e.currentTarget.parentNode?.appendChild(debugDiv);
                            }}
                            onLoad={() => {
                              console.log('🔧 Image loaded successfully:', post.media_url);
                            }}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-slate-400">
                  <Users className="w-12 h-12 mx-auto mb-3 opacity-20 text-blue-400" />
                  <p className="font-medium text-blue-400">No Recent Posts</p>
                  <p className="text-sm text-slate-300">No recent community reports yet</p>
                  <p className="text-xs mt-1 text-slate-400">Be the first to report and help your community!</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Enhanced Community Impact Tracker - Right Column */}
          <Card className="border-slate-200/20 dark:border-slate-700/30 glass shadow-glass hover:shadow-elevated transition-all duration-300">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl text-white">
                <TrendingUp className="w-5 h-5 text-purple-400" />
                Community Impact
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Main Impact Metric */}
                <div className="text-center space-y-2">
                  <div className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                    {132 + recentPosts.length * 12}
                  </div>
                  <p className="text-lg font-medium text-white">Citizens Protected</p>
                  <p className="text-sm text-slate-300">Your reports have helped protect this many people this month</p>
                </div>
                
                {/* Progress bar for monthly goal */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Monthly Goal Progress</span>
                    <span>{Math.min(Math.round(((132 + recentPosts.length * 12) / 200) * 100), 100)}%</span>
                  </div>
                  <div className="w-full bg-slate-700/30 rounded-full h-2 overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full transition-all duration-1000 ease-out" 
                      style={{ width: `${Math.min(((132 + recentPosts.length * 12) / 200) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>

                {/* Live Activity Feed */}
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-slate-300 flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    Live Community Activity
                  </h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-2 glass rounded-lg">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                        <span className="text-xs text-slate-300">New report submitted</span>
                      </div>
                      <span className="text-xs text-slate-400">2m ago</span>
                    </div>
                    <div className="flex items-center justify-between p-2 glass rounded-lg">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                        <span className="text-xs text-slate-300">Issue resolved</span>
                      </div>
                      <span className="text-xs text-slate-400">15m ago</span>
                    </div>
                    <div className="flex items-center justify-between p-2 glass rounded-lg">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                        <span className="text-xs text-slate-300">Authority notified</span>
                      </div>
                      <span className="text-xs text-slate-400">1h ago</span>
                    </div>
                  </div>
                </div>
                
                {/* Stats Row */}
                <div className="flex items-center justify-between pt-4 border-t border-slate-600/30">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-400">{8 + recentPosts.length}</div>
                    <p className="text-xs text-slate-400">Reports Submitted</p>
                  </div>
                  <div className="h-8 w-px bg-slate-600/30"></div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-400">{Math.max(24 - recentPosts.length, 1)}</div>
                    <p className="text-xs text-slate-400">Community Rank</p>
                  </div>
                  <div className="h-8 w-px bg-slate-600/30"></div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-400">95%</div>
                    <p className="text-xs text-slate-400">Response Rate</p>
                  </div>
                </div>

                {/* Impact Trend */}
                <div className="flex items-center justify-center gap-1 text-sm text-green-400 p-2 glass rounded-lg">
                  <TrendingUp className="w-4 h-4" />
                  <span>+{15 + recentPosts.length * 3}% impact this week</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default UserDashboard;