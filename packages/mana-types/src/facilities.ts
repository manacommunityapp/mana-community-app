/** Read-only facility projection used by the community-admin portal. */
export interface CommunityFacilitySummary {
  id: number;
  name: string;
  categoryName?: string | null;
  description?: string | null;
  capacity?: number | null;
  location?: string | null;
  building?: string | null;
  floor?: string | null;
  openTime?: string | null;
  closeTime?: string | null;
  status?: string | null;
  totalBookings?: number;
  activeBookings?: number;
}

export interface ResidentFacilityBooking {
  id: number;
  bookingNumber?: string | null;
  resourceId: number;
  resourceName: string;
  resourceCategory?: string | null;
  bookingDate: string;
  startTime?: string | null;
  endTime?: string | null;
  purpose?: string | null;
  numberOfGuests?: number | null;
  status: string;
  approvalStatus?: string | null;
  totalAmount?: number | null;
  paymentStatus?: string | null;
  cancellationReason?: string | null;
  refundAmount?: number | null;
  cancellationFee?: number | null;
  createdAt?: string;
}
