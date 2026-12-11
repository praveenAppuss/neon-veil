export type DatabaseConnectionState = 'connected' | 'unavailable';

export interface DatabaseHealthStatus {
  configured_dialect: string;
  connected: boolean;
  status: DatabaseConnectionState;
  detail?: string;
}

export interface ApiHealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  database: DatabaseHealthStatus;
}

export interface ApiErrorDetail {
  code: string;
  message: string;
  request_id?: string;
}

export interface ApiErrorResponse {
  error: ApiErrorDetail;
}
