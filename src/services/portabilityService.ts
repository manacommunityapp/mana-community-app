import { apiClient } from './common/apiClient';

export interface ReputationScore {
  score: number;
  paymentScore?: number;
  participation?: number;
  tenureMonths: number;
  badges: { type: string; label: string; earnedAt: string }[];
  computedAt: string;
}

export interface PortabilityToken {
  id: number;
  tokenHash: string;
  expiresAt: string;
  claimedAt?: string;
  exportPayload: {
    name: string;
    verified: boolean;
    reputationScore: number;
    tenureMonths: number;
  };
}

export type FederationLinkType = 'IDENTITY_SHARE' | 'SPORTS_LEAGUE' | 'VENDOR_RATINGS' | 'FULL';

export interface CommunityFederationLink {
  id: number;
  communityIdA: number;
  communityIdB: number;
  linkType: FederationLinkType | string;
  status: 'PENDING' | 'ACTIVE' | 'REJECTED' | string;
  initiatedBy?: number;
  initiatedByCommunityId?: number;
  approvedBy?: number;
  createdAt?: string;
  approvedAt?: string;
}

export interface FederatedVendorRatingsResponse {
  vendorId: number;
  businessName: string;
  vendorCommunityId: number;
  includedCommunityIds: number[];
  aggregatedAverageRating: number;
  totalRatings: number;
  ratings: {
    content: Array<{
      id: number;
      vendorId: number;
      communityId?: number;
      communityName?: string;
      overallRating: number;
      comment?: string;
      createdAt?: string;
    }>;
    totalElements: number;
  };
}

export interface FederatedTournamentSummary {
  tournamentId: number;
  tournamentName: string;
  hostCommunityId: number;
  registrationStatus?: string;
  eventDateStart?: string;
  eventDateEnd?: string;
  federationRole: 'HOST' | 'INVITED' | 'ACCEPTED' | 'DECLINED' | string;
  partnerLinks: Array<{
    id: number;
    tournamentId: number;
    hostCommunityId: number;
    partnerCommunityId: number;
    status: string;
  }>;
}

export const portabilityService = {
  getMyScore: (refresh = false): Promise<ReputationScore> =>
    apiClient.get<ReputationScore>(`/identity/reputation/my${refresh ? '?refresh=true' : ''}`),
  getMyToken: (): Promise<PortabilityToken | null> =>
    apiClient.get<PortabilityToken | null>('/identity/portability/my-token'),
  generateToken: (): Promise<PortabilityToken> =>
    apiClient.post<PortabilityToken>('/identity/portability/generate', {}),
  importProfile: (tokenHash: string): Promise<{ success: boolean; message: string }> =>
    apiClient.post('/identity/portability/import', { tokenHash }),
  getFederatedCommunities: (): Promise<CommunityFederationLink[]> =>
    apiClient.get<CommunityFederationLink[]>('/identity/federation'),
  initiateFederation: (
    targetCommunityId: number,
    linkType: FederationLinkType = 'FULL',
  ): Promise<CommunityFederationLink> =>
    apiClient.post<CommunityFederationLink>('/identity/federation', { targetCommunityId, linkType }),
  approveFederation: (linkId: number): Promise<CommunityFederationLink> =>
    apiClient.put<CommunityFederationLink>(`/identity/federation/${linkId}/approve`, {}),
  getFederatedVendorRatings: (
    vendorId: number,
    page = 0,
    size = 10,
  ): Promise<FederatedVendorRatingsResponse> =>
    apiClient.get<FederatedVendorRatingsResponse>(
      `/vendor/ratings/federated/${vendorId}?page=${page}&size=${size}`,
    ),
  getFederatedTournaments: (): Promise<FederatedTournamentSummary[]> =>
    apiClient.get<FederatedTournamentSummary[]>('/tournaments/federated'),
  inviteTournamentPartner: (tournamentId: number, partnerCommunityId: number) =>
    apiClient.post(`/tournaments/${tournamentId}/federation/invite`, { partnerCommunityId }),
  respondTournamentInvite: (tournamentId: number, accept: boolean) =>
    apiClient.put(`/tournaments/${tournamentId}/federation/respond`, { accept }),
};
