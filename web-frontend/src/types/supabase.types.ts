export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      reports: {
        Row: {
          id: number
          created_at: string
          updated_at: string
          description: string
          hazard_type: string | null
          severity: string | null
          location: any // PostGIS geography type
          latitude: number | null
          longitude: number | null
          contact_name: string | null
          contact_phone: string | null
          media_url: string | null
          status: 'pending' | 'validated' | 'resolved' | 'false'
          admin_notes: string | null
          validation_source: string | null
        }
        Insert: {
          id?: number
          created_at?: string
          updated_at?: string
          description: string
          hazard_type?: string | null
          severity?: string | null
          location?: any
          latitude?: number | null
          longitude?: number | null
          contact_name?: string | null
          contact_phone?: string | null
          media_url?: string | null
          status?: 'pending' | 'validated' | 'resolved' | 'false'
          admin_notes?: string | null
          validation_source?: string | null
        }
        Update: {
          id?: number
          created_at?: string
          updated_at?: string
          description?: string
          hazard_type?: string | null
          severity?: string | null
          location?: any
          latitude?: number | null
          longitude?: number | null
          contact_name?: string | null
          contact_phone?: string | null
          media_url?: string | null
          status?: 'pending' | 'validated' | 'resolved' | 'false'
          admin_notes?: string | null
          validation_source?: string | null
        }
      }
      reports_validation: {
        Row: {
          id: number
          report_id: number
          created_at: string
          is_valid: boolean | null
          confidence: number | null
          source: string | null
          comment: string | null
          validated_by: string | null
        }
        Insert: {
          id?: number
          report_id: number
          created_at?: string
          is_valid?: boolean | null
          confidence?: number | null
          source?: string | null
          comment?: string | null
          validated_by?: string | null
        }
        Update: {
          id?: number
          report_id?: number
          created_at?: string
          is_valid?: boolean | null
          confidence?: number | null
          source?: string | null
          comment?: string | null
          validated_by?: string | null
        }
      }
      validations: {
        Row: {
          id: string
          report_id: string
          confidence_score: number
          model_output: Json
          created_at: string
        }
        Insert: {
          id?: string
          report_id: string
          confidence_score: number
          model_output: Json
          created_at?: string
        }
        Update: {
          id?: string
          report_id?: string
          confidence_score?: number
          model_output?: Json
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}