import { API_PATHS_AUTH, type AuthUserSummary } from '@neon-veil/shared';
import { apiClient, setApiAuthToken } from './apiClient';

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  user: AuthUserSummary;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export async function registerAccount(payload: RegisterPayload): Promise<AuthTokenResponse> {
  const response = await apiClient.post<AuthTokenResponse>(API_PATHS_AUTH.register, payload);
  setApiAuthToken(response.data.access_token);
  return response.data;
}

export async function loginAccount(payload: LoginPayload): Promise<AuthTokenResponse> {
  const response = await apiClient.post<AuthTokenResponse>(API_PATHS_AUTH.login, payload);
  setApiAuthToken(response.data.access_token);
  return response.data;
}

export async function fetchCurrentUser(): Promise<AuthUserSummary> {
  const response = await apiClient.get<AuthUserSummary>(API_PATHS_AUTH.me);
  return response.data;
}

export function logoutSession(): void {
  setApiAuthToken(null);
}
