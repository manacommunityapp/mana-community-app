import type { PageResponse } from "./api";

/** Minimal ticket projection for the community-admin complaints list. */
export interface CommunityComplaintSummary {
  id: number;
  ticketNumber: string;
  subject: string;
  category?: string | null;
  priority?: string | null;
  status: string;
  raisedByName?: string | null;
  assignedToName?: string | null;
  locationArea?: string | null;
  slaDueAt?: string | null;
  slaStatus?: string | null;
  createdAt: string;
}

export interface ResidentHelpdeskComment {
  id: number;
  message: string;
  authorId: number;
  authorName?: string | null;
  createdAt?: string;
}

export interface CommunityComplaintDetail extends CommunityComplaintSummary {
  description: string;
  adminRemarks?: string | null;
  holdReason?: string | null;
  comments?: ResidentHelpdeskComment[];
}

export type CommunityComplaintWorkingStatus = 'OPEN' | 'IN_PROGRESS' | 'ON_HOLD';

export interface ResidentHelpdeskTicket {
  id: number;
  ticketNumber: string;
  subject: string;
  description: string;
  category?: string | null;
  priority?: string | null;
  status: string;
  adminRemarks?: string | null;
  assignedToName?: string | null;
  slaDueAt?: string | null;
  preferredTimeSlot?: string | null;
  scheduledAt?: string | null;
  locationArea?: string | null;
  isEscalated?: boolean;
  satisfactionRating?: number | null;
  feedbackRemarks?: string | null;
  createdAt?: string;
  updatedAt?: string;
  comments?: ResidentHelpdeskComment[];
}

export interface CreateResidentHelpdeskTicket {
  subject: string;
  description: string;
  category?: 'GENERAL' | 'PLUMBING' | 'ELECTRICAL' | 'CARPENTRY' | 'SECURITY' | 'PARKING' | 'NOISE' | 'CLEANLINESS' | 'ELEVATOR' | 'OTHER';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  preferredTimeSlot?: string;
  locationArea?: string;
}

export type CommunityComplaintPage = PageResponse<CommunityComplaintSummary>;

export interface CommunityComplaintSearch {
  page?: number;
  size?: number;
  status?: string;
}
