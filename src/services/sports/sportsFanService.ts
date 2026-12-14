import { apiClient } from "../common/apiClient";
import type {
  FanLeaderboardEntry,
  FanMatchCard,
  FanPickRequest,
  FanPickResponse,
  FanProfile,
  SquadAppearanceGridResponse,
} from "../../types/sports-fan";

export type FanMatchFilter = "ALL" | "OPEN" | "LIVE" | "COMPLETED";

export const sportsFanService = {
  getMatches(filter: FanMatchFilter = "ALL", sport: string = "CRICKET"): Promise<FanMatchCard[]> {
    return apiClient.get<FanMatchCard[]>(`/api/sports/fan-picks/matches?filter=${filter}&sport=${encodeURIComponent(sport)}`);
  },

  submitPick(payload: FanPickRequest): Promise<FanPickResponse> {
    return apiClient.post<FanPickResponse>("/api/sports/fan-picks", payload);
  },

  withdrawPick(matchId: number): Promise<void> {
    return apiClient.delete(`/api/sports/fan-picks/${matchId}`);
  },

  getLeaderboard(communityId?: number): Promise<FanLeaderboardEntry[]> {
    const query = communityId ? `?communityId=${communityId}` : "";
    return apiClient.get<FanLeaderboardEntry[]>(`/api/sports/fan-picks/leaderboard${query}`);
  },

  getMyProfile(): Promise<FanProfile> {
    return apiClient.get<FanProfile>("/api/sports/fan-picks/me");
  },

  resolveMatch(matchId: number): Promise<void> {
    return apiClient.post(`/api/sports/fan-picks/matches/${matchId}/resolve`);
  },

  getSquadAppearances(configId: number): Promise<SquadAppearanceGridResponse> {
    return apiClient.get<SquadAppearanceGridResponse>(`/api/sports/fan-picks/squad-appearances?configId=${configId}`);
  },
};
