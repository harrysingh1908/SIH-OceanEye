export type ReportStatus = 'pending' | 'validated' | 'false' | 'resolved';

export interface Report {
  id: string;
  description: string;
  location: {
    latitude: number;
    longitude: number;
  };
  media_url?: string;
  status: ReportStatus;
  created_at: string;
  updated_at: string;
}

export interface AIValidation {
  id: string;
  report_id: string;
  confidence_score: number;
  model_output: {
    classification: string;
    confidence: number;
    metadata?: Record<string, any>;
  };
  created_at: string;
}

export interface ReportWithValidation extends Report {
  validation?: AIValidation;
}

export interface ReportInput {
  description: string;
  location: {
    latitude: number;
    longitude: number;
  };
  media_file?: File | Blob;
}