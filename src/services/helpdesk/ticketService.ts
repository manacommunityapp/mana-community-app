import { apiClient } from "../common/apiClient";

export interface CommentDto {
  id: number;
  message: string;
  authorId: number | null;
  authorName: string;
  createdAt: string;
}

export interface TicketResponse {
  id: number;
  ticketNumber: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  adminRemarks: string | null;
  raisedById: number;
  raisedByName: string;
  assignedToId: number | null;
  assignedToName: string | null;
  assignedToPhone?: string | null;
  communityId: number;
  slaDueAt?: string | null;
  slaStatus?: "ON_TRACK" | "AT_RISK" | "BREACHED" | null;
  urgencyScore?: number;
  aiClassificationJson?: string | null;
  resolutionNotes?: string | null;
  resolutionProofUrl?: string | null;
  resolutionCode?: string | null;
  attachments?: string | null;
  preferredTimeSlot?: string | null;
  scheduledAt?: string | null;
  locationArea?: string | null;
  subCategory?: string | null;
  closureOtp?: string | null;
  reopenCount?: number;
  reopened?: boolean;
  department?: string | null;
  holdReason?: string | null;
  isEscalated?: boolean;
  escalationLevel?: number;
  satisfactionRating?: number | null;
  feedbackRemarks?: string | null;
  residentSignoff?: boolean;
  residentSignoffAt?: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  comments: CommentDto[];
}

export interface TicketRequest {
  subject: string;
  description: string;
  category?: string;
  priority?: string;
  attachments?: string;
  preferredTimeSlot?: string;
  locationArea?: string;
  subCategory?: string;
  categoryId?: number;
}

export interface AiClassificationRequest {
  subject: string;
  description: string;
  communityId?: number;
}

export interface AiClassificationResult {
  category: string;
  priority: string;
  urgencyScore: number;
  requiredSkills: string[];
  rootCauseHypothesis: string;
  confidence: number;
  emergencyHazard: boolean;
}

export interface TicketResolutionRequest {
  notes: string;
  proofAttachmentUrl: string;
  resolutionCode?: string;
  remarks?: string;
}

export interface TicketFeedbackRequest {
  satisfactionRating: number;
  feedbackRemarks?: string;
  signOffConfirmed: boolean;
  closureOtp?: string;
}

export interface TicketReopenRequest {
  reason: string;
  remarks?: string;
}

type SpringPage<T> = { content?: T[]; items?: T[]; totalPages?: number };

async function fetchAllPages(path: string, status?: string): Promise<TicketResponse[]> {
  const params = new URLSearchParams({ page: "0", size: "100" });
  if (status && status !== "All") params.set("status", status);
  const first = await apiClient.get<SpringPage<TicketResponse> | TicketResponse[]>(`${path}?${params}`);
  if (Array.isArray(first)) return first;
  const tickets = [...(first?.content || first?.items || [])];
  const totalPages = Math.max(1, Number(first?.totalPages || 1));
  for (let page = 1; page < totalPages; page += 1) {
    params.set("page", String(page));
    const next = await apiClient.get<SpringPage<TicketResponse> | TicketResponse[]>(`${path}?${params}`);
    tickets.push(...(Array.isArray(next) ? next : next?.content || next?.items || []));
  }
  return tickets;
}

export const ticketService = {
  async getTickets(status?: string): Promise<TicketResponse[]> {
    return fetchAllPages("/helpdesk", status);
  },

  async getOpenTickets(): Promise<TicketResponse[]> {
    return fetchAllPages("/helpdesk/open");
  },

  async getMyTickets(status?: string): Promise<TicketResponse[]> {
    const tickets = await fetchAllPages("/helpdesk/my");
    return status && status !== "All" ? tickets.filter(ticket => ticket.status === status) : tickets;
  },

  async getById(id: number): Promise<TicketResponse> {
    return apiClient.get<TicketResponse>(`/helpdesk/${id}`);
  },

  async create(data: TicketRequest): Promise<TicketResponse> {
    return apiClient.post<TicketResponse>("/helpdesk", data);
  },

  async aiClassify(data: AiClassificationRequest): Promise<AiClassificationResult> {
    return apiClient.post<AiClassificationResult>("/helpdesk/tickets/ai-classify", data);
  },

  async resolveTicket(id: number, data: TicketResolutionRequest): Promise<TicketResponse> {
    return apiClient.post<TicketResponse>(`/helpdesk/${id}/resolve`, data);
  },

  async reopenTicket(id: number, data: TicketReopenRequest): Promise<TicketResponse> {
    return apiClient.post<TicketResponse>(`/helpdesk/${id}/reopen`, data);
  },

  async submitFeedback(id: number, data: TicketFeedbackRequest): Promise<TicketResponse> {
    return apiClient.post<TicketResponse>(`/helpdesk/${id}/feedback`, data);
  },

  async updateStatus(id: number, status: string, remarks?: string): Promise<TicketResponse> {
    return apiClient.patch<TicketResponse>(`/helpdesk/${id}/status`, { status, remarks });
  },

  async assign(id: number, assigneeId: number): Promise<TicketResponse> {
    return apiClient.patch<TicketResponse>(`/helpdesk/${id}/assign`, { assigneeId });
  },

  async schedule(id: number, scheduledAt: string): Promise<TicketResponse> {
    return apiClient.patch<TicketResponse>(`/helpdesk/${id}/schedule`, { scheduledAt });
  },

  async addComment(id: number, message: string): Promise<TicketResponse> {
    return apiClient.post<TicketResponse>(`/helpdesk/${id}/comments`, { message });
  },
};
