import { apiClient } from "../common/apiClient";

export interface UserPrivacySettings {
  id?: number;
  userId?: number;
  showPhoneToNeighbours: boolean;
  showEmailToNeighbours: boolean;
  showFlatInDirectory: boolean;
  showFamilyMembers: boolean;
  showVehicleInDirectory?: boolean;
  emergencyContactRestricted?: boolean;
  allowMarketplaceContact: boolean;
  allowEventTagging: boolean;
  activityVisibility: "PRIVATE" | "COMMUNITY" | "PUBLIC" | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserProfileExport {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  kycStatus: string;
  flatNo?: string;
  block?: string;
  tower?: string;
  occupancyStatus?: string;
  residentType?: string;
  createdAt?: string;
}

export interface FamilyMemberExport {
  id: number;
  name: string;
  relation: string;
  age?: number;
  gender?: string;
  phone?: string;
  email?: string;
}

export interface VisitorPassExport {
  id: number;
  passCode: string;
  visitorName: string;
  visitorPhone?: string;
  purpose?: string;
  status: string;
  expectedAt?: string;
  checkedInAt?: string;
  checkedOutAt?: string;
  createdAt?: string;
}

export interface MarketplaceOrderExport {
  id: number;
  orderNumber?: string;
  totalAmount?: number;
  status: string;
  role: string;
  createdAt?: string;
}

export interface UserDataExport {
  user: UserProfileExport;
  familyMembers: FamilyMemberExport[];
  visitorPasses: VisitorPassExport[];
  marketplaceOrders: MarketplaceOrderExport[];
  exportedAt: string;
}

export interface DataDeletionRequest {
  id: number;
  userId: number;
  communityId?: number;
  status: "PENDING" | "VERIFIED" | "PROCESSING" | "COMPLETED" | "REJECTED" | "CANCELLED" | string;
  reason?: string;
  requestedAt: string;
  processedAt?: string;
  processedBy?: number;
  notes?: string;
}

export interface DataRetentionPolicy {
  id: number;
  communityId?: number | null;
  dataCategory: string;
  retentionPeriodDays: number;
  actionOnExpiry: "DELETE" | "ANONYMIZE" | "ARCHIVE" | string;
  isActive: boolean;
  description?: string;
  updatedAt?: string;
}

// ── DPDP Consent types ──────────────────────────────────────────────────────

export type ConsentPurpose =
  | 'ESSENTIAL'
  | 'PUSH_NOTIFICATIONS'
  | 'ANALYTICS'
  | 'MARKETING'
  | 'THIRD_PARTY_SHARING'
  | 'BIOMETRIC'
  | 'HEALTH_RECORDS'
  | 'CAREGIVER_ACCESS'
  | 'COMMUNITY_GRAPH'
  | 'VENDOR_SHARING';

export type ConsentStatus = 'GRANTED' | 'REVOKED' | 'PENDING';

export interface ConsentRecord {
  id: number | string;
  purpose: ConsentPurpose;
  status: ConsentStatus;
  noticeVersion: string;
  granted?: boolean;
  grantedAt?: string;
  revokedAt?: string;
  updatedAt?: string;
  expiresAt?: string;
}

export interface ConsentGrantRequest {
  purpose: ConsentPurpose;
  noticeVersion: string;
  collectionPoint?: string;
}

export interface HealthAccessEntry {
  id: number;
  accessedBy: string;
  accessType: 'VIEW' | 'EXPORT' | 'SHARE' | 'CAREGIVER';
  dataCategory: string;
  justification?: string;
  accessedAt: string;
}

// ── DPDP Rights Request ──────────────────────────────────────────────────────

export type RightsRequestType =
  | 'ACCESS'
  | 'CORRECTION'
  | 'ERASURE'
  | 'PORTABILITY'
  | 'GRIEVANCE'
  | 'NOMINATION'
  | 'RESTRICTION'
  | 'OBJECTION'
  | 'NOMINATE_NOMINEE';

export type DataRightsStatus = 'PENDING' | 'ACKNOWLEDGED' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';

export interface RightsRequest {
  id: number;
  type: RightsRequestType;
  rightType?: string;
  status: DataRightsStatus | string;
  details?: string;
  description?: string;
  correctionDetails?: string;
  adminNotes?: string;
  userEmail?: string;
  dueBy?: string;
  submittedAt: string;
  createdAt?: string;
  resolvedAt?: string;
}

export interface GrievanceContact {
  grievanceOfficer: string;
  organisation: string;
  email: string;
  address: string;
  noticeVersion?: string;
  reviewStatus?: string;
}

function normalizeConsentRecord(raw: any, fallbackPurpose?: ConsentPurpose): ConsentRecord {
  const purpose = (raw?.purpose ?? raw?.id ?? raw?.type ?? fallbackPurpose ?? 'ESSENTIAL') as ConsentPurpose;
  const granted = typeof raw?.granted === 'boolean' ? raw.granted : raw?.status === 'GRANTED';
  const status: ConsentStatus = raw?.status === 'GRANTED' || raw?.status === 'REVOKED' || raw?.status === 'PENDING'
    ? raw.status
    : granted
    ? 'GRANTED'
    : 'REVOKED';
  const updatedAt = raw?.updatedAt ?? raw?.grantedAt ?? raw?.revokedAt;
  return {
    id: raw?.id ?? purpose,
    purpose,
    status,
    granted,
    noticeVersion: raw?.noticeVersion ?? '',
    grantedAt: raw?.grantedAt ?? (granted ? updatedAt : undefined),
    revokedAt: raw?.revokedAt ?? (!granted ? updatedAt : undefined),
    updatedAt,
    expiresAt: raw?.expiresAt,
  };
}

function normalizeRightsRequest(raw: any): RightsRequest {
  return {
    id: Number(raw?.id ?? 0),
    type: (raw?.type ?? raw?.rightType ?? 'ACCESS') as RightsRequestType,
    rightType: raw?.rightType ?? raw?.type,
    status: raw?.status ?? 'PENDING',
    details: raw?.details ?? raw?.description,
    description: raw?.description ?? raw?.details,
    correctionDetails: raw?.correctionDetails,
    adminNotes: raw?.adminNotes,
    userEmail: raw?.userEmail,
    dueBy: raw?.dueBy,
    submittedAt: raw?.submittedAt ?? raw?.createdAt ?? '',
    createdAt: raw?.createdAt ?? raw?.submittedAt,
    resolvedAt: raw?.resolvedAt,
  };
}

export const privacyService = {
  /**
   * Get current user's privacy settings
   */
  async getPrivacySettings(): Promise<UserPrivacySettings> {
    return apiClient.get<UserPrivacySettings>("/privacy/settings");
  },

  /**
   * Update current user's privacy settings
   */
  async updatePrivacySettings(settings: Partial<UserPrivacySettings>): Promise<UserPrivacySettings> {
    return apiClient.put<UserPrivacySettings>("/privacy/settings", settings);
  },

  /**
   * Export all personal data for the logged-in user (GDPR Right of Access & Portability)
   */
  async getMyData(): Promise<UserDataExport> {
    return apiClient.get<UserDataExport>("/privacy/my-data");
  },

  /**
   * Submit an account and data deletion request
   */
  async submitDeletionRequest(reason?: string): Promise<DataDeletionRequest> {
    return apiClient.post<DataDeletionRequest>("/privacy/deletion-request", { reason });
  },

  /**
   * Get current user's deletion request status
   */
  async getDeletionRequestStatus(): Promise<DataDeletionRequest | null> {
    return apiClient.get<DataDeletionRequest | null>("/privacy/deletion-request/status");
  },

  /**
   * Cancel pending deletion request
   */
  async cancelDeletionRequest(requestId?: number): Promise<{ success: boolean; message: string }> {
    return apiClient.post<{ success: boolean; message: string }>("/privacy/deletion-request/cancel", { requestId });
  },

  /**
   * Admin: Get all deletion requests
   */
  async getAdminDeletionRequests(): Promise<DataDeletionRequest[]> {
    return apiClient.get<DataDeletionRequest[]>("/privacy/admin/deletion-requests");
  },

  /**
   * Admin: Process & execute deletion request (anonymizes PII)
   */
  async processAdminDeletionRequest(requestId: number, notes?: string): Promise<DataDeletionRequest> {
    return apiClient.post<DataDeletionRequest>(`/privacy/admin/deletion-requests/${requestId}/process`, { notes });
  },

  /**
   * Admin: Reject deletion request
   */
  async rejectAdminDeletionRequest(requestId: number, notes?: string): Promise<DataDeletionRequest> {
    return apiClient.post<DataDeletionRequest>(`/privacy/admin/deletion-requests/${requestId}/reject`, { notes });
  },

  /**
   * Admin: Get all data retention policies
   */
  async getAdminRetentionPolicies(): Promise<DataRetentionPolicy[]> {
    return apiClient.get<DataRetentionPolicy[]>("/privacy/admin/retention-policies");
  },

  /**
   * Admin: Update data retention policy
   */
  async updateAdminRetentionPolicy(policyId: number, policy: Partial<DataRetentionPolicy>): Promise<DataRetentionPolicy> {
    return apiClient.put<DataRetentionPolicy>(`/privacy/admin/retention-policies/${policyId}`, policy);
  },

  // ── DPDP Consent ────────────────────────────────────────────────────────────

  async getConsents(): Promise<ConsentRecord[]> {
    const res = await apiClient.get<any[]>('/privacy/consents');
    return Array.isArray(res) ? res.map((r) => normalizeConsentRecord(r)) : [];
  },

  async grantConsent(req: ConsentGrantRequest): Promise<ConsentRecord> {
    const res = await apiClient.post<any>('/privacy/consents', {
      purpose: req.purpose,
      granted: true,
      collectionPoint: req.collectionPoint ?? 'SETTINGS',
    });
    return normalizeConsentRecord(res, req.purpose);
  },

  async revokeConsent(purpose: ConsentPurpose): Promise<ConsentRecord> {
    const res = await apiClient.delete<any>(`/privacy/consents/${encodeURIComponent(purpose)}`);
    return normalizeConsentRecord({ ...res, granted: false }, purpose);
  },

  // ── Health / Privacy data access log ──────────────────────────────────────────

  async getHealthAccessLog(page = 0, size = 20): Promise<{ items: HealthAccessEntry[]; totalElements: number }> {
    const res = await apiClient.get<any>(`/privacy/audit-log?page=${page}&size=${size}`);
    const rawItems: any[] = Array.isArray(res) ? res : (res?.items ?? res?.content ?? []);
    const items: HealthAccessEntry[] = rawItems.map((entry: any) => ({
      id: entry.id,
      accessedBy: entry.accessedBy ?? entry.actor ?? 'System',
      accessorRole: entry.accessorRole ?? 'USER',
      dataCategory: entry.dataCategory ?? entry.purpose ?? 'PRIVACY_CONSENT',
      accessType: entry.accessType ?? (String(entry.action ?? '').includes('GRANT') ? 'VIEW' : 'EXPORT'),
      accessedAt: entry.accessedAt ?? entry.timestamp ?? new Date().toISOString(),
      justification: entry.justification ?? entry.action ?? entry.collectionPoint,
    }));
    const start = page * size;
    const pagedItems = Array.isArray(res) ? items.slice(start, start + size) : items;
    return {
      items: pagedItems,
      totalElements: res?.totalElements ?? res?.totalCount ?? items.length,
    };
  },

  // ── DPDP Rights Requests & Grievance Officer ────────────────────────────────

  async submitRightsRequest(type: RightsRequestType, details?: string, correctionDetails?: string): Promise<RightsRequest> {
    const res = await apiClient.post<any>('/privacy/data-rights', {
      rightType: type,
      description: details,
      correctionDetails: type === 'CORRECTION' ? correctionDetails : undefined,
    });
    return normalizeRightsRequest(res);
  },

  async getRightsRequests(): Promise<RightsRequest[]> {
    const res = await apiClient.get<any>('/privacy/data-rights');
    const items = Array.isArray(res) ? res : (res?.content ?? []);
    return Array.isArray(items) ? items.map(normalizeRightsRequest) : [];
  },

  async getAdminDataRightsRequests(): Promise<RightsRequest[]> {
    const res = await apiClient.get<any>('/privacy/admin/data-rights');
    const items = Array.isArray(res) ? res : (res?.content ?? []);
    return Array.isArray(items) ? items.map(normalizeRightsRequest) : [];
  },

  async processAdminDataRightsRequest(
    requestId: number,
    status: Exclude<DataRightsStatus, 'PENDING'>,
    notes?: string,
  ): Promise<RightsRequest> {
    const res = await apiClient.post<any>(`/privacy/admin/data-rights/${requestId}/process`, { status, notes });
    return normalizeRightsRequest(res);
  },

  async getGrievanceContact(): Promise<GrievanceContact | null> {
    try {
      const res = await apiClient.get<GrievanceContact & { status?: string }>('/privacy/grievance-contact');
      if (!res || res.status === 'CONTACT_NOT_CONFIGURED' || !res.email) {
        return null;
      }
      return res;
    } catch {
      return null;
    }
  },
};
