import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertTriangle, MapPin, Clock, User, Phone, ExternalLink } from "lucide-react";
import { useReports } from "@/hooks/useReports";
import type { ReportWithValidation } from "@/types/supabase";
import { loadGoogleMaps } from "@/utils/loadGoogleMaps";

// Google Maps types
declare global {
  interface Window {
    google: {
      maps: {
        Map: new (element: HTMLElement, options: any) => any;
        Marker: new (options: any) => any;
        InfoWindow: new (options: any) => any;
        LatLng: new (lat: number, lng: number) => any;
        LatLngBounds: new () => any;
        MapTypeControlStyle: { DROPDOWN_MENU: string };
        SymbolPath: { CIRCLE: string };
      };
    };
  }
}

interface LiveMapProps {
  className?: string;
}

export default function LiveMap({ className }: LiveMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const userLocationMarkerRef = useRef<any>(null);
  
  // Component state
  const [selectedReport, setSelectedReport] = useState<ReportWithValidation | null>(null);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [mapLoading, setMapLoading] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [mapInitialized, setMapInitialized] = useState(false);
  
  // Fetch reports data
  const { reports, loading, error } = useReports({ 
    status: ["validated", "resolved", "pending"],
    withValidations: true 
  });

  // Get user's current location
  const getCurrentLocation = () => {
    setIsGettingLocation(true);
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const newLocation = { lat: latitude, lng: longitude };
          
          setUserLocation(newLocation);
          setIsGettingLocation(false);
          
          // Zoom to user location on map
          if (googleMapRef.current) {
            googleMapRef.current.setCenter(newLocation);
            googleMapRef.current.setZoom(12);
            
            // Add or update user location marker
            if (userLocationMarkerRef.current) {
              userLocationMarkerRef.current.setPosition(newLocation);
            } else {
              userLocationMarkerRef.current = new window.google.maps.Marker({
                position: newLocation,
                map: googleMapRef.current,
                title: 'Your Location',
                icon: {
                  path: window.google.maps.SymbolPath.CIRCLE,
                  fillColor: '#4285f4',
                  fillOpacity: 1,
                  strokeWeight: 3,
                  strokeColor: '#ffffff',
                  scale: 8
                }
              });
            }
          }
        },
        (error) => {
          console.error("Error getting location:", error);
          setIsGettingLocation(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    } else {
      setIsGettingLocation(false);
    }
  };

  // Zoom to show all reports
  const zoomToFitReports = () => {
    if (!googleMapRef.current || !reports.length) return;
    
    const bounds = new window.google.maps.LatLngBounds();
    
    reports.forEach((report: ReportWithValidation) => {
      const lat = parseFloat(String(report.location.latitude));
      const lng = parseFloat(String(report.location.longitude));
      
      if (!isNaN(lat) && !isNaN(lng)) {
        bounds.extend(new window.google.maps.LatLng(lat, lng));
      }
    });
    
    // Include user location if available
    if (userLocation) {
      bounds.extend(new window.google.maps.LatLng(userLocation.lat, userLocation.lng));
    }
    
    googleMapRef.current.fitBounds(bounds);
  };

  // Status color mapping
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'validated': return '#22c55e'; // green
      case 'pending': return '#f59e0b'; // yellow
      case 'false': return '#ef4444'; // red
      default: return '#64748b'; // gray
    }
  };

  // Get status badge variant
  const getStatusBadgeVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'validated': return 'default'; // green
      case 'pending': return 'secondary'; // yellow
      case 'false': return 'destructive'; // red
      default: return 'outline'; // gray
    }
  };

  // Handle marker click
  const handleMarkerClick = (report: ReportWithValidation) => {
    setSelectedReport(report);
    setShowReportDialog(true);
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || googleMapRef.current) {
      return;
    }

    const initMap = async () => {
      setMapLoading(true);
      console.log('🗺️ Initializing map...');
      
      try {
        console.log('🗺️ Loading Google Maps API...');
        await loadGoogleMaps();
        
        if (!window.google?.maps) {
          throw new Error('Google Maps API failed to load - window.google.maps not available');
        }

        console.log('🗺️ Google Maps API loaded successfully');

        const defaultLocation = { lat: 20.5937, lng: 78.9629 }; // India center
        
        console.log('🗺️ Creating map instance...');
        googleMapRef.current = new window.google.maps.Map(mapRef.current, {
          zoom: 5,
          center: defaultLocation,
          mapTypeId: "terrain",
          streetViewControl: false,
          fullscreenControl: true,
          mapTypeControl: true,
          mapTypeControlOptions: {
            style: window.google.maps.MapTypeControlStyle.DROPDOWN_MENU
          }
        });
        
        console.log('🗺️ Map created successfully');
        setMapError(null);
        setMapInitialized(true);
      } catch (error) {
        console.error('🗺️ Map initialization error:', error);
        console.error('🗺️ Error details:', {
          name: error instanceof Error ? error.name : 'Unknown',
          message: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : 'No stack trace'
        });
        setMapError(error instanceof Error ? error.message : 'Failed to load map');
      } finally {
        setMapLoading(false);
      }
    };

    initMap();
  }, []);

  // Update markers when reports change
  useEffect(() => {
    if (!googleMapRef.current || !reports.length) return;

    // Clear existing markers
    markersRef.current.forEach(marker => {
      if (marker.setMap) {
        marker.setMap(null);
      } else if (marker.map) {
        marker.map = null;
      }
    });
    markersRef.current = [];

    // Add new markers
    reports.forEach((report: ReportWithValidation) => {
      try {
        // Validate coordinates
        const lat = parseFloat(String(report.location.latitude));
        const lng = parseFloat(String(report.location.longitude));
        
        if (isNaN(lat) || isNaN(lng)) {
          return; // Skip invalid coordinates silently
        }

        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
          return; // Skip out of range coordinates silently
        }

        const position = { lat, lng };

        // Use basic Marker (more reliable than AdvancedMarkerElement)
        const marker = new window.google.maps.Marker({
          position: position,
          map: googleMapRef.current,
          title: report.description,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            fillColor: getStatusColor(report.status),
            fillOpacity: 0.9,
            strokeWeight: 2,
            strokeColor: '#ffffff',
            scale: 12
          }
        });

        // Add click listener
        marker.addListener('click', () => {
          handleMarkerClick(report);
        });

        markersRef.current.push(marker);
      } catch (e) {
        console.error(`Error creating marker for report ${report.id}:`, e);
      }
    });
  }, [reports]);

  // Error state
  if (error || mapError) {
    return (
      <Card className="overflow-hidden relative">
        <div className="p-4 bg-red-50 border-b border-red-200">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <h3 className="font-medium text-red-800">Map Loading Error</h3>
          </div>
          <p className="text-sm text-red-600 mt-1">
            {mapError || error?.toString()}
          </p>
          <p className="text-xs text-red-500 mt-2">
            This might be due to Google Maps API configuration. Using fallback display.
          </p>
        </div>
        
        {/* Fallback Map Display */}
        <div className="relative h-[70vh] min-h-[500px] bg-slate-100">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-green-50">
            {/* Mock India Map */}
            <div className="absolute inset-4 border-2 border-slate-300 rounded-lg bg-white/50">
              <div className="p-4 text-center">
                <h4 className="text-lg font-semibold text-slate-700 mb-2">Ocean Hazard Reports</h4>
                <p className="text-sm text-slate-600 mb-4">Interactive map temporarily unavailable</p>
                
                {/* Mock Report Markers */}
                <div className="space-y-3">
                  {reports.slice(0, 5).map((report, index) => (
                    <div key={report.id} className="bg-white rounded-lg p-3 shadow-sm border">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <div className={`w-3 h-3 rounded-full ${
                            report.status === 'validated' ? 'bg-green-500' :
                            report.status === 'pending' ? 'bg-yellow-500' : 'bg-red-500'
                          }`}></div>
                          <span className="font-medium text-sm">{report.status.toUpperCase()}</span>
                        </div>
                        <span className="text-xs text-slate-500">
                          {new Date(report.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 mt-1 truncate">{report.description}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {report.location?.latitude && report.location?.longitude ? (
                          <>
                            Lat: {report.location.latitude.toFixed(4)}, 
                            Lng: {report.location.longitude.toFixed(4)}
                          </>
                        ) : (
                          'Location unavailable'
                        )}
                      </p>
                    </div>
                  ))}
                </div>
                
                {reports.length === 0 && (
                  <div className="text-slate-500 text-sm">No reports to display</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <>
      <Card className="overflow-hidden relative">
        {/* Map Header with Controls */}
        <div className="p-4 bg-gradient-to-r from-blue-50 to-cyan-50 border-b border-blue-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <MapPin className="w-6 h-6 text-blue-600" />
              <div>
                <h3 className="text-xl font-bold text-gray-900">Live Hazard Map</h3>
                <p className="text-sm text-gray-600">
                  {loading ? 'Loading reports...' : `${reports.length} active reports`}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {/* Current Location Button */}
              <Button
                onClick={getCurrentLocation}
                disabled={isGettingLocation || !mapInitialized}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                {isGettingLocation ? (
                  <>
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    Getting...
                  </>
                ) : (
                  <>
                    <MapPin className="w-4 h-4" />
                    My Location
                  </>
                )}
              </Button>
              
              {/* Fit All Reports Button */}
              <Button
                onClick={zoomToFitReports}
                disabled={!mapInitialized || !reports.length}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <span>📍</span>
                View All
              </Button>
            </div>
          </div>
          
          {/* Map Legend */}
          <div className="flex items-center space-x-4 mt-3 text-xs">
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span>Validated</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <span>Pending</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span>False Alert</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span>Your Location</span>
            </div>
          </div>
        </div>
        
        {/* Loading Overlay */}
        {(loading || mapLoading) && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-10">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-sm text-gray-600">
                {mapLoading ? 'Loading map...' : 'Loading reports...'}
              </p>
            </div>
          </div>
        )}
        <div 
          ref={mapRef} 
          className="w-full h-[70vh] min-h-[500px]" 
          style={{ 
            opacity: (loading || mapLoading) ? 0.7 : 1,
            background: '#f0f0f0'
          }}
        />
      </Card>

      {/* Report Details Dialog */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              Ocean Hazard Report Details
            </DialogTitle>
          </DialogHeader>
          
          {selectedReport && (
            <div className="space-y-6">
              {/* Status and basic info */}
              <div className="flex items-center justify-between">
                <Badge variant={getStatusBadgeVariant(selectedReport.status)} className="text-sm">
                  {selectedReport.status.toUpperCase()}
                </Badge>
                <div className="flex items-center text-sm text-muted-foreground">
                  <Clock className="w-4 h-4 mr-1" />
                  {formatDate(selectedReport.created_at)}
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="font-semibold mb-2">Description</h4>
                <p className="text-sm text-muted-foreground">{selectedReport.description}</p>
              </div>

              {/* Location */}
              <div>
                <h4 className="font-semibold mb-2">Location</h4>
                <div className="text-sm text-muted-foreground">
                  <p>Latitude: {selectedReport.location.latitude}</p>
                  <p>Longitude: {selectedReport.location.longitude}</p>
                </div>
              </div>

              {/* Validation Information */}
              {selectedReport.validations && selectedReport.validations.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Validations</h4>
                  <div className="space-y-2">
                    {selectedReport.validations.map((validation, index) => (
                      <div key={validation.id} className="border rounded-lg p-3 text-sm">
                        <div className="flex items-center justify-between mb-1">
                          <Badge variant={validation.is_valid ? 'default' : 'destructive'}>
                            {validation.is_valid ? 'Valid' : 'Invalid'}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(validation.created_at)}
                          </span>
                        </div>
                        {validation.comment && (
                          <p className="text-muted-foreground">
                            Comment: {validation.comment}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex gap-2 pt-4 border-t">
                <Button 
                  onClick={() => {
                    const mapsUrl = `https://www.google.com/maps?q=${selectedReport.location.latitude},${selectedReport.location.longitude}`;
                    window.open(mapsUrl, '_blank');
                  }}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  View in Google Maps
                </Button>
                <Button 
                  onClick={() => setShowReportDialog(false)}
                  variant="outline"
                  size="sm"
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}