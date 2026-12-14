import {
  API_PATHS_ADMIN,
  type AdminSecurityOverviewResponse,
  type ModerationActionRequest,
  type PlayerSecuritySummary,
  type RestrictedAccountSummary,
} from '@neon-veil/shared';
import { apiClient } from './apiClient';

export async function fetchAdminSecurityOverview(): Promise<AdminSecurityOverviewResponse> {
  const response = await apiClient.get<AdminSecurityOverviewResponse>(
    API_PATHS_ADMIN.securityOverview,
  );
  return response.data;
}

export async function fetchPlayerSecurityHistory(userId: number): Promise<PlayerSecuritySummary> {
  const response = await apiClient.get<PlayerSecuritySummary>(
    API_PATHS_ADMIN.playerSecurity(userId),
  );
  return response.data;
}

export async function restrictPlayerAccount(
  payload: ModerationActionRequest,
): Promise<RestrictedAccountSummary> {
  const response = await apiClient.post<RestrictedAccountSummary>(
    API_PATHS_ADMIN.restrictPlayer,
    payload,
  );
  return response.data;
}

export async function liftPlayerRestriction(payload: {
  target_user_id: number;
  reason: string;
}): Promise<RestrictedAccountSummary> {
  const response = await apiClient.post<RestrictedAccountSummary>(
    API_PATHS_ADMIN.liftRestriction,
    payload,
  );
  return response.data;
}
