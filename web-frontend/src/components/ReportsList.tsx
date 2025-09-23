import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

interface Report {
  id: string;
  description: string;
  location: string;
  media_url?: string;
  created_at: string;
}

export default function ReportsList() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    try {
      const { data, error } = await supabase
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReports(data || []);
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="p-4">Loading reports...</div>;

  return (
    <div className="space-y-4 p-4">
      <h2 className="text-xl font-bold mb-4">Recent Reports</h2>
      
      {reports.length === 0 ? (
        <p>No reports yet.</p>
      ) : (
        reports.map(report => (
          <div key={report.id} className="border rounded p-4">
            <p className="mb-2">{report.description}</p>
            <p className="text-sm text-gray-500 mb-2">Location: {report.location}</p>
            {report.media_url && (
              <img 
                src={report.media_url} 
                alt="Report media" 
                className="w-full max-h-48 object-cover rounded"
              />
            )}
            <p className="text-xs text-gray-400 mt-2">
              {new Date(report.created_at).toLocaleString()}
            </p>
          </div>
        ))
      )}
    </div>
  );
}