export type Database = {
  public: {
    Tables: {
      reports: {
        Row: {
          id: string
          description: string
          location: string
          media_url: string | null
          status: 'pending' | 'validated' | 'false' | 'resolved'
          created_at: string
          updated_at: string
          type?: string
          severity?: 'Low' | 'Medium' | 'High' | 'Critical'
          reporter_name?: string
          reporter_contact?: string
          address?: string
        }
      }
      report_validations: {
        Row: {
          id: string
          report_id: string
          validator_id: string
          is_valid: boolean
          comment?: string
          created_at: string
        }
      }
    }
  }
}