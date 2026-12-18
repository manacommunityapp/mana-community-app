import { apiClient } from "./common/apiClient";

/**
 * Canonical Mana Social Hub client.
 *
 * The backend keeps these routes behind default-off rollout flags. Call
 * `getBootstrap()` first and fall back to the legacy social/kitty screens when
 * `enabled` or `readEnabled` is false.
 */
export const SOCIAL_HUB_BASE = "/v1/social";

export interface SocialHubBootstrap {
  communityId: number;
  enabled: boolean;
  readEnabled: boolean;
  writeEnabled: boolean;
  canonicalBasePath: string;
  supportedCapabilities: string[];
  readableCapabilities: string[];
  writableCapabilities: string[];
  legacyFallbackAvailable: boolean;
  generatedAt: string;
}

export interface SocialHubCapability {
  capabilityCode: string;
  enabled: boolean;
  config?: Record<string, unknown> | null;
  enabledAt?: string | null;
}

export interface SocialHubCircle {
  id: number;
  communityId: number;
  name: string;
  description?: string | null;
  categoryCode?: string | null;
  privacyType?: string | null;
  approvalRequired?: boolean;
  maxMembers?: number | null;
  allowExternalMembers?: boolean;
  maxExternalMembers?: number | null;
  coverImageUrl?: string | null;
  timezone?: string | null;
  status?: string;
  createdById?: number | null;
  createdByName?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  currentUserRole?: string | null;
  isMember?: boolean;
  currentMembersCount?: number;
  externalMembersCount?: number;
  capabilities?: SocialHubCapability[];
  legacySourceSystem?: "KITTY_CIRCLE" | "SOCIAL_GROUP" | string | null;
  legacySourceId?: number | null;
  legacyKittyCircleId?: number | null;
  legacySocialGroupId?: number | null;
}

export interface SocialHubMember {
  memberId: number;
  userId: number;
  fullName: string;
  roleCode: string;
  status: string;
  isExternal?: boolean;
  externalSocietyName?: string | null;
  joinedAt?: string | null;
}

export interface SocialHubDashboard {
  communityId: number;
  totalMyCircles: number;
  discoverableCircles: number;
  pendingInvitations: number;
  pendingJoinRequestsForMyCircles: number;
  activeKittyCycles: number;
  generatedAt: string;
}

export interface SocialHubInvitation {
  id: number;
  circleId: number;
  circleName?: string | null;
  invitedUserId?: number | null;
  invitedEmail?: string | null;
  invitedPhone?: string | null;
  invitedByUserId?: number | null;
  status: string;
  expiresAt?: string | null;
  acceptedAt?: string | null;
  createdAt?: string | null;
}

export interface SocialHubJoinRequest {
  id: number;
  circleId: number;
  userId: number;
  fullName?: string | null;
  message?: string | null;
  status: string;
  reviewedByUserId?: number | null;
  reviewedAt?: string | null;
  createdAt?: string | null;
}

export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  last: boolean;
}

export interface CreateSocialHubCircleRequest {
  name: string;
  description?: string;
  categoryCode?: string;
  privacyType?: "COMMUNITY_PUBLIC" | "PRIVATE" | "INVITE_ONLY";
  approvalRequired?: boolean;
  maxMembers?: number;
  allowExternalMembers?: boolean;
  maxExternalMembers?: number;
  coverImageUrl?: string;
  timezone?: string;
  enabledCapabilities?: string[];
}

function pageOf<T>(value: SpringPage<T> | T[] | null | undefined): SpringPage<T> {
  if (Array.isArray(value)) {
    return {
      content: value,
      totalElements: value.length,
      totalPages: 1,
      number: 0,
      size: value.length,
      last: true,
    };
  }
  if (value && Array.isArray((value as SpringPage<T>).content)) {
    return value as SpringPage<T>;
  }
  return { content: [], totalElements: 0, totalPages: 0, number: 0, size: 0, last: true };
}

