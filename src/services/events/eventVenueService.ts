import { apiClient } from "../common/apiClient";

export interface EventZoneDto {
  id: string;
  name: string;
  capacity: number;
  occupied: number;
  type: string;
  color: string;
}

export interface EventFacilityDto {
  name: string;
  status: "ok" | "warning" | "error";
  note: string;
}

export interface EventVenueConfigDto {
  id?: number;
  eventId?: number;
  communityId?: number;
  venueName?: string;
  zonesJson?: string;
  facilitiesJson?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** @deprecated Sample layout kept only for reference; no longer returned as a fallback. */
export const DEFAULT_ZONES: EventZoneDto[] = [];
/** @deprecated Sample layout kept only for reference; no longer returned as a fallback. */
export const DEFAULT_FACILITIES: EventFacilityDto[] = [];

function parseJsonArray<T>(raw: string | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export const eventVenueService = {
  /**
   * Loads the persisted venue configuration. Network/server failures propagate so the UI can
   * show an error rather than fabricated occupancy numbers.
   */
  async getVenueConfig(eventId?: number, communityId?: number): Promise<{
    id?: number;
    venueName: string;
    zones: EventZoneDto[];
    facilities: EventFacilityDto[];
  }> {
    const params = new URLSearchParams();
    if (eventId) params.append("eventId", String(eventId));
    if (communityId) params.append("communityId", String(communityId));
    const qs = params.toString();

    const res = await apiClient.get<EventVenueConfigDto>(`/events/venues/config${qs ? `?${qs}` : ""}`);
    if (!res) {
      return { venueName: "", zones: [], facilities: [] };
    }
    return {
      id: res.id,
      venueName: res.venueName || "",
      zones: parseJsonArray<EventZoneDto>(res.zonesJson),
      facilities: parseJsonArray<EventFacilityDto>(res.facilitiesJson),
    };
  },

  async saveVenueConfig(data: {
    id?: number;
    eventId?: number;
    communityId?: number;
    venueName?: string;
    zones: EventZoneDto[];
    facilities: EventFacilityDto[];
  }): Promise<EventVenueConfigDto> {
    const payload: EventVenueConfigDto = {
      id: data.id,
      eventId: data.eventId,
      communityId: data.communityId,
      venueName: data.venueName,
      zonesJson: JSON.stringify(data.zones),
      facilitiesJson: JSON.stringify(data.facilities),
    };
    return apiClient.post<EventVenueConfigDto>("/events/venues/config", payload);
  },
};
