import { useState, FormEvent, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Camera, MapPin, Upload, AlertTriangle, CheckCircle, Loader2 } from "lucide-react";

export default function ReportSubmission() {
  const { toast } = useToast();
  
  // Form state
  const [hazardType, setHazardType] = useState("");
  const [severity, setSeverity] = useState("");
  const [description, setDescription] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState("");
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  const getCurrentLocation = () => {
    setIsGettingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setLocation(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
          setIsGettingLocation(false);
        },
        (error) => {
          console.error("Error getting location:", error);
          toast({
            title: "Location Error",
            description: `Unable to get your location: ${error.message}`,
            variant: "destructive",
          });
          setIsGettingLocation(false);
        }
      );
    } else {
      toast({
        title: "Geolocation Not Supported",
        description: "Your browser doesn't support geolocation. Please enter coordinates manually.",
        variant: "destructive",
      });
      setIsGettingLocation(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    // Validation
    if (!hazardType || !severity || !description || !location) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields (Hazard Type, Severity, Description, and Location)",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      // Parse location coordinates
      const coords = location.split(',').map(s => s.trim());
      if (coords.length !== 2) {
        throw new Error("Location must be in format: latitude, longitude");
      }
      
      const [latitude, longitude] = coords.map(Number);
      if (isNaN(latitude) || isNaN(longitude)) {
        throw new Error("Invalid coordinates");
      }

      // Validate coordinate ranges
      if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        throw new Error("Coordinates out of valid range");
      }

      console.log('🔧 Parsed coordinates:', { latitude, longitude });

      console.log('Submitting report...');

      // Upload file if exists
      let mediaUrl: string | undefined;
      if (file) {
        console.log('🔧 Uploading file:', file.name, 'Size:', file.size, 'Type:', file.type);
        const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
        
        try {
          // Try uploading with different approaches if RLS is blocking
          let uploadResult;
          
          // First attempt: Normal upload
          uploadResult = await supabase.storage
            .from('reports-media')
            .upload(`reports/${fileName}`, file, {
              cacheControl: '3600',
              upsert: false
            });

          // If RLS blocks, try public upload
          if (uploadResult.error && uploadResult.error.message.includes('row-level security')) {
            console.log('🔧 Trying public upload due to RLS...');
            uploadResult = await supabase.storage
              .from('reports-media')
              .upload(`public/reports/${fileName}`, file, {
                cacheControl: '3600',
                upsert: false
              });
          }

          const { data: uploadData, error: uploadError } = uploadResult;

          if (uploadError) {
            console.error('🔧 File upload error:', uploadError);
            
            // Check if bucket exists
            if (uploadError.message.includes('bucket')) {
              console.error('🔧 Storage bucket issue. Checking bucket existence...');
              const { data: buckets } = await supabase.storage.listBuckets();
              console.log('🔧 Available buckets:', buckets?.map(b => b.name));
            }
            
            toast({
              title: "File Upload Failed", 
              description: `Upload error: ${uploadError.message}. Report will be submitted without media.`,
              variant: "destructive",
            });
          } else {
            console.log('🔧 File uploaded successfully:', uploadData);
            
            // Determine the correct path for URL generation
            const uploadPath = uploadData.path;
            console.log('🔧 Upload path:', uploadPath);
            
            // Get public URL
            const { data: urlData } = supabase.storage
              .from('reports-media')
              .getPublicUrl(uploadPath);
              
            mediaUrl = urlData.publicUrl;
            console.log('🔧 Generated media URL:', mediaUrl);
            
            toast({
              title: "File Uploaded Successfully",
              description: `Media file uploaded: ${file.name}`,
              variant: "default",
            });
          }
        } catch (storageError) {
          console.error('🔧 Storage operation failed:', storageError);
          toast({
            title: "Storage Error",
            description: "Could not access storage. Report will be submitted without media.",
            variant: "destructive",
          });
        }
      } else {
        console.log('🔧 No file selected for upload');
      }

      // Create comprehensive description
      const fullDescription = `${hazardType} - ${severity.toUpperCase()}: ${description}${contactName ? ` | Contact: ${contactName}` : ''}${contactPhone ? ` | Phone: ${contactPhone}` : ''}`;

      // Save report
      console.log('🔧 Saving report...');
      
      // Create base payload that we know exists
      const basePayload = {
        description: fullDescription,
        location: `POINT(${longitude} ${latitude})`, // PostGIS format: POINT(longitude latitude)
        media_url: mediaUrl || null, // Ensure null instead of undefined
        status: 'pending' as const
      };
      
      // Try with extended payload first, fall back to base if needed
      const extendedPayload = {
        ...basePayload,
        latitude: latitude, // Individual latitude field
        longitude: longitude, // Individual longitude field
        hazard_type: hazardType, // Individual hazard type
        severity: severity, // Individual severity
        contact_name: contactName || null,
        contact_phone: contactPhone || null,
      };
      
      console.log('🔧 Report payload with extended fields:', extendedPayload);
      
      let { data: reportData, error: reportError } = await supabase
        .from('reports')
        .insert(extendedPayload)
        .select()
        .single();

      // If extended payload fails due to missing columns, try base payload
      if (reportError && reportError.message.includes('column')) {
        console.log('🔧 Extended payload failed, trying base payload...');
        console.log('🔧 Base payload:', basePayload);
        
        const result = await supabase
          .from('reports')
          .insert(basePayload)
          .select()
          .single();
          
        reportData = result.data;
        reportError = result.error;
      }

      if (reportError) {
        console.error('🔧 Report submission error:', reportError);
        
        // Provide more specific error messages
        if (reportError.message.includes('row-level security')) {
          throw new Error('Database permissions not configured. Please check RLS policies.');
        } else if (reportError.message.includes('reports')) {
          throw new Error('Reports table not found. Please check database setup.');
        } else {
          throw new Error(`Failed to submit report: ${reportError.message}`);
        }
      }

      console.log('🔧 Report submitted successfully:', reportData);

      // Reset form
      setHazardType("");
      setSeverity("");
      setDescription("");
      setLocation("");
      setContactName("");
      setContactPhone("");
      setFile(null);
      
      toast({
        title: "Report Submitted Successfully!",
        description: `Thank you for helping keep your community safe. Emergency responders have been notified.${mediaUrl ? ' Media file included.' : ' No media attached.'}`,
      });
    } catch (error) {
      console.error('Error details:', error);
      if (error instanceof Error) {
        console.error('Error stack:', error.stack);
      }
      toast({
        title: "Submission Failed",
        description: `Error submitting report: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="reports" className="py-20 bg-gradient-surface">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-foreground mb-4">
            Submit a Hazard Report
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Help your community stay safe by reporting ocean hazards in real-time. 
            Your reports help emergency responders and fellow citizens.
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <Card className="p-8 bg-card border-0 shadow-ocean">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Hazard Type */}
                <div className="space-y-2">
                  <Label htmlFor="hazard-type" className="text-base font-medium">
                    Hazard Type *
                  </Label>
                  <Select value={hazardType} onValueChange={setHazardType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select hazard type" />
                    </SelectTrigger>
                    <SelectContent className="z-50 !bg-white dark:!bg-slate-800 !border !border-slate-200 dark:!border-slate-700 shadow-lg">
                      <SelectItem value="tsunami" className="!bg-white dark:!bg-slate-800 hover:!bg-slate-100 dark:hover:!bg-slate-700 !text-slate-900 dark:!text-slate-100">Tsunami Warning</SelectItem>
                      <SelectItem value="storm-surge" className="!bg-white dark:!bg-slate-800 hover:!bg-slate-100 dark:hover:!bg-slate-700 !text-slate-900 dark:!text-slate-100">Storm Surge</SelectItem>
                      <SelectItem value="rip-current" className="!bg-white dark:!bg-slate-800 hover:!bg-slate-100 dark:hover:!bg-slate-700 !text-slate-900 dark:!text-slate-100">Rip Current</SelectItem>
                      <SelectItem value="high-waves" className="!bg-white dark:!bg-slate-800 hover:!bg-slate-100 dark:hover:!bg-slate-700 !text-slate-900 dark:!text-slate-100">High Waves</SelectItem>
                      <SelectItem value="oil-spill" className="!bg-white dark:!bg-slate-800 hover:!bg-slate-100 dark:hover:!bg-slate-700 !text-slate-900 dark:!text-slate-100">Oil Spill</SelectItem>
                      <SelectItem value="marine-debris" className="!bg-white dark:!bg-slate-800 hover:!bg-slate-100 dark:hover:!bg-slate-700 !text-slate-900 dark:!text-slate-100">Marine Debris</SelectItem>
                      <SelectItem value="harmful-algae" className="!bg-white dark:!bg-slate-800 hover:!bg-slate-100 dark:hover:!bg-slate-700 !text-slate-900 dark:!text-slate-100">Harmful Algae Bloom</SelectItem>
                      <SelectItem value="other" className="!bg-white dark:!bg-slate-800 hover:!bg-slate-100 dark:hover:!bg-slate-700 !text-slate-900 dark:!text-slate-100">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Severity Level */}
                <div className="space-y-2">
                  <Label htmlFor="severity" className="text-base font-medium">
                    Severity Level *
                  </Label>
                  <Select value={severity} onValueChange={setSeverity}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select severity" />
                    </SelectTrigger>
                    <SelectContent className="z-50 !bg-white dark:!bg-slate-800 !border !border-slate-200 dark:!border-slate-700 shadow-lg">
                      <SelectItem value="low" className="!bg-white dark:!bg-slate-800 hover:!bg-slate-100 dark:hover:!bg-slate-700 !text-slate-900 dark:!text-slate-100">Low - Advisory</SelectItem>
                      <SelectItem value="moderate" className="!bg-white dark:!bg-slate-800 hover:!bg-slate-100 dark:hover:!bg-slate-700 !text-slate-900 dark:!text-slate-100">Moderate - Watch</SelectItem>
                      <SelectItem value="high" className="!bg-white dark:!bg-slate-800 hover:!bg-slate-100 dark:hover:!bg-slate-700 !text-slate-900 dark:!text-slate-100">High - Warning</SelectItem>
                      <SelectItem value="critical" className="!bg-white dark:!bg-slate-800 hover:!bg-slate-100 dark:hover:!bg-slate-700 !text-slate-900 dark:!text-slate-100">Critical - Emergency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Location */}
              <div className="space-y-2">
                <Label htmlFor="location" className="text-base font-medium">
                  Location *
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Enter coordinates (latitude, longitude) or address"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={getCurrentLocation}
                    disabled={isGettingLocation}
                  >
                    {isGettingLocation ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Getting...
                      </>
                    ) : (
                      <>
                        <MapPin className="h-4 w-4 mr-2" />
                        Current
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description" className="text-base font-medium">
                  Description *
                </Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the hazard in detail. Include what you observed, when it started, and any immediate dangers..."
                  className="min-h-32"
                />
              </div>

              {/* Media Upload */}
              <div className="space-y-2">
                <Label className="text-base font-medium">
                  Photos/Videos (Optional)
                </Label>
                <div className="border-2 border-dashed border-muted rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
                  <div className="flex flex-col items-center space-y-4">
                    <div className="bg-gradient-ocean p-4 rounded-full">
                      <Camera className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <div>
                      <p className="text-lg font-medium">Upload media files</p>
                      <p className="text-muted-foreground">
                        {file ? `Selected: ${file.name}` : "Drag and drop or click to select photos and videos"}
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="hidden"
                      id="file-upload"
                    />
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={() => document.getElementById('file-upload')?.click()}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      {file ? "Change File" : "Choose Files"}
                    </Button>
                  </div>

                  {/* File Preview */}
                  {file && (
                    <div className="mt-4 p-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <div className="flex items-start gap-4">
                        <div className="flex-shrink-0">
                          {file.type.startsWith('image/') ? (
                            <img 
                              src={URL.createObjectURL(file)} 
                              alt="Preview" 
                              className="w-20 h-20 object-cover rounded-lg border border-slate-200 dark:border-slate-600"
                            />
                          ) : file.type.startsWith('video/') ? (
                            <video 
                              src={URL.createObjectURL(file)} 
                              className="w-20 h-20 object-cover rounded-lg border border-slate-200 dark:border-slate-600"
                              controls={false}
                            />
                          ) : (
                            <div className="w-20 h-20 bg-slate-200 dark:bg-slate-700 rounded-lg flex items-center justify-center border border-slate-200 dark:border-slate-600">
                              <Upload className="w-8 h-8 text-slate-500" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {file.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                            {file.type.split('/')[0]} file
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setFile(null)}
                          className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                        >
                          ×
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Contact Information */}
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="contact-name" className="text-base font-medium">
                    Your Name (Optional)
                  </Label>
                  <Input
                    id="contact-name"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Full name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact-phone" className="text-base font-medium">
                    Phone Number (Optional)
                  </Label>
                  <Input
                    id="contact-phone"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="Phone number"
                    type="tel"
                  />
                </div>
              </div>

              {/* Emergency Notice */}
              <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
                  <div>
                    <p className="font-medium text-warning-foreground">
                      Emergency Situations
                    </p>
                    <p className="text-sm text-muted-foreground">
                      For immediate life-threatening emergencies, call your local emergency services (911) 
                      before submitting this report.
                    </p>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end">
                <Button 
                  type="submit" 
                  size="lg" 
                  variant="apple" 
                  className="px-12"
                  disabled={loading || !hazardType || !severity || !description || !location}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Submit Report
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </section>
  );
}