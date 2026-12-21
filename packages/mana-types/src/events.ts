/** Event fields needed by the community-admin read-only schedule. */
export interface CommunityEventSummary {
  id: number;
  title: string;
  type?: string;
  category?: string;
  startDate: string;
  endDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  location?: string;
  venue?: string | null;
  status?: string | null;
  attendees?: number;
  capacity?: number | null;
  communityId?: number;
}

export interface ResidentEventRegistration {
  id: number;
  activityId?: string | null;
  activityTitle: string;
  category?: string | null;
  eventDate?: string | null;
  eventTime?: string | null;
  venue?: string | null;
  devoteeCount?: number | null;
  status: string;
  bookingFee?: number | null;
  paymentStatus?: string | null;
  createdAt?: string;
}
