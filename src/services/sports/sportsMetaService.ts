import { apiClient } from "../common/apiClient";
import type { SportMeta } from "../../types/api";
import { createTtlResourceCache } from "./sportsCache";

const sportsMetaCache = createTtlResourceCache(
  () => apiClient.get<SportMeta[]>("/sports/meta")
);

export const sportsMetaService = {
  /** GET /api/sports/meta — list of all active sports (cached in-memory with 5m TTL) */
  async getSportsMeta(forceRefresh = false): Promise<SportMeta[]> {
    return sportsMetaCache.get(forceRefresh);
  },

  invalidateSportsMetaCache(): void {
    sportsMetaCache.invalidate();
  },

  async createSport(sport: Omit<SportMeta, "id">): Promise<SportMeta> {
    const created = await apiClient.post<SportMeta>("/sports/meta", sport);
    sportsMetaCache.invalidate();
    return created;
  },

  async updateSport(id: number, sport: Omit<SportMeta, "id">): Promise<SportMeta> {
    const updated = await apiClient.put<SportMeta>(`/sports/meta/${id}`, sport);
    sportsMetaCache.invalidate();
    return updated;
  },

  async deleteSport(id: number): Promise<void> {
    await apiClient.delete(`/sports/meta/${id}`);
    sportsMetaCache.invalidate();
  },
};
