import { supabase } from "../lib/supabaseClient"

// Upload media file and return public URL
async function uploadFile(fileUri, fileName) {
  const response = await fetch(fileUri);
  const blob = await response.blob();

  const filePath = `mobile/${Date.now()}-${fileName}`
  const { data, error } = await supabase
    .storage
    .from('reports-media')
    .upload(filePath, blob)

  if (error) throw error;

  const { data: publicUrlData } = supabase
    .storage
    .from('reports-media')
    .getPublicUrl(filePath)

  return publicUrlData.publicUrl;
}

// Submit a new report with optional media
export async function submitReport({ description, location, mediaUri, mediaFileName }) {
  try {
    let mediaUrl = null;
    
    // Upload media if provided
    if (mediaUri && mediaFileName) {
      mediaUrl = await uploadFile(mediaUri, mediaFileName);
    }

    // Create the report
    const { data: report, error } = await supabase
      .from('reports')
      .insert({
        description,
        location: `(${location.latitude},${location.longitude})`, // Convert to POINT type
        media_url: mediaUrl,
        status: 'pending'
      })
      .select()
      .single();

    if (error) throw error;
    return report;

  } catch (error) {
    console.error('Error submitting report:', error);
    throw error;
  }
}

// Get reports for map view (filtered by status)
export async function getReports({ status = ['validated', 'resolved'] } = {}) {
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .in('status', status)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

// Update report status
export async function updateReportStatus(reportId, newStatus) {
  const { data, error } = await supabase
    .from('reports')
    .update({ status: newStatus })
    .eq('id', reportId)
    .select()
    .single();

  if (error) throw error;
  return data;
}
