import apiClient from '../apiClient';
import type {
  AdRequest,
  AdResponse,
  ImpressionEvent,
  AdCampaign,
  BudgetPacingState,
  AdPlacement,
  CampaignReport,
  CreateCampaignPayload,
  Advertiser,
  CampaignActivation,
  CampaignAuditEntry,
  CampaignLead,
  CommunityInventory,
} from '../../types/adtech';

/**
 * AdCampaign Service
 * Handles ad selection, impression tracking, frequency cap queries, and budget pacing.
 * All endpoints go through the unified apiClient (BASE_URL = "/api").
 */

// --- Ad Selection ---

/**
 * Request an ad for the given resident + placement context.
 * Returns null if no eligible ad exists (204 No Content: frequency cap hit, budget exhausted, or no targeting match).
 */
export async function requestAd(req: AdRequest): Promise<AdResponse | null> {
  try {
    const res = await apiClient.post<AdResponse | undefined>('/adtech/ad-request', req);
    return res ?? null;
  } catch (err: unknown) {
    if (typeof err === 'object' && err !== null && 'status' in err && (err as { status?: number }).status === 204) {
      return null;
    }
    throw err;
  }
}

/**
 * Fire an impression event for a rendered ad.
 * Uses the stable impressionId to deduplicate on the backend (idempotent).
 */
export async function fireImpression(event: ImpressionEvent): Promise<void> {
  await apiClient.post<void>('/adtech/impression', event);
}

/**
 * Record a click event on an ad.
 */
export async function fireClick(impressionId: string, campaignId: string): Promise<void> {
  await apiClient.post<void>('/adtech/click', { impressionId, campaignId });
}

// --- Budget & Pacing ---

/**
 * Get current budget pacing state for a campaign (admin/analytics use).
 */
export async function getCampaignBudgetState(campaignId: string): Promise<BudgetPacingState> {
  return apiClient.get<BudgetPacingState>(`/adtech/campaigns/${campaignId}/budget`);
}

/**
 * List all active campaigns (for admin dashboard).
 */
export async function listCampaigns(filters?: { status?: string; city?: string }): Promise<AdCampaign[]> {
  return apiClient.get<AdCampaign[]>('/adtech/campaigns', { params: filters });
}

export async function getCampaign(campaignId: string): Promise<AdCampaign> {
  return apiClient.get<AdCampaign>(`/adtech/campaigns/${campaignId}`);
}

export async function pauseCampaign(campaignId: string): Promise<void> {
  await apiClient.post<void>(`/adtech/campaigns/${campaignId}/pause`);
}

export async function resumeCampaign(campaignId: string): Promise<void> {
  await apiClient.post<void>(`/adtech/campaigns/${campaignId}/resume`);
}

export async function listPlacements(): Promise<AdPlacement[]> {
  return apiClient.get<AdPlacement[]>('/adtech/placements');
}

export async function createCampaign(payload: CreateCampaignPayload): Promise<AdCampaign> {
  return apiClient.post<AdCampaign>('/adtech/campaigns', payload);
}

export async function activateCampaign(campaignId: string): Promise<void> {
  await apiClient.post<void>(`/adtech/campaigns/${campaignId}/approve`);
}

export async function submitCampaign(campaignId: string): Promise<void> {
  await apiClient.post<void>(`/adtech/campaigns/${campaignId}/submit`);
}

export async function returnCampaignForChanges(campaignId: string, reason: string): Promise<void> {
  await apiClient.post<void>(`/adtech/campaigns/${campaignId}/return-for-changes`, { reason });
}

export async function getCampaignReport(campaignId: string): Promise<CampaignReport> {
  return apiClient.get<CampaignReport>(`/adtech/campaigns/${campaignId}/report`);
}

export async function createAdvertiser(payload: Omit<Advertiser, 'advertiserId' | 'status' | 'createdAt'>): Promise<Advertiser> {
  return apiClient.post<Advertiser>('/adtech/advertisers', payload);
}

export async function listAdvertisers(): Promise<Advertiser[]> {
  return apiClient.get<Advertiser[]>('/adtech/advertisers');
}

export async function updateAdvertiserStatus(advertiserId: string, status: string, notes?: string): Promise<Advertiser> {
  return apiClient.patch<Advertiser>(`/adtech/advertisers/${advertiserId}/status`, { status, notes });
}

export async function listCommunityInventory(placementId = 'community_feed'): Promise<CommunityInventory[]> {
  return apiClient.get<CommunityInventory[]>('/adtech/inventory/participations', { params: { placementId } });
}

export async function requestCommunityPlacement(payload: { placementId: string; availableFrom?: string; availableUntil?: string }): Promise<CommunityInventory> {
  return apiClient.post<CommunityInventory>('/adtech/inventory/community/request', payload);
}

export async function decideCommunityPlacement(communityId: number, placementId: string, status: string, minimumCpmPaise?: number): Promise<CommunityInventory> {
  return apiClient.patch<CommunityInventory>(`/adtech/inventory/communities/${communityId}/${placementId}`, { status, minimumCpmPaise });
}

export async function getCampaignAudit(campaignId: string): Promise<CampaignAuditEntry[]> {
  return apiClient.get<CampaignAuditEntry[]>(`/adtech/campaigns/${campaignId}/audit`);
}

export async function listCampaignLeads(campaignId: string): Promise<CampaignLead[]> {
  return apiClient.get<CampaignLead[]>(`/adtech/campaigns/${campaignId}/leads`);
}

export async function submitCampaignLead(campaignId: string, impressionId: string, consentToContact: true, note?: string): Promise<CampaignLead> {
  return apiClient.post<CampaignLead>(`/adtech/campaigns/${campaignId}/lead`, { impressionId, consentToContact, note });
}

export async function updateCampaignLead(leadId: string, status: string): Promise<CampaignLead> {
  return apiClient.patch<CampaignLead>(`/adtech/leads/${leadId}`, { status });
}

export async function createCampaignActivation(campaignId: string, payload: Omit<CampaignActivation, 'activationId' | 'campaignId' | 'actualAttendance' | 'status'>): Promise<CampaignActivation> {
  return apiClient.post<CampaignActivation>(`/adtech/campaigns/${campaignId}/activations`, payload);
}

export async function listCampaignActivations(campaignId: string): Promise<CampaignActivation[]> {
  return apiClient.get<CampaignActivation[]>(`/adtech/campaigns/${campaignId}/activations`);
}

export async function updateCampaignActivation(activationId: string, payload: Pick<CampaignActivation, 'status' | 'actualAttendance' | 'operationalNotes'>): Promise<CampaignActivation> {
  return apiClient.patch<CampaignActivation>(`/adtech/activations/${activationId}`, payload);
}
