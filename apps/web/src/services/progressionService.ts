import { API_PATHS_PROGRESSION, type PlayerProgressionSnapshot } from '@neon-veil/shared';
import { apiClient } from './apiClient';

export interface BackendProgressionPayload {
  total_xp: number;
  level: number;
  completed_mission_ids: string[];
  current_mission_id: string;
  missions_completed_count: number;
  total_eliminations: number;
}

export interface RecordMissionCompletionRequest {
  mission_id: string;
  xp_earned: number;
  enemies_eliminated: number;
  next_mission_id: string | null;
}

function mapFromBackend(data: BackendProgressionPayload): PlayerProgressionSnapshot {
  return {
    totalXp: data.total_xp,
    level: data.level,
    completedMissionIds: data.completed_mission_ids,
    currentMissionId: data.current_mission_id,
    missionsCompletedCount: data.missions_completed_count,
    totalEliminations: data.total_eliminations,
  };
}

export async function fetchBackendProgression(): Promise<PlayerProgressionSnapshot> {
  const response = await apiClient.get<BackendProgressionPayload>(API_PATHS_PROGRESSION.get);
  return mapFromBackend(response.data);
}

export async function syncMissionCompletionToBackend(
  payload: RecordMissionCompletionRequest,
): Promise<PlayerProgressionSnapshot> {
  const response = await apiClient.post<BackendProgressionPayload>(
    API_PATHS_PROGRESSION.completeMission,
    payload,
  );
  return mapFromBackend(response.data);
}
