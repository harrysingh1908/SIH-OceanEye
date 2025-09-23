import { supabase } from '@/lib/supabaseClient';

export const debugMediaUrls = async () => {
  console.log('🔧 === MEDIA URL DEBUG ===');
  
  // 1. Check if storage bucket exists and is accessible
  try {
    const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
    console.log('🔧 Available buckets:', buckets?.map(b => ({ name: b.name, public: b.public })));
    
    if (bucketError) {
      console.error('🔧 Bucket list error:', bucketError);
    }
  } catch (error) {
    console.error('🔧 Storage access error:', error);
  }
  
  // 2. Check reports with media URLs
  try {
    const { data: reports, error: reportsError } = await supabase
      .from('reports')
      .select('id, media_url, created_at')
      .not('media_url', 'is', null)
      .order('created_at', { ascending: false })
      .limit(5);
      
    console.log('🔧 Reports with media URLs:', reports);
    
    if (reports && reports.length > 0) {
      // Test each URL
      for (const report of reports) {
        console.log(`🔧 Testing URL for report ${report.id}: ${report.media_url}`);
        
        try {
          const response = await fetch(report.media_url, { method: 'HEAD' });
          console.log(`🔧 URL ${report.media_url} status: ${response.status} ${response.statusText}`);
          
          if (!response.ok) {
            console.error(`🔧 URL not accessible: ${response.status} ${response.statusText}`);
          }
        } catch (fetchError) {
          console.error(`🔧 URL fetch failed: ${fetchError}`);
        }
      }
    } else {
      console.log('🔧 No reports with media URLs found');
    }
    
    if (reportsError) {
      console.error('🔧 Reports query error:', reportsError);
    }
  } catch (error) {
    console.error('🔧 Reports debug error:', error);
  }
  
  // 3. Test generating a sample URL
  try {
    const { data: urlData } = supabase.storage
      .from('reports-media')
      .getPublicUrl('test-path/sample.jpg');
      
    console.log('🔧 Sample generated URL format:', urlData.publicUrl);
  } catch (error) {
    console.error('🔧 URL generation test error:', error);
  }
  
  console.log('🔧 === END MEDIA URL DEBUG ===');
};

// Auto-run debug when this module is imported
if (typeof window !== 'undefined') {
  debugMediaUrls();
}