// Resident targeting segment
export interface ResidentSegment {
  userId: string;
  societyId: string;
  city: 'Hyderabad' | 'Bengaluru' | string;
  flatType: '1BHK' | '2BHK' | '3BHK' | '4BHK' | 'Villa' | string;
  tier: 'standard' | 'premium' | 'ultra-premium';
  segments: string[];
}

// Campaign targeting rules
export interface CampaignTargeting {
  cities?: string[];
  flatTypes?: string[];
  segments?: string[];
  societyIds?: string[];
  placements?: string[];
}

// Ad creative
export type AdCreativeType = 'BANNER' | 'INTERSTITIAL' | 'VIDEO' | 'NATIVE';

export interface AdCreative {
  creativeId: string;
  campaignId: string;
  type: AdCreativeType;
  assetUrl: string;
  ctaUrl: string;
  ctaText?: string;
  weight: number;
  widthPx?: number;
  heightPx?: number;
  brandName?: string;
  brandLogoUrl?: string;
  headline?: string;
  bodyText?: string;
}

// Campaign
export type CampaignStatus = 'ACTIVE' | 'PAUSED' | 'EXHAUSTED' | 'COMPLETED' | 'DRAFT' | 'IN_REVIEW' | 'SCHEDULED';

export type CampaignObjective = 'AWARENESS' | 'LEAD_GENERATION' | 'STORE_VISITS' | 'TEST_DRIVES' | 'CONVERSIONS' | 'OFFLINE_ACTIVATION';

export interface AdCampaign {
  campaignId: string;
  advertiserId?: string;
  brandId: string;
  brandName: string;
  name: string;
  totalBudgetPaise: number;       // budget in paise (₹10L = 1000000000)
  spentPaise: number;
  cpmPaise: number;               // cost per 1000 impressions in paise
  startAt: string;                // ISO
  endAt: string;
  status: CampaignStatus;
  objective: CampaignObjective;
  briefSummary?: string;
  dailyCapPaise?: number;
  freqCapPerDay: number;          // e.g. 3
  targeting: CampaignTargeting;
  creatives: AdCreative[];
}

// Ad request / response
export interface AdRequest {
  placementId: string;
  appContext?: Record<string, unknown>;
}

export interface AdResponse {
  impressionId: string;           // UUID v4 — stable for this render
  campaignId: string;
  objective: CampaignObjective;
  creative: AdCreative;
  impressionTrackUrl: string;
  clickTrackUrl: string;
  freqCapRemaining: number;       // how many impressions left today
  budgetPacingDelayMs?: number;   // if pacer throttled, suggested delay
}

export type ImpressionStatus = 'PENDING' | 'FIRED' | 'DEDUPLICATED' | 'ERROR';

export interface ImpressionEvent {
  impressionId: string;
  campaignId: string;
  placementId: string;
  firedAt: string;
  viewable: boolean;
}

// Budget pacing state (client-side mirror)
export interface BudgetPacingState {
  campaignId: string;
  totalBudgetPaise: number;
  spentPaise: number;
  remainingPaise: number;
  utilizationPct: number;
  isHalted: boolean;
  lastUpdatedAt: string;
}

// Frequency cap state (client-side cache)
export interface FreqCapState {
  campaignId: string;
  userId: string;
  date: string;                   // YYYYMMDD
  impressionCount: number;
  capLimit: number;
  isCapHit: boolean;
}

export interface AdPlacement {
  placementId: string;
  name: string;
  channel: string;
  supportedCreativeTypes: AdCreativeType[];
  description: string;
  widthPx: number;
  heightPx: number;
  minimumCpmPaise: number;
  residentActionSafe: boolean;
}

export interface CreateCampaignPayload {
  advertiserId: string;
  name: string;
  totalBudgetPaise: number;
  cpmPaise: number;
  dailyCapPaise?: number;
  freqCapPerDay: number;
  startAt: string;
  endAt: string;
  objective: CampaignObjective;
  briefSummary?: string;
  targeting: CampaignTargeting;
  creative: {
    type: AdCreativeType;
    assetUrl: string;
    ctaUrl: string;
    ctaText?: string;
    headline?: string;
    bodyText?: string;
    brandLogoUrl?: string;
    weight: number;
    widthPx?: number;
    heightPx?: number;
  };
}

export interface CampaignReport {
  campaignId: string;
  impressions: number;
  uniqueReach: number;
  clicks: number;
  voucherClaims: number;
  voucherRedemptions: number;
  spentPaise: number;
  clickThroughRate: number;
  viewableImpressions: number;
  averageFrequency: number;
  leads: number;
  offlineActivations: number;
  activationAttendance: number;
  breakdowns: CampaignBreakdown[];
}

export interface CampaignBreakdown {
  placementId: string;
  communityId: string;
  impressions: number;
  uniqueReach: number;
  viewableImpressions: number;
  clicks: number;
  leads: number;
  voucherClaims: number;
  voucherRedemptions: number;
  spentPaise: number;
}

export type AdvertiserStatus = 'PROSPECT' | 'CONTACTED' | 'QUALIFIED' | 'CONTRACTED' | 'ACTIVE' | 'REJECTED' | 'CLOSED';
export interface Advertiser {
  advertiserId: string;
  companyName: string;
  brandName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  websiteUrl?: string;
  businessCategory?: string;
  status: AdvertiserStatus;
  notes?: string;
  createdAt: string;
}

export interface CommunityInventory {
  communityId: number;
  placementId: string;
  participationStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAUSED';
  minimumCpmPaise?: number;
  availableFrom?: string;
  availableUntil?: string;
}

export interface CampaignLead {
  leadId: string;
  campaignId: string;
  residentId: number;
  communityId: number;
  status: string;
  createdAt: string;
}

export interface CampaignActivation {
  activationId: string;
  campaignId: string;
  communityId: number;
  activationType: string;
  title: string;
  startsAt: string;
  endsAt: string;
  expectedAttendance?: number;
  actualAttendance?: number;
  status: string;
  operationalNotes?: string;
}

export interface CampaignAuditEntry {
  action: string;
  actorId?: number;
  previousStatus?: string;
  newStatus?: string;
  detail?: string;
  occurredAt: string;
}
