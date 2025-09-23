import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, Alert, Modal, RefreshControl, Image, KeyboardAvoidingView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin, Plus, Clock, AlertCircle, Phone, Bell, Camera, Send, CheckCircle, XCircle, Image as ImageIcon, X } from 'lucide-react-native';
import { launchImageLibraryAsync, launchCameraAsync, MediaTypeOptions, requestMediaLibraryPermissionsAsync, requestCameraPermissionsAsync } from 'expo-image-picker';
import { requestForegroundPermissionsAsync, getCurrentPositionAsync, reverseGeocodeAsync } from 'expo-location';
// import KeyboardAvoidingAnimatedView from '../components/KeyboardAvoidingAnimatedView';
import { supabase } from '../utils/supabaseClient';

export default function CitizenDashboard() {
  const insets = useSafeAreaInsets();
  const [showReportModal, setShowReportModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // User state
  const [user, setUser] = useState(null);
  
  // Report form state
  const [reportType, setReportType] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [coordinates, setCoordinates] = useState({ latitude: null, longitude: null });
  const [severity, setSeverity] = useState('Medium');
  const [reporterName, setReporterName] = useState('');
  const [reporterContact, setReporterContact] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  
  // Data state
  const [recentReports, setRecentReports] = useState([]);

  const emergencyContacts = [
    { name: 'Emergency Services', number: '911', type: 'emergency' },
    { name: 'Local Fire Dept', number: '(555) 123-4567', type: 'fire' },
    { name: 'Emergency Management', number: '(555) 987-6543', type: 'management' }
  ];

  const reportTypes = [
    'Flooding', 'Fire', 'Building Collapse', 'Power Outage', 'Gas Leak', 
    'Road Blockage', 'Medical Emergency', 'Chemical Spill', 'Earthquake', 'Other'
  ];

  const severityLevels = ['Low', 'Medium', 'High', 'Critical'];

  // Check auth state on mount
  useEffect(() => {
    checkAuthState();
  }, []);

  // Fetch reports when user changes
  useEffect(() => {
    if (user) {
      fetchReports();
      setReporterName(user.user_metadata?.full_name || '');
      setReporterContact(user.email || '');
    }
  }, [user]);

  // Check current authentication state
  const checkAuthState = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user || null);
    } catch (error) {
      console.error('Error checking auth state:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch reports from Supabase
  const fetchReports = useCallback(async () => {
    if (!user) return;
    
    try {
      setRefreshing(true);
      const { data, error } = await supabase
        .from('incidents')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (error) {
        console.error('Error fetching reports:', error);
        Alert.alert('Error', 'Failed to fetch reports');
        return;
      }
      
      setRecentReports(data || []);
    } catch (error) {
      console.error('Error fetching reports:', error);
      Alert.alert('Error', 'Failed to fetch reports');
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  // Get current location
  const getCurrentLocation = async () => {
    try {
      setLocationLoading(true);
      
      // Request permissions
      const { status } = await requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location permission is required to get your current location');
        return;
      }

      // Get current position
      const position = await getCurrentPositionAsync({
        accuracy: 'high',
      });

      const { latitude, longitude } = position.coords;
      setCoordinates({ latitude, longitude });

      // Reverse geocode to get address
      const addresses = await reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (addresses.length > 0) {
        const address = addresses[0];
        const formattedAddress = `${address.street || ''} ${address.name || ''}, ${address.city || ''}, ${address.region || ''}`.trim();
        setLocation(formattedAddress);
      }
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Failed to get your location');
    } finally {
      setLocationLoading(false);
    }
  };

  // Handle image selection
  const pickImage = useCallback(async () => {
    const { status } = await requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Camera roll permission is required to select images');
      return;
    }

    const result = await launchImageLibraryAsync({
      mediaTypes: MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
      aspect: [16, 9],
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0]);
    }
  }, []);

  // Handle camera capture
  const takePicture = useCallback(async () => {
    const { status } = await requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Camera permission is required to take photos');
      return;
    }

    const result = await launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
      aspect: [16, 9],
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0]);
    }
  }, []);

  // Submit disaster report to Supabase
  const submitReport = useCallback(async () => {
    if (!user) {
      Alert.alert('Authentication Required', 'Please sign in to submit reports');
      return;
    }

    if (!reportType || !description || !reporterName) {
      Alert.alert('Missing Information', 'Please fill in all required fields');
      return;
    }

    if (!coordinates.latitude || !coordinates.longitude) {
      Alert.alert('Location Required', 'Please get your current location or enter coordinates');
      return;
    }

    try {
      setSubmitLoading(true);
      
      let imageUrl = null;
      
      // Upload image if selected
      if (selectedImage) {
        try {
          const fileExt = selectedImage.uri.split('.').pop();
          const fileName = `${Date.now()}.${fileExt}`;
          const response = await fetch(selectedImage.uri);
          const blob = await response.blob();
          
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('incident-images')
            .upload(fileName, blob);
            
          if (uploadError) {
            throw new Error(uploadError.message);
          }
          
          const { data: urlData } = supabase.storage
            .from('incident-images')
            .getPublicUrl(fileName);
            
          imageUrl = urlData.publicUrl;
        } catch (uploadError) {
          console.error('Image upload error:', uploadError);
          Alert.alert('Warning', 'Failed to upload image, but report will be submitted without it');
        }
      }

      // Submit report to Supabase
      const reportData = {
        user_id: user.id,
        type: reportType,
        description,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        location,
        severity: severity.toLowerCase(),
        reporter_name: reporterName,
        reporter_contact: reporterContact,
        media_url: imageUrl,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('incidents')
        .insert([reportData])
        .select();

      if (error) {
        throw new Error(error.message);
      }

      Alert.alert('Success', 'Your report has been submitted successfully!');
      resetForm();
      setShowReportModal(false);
      
      // Refresh reports list
      fetchReports();
    } catch (error) {
      console.error('Error submitting report:', error);
      Alert.alert('Error', `Failed to submit report: ${error.message}`);
    } finally {
      setSubmitLoading(false);
    }
  }, [reportType, description, reporterName, coordinates, severity, reporterContact, selectedImage, user, fetchReports, location]);

  // Reset form
  const resetForm = useCallback(() => {
    setReportType('');
    setDescription('');
    setLocation('');
    setCoordinates({ latitude: null, longitude: null });
    setSeverity('Medium');
    setSelectedImage(null);
  }, []);

  // Handle sign out
  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert('Error', 'Failed to sign out');
    } else {
      setUser(null);
      setRecentReports([]);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'Critical': return '#FF0000';
      case 'High': return '#FF4444';
      case 'Medium': return '#FF8800';
      case 'Low': return '#2DBE5D';
      default: return '#6B6B6B';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'validated': return '#2DBE5D';
      case 'resolved': return '#2DBE5D';
      case 'pending': return '#FF8800';
      case 'false': return '#FF4444';
      default: return '#6B6B6B';
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHours < 1) {
      const diffMins = Math.floor(diffMs / (1000 * 60));
      return `${diffMins} minutes ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hours ago`;
    } else {
      return `${diffDays} days ago`;
    }
  };

  // Show login screen if not authenticated
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Loading...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <Text style={{ fontSize: 18, marginBottom: 20, textAlign: 'center' }}>
          Please sign in to access the Citizen Dashboard
        </Text>
        <TouchableOpacity
          style={styles.submitButton}
          onPress={() => {
            // Navigate to login screen or show login modal
            Alert.alert('Authentication Required', 'Please implement login functionality');
          }}
        >
          <Text style={styles.submitButtonText}>Sign In</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#F8F9FA', paddingTop: insets.top }}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Citizen Dashboard</Text>
          <Text style={styles.headerSubtitle}>Welcome, {user.user_metadata?.full_name || user.email}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity style={styles.notificationButton}>
            <Bell color="#0066FF" size={24} />
            <View style={styles.notificationBadge}>
              <Text style={styles.notificationText}>2</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSignOut} style={{ marginLeft: 8 }}>
            <Text style={{ color: '#FF4444', fontSize: 14 }}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={{ flex: 1 }} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={fetchReports} />
        }
      >
        {/* Map Section */}
        <View style={styles.mapContainer}>
          <View style={styles.mapPlaceholder}>
            <MapPin color="#0066FF" size={48} />
            <Text style={styles.mapText}>Interactive Map</Text>
            <Text style={styles.mapSubtext}>Report incidents with location</Text>
          </View>
          
          {/* Emergency Report Button */}
          <TouchableOpacity 
            style={styles.emergencyButton}
            onPress={() => {
              setSeverity('Critical');
              setShowReportModal(true);
            }}
          >
            <AlertCircle color="white" size={24} />
            <Text style={styles.emergencyButtonText}>EMERGENCY REPORT</Text>
          </TouchableOpacity>
          
          {/* Quick Report Button */}
          <TouchableOpacity 
            style={styles.quickReportButton}
            onPress={() => setShowReportModal(true)}
          >
            <Plus color="#0066FF" size={20} />
            <Text style={styles.quickReportText}>Quick Report</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Reports */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Clock color="#6B6B6B" size={20} />
            <Text style={styles.sectionTitle}>Your Recent Reports</Text>
          </View>
          
          {recentReports.length === 0 ? (
            <Text style={{ textAlign: 'center', color: '#6B6B6B', marginTop: 20 }}>
              No reports yet. Submit your first report!
            </Text>
          ) : (
            recentReports.map((report) => (
              <TouchableOpacity key={report.id} style={styles.reportCard}>
                <View style={styles.reportHeader}>
                  <View style={[styles.severityIndicator, { backgroundColor: getSeverityColor(report.severity) }]} />
                  <Text style={styles.reportType}>{report.type}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(report.status) }]}>
                    <Text style={styles.statusText}>{report.status}</Text>
                  </View>
                </View>
                <Text style={styles.reportLocation} numberOfLines={1}>
                  {report.description}
                </Text>
                <Text style={styles.reportTime}>{formatTimestamp(report.created_at)}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Emergency Contacts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Phone color="#6B6B6B" size={20} />
            <Text style={styles.sectionTitle}>Emergency Contacts</Text>
          </View>
          
          {emergencyContacts.map((contact, index) => (
            <TouchableOpacity key={index} style={styles.contactCard}>
              <View style={styles.contactInfo}>
                <Text style={styles.contactName}>{contact.name}</Text>
                <Text style={styles.contactNumber}>{contact.number}</Text>
              </View>
              <View style={[styles.contactIcon, { backgroundColor: contact.type === 'emergency' ? '#FF4444' : '#0066FF' }]}>
                <Phone color="white" size={18} />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Report Modal */}
      <Modal
        visible={showReportModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <View style={{ flex: 1, backgroundColor: 'white', paddingTop: insets.top }}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Report Incident</Text>
              <TouchableOpacity 
                onPress={() => {
                  setShowReportModal(false);
                  resetForm();
                }}
                style={styles.closeButton}
              >
                <X color="#6B6B6B" size={24} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              {/* Report Type */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Incident Type *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeSelector}>
                  {reportTypes.map((type) => (
                    <TouchableOpacity
                      key={type}
                      onPress={() => setReportType(type)}
                      style={[
                        styles.typeButton,
                        reportType === type && styles.typeButtonActive
                      ]}
                    >
                      <Text style={[
                        styles.typeButtonText,
                        reportType === type && styles.typeButtonTextActive
                      ]}>
                        {type}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Severity */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Severity *</Text>
                <View style={styles.severitySelector}>
                  {severityLevels.map((level) => (
                    <TouchableOpacity
                      key={level}
                      onPress={() => setSeverity(level)}
                      style={[
                        styles.severityButton,
                        { backgroundColor: severity === level ? getSeverityColor(level) : '#F7F8FB' }
                      ]}
                    >
                      <Text style={[
                        styles.severityButtonText,
                        { color: severity === level ? 'white' : getSeverityColor(level) }
                      ]}>
                        {level}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Location */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Location *</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={location}
                    onChangeText={setLocation}
                    placeholder="Enter incident location"
                    placeholderTextColor="#9EA3AD"
                  />
                  <TouchableOpacity
                    onPress={getCurrentLocation}
                    style={styles.locationButton}
                    disabled={locationLoading}
                  >
                    <MapPin color="#0066FF" size={20} />
                    <Text style={styles.locationButtonText}>
                      {locationLoading ? 'Getting...' : 'GPS'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Description */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Description *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Describe what happened in detail..."
                  placeholderTextColor="#9EA3AD"
                  multiline
                  numberOfLines={4}
                />
              </View>

              {/* Image Upload */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Photo Evidence</Text>
                {selectedImage ? (
                  <View style={styles.imageContainer}>
                    <Image
                      source={{ uri: selectedImage.uri }}
                      style={styles.selectedImage}
                      resizeMode="cover"
                    />
                    <TouchableOpacity
                      style={styles.removeImageButton}
                      onPress={() => setSelectedImage(null)}
                    >
                      <X color="white" size={16} />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.imageButtons}>
                    <TouchableOpacity style={styles.imageButton} onPress={takePicture}>
                      <Camera color="#0066FF" size={20} />
                      <Text style={styles.imageButtonText}>Take Photo</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
                      <ImageIcon color="#0066FF" size={20} />
                      <Text style={styles.imageButtonText}>Choose from Gallery</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Reporter Info */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Your Name *</Text>
                <TextInput
                  style={styles.input}
                  value={reporterName}
                  onChangeText={setReporterName}
                  placeholder="Enter your full name"
                  placeholderTextColor="#9EA3AD"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Contact Information</Text>
                <TextInput
                  style={styles.input}
                  value={reporterContact}
                  onChangeText={setReporterContact}
                  placeholder="Phone number or email (optional)"
                  placeholderTextColor="#9EA3AD"
                />
              </View>

              {/* Submit Button */}
              <TouchableOpacity
                style={[styles.submitButton, { opacity: submitLoading ? 0.7 : 1 }]}
                onPress={submitReport}
                disabled={submitLoading}
              >
                {submitLoading ? (
                  <Text style={styles.submitButtonText}>Submitting...</Text>
                ) : (
                  <>
                    <Send color="white" size={20} />
                    <Text style={styles.submitButtonText}>Submit Report</Text>
                  </>
                )}
              </TouchableOpacity>

              <View style={{ height: 40 }} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2B2B2B',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B6B6B',
    marginTop: 2,
  },
  notificationButton: {
    position: 'relative',
    padding: 8,
  },
  notificationBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#FF4444',
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  mapContainer: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  mapPlaceholder: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  mapText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2B2B2B',
    marginTop: 12,
  },
  mapSubtext: {
    fontSize: 14,
    color: '#6B6B6B',
    marginTop: 4,
  },
  emergencyButton: {
    backgroundColor: '#FF4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    margin: 16,
    borderRadius: 8,
  },
  emergencyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  quickReportButton: {
    backgroundColor: '#F7F8FB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E6EC',
  },
  quickReportText: {
    color: '#0066FF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2B2B2B',
    marginLeft: 8,
  },
  reportCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  reportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  severityIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
  },
  reportType: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2B2B2B',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  reportLocation: {
    fontSize: 14,
    color: '#6B6B6B',
    marginBottom: 4,
  },
  reportTime: {
    fontSize: 12,
    color: '#9EA3AD',
  },
  contactCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2B2B2B',
    marginBottom: 4,
  },
  contactNumber: {
    fontSize: 14,
    color: '#6B6B6B',
  },
  contactIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Modal styles
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2B2B2B',
  },
  closeButton: {
    padding: 4,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  formGroup: {
    marginTop: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2B2B2B',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#2B2B2B',
    backgroundColor: 'white',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  typeSelector: {
    flexDirection: 'row',
  },
  typeButton: {
    backgroundColor: '#F7F8FB',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E6EC',
    marginRight: 8,
  },
  typeButtonActive: {
    backgroundColor: '#0066FF',
    borderColor: '#0066FF',
  },
  typeButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B6B6B',
  },
  typeButtonTextActive: {
    color: 'white',
  },
  severitySelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  severityButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
    marginHorizontal: 2,
  },
  severityButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F8FB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E6EC',
    marginLeft: 8,
  },
  locationButtonText: {
    fontSize: 12,
    color: '#0066FF',
    marginLeft: 4,
    fontWeight: '500',
  },
  imageButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  imageButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F7F8FB',
    paddingVertical: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E6EC',
    marginHorizontal: 4,
  },
  imageButtonText: {
    fontSize: 14,
    color: '#0066FF',
    marginLeft: 8,
    fontWeight: '500',
  },
  imageContainer: {
    position: 'relative',
  },
  selectedImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButton: {
    backgroundColor: '#0066FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 8,
    marginTop: 24,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});