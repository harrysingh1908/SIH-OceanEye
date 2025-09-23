export type ReportStatus = 'pending' | 'validated' | 'false' | 'resolved';

export interface LocationPoint {
  latitude: number;
  longitude: number;
}

export interface Report {
  id: string;
  description: string;
  location: string; // PostGIS POINT type
  media_url?: string;
  status: ReportStatus;
  created_at: string;
  updated_at: string;
  type?: string;
  severity?: 'Low' | 'Medium' | 'High' | 'Critical';
  reporter_name?: string;
  reporter_contact?: string;
  address?: string;
}

export interface ReportValidation {
  id: string;
  report_id: string;
  validator_id: string;
  is_valid: boolean;
  comment?: string;
  created_at: string;
}

export interface ReportWithValidation extends Report {
  validations?: ReportValidation[];
}

export interface ValidationInput {
  report_id: string;
  is_valid: boolean;
  comment?: string;
}

export interface ReportInput {
  type?: string;
  description: string;
  location: LocationPoint;
  media_file?: File | Blob;
  severity?: string;
  reporter_name?: string;
  reporter_contact?: string;
  address?: string;
}