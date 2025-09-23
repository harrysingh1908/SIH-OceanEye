import { Database } from './supabase.types.ts'

type DbReport = Database['public']['Tables']['reports']['Row']
type DbValidation = Database['public']['Tables']['reports_validation']['Row']

export type LocationPoint = {
  latitude: number
  longitude: number
}

// Convert database report to frontend type
export type Report = Omit<DbReport, 'location'> & {
  location: LocationPoint
  media_url?: string;
}

export type ReportValidation = DbValidation

export type ReportWithValidation = Report & {
  validations?: ReportValidation[]
}

export interface ValidationInput {
  report_id: number;
  is_valid: boolean;
  comment?: string;
}

export type ReportStatus = Report['status']

// For submitting new reports
export type ReportInput = {
  description: string
  location: LocationPoint
  media_file?: File | Blob
}