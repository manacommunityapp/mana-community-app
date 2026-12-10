import { apiClient } from "../common/apiClient";
import type { PlayerCategory } from "../../types/api";
import { createTtlResourceCache } from "./sportsCache";

const categoryCache = createTtlResourceCache(
  () => apiClient.get<PlayerCategory[]>("/player-categories")
);

export const playerCategoryService = {
  /** GET /api/player-categories — all player categories (cached in-memory with 5m TTL) */
  async getCategories(forceRefresh = false): Promise<PlayerCategory[]> {
    return categoryCache.get(forceRefresh);
  },

  invalidateCategoriesCache(): void {
    categoryCache.invalidate();
  },

  async createCategory(category: Omit<PlayerCategory, "id">): Promise<PlayerCategory> {
    const created = await apiClient.post<PlayerCategory>("/player-categories", category);
    categoryCache.invalidate();
    return created;
  },

  async updateCategory(id: number, category: Omit<PlayerCategory, "id">): Promise<PlayerCategory> {
    const updated = await apiClient.put<PlayerCategory>(`/player-categories/${id}`, category);
    categoryCache.invalidate();
    return updated;
  },

  async deleteCategory(id: number): Promise<void> {
    await apiClient.delete(`/player-categories/${id}`);
    categoryCache.invalidate();
  },
};
