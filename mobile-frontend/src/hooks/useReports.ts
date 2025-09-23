import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import type { Report, ReportStatus, ReportWithValidation } from '../types/supabase'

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
        let query = supabase
          .from('reports')
          .select<any, ReportWithValidation>(options?.withValidations 
            ? '*, validations:report_validations(id, report_id, validator_id, is_valid, comment, created_at)' 
            : '*')
        
        if (options?.status?.length) {
          query = query.in('status', options.status)
        }

        // For now, we'll skip the spatial query until PostGIS is properly set up
        // TODO: Add spatial filtering when PostGIS functions are available

        const { data, error: err } = await query
        
        if (err) {
          console.error('Supabase query error:', err)
          throw err
        }
        
        setReports(data ?? [])
      } catch (e) {
        setError(e instanceof Error ? e : new Error('Failed to load reports'))
      } finally {
        setLoading(false)
      }
    }

    loadReports()

    // Set up realtime subscription
    const subscription = supabase
      .channel('reports-mobile')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'reports',
      }, (payload: any) => {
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
      subscription.unsubscribe()
    }
  }, [options?.status, options?.withValidations])

  return { reports, loading, error }
}