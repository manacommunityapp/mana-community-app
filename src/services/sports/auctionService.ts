import { apiClient } from "../common/apiClient";
import type {
  AuctionPlayer,
  AuctionTeam,
  AuctionBid,
  BidRequest,
  PlayerWithBidResponse,
  SoldPlayerRequest,
  AuctionUndoResponse,
} from "../../types/api";

export const auctionService = {
  async getActionHistory(configId: number): Promise<import("../../types/api").AuctionActionHistoryEntry[]> {
    if (!configId || configId <= 0) return [];
    return apiClient.get(`/auction/live/${configId}/history`);
  },
  /** GET /api/auction/live/{configId}/current-player */
  async getCurrentPlayer(configId: number): Promise<PlayerWithBidResponse> {
    return apiClient.get<PlayerWithBidResponse>(`/auction/live/${configId}/current-player`);
  },

  /** GET /api/auction/live/{configId}/players — all players in an auction */
  async getPlayers(configId: number): Promise<AuctionPlayer[]> {
    return apiClient.get<AuctionPlayer[]>(`/auction/live/${configId}/players`);
  },

  /** GET /api/auction/teams/{configId} — team summaries with budgets */
  async getTeamsSummary(configId: number): Promise<AuctionTeam[]> {
    return apiClient.get<AuctionTeam[]>(`/auction/teams/${configId}`);
  },

  /** POST /api/auction/live/bid — place a bid on the current player */
  async placeBid(data: BidRequest): Promise<AuctionBid> {
    return apiClient.post<AuctionBid>("/auction/live/bid", data);
  },

  /** POST /api/auction/live/sold — mark a player as sold to a team */
  async soldPlayer(playerId: number, teamId: number, rtmUsed?: boolean): Promise<AuctionPlayer> {
    const data: SoldPlayerRequest = { playerId, teamId, rtmUsed: Boolean(rtmUsed) };
    return apiClient.post<AuctionPlayer>("/auction/live/sold", data);
  },

  /** POST /api/auction/live/assign — give a player to a team at an entered amount, without bidding */
  async assignPlayer(playerId: number, teamId: number, amount: number): Promise<AuctionPlayer> {
    return apiClient.post<AuctionPlayer>("/auction/live/assign", { playerId, teamId, amount });
  },

  /** POST /api/auction/live/{configId}/requeue-unsold — bring PASSED players back to queue */
  async requeueUnsold(configId: number): Promise<{ requeuedCount: number }> {
    return apiClient.post<{ requeuedCount: number }>(`/auction/live/${configId}/requeue-unsold`, {});
  },

  /** POST /api/auction/live/{configId}/reset — reset player and budget state for testing */
  async resetAuction(configId: number): Promise<{ configId: number; status: string; playersReset: number; bidsCleared: number; teamsReset: number }> {
    return apiClient.post(`/auction/live/${configId}/reset`, {});
  },

  /** POST /api/auction/live/{playerId}/withdraw — remove a player and refund/release team funds */
  async withdrawPlayer(playerId: number): Promise<void> {
    await apiClient.post(`/auction/live/${playerId}/withdraw`, {});
  },

  /** POST /api/auction/live/{configId}/undo — revert the latest live bid/result */
  async undoLastAction(configId: number): Promise<AuctionUndoResponse> {
    return apiClient.post<AuctionUndoResponse>(`/auction/live/${configId}/undo`, {});
  },

  /** POST /api/auction/config/{configId}/players/upload — upload CSV/Excel of players */
  async uploadPlayers(configId: number, file: File): Promise<string> {
    const form = new FormData();
    form.append("file", file);
    return apiClient.postForm<string>(`/auction/config/${configId}/players/upload`, form);
  },

  /** POST /api/auction/config/{configId}/players — create a single player */
  async createPlayer(configId: number, data: import("../../types/api").AuctionPlayerRequest): Promise<AuctionPlayer> {
    return apiClient.post<AuctionPlayer>(`/auction/config/${configId}/players`, data);
  },

  /** POST /api/auction/teams — create a new team */
  async createTeam(data: import("../../types/api").AuctionTeamRequest): Promise<AuctionTeam> {
    return apiClient.post<AuctionTeam>("/auction/teams", data);
  },

  /** PUT /api/auction/teams/{teamId}/branding — update team logo, emoji, or jersey color */
  async updateTeamBranding(
    teamId: number,
    data: { logoUrl?: string; logoEmoji?: string; colorHex?: string }
  ): Promise<AuctionTeam> {
    return apiClient.put<AuctionTeam>(`/auction/teams/${teamId}/branding`, data);
  },

  /** GET /api/auction/live/{configId}/random-player — pick random QUEUED player */
  async getRandomPlayer(configId: number): Promise<PlayerWithBidResponse> {
    return apiClient.get<PlayerWithBidResponse>(`/auction/live/${configId}/random-player`);
  },

  /** POST /api/auction/live/{playerId}/pass — pass current player */
  async passPlayer(playerId: number): Promise<AuctionPlayer> {
    return apiClient.post<AuctionPlayer>(`/auction/live/${playerId}/pass`);
  },

  /** PUT /api/auction/config/{configId} — update an auction config */
  async updateConfig(configId: number, data: import("../../types/api").AuctionConfigRequest): Promise<any> {
    return apiClient.put(`/auction/config/${configId}`, data);
  },

  /** POST /api/auction/config — create a new auction config */
  async createConfig(data: import("../../types/api").AuctionConfigRequest): Promise<any> {
    return apiClient.post("/auction/config", data);
  },

  /** GET /api/auction/config/all — get all auction configs for user's community across all sports */
  async getAllCommunityConfigs(): Promise<import("../../types/api").AuctionConfigResponse[]> {
    return apiClient.get<import("../../types/api").AuctionConfigResponse[]>("/auction/config/all");
  },

  /** GET /api/auction/config?sportId={sportId} — get all auction configs for a sport */
  async getConfigs(sportId: number): Promise<import("../../types/api").AuctionConfigResponse[]> {
    return apiClient.get<import("../../types/api").AuctionConfigResponse[]>(`/auction/config?sportId=${sportId}`);
  },

  /** GET /api/auction/config/{configId} — get an auction config */
  async getConfig(configId: number): Promise<import("../../types/api").AuctionConfigResponse> {
    return apiClient.get<import("../../types/api").AuctionConfigResponse>(`/auction/config/${configId}`);
  },

  /** PUT /api/auction/config/{configId}/status — update status */
  async updateStatus(configId: number, status: string): Promise<any> {
    return apiClient.put(`/auction/config/${configId}/status?status=${status}`);
  },

  /** GET /api/auction/config/check — check if any config exists for user's community (optionally filtered by sportId) */
  async checkConfigExists(sportId?: number): Promise<{ configExists: boolean; configCount: number; communityId: number }> {
    const query = sportId != null ? `?sportId=${sportId}` : "";
    return apiClient.get(`/auction/config/check${query}`);
  },

  /** GET /api/auction/config/{configId}/stats — get auction stats */
  async getAuctionStats(configId: number, fresh = false): Promise<import("../../types/api").AuctionStatsResponse> {
    // `fresh` skips the one-second reuse of an identical request, for a read right after a draw.
    return apiClient.get<import("../../types/api").AuctionStatsResponse>(`/auction/config/${configId}/stats`, fresh ? { bypassCache: true } : undefined);
  },

  /** GET /api/auction/config/{configId}/registration-count — get confirmed registration count */
  async getRegistrationCount(configId: number): Promise<number> {
    return apiClient.get<number>(`/auction/config/${configId}/registration-count`);
  },

  /** GET /api/auction/live/bids/{playerId} — get bid history for a player */
  async getBidHistory(playerId: number): Promise<import("../../types/api").AuctionBidResponse[]> {
    return apiClient.get(`/auction/live/bids/${playerId}`);
  },

  /** GET /api/auction/teams/{configId}/all — every team, including those without a confirmed captain */
  async getAllTeams(configId: number): Promise<AuctionTeam[]> {
    return apiClient.get<AuctionTeam[]>(`/auction/teams/${configId}/all`, { bypassCache: true });
  },

  /** PUT /api/auction/teams/{teamId}/captain — assign or replace a team's captain */
  async assignCaptain(teamId: number, userId: number): Promise<AuctionTeam> {
    return apiClient.put<AuctionTeam>(`/auction/teams/${teamId}/captain?userId=${userId}`);
  },

  /** DELETE /api/auction/teams/{teamId}/captain — withdraw a team's captain */
  async withdrawCaptain(teamId: number): Promise<AuctionTeam> {
    return apiClient.delete(`/auction/teams/${teamId}/captain`);
  },

  /** GET /api/auction/teams/{teamId}/contacts — names, flats and phones of a squad (organisers only) */
  async getTeamContacts(teamId: number): Promise<Array<{ playerId: number | null; name: string; flatNumber: string | null; phone: string | null; captain: boolean }>> {
    return apiClient.get(`/auction/teams/${teamId}/contacts`, { bypassCache: true });
  },

  /** GET /api/auction/teams/nominated/{eventId} — get nominated captains */
  async getNominatedCaptains(eventId: number): Promise<AuctionTeam[]> {
    return apiClient.get<AuctionTeam[]>(`/auction/teams/nominated/${eventId}`, { bypassCache: true });
  },

  /** PUT /api/auction/teams/{teamId}/confirm-captain — confirm captain by team ID */
  async confirmCaptainByTeamId(teamId: number, confirm: boolean): Promise<AuctionTeam> {
    return apiClient.put<AuctionTeam>(`/auction/teams/${teamId}/confirm-captain?confirm=${confirm}`);
  },

  /** POST /api/auction/teams/nominate — nominate captain */
  async nominateCaptain(eventId: number, nominate: boolean, teamName?: string): Promise<AuctionTeam> {
    let url = `/auction/teams/nominate?eventId=${eventId}&nominate=${nominate}`;
    if (teamName) url += `&teamName=${encodeURIComponent(teamName)}`;
    return apiClient.post<AuctionTeam>(url, {});
  },

  /** GET /api/auction/teams/captain/mine — get my captain nominations */
  async getCaptainRegistration(): Promise<AuctionTeam[]> {
    return apiClient.get<AuctionTeam[]>("/auction/teams/captain/mine");
  },

  /** POST /api/auction/watch/{configId} — add auction to watch list */
  async watchAuction(configId: number): Promise<{ message: string; configId: number }> {
    return apiClient.post(`/auction/watch/${configId}`, {});
  },

  /** DELETE /api/auction/watch/{configId} — remove auction from watch list */
  async unwatchAuction(configId: number): Promise<{ message: string; configId: number }> {
    return apiClient.delete(`/auction/watch/${configId}`);
  },

  /** GET /api/auction/watch — list user's watched auctions */
  async getWatchList(): Promise<{ id: number; configId: number; seasonName: string; status: string; createdAt: string }[]> {
    return apiClient.get("/auction/watch");
  },

  /** GET /api/auction/watch/{configId}/status — check if watching */
  async getWatchStatus(configId: number): Promise<{ watching: boolean; watcherCount: number }> {
    return apiClient.get(`/auction/watch/${configId}/status`);
  },

  /** DELETE /api/auction/teams/{teamId}/leave — leave a team */
  async leaveTeam(teamId: number): Promise<void> {
    return apiClient.delete(`/auction/teams/${teamId}/leave`);
  },

  /** DELETE /api/auction/teams/{teamId}/dissolve — dissolve a team (owner only) */
  async dissolveTeam(teamId: number): Promise<void> {
    return apiClient.delete(`/auction/teams/${teamId}/dissolve`);
  },
};
