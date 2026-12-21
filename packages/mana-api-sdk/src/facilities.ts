import type { CommunityFacilitySummary, PageResponse, ResidentFacilityBooking } from "@manacommunityapp/types";
import type { ApiClient } from "./http";

export interface CommunityFacilitiesApi {
  /** Uses the authenticated user's active community; callers cannot supply a tenant id. */
  getFacilities(): Promise<CommunityFacilitySummary[]>;
  /** Returns only the authenticated user's bookings in their active community. */
  getMyBookings(page?: number, size?: number): Promise<PageResponse<ResidentFacilityBooking>>;
  cancelMyBooking(id: number, reason?: string): Promise<ResidentFacilityBooking>;
}

export function createCommunityFacilitiesApi(client: ApiClient): CommunityFacilitiesApi {
  return {
    getFacilities: () => client.get<CommunityFacilitySummary[]>("/resource-booking/resources"),
    getMyBookings: (page = 0, size = 20) => client.get<PageResponse<ResidentFacilityBooking>>("/facilities/my-bookings", { params: { page, size } }),
    cancelMyBooking: (id, reason) => client.put(`/resource-booking/bookings/${id}/cancel`, { reason }),
  };
}
