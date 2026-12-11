import { apiClient } from "../common/apiClient";

const API_BASE = '/api/dsa';

export interface SlotResult {
  availableSlots: number[][];
  mergedBlocked: number[][];
  totalAvailableMinutes: number;
}

export interface PathResult {
  path: string[];
  totalWeight: number;
  found: boolean;
  message: string;
}

export interface GraphInfo {
  nodes: string[];
  edges: { from: string; to: string; weight: number; heavyAllowed: boolean }[];
}

export interface TopSociety {
  societyId: number;
  name: string;
  count: number;
}

export interface StreamStats {
  totalEvents: number;
  activeSocieties: number;
  windowSeconds: number;
}

export interface CacheStats {
  size: number;
  tagCount: number;
  expired: number;
  maxSize: number;
}

// Interval Merging
export const findAvailableSlots = (bookings: number[][], blackouts: number[][], dayStartMinute: number, dayEndMinute: number, minDurationMinutes: number) =>
  apiClient.post<SlotResult>(`${API_BASE}/intervals/available-slots`, { bookings, blackouts, dayStartMinute, dayEndMinute, minDurationMinutes });

// Graph Routing
export const findShortestPath = (source: string, destination: string, isHeavyVehicle: boolean) =>
  apiClient.post<PathResult>(`${API_BASE}/graph/shortest-path`, { source, destination, isHeavyVehicle });

export const getGraphNodes = () =>
  apiClient.get<GraphInfo>(`${API_BASE}/graph/nodes`);

// Stream Top-K
export const ingestEvents = (events: { societyId: number; societyName: string; visitorType: string }[]) =>
  apiClient.post<{ ingested: number; stats: StreamStats }>(`${API_BASE}/stream/ingest`, { events });

export const getTopK = (k: number) =>
  apiClient.get<{ topK: TopSociety[]; stats: StreamStats }>(`${API_BASE}/stream/top-k`, { params: { k } });

export const clearStream = () =>
  apiClient.post(`${API_BASE}/stream/clear`);

// Tagged TTL Cache
export const cachePut = (key: string, value: string, ttlMs: number, tags: string[]) =>
  apiClient.post(`${API_BASE}/cache/put`, { key, value, ttlMs, tags });

export const cacheGet = (key: string) =>
  apiClient.get<{ key: string; found: boolean; value: string }>(`${API_BASE}/cache/get`, { params: { key } });

export const invalidateTag = (tag: string) =>
  apiClient.delete<{ tag: string; keysInvalidated: number }>(`${API_BASE}/cache/invalidate-tag`, { params: { tag } });

export const getCacheStats = () =>
  apiClient.get<CacheStats>(`${API_BASE}/cache/stats`);

export const clearCache = () =>
  apiClient.post(`${API_BASE}/cache/clear`);
