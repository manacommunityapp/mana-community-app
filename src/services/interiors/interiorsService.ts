import { apiClient } from "../common/apiClient";
import type { ServiceOfferingResponse } from "../../types/api";
import type { CommerceCheckoutRequest, CommerceOrder } from "../../types/commerceCore";

const BASE = "/service-platform/interiors";

export interface InteriorAttachment {
  mediaId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export interface InteriorMaterialOrder {
  id: number;
  orderNumber: string;
  status: string;
  totalAmount: number;
  items: { title: string; quantity: number }[];
  createdAt: string;
}

export interface InteriorDesignerProfile {
  id: number;
  userId: number;
  userName: string;
  providerType: string;
  businessName: string;
  bio: string | null;
  profileImageUrl: string | null;
  verificationStatus: string;
  avgRating: number | null;
  totalJobsCompleted: number | null;
  serviceAreas: string | null;
  portfolio: string | null;
  verifiedCredentialLevel?: string | null;
  credentialsVerifiedAt?: string | null;
  offerings: ServiceOfferingResponse[];
}

export interface InteriorProjectBrief {
  propertyType: string;
  homeSize: string;
  locality: string;
  stylePreference?: string;
  focusAreas?: string[];
  budgetMin?: number;
  budgetMax?: number;
  projectScope: string;
  preferredStart?: string;
  designerIds?: number[];
}

export interface InteriorQuote {
  id: number;
  projectId: number;
  providerId: number;
  providerName: string;
  quotedAmount: number;
  estimatedDurationDays: number | null;
  materialAllowance: number | null;
  laborAmount: number | null;
  taxAmount: number | null;
  notes: string | null;
  status: string;
  createdAt: string;
  lineItems: InteriorQuoteLineItem[];
  versionNumber?: number;
  revisionRequested?: boolean;
  revisionNote?: string | null;
  revisionRequestedAt?: string | null;
}

export interface InteriorQuoteLineItem {
  id: number;
  category: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  marginPercent: number;
  taxPercent: number;
  lineTotal: number;
  position: number;
  catalogProductId?: number | null;
  procurementQuantity?: number | null;
}

export interface InteriorSiteVisit {
  id: number;
  projectId: number;
  providerId: number;
  providerName: string;
  requestedBy: number;
  scheduledDate: string;
  timeSlot: string | null;
  status: "REQUESTED" | "CONFIRMED" | "RESCHEDULED" | "COMPLETED" | "CANCELLED" | string;
  visitNotes: string | null;
  measurementsSummary: string | null;
  confirmedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface InteriorChangeRequest {
  id: number;
  projectId: number;
  proposedBy: number;
  description: string;
  scopeDelta: string | null;
  priceDelta: number | null;
  proposedStartDate: string | null;
  proposedEndDate: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | string;
  decisionNote: string | null;
  decidedBy: number | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface InteriorPaymentMilestone {
  id: number;
  projectId: number;
  providerId: number;
  title: string;
  description: string | null;
  amount: number;
  dueDate: string | null;
  status: "SCHEDULED" | "PAYMENT_PENDING" | "AUTHORIZED" | "RELEASED" | string;
  paymentGateway: string | null;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  cashfreeManaOrderId: string | null;
  authorizedAt: string | null;
  releasedAt: string | null;
  payoutReference: string | null;
  invoiceReference: string | null;
  invoiceUrl: string | null;
  workMilestoneId?: string | null;
}

export interface InteriorPaymentCheckout {
  gateway: string;
  orderId: string;
  amount: number;
  currency: string;
  paymentSessionId: string | null;
  appId: string | null;
  razorpayKeyId: string | null;
}

export interface InteriorSavedInspiration {
  id: number;
  projectId: number | null;
  sourceUrl: string;
  imageUrl: string | null;
  title: string | null;
  notes: string | null;
  tags: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InteriorWorkOrder {
  id: number;
  providerId?: number;
  status: string;
  providerName: string;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  actualStart: string | null;
  actualEnd: string | null;
  notes: string | null;
  residentSignoff: boolean;
  providerSignoff: boolean;
  checklistItems: string | null;
  materialsUsed: string | null;
  beforePhotos: string | null;
  afterPhotos: string | null;
  invoiceId: number | null;
}

export interface InteriorReview {
  id: number;
  rating: number;
  comment: string | null;
  reviewerName: string;
  providerResponse?: string | null;
  createdAt: string;
  qualityRating?: number | null;
  punctualityRating?: number | null;
  behaviorRating?: number | null;
}

export interface InteriorCredential {
  id: number;
  providerId: number;
  credentialType: string;
  credentialLevel: string;
  issuer: string | null;
  credentialNumber: string | null;
  evidenceMediaId: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | string;
  submittedBy: number;
  reviewedBy: number | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface InteriorCredentialAudit {
  id: number;
  actorUserId: number;
  action: string;
  fromStatus: string | null;
  toStatus: string;
  note: string | null;
  createdAt: string;
}

export interface InteriorProject {
  id: number;
  title: string;
  status: string;
  propertyType: string;
  homeSize: string;
  locality: string;
  stylePreference: string | null;
  focusAreas: string[];
  budgetMin: number | null;
  budgetMax: number | null;
  projectScope: string;
  preferredStart: string | null;
  createdAt: string;
  invitedDesignerIds: number[];
  quotes: InteriorQuote[];
  workOrder: InteriorWorkOrder | null;
  review?: InteriorReview | null;
  attachments: InteriorAttachment[];
  milestoneApprovals: string[];
  materialOrders: InteriorMaterialOrder[];
  siteVisits?: InteriorSiteVisit[];
}

export interface SubmitInteriorQuote {
  quotedAmount: number;
  estimatedDurationDays: number;
  materialAllowance?: number;
  laborAmount?: number;
  taxAmount?: number;
  notes?: string;
  lineItems?: Array<Pick<InteriorQuoteLineItem, "category" | "description" | "quantity" | "unit" | "unitPrice" | "marginPercent" | "taxPercent">>;
}

export const interiorsService = {
  listDesigners(params?: { area?: string; query?: string }): Promise<InteriorDesignerProfile[]> {
    const search = new URLSearchParams();
    if (params?.area) search.set("area", params.area);
    if (params?.query) search.set("q", params.query);
    return apiClient.get<InteriorDesignerProfile[]>(`${BASE}/designers${search.size ? `?${search}` : ""}`);
  },

  getDesigner(id: number): Promise<InteriorDesignerProfile> {
    return apiClient.get<InteriorDesignerProfile>(`${BASE}/designers/${id}`);
  },

  getDesignerReviews(id: number): Promise<InteriorReview[]> {
    return apiClient.get<InteriorReview[]>(`${BASE}/designers/${id}/reviews`);
  },

  listSavedDesigners(): Promise<InteriorDesignerProfile[]> {
    return apiClient.get<InteriorDesignerProfile[]>(`${BASE}/designers/saved`);
  },

  saveDesigner(id: number): Promise<void> {
    return apiClient.post<void>(`${BASE}/designers/${id}/save`, {});
  },

  removeSavedDesigner(id: number): Promise<void> {
    return apiClient.delete<void>(`${BASE}/designers/${id}/save`);
  },

  listInspirations(): Promise<InteriorSavedInspiration[]> {
    return apiClient.get<InteriorSavedInspiration[]>(`${BASE}/inspirations`);
  },

  saveInspiration(data: { projectId?: number; sourceUrl: string; imageUrl?: string; title?: string; notes?: string; tags?: string }): Promise<InteriorSavedInspiration> {
    return apiClient.post<InteriorSavedInspiration>(`${BASE}/inspirations`, data);
  },

  removeInspiration(id: number): Promise<void> {
    return apiClient.delete<void>(`${BASE}/inspirations/${id}`);
  },

  createProject(data: InteriorProjectBrief): Promise<InteriorProject> {
    return apiClient.post<InteriorProject>(`${BASE}/projects`, data);
  },

  updateProjectAttachments(projectId: number, mediaIds: string[]): Promise<InteriorProject> {
    return apiClient.patch<InteriorProject>(`${BASE}/projects/${projectId}/attachments`, { mediaIds });
  },

  approveMilestone(projectId: number, milestoneId: string): Promise<InteriorProject> {
    return apiClient.post<InteriorProject>(`${BASE}/projects/${projectId}/milestones/${encodeURIComponent(milestoneId)}/approve`, {});
  },

  checkoutProjectMaterials(projectId: number, request: CommerceCheckoutRequest): Promise<CommerceOrder> {
    return apiClient.post<CommerceOrder>(`${BASE}/projects/${projectId}/materials/checkout`, request);
  },

  listMyProjects(): Promise<InteriorProject[]> {
    return apiClient.get<InteriorProject[]>(`${BASE}/projects/my`);
  },

  getProject(id: number): Promise<InteriorProject> {
    return apiClient.get<InteriorProject>(`${BASE}/projects/${id}`);
  },

  listDesignerLeads(): Promise<InteriorProject[]> {
    return apiClient.get<InteriorProject[]>(`${BASE}/providers/me/leads`);
  },

  submitQuote(projectId: number, data: SubmitInteriorQuote): Promise<InteriorQuote> {
    return apiClient.post<InteriorQuote>(`${BASE}/projects/${projectId}/quotes`, data);
  },

  acceptQuote(projectId: number, quoteId: number): Promise<InteriorProject> {
    return apiClient.post<InteriorProject>(`${BASE}/projects/${projectId}/quotes/${quoteId}/accept`, {});
  },

  requestQuoteRevision(projectId: number, quoteId: number, note: string): Promise<InteriorQuote> {
    return apiClient.post<InteriorQuote>(`${BASE}/projects/${projectId}/quotes/${quoteId}/request-revision`, { note });
  },

  listSiteVisits(projectId: number): Promise<InteriorSiteVisit[]> {
    return apiClient.get<InteriorSiteVisit[]>(`${BASE}/projects/${projectId}/site-visits`);
  },

  listProviderSiteVisits(): Promise<InteriorSiteVisit[]> {
    return apiClient.get<InteriorSiteVisit[]>(`${BASE}/providers/me/site-visits`);
  },

  requestSiteVisit(projectId: number, data: { providerId: number; scheduledDate: string; timeSlot?: string; visitNotes?: string }): Promise<InteriorSiteVisit> {
    return apiClient.post<InteriorSiteVisit>(`${BASE}/projects/${projectId}/site-visits`, data);
  },

  updateSiteVisit(projectId: number, visitId: number, data: { status: string; scheduledDate?: string; timeSlot?: string; visitNotes?: string; measurementsSummary?: string }): Promise<InteriorSiteVisit> {
    return apiClient.patch<InteriorSiteVisit>(`${BASE}/projects/${projectId}/site-visits/${visitId}`, data);
  },

  listChangeRequests(projectId: number): Promise<InteriorChangeRequest[]> {
    return apiClient.get<InteriorChangeRequest[]>(`${BASE}/projects/${projectId}/change-requests`);
  },

  createChangeRequest(projectId: number, data: { description: string; scopeDelta?: string; priceDelta?: number; proposedStartDate?: string; proposedEndDate?: string }): Promise<InteriorChangeRequest> {
    return apiClient.post<InteriorChangeRequest>(`${BASE}/projects/${projectId}/change-requests`, data);
  },

  decideChangeRequest(projectId: number, changeId: number, decision: "APPROVED" | "REJECTED", note?: string): Promise<InteriorChangeRequest> {
    return apiClient.post<InteriorChangeRequest>(`${BASE}/projects/${projectId}/change-requests/${changeId}/decision`, { decision, note });
  },

  listPaymentMilestones(projectId: number): Promise<InteriorPaymentMilestone[]> {
    return apiClient.get<InteriorPaymentMilestone[]>(`${BASE}/projects/${projectId}/payment-schedule`);
  },

  addPaymentMilestone(projectId: number, data: { title: string; description?: string; amount: number; dueDate?: string; invoiceReference?: string; invoiceUrl?: string; workMilestoneId?: string }): Promise<InteriorPaymentMilestone> {
    return apiClient.post<InteriorPaymentMilestone>(`${BASE}/projects/${projectId}/payment-schedule`, data);
  },

  checkoutMilestone(projectId: number, milestoneId: number): Promise<InteriorPaymentCheckout> {
    return apiClient.post<InteriorPaymentCheckout>(`${BASE}/projects/${projectId}/payment-schedule/${milestoneId}/checkout`, {});
  },

  authorizeMilestone(projectId: number, milestoneId: number, data: { gateway: string; orderId: string; paymentId?: string; signature?: string }): Promise<InteriorPaymentMilestone> {
    return apiClient.post<InteriorPaymentMilestone>(`${BASE}/projects/${projectId}/payment-schedule/${milestoneId}/authorize`, data);
  },

  releaseMilestone(projectId: number, milestoneId: number, payoutReference?: string): Promise<InteriorPaymentMilestone> {
    return apiClient.post<InteriorPaymentMilestone>(`${BASE}/projects/${projectId}/payment-schedule/${milestoneId}/release`, payoutReference ? { payoutReference } : {});
  },

  linkMilestoneInvoice(projectId: number, milestoneId: number, invoiceReference: string, invoiceUrl?: string): Promise<InteriorPaymentMilestone> {
    return apiClient.put<InteriorPaymentMilestone>(`${BASE}/projects/${projectId}/payment-schedule/${milestoneId}/invoice`, { invoiceReference, invoiceUrl });
  },

  checkoutProjectBoq(projectId: number): Promise<CommerceOrder> {
    return apiClient.post<CommerceOrder>(`${BASE}/projects/${projectId}/materials/checkout-boq`, {});
  },

  reviewProject(projectId: number, data: { rating: number; qualityRating?: number; punctualityRating?: number; behaviorRating?: number; comment?: string }): Promise<InteriorReview> {
    return apiClient.post<InteriorReview>(`${BASE}/projects/${projectId}/review`, data);
  },

  respondToReview(reviewId: number, response: string): Promise<InteriorReview> {
    return apiClient.post<InteriorReview>(`/v1/service-platform/reviews/${reviewId}/respond?response=${encodeURIComponent(response)}`, {});
  },

  listMyCredentials(): Promise<InteriorCredential[]> {
    return apiClient.get<InteriorCredential[]>(`${BASE}/providers/me/credentials`);
  },

  submitCredential(data: { credentialType: string; credentialLevel: string; issuer?: string; credentialNumber?: string; evidenceMediaId: string }): Promise<InteriorCredential> {
    return apiClient.post<InteriorCredential>(`${BASE}/providers/me/credentials`, data);
  },

  getCredentialAudit(credentialId: number): Promise<InteriorCredentialAudit[]> {
    return apiClient.get<InteriorCredentialAudit[]>(`${BASE}/providers/me/credentials/${credentialId}/audit`);
  },

  listPendingCredentials(): Promise<InteriorCredential[]> {
    return apiClient.get<InteriorCredential[]>(`${BASE}/provider-credentials/pending`);
  },

  reviewCredential(credentialId: number, decision: "APPROVED" | "REJECTED", note?: string): Promise<InteriorCredential> {
    return apiClient.post<InteriorCredential>(`${BASE}/provider-credentials/${credentialId}/review`, { decision, note });
  },

  getReviewCredentialAudit(credentialId: number): Promise<InteriorCredentialAudit[]> {
    return apiClient.get<InteriorCredentialAudit[]>(`${BASE}/provider-credentials/${credentialId}/audit`);
  },
};
