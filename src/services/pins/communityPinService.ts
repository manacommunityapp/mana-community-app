import { apiClient } from "../common/apiClient";

export type PinCategory =
  | "ALL"
  | "ALERTS"
  | "SPORTS"
  | "HELP_NEEDED"
  | "OFFERS"
  | "CARPOOL"
  | "LOST_FOUND"
  | "GENERAL";

export interface CommunityPin {
  id: number;
  communityId: number;
  authorId: number;
  authorName: string;
  flatNumber?: string;
  category: string;
  content: string;
  imageUrl?: string;
  externalLink?: string;
  expiresAt: string;
  isClosed: boolean;
  closedAt?: string;
  likesCount: number;
  createdAt: string;
  isExpired?: boolean;
}

export interface CreatePinPayload {
  category: string;
  content: string;
  imageUrl?: string;
  externalLink?: string;
  durationHours?: number;
}

const PINS_CACHE_TTL_MS = 10_000;
const pinsCache = new Map<string, { data: CommunityPin[]; ts: number }>();
const pinsInFlight = new Map<string, Promise<CommunityPin[]>>();

function clearPinsCacheForCommunity(communityId: number): void {
  const prefix = `${communityId}:`;
  for (const key of Array.from(pinsCache.keys())) {
    if (key.startsWith(prefix)) pinsCache.delete(key);
  }
  for (const key of Array.from(pinsInFlight.keys())) {
    if (key.startsWith(prefix)) pinsInFlight.delete(key);
  }
}

export const communityPinService = {
  async getPins(communityId: number, category?: string, forceRefresh = false): Promise<CommunityPin[]> {
    const normalizedCat = category || "ALL";
    const cacheKey = `${communityId}:${normalizedCat}`;
    const now = Date.now();
    if (!forceRefresh) {
      const cached = pinsCache.get(cacheKey);
      if (cached && now - cached.ts < PINS_CACHE_TTL_MS) {
        return cached.data;
      }
      const pending = pinsInFlight.get(cacheKey);
      if (pending) {
        return pending;
      }
    }

    const params = category && category !== "ALL" ? { category } : undefined;
    const req = apiClient
      .get<CommunityPin[]>(`/communities/${communityId}/pins`, { params })
      .then((res) => {
        const list = ((res as any)?.data ?? res ?? []) as CommunityPin[];
        pinsCache.set(cacheKey, { data: list, ts: Date.now() });
        return list;
      })
      .finally(() => {
        pinsInFlight.delete(cacheKey);
      });
    pinsInFlight.set(cacheKey, req);
    return req;
  },

  async createPin(communityId: number, payload: CreatePinPayload): Promise<CommunityPin> {
    clearPinsCacheForCommunity(communityId);
    const res = await apiClient.post<CommunityPin>(`/communities/${communityId}/pins`, payload);
    return (res as any)?.data ?? res;
  },

  async closePin(communityId: number, pinId: number): Promise<CommunityPin> {
    clearPinsCacheForCommunity(communityId);
    const res = await apiClient.post<CommunityPin>(`/communities/${communityId}/pins/${pinId}/close`, {});
    return (res as any)?.data ?? res;
  },

  async likePin(communityId: number, pinId: number): Promise<CommunityPin> {
    clearPinsCacheForCommunity(communityId);
    const res = await apiClient.post<CommunityPin>(`/communities/${communityId}/pins/${pinId}/like`, {});
    return (res as any)?.data ?? res;
  },
};
