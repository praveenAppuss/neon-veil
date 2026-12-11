import { API_PATHS, type ApiHealthResponse } from '@neon-veil/shared';
import { apiClient } from './apiClient';

export async function fetchApiHealth(): Promise<ApiHealthResponse> {
  const response = await apiClient.get<ApiHealthResponse>(API_PATHS.health);
  return response.data;
}
