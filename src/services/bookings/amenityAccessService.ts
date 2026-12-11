import { apiClient } from "../common/apiClient";

export interface AmenityBlock {
  id: number;
  residentId: number;
  residentName: string | null;
  flatNo: string | null;
  tower: string | null;
  wholeFlat: boolean;
  resourceId: number | null;
  resourceName: string | null;
  reason: string;
  blockedUntil: string | null;
  createdBy: string | null;
  createdAt: string;
  liftedAt: string | null;
}

export interface AmenityBlockInput {
  residentId: number;
  wholeFlat: boolean;
  resourceId?: number;
  reason: string;
  until?: string;
}

export interface BookingInvite {
  id: number;
  bookingId: number;
  inviteeId: number;
  inviteeName: string | null;
  status: "INVITED" | "ACCEPTED" | "DECLINED";
}

export interface InviteView {
  invite: BookingInvite;
  amenity: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  host: string | null;
}

const BASE = "/amenity-access";

export const amenityAccessService = {
  blocks: () => apiClient.get<AmenityBlock[]>(`${BASE}/blocks`),
  block: (input: AmenityBlockInput) => apiClient.post<AmenityBlock>(`${BASE}/blocks`, input),
  lift: (id: number) => apiClient.put<AmenityBlock>(`${BASE}/blocks/${id}/lift`, {}),

  invite: (bookingId: number, residentIds: number[]) => apiClient.post<BookingInvite[]>(`${BASE}/invites`, { bookingId, residentIds }),
  forBooking: (bookingId: number) => apiClient.get<BookingInvite[]>(`${BASE}/invites/booking/${bookingId}`),
  mine: () => apiClient.get<InviteView[]>(`${BASE}/invites/mine`),
  respond: (id: number, accept: boolean) => apiClient.put<BookingInvite>(`${BASE}/invites/${id}/respond`, { accept }),
};
