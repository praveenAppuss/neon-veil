import axios, { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@neon-veil/shared';
import { webConfig } from '../config/env';

export class ApiRequestError extends Error {
  public readonly statusCode?: number;
  public readonly code: string;

  constructor(message: string, code = 'API_REQUEST_FAILED', statusCode?: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export const apiClient = axios.create({
  baseURL: webConfig.apiBaseUrl,
  timeout: 6000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export function setApiAuthToken(token: string | null): void {
  if (token) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common.Authorization;
  }
}

export function getApiAuthToken(): string | null {
  const header = apiClient.defaults.headers.common.Authorization;
  if (typeof header === 'string' && header.toLowerCase().startsWith('bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const statusCode = error.response?.status;
    const serverError = error.response?.data?.error;
    const message =
      serverError?.message ||
      (error.code === 'ECONNABORTED'
        ? 'API request timed out.'
        : error.message || 'Unable to reach NEON VEIL API.');
    const code = serverError?.code || error.code || 'NETWORK_ERROR';

    return Promise.reject(new ApiRequestError(message, code, statusCode));
  },
);