export const socialHubService = {
  async getBootstrap(): Promise<SocialHubBootstrap> {
    return apiClient.get<SocialHubBootstrap>(`${SOCIAL_HUB_BASE}/hub/bootstrap`);
  },

  async getDashboard(): Promise<SocialHubDashboard> {
    return apiClient.get<SocialHubDashboard>(`${SOCIAL_HUB_BASE}/me/social-hub/dashboard`);
  },

  async getMyCircles(page = 0, size = 20): Promise<SpringPage<SocialHubCircle>> {
    const res = await apiClient.get<SpringPage<SocialHubCircle> | SocialHubCircle[]>(
      `${SOCIAL_HUB_BASE}/me/circles?page=${page}&size=${size}`,
    );
    return pageOf(res);
  },

  async discoverCircles(params: {
    categoryCode?: string;
    privacyType?: string;
    capability?: string;
    q?: string;
    page?: number;
    size?: number;
  } = {}): Promise<SpringPage<SocialHubCircle>> {
    const query = new URLSearchParams();
    if (params.categoryCode) query.set("categoryCode", params.categoryCode);
    if (params.privacyType) query.set("privacyType", params.privacyType);
    if (params.capability) query.set("capability", params.capability);
    if (params.q) query.set("q", params.q);
    query.set("page", String(params.page ?? 0));
    query.set("size", String(params.size ?? 20));
    const res = await apiClient.get<SpringPage<SocialHubCircle> | SocialHubCircle[]>(
      `${SOCIAL_HUB_BASE}/circles/discover?${query.toString()}`,
    );
    return pageOf(res);
  },

  async getCircle(circleId: number): Promise<SocialHubCircle> {
    return apiClient.get<SocialHubCircle>(`${SOCIAL_HUB_BASE}/circles/${circleId}`);
  },

  async createCircle(body: CreateSocialHubCircleRequest): Promise<SocialHubCircle> {
    return apiClient.post<SocialHubCircle>(`${SOCIAL_HUB_BASE}/circles`, body);
  },

  async updateCircle(circleId: number, body: Partial<CreateSocialHubCircleRequest>): Promise<SocialHubCircle> {
    return apiClient.patch<SocialHubCircle>(`${SOCIAL_HUB_BASE}/circles/${circleId}`, body);
  },

  async archiveCircle(circleId: number): Promise<void> {
    await apiClient.delete(`${SOCIAL_HUB_BASE}/circles/${circleId}`);
  },

  async getCapabilities(circleId: number): Promise<SocialHubCapability[]> {
    return apiClient.get<SocialHubCapability[]>(`${SOCIAL_HUB_BASE}/circles/${circleId}/capabilities`);
  },

  async updateCapabilities(
    circleId: number,
    capabilities: Record<string, boolean>,
    config?: Record<string, Record<string, unknown>>,
  ): Promise<SocialHubCapability[]> {
    return apiClient.put<SocialHubCapability[]>(
      `${SOCIAL_HUB_BASE}/circles/${circleId}/capabilities`,
      { capabilities, config },
    );
  },

  async provisionModules(circleId: number): Promise<SocialHubCircle> {
    return apiClient.post<SocialHubCircle>(`${SOCIAL_HUB_BASE}/circles/${circleId}/provision-modules`, {});
  },

  async getMembers(circleId: number): Promise<SocialHubMember[]> {
    return apiClient.get<SocialHubMember[]>(`${SOCIAL_HUB_BASE}/circles/${circleId}/members`);
  },

  async updateMember(
    circleId: number,
    userId: number,
    body: { roleCode?: string; status?: string },
  ): Promise<SocialHubMember> {
    return apiClient.patch<SocialHubMember>(
      `${SOCIAL_HUB_BASE}/circles/${circleId}/members/${userId}`,
      body,
    );
  },

  async removeMember(circleId: number, userId: number): Promise<void> {
    await apiClient.delete(`${SOCIAL_HUB_BASE}/circles/${circleId}/members/${userId}`);
  },

  async leaveCircle(circleId: number): Promise<void> {
    await apiClient.post(`${SOCIAL_HUB_BASE}/circles/${circleId}/leave`, {});
  },

  async transferOwnership(circleId: number, userId: number): Promise<void> {
    await apiClient.post(`${SOCIAL_HUB_BASE}/circles/${circleId}/transfer-ownership`, { userId });
  },

  async requestToJoin(circleId: number, message?: string): Promise<SocialHubJoinRequest> {
    return apiClient.post<SocialHubJoinRequest>(
      `${SOCIAL_HUB_BASE}/circles/${circleId}/join-requests`,
      { message },
    );
  },

  async getJoinRequests(circleId: number): Promise<SocialHubJoinRequest[]> {
    return apiClient.get<SocialHubJoinRequest[]>(
      `${SOCIAL_HUB_BASE}/circles/${circleId}/join-requests`,
    );
  },

  async approveJoinRequest(circleId: number, requestId: number): Promise<SocialHubJoinRequest> {
    return apiClient.post<SocialHubJoinRequest>(
      `${SOCIAL_HUB_BASE}/circles/${circleId}/join-requests/${requestId}/approve`,
      {},
    );
  },

  async rejectJoinRequest(circleId: number, requestId: number): Promise<SocialHubJoinRequest> {
    return apiClient.post<SocialHubJoinRequest>(
      `${SOCIAL_HUB_BASE}/circles/${circleId}/join-requests/${requestId}/reject`,
      {},
    );
  },

  async inviteMember(
    circleId: number,
    body: { invitedUserId?: number; invitedEmail?: string; invitedPhone?: string },
  ): Promise<{ invitation: SocialHubInvitation; inviteToken: string }> {
    return apiClient.post<{ invitation: SocialHubInvitation; inviteToken: string }>(
      `${SOCIAL_HUB_BASE}/circles/${circleId}/invitations`,
      body,
    );
  },

  async listMyInvitations(): Promise<SocialHubInvitation[]> {
    return apiClient.get<SocialHubInvitation[]>(`${SOCIAL_HUB_BASE}/invitations`);
  },

  async acceptInvitation(inviteToken: string): Promise<SocialHubInvitation> {
    return apiClient.post<SocialHubInvitation>(
      `${SOCIAL_HUB_BASE}/invitations/accept`,
      { inviteToken },
    );
  },

  async getCircleAnalytics(circleId: number): Promise<{
    circleId: number;
    activeMemberCount: number;
    externalMemberCount: number;
    activeRoleCounts: Record<string, number>;
    enabledCapabilities: string[];
    activeKittyCycles: number;
    generatedAt: string;
  }> {
    return apiClient.get(`${SOCIAL_HUB_BASE}/circles/${circleId}/analytics`);
  },
};

export const SOCIAL_HUB_CAPABILITY_LABELS: Record<string, string> = {
  MEMBERSHIP: "Members",
  CHAT: "Chat",
  FEED_POLLS: "Feed & Polls",
  EVENTS: "Events",
  EXPENSES: "Expenses",
  KITTY_LEDGER: "Kitty Ledger",
  GAMES: "Games",
  VENDORS: "Vendors",
  ANALYTICS: "Analytics",
};

export function enabledCapabilityCodes(circle: SocialHubCircle): string[] {
  return (circle.capabilities ?? [])
    .filter((capability) => capability.enabled)
    .map((capability) => capability.capabilityCode);
}

export function hasCapability(circle: SocialHubCircle, code: string): boolean {
  return enabledCapabilityCodes(circle).includes(code);
}

export function isHubAdmin(circle: SocialHubCircle): boolean {
  return circle.currentUserRole === "OWNER" || circle.currentUserRole === "ADMIN";
}
