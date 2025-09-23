import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import type { Report, ReportStatus, ReportInput, ReportWithValidation, ValidationInput } from '@/types/supabase'

export function useReports(options?: {
  status?: ReportStatus[]
  withValidations?: boolean
  nearLocation?: { latitude: number; longitude: number; radiusInMeters: number }
}) {
  const [reports, setReports] = useState<ReportWithValidation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    const loadReports = async () => {
      try {
        console.log('🔧 Loading reports with options:', options);
        
        // Simple query first - get reports without validations
        let query = supabase
          .from('reports')
          .select('*')
        
        if (options?.status?.length) {
          query = query.in('status', options.status)
        }

        console.log('🔧 Executing reports query...');
        const { data, error: err } = await query.order('created_at', { ascending: false })
        
        if (err) {
          console.error('🔧 Supabase query error:', err);
          throw err;
        }
        
        console.log('🔧 Reports loaded successfully:', data?.length || 0, 'reports');
        
        // If validations are requested, load them separately
        let reportsWithValidations = data || [];
        
        if (options?.withValidations && data?.length) {
          console.log('🔧 Loading validations separately...');
          try {
            const { data: validations, error: validationError } = await supabase
              .from('reports_validation')
              .select('*')
              .in('report_id', data.map(r => r.id));
              
            if (!validationError && validations) {
              console.log('🔧 Validations loaded:', validations.length);
              // Attach validations to reports
              reportsWithValidations = data.map(report => ({
                ...report,
                validations: validations.filter(v => v.report_id === report.id)
              }));
            }
          } catch (validationErr) {
            console.warn('🔧 Could not load validations:', validationErr);
            // Continue with reports only
          }
        }
        
        setReports(reportsWithValidations as ReportWithValidation[])
        setError(null)
      } catch (e) {
        console.error('🔧 Failed to load reports:', e);
        setError(e instanceof Error ? e : new Error('Failed to load reports'))
      } finally {
        setLoading(false)
      }
    }

    // Initial load
    loadReports()

    // Set up realtime subscription
    const subscription = supabase
      .channel('reports')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'reports',
      }, async (payload) => {
        if (payload.eventType === 'INSERT') {
          const newReport = payload.new as ReportWithValidation
          if (!options?.status || options.status.includes(newReport.status)) {
            setReports(current => [...current, newReport])
          }
        } else if (payload.eventType === 'UPDATE') {
          setReports(current =>
            current.map(report =>
              report.id === (payload.new as ReportWithValidation).id 
                ? { ...report, ...(payload.new as ReportWithValidation) } 
                : report
            )
          )
        } else if (payload.eventType === 'DELETE') {
          setReports(current =>
            current.filter(report => report.id !== (payload.old as ReportWithValidation).id)
          )
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(subscription)
    }
  }, [options?.status, options?.withValidations])

  return { reports, loading, error }
}

export function useReportSubmission() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const submitReport = async (input: ReportInput) => {
    setLoading(true)
    setError(null)

    try {
      let mediaUrl: string | undefined

      // Handle media upload if present
      if (input.media_file) {
        const fileName = `${Date.now()}-${input.media_file instanceof File ? input.media_file.name : 'blob'}`
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('reports-media')
          .upload(`reports/${fileName}`, input.media_file)

        if (uploadError) throw uploadError

        const { data: urlData } = supabase.storage
          .from('reports-media')
          .getPublicUrl(`reports/${fileName}`)

        mediaUrl = urlData.publicUrl
      }

      // Create report with PostGIS point
      const { data: report, error: reportError } = await supabase
        .from('reports')
        .insert({
          description: input.description,
          location: `POINT(${input.location.longitude} ${input.location.latitude})`,
          media_url: mediaUrl,
          status: 'pending'
        })
        .select()
        .single()

      if (reportError) throw reportError
      return report
    } catch (e) {
      const error = e instanceof Error ? e : new Error('Failed to submit report')
      setError(error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  return { submitReport, loading, error }
}

export function useReportValidation() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const validateReport = async (input: ValidationInput) => {
    setLoading(true)
    setError(null)

    try {
      const { data, error: validationError } = await supabase
        .from('report_validations')
        .insert({
          report_id: input.report_id,
          validator_id: (await supabase.auth.getUser()).data.user?.id,
          is_valid: input.is_valid,
          comment: input.comment
        })
        .select()
        .single()

      if (validationError) throw validationError
      return data
    } catch (e) {
      const error = e instanceof Error ? e : new Error('Failed to validate report')
      setError(error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  return { validateReport, loading, error }
}

export function useReportStatus() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const updateStatus = async (reportId: string, status: ReportStatus) => {
    setLoading(true)
    setError(null)

    try {
      const { data, error: updateError } = await supabase
        .from('reports')
        .update({ status })
        .eq('id', reportId)
        .select()
        .single()

      if (updateError) throw updateError
      return data
    } catch (e) {
      const error = e instanceof Error ? e : new Error('Failed to update report status')
      setError(error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  return { updateStatus, loading, error }
}