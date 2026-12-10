import { apiClient } from "../common/apiClient";

export type TrustBadge = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";
export type KycStatus = "PENDING" | "VERIFIED" | "REJECTED" | "FLAGGED";
export type IncidentSeverity = "CRITICAL_P1" | "HIGH_P2" | "MEDIUM_P3" | "LOW_P4";
export type IncidentStatus = "REPORTED" | "INVESTIGATING" | "CONTAINED" | "RESOLVED" | "DISMISSED";
export type LocationConsentPurpose = "EMERGENCY_SOS" | "SECURITY_PATROL" | "GEOFENCE_GATE" | "AMENITY_PROXIMITY";

export interface VerifiedMembership {
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  flatNumber: string;
  tower: string;
  residentType: "OWNER" | "TENANT" | "FAMILY";
  kycStatus: KycStatus;
  govtIdType: string;
  trustScore: number;
  trustBadge: TrustBadge;
  tenureMonths: number;
  violationCount: number;
  verifiedAt?: string;
}

export interface VisitorApproval {
  passId: number;
  passCode: string;
  visitorName: string;
  visitorPhone: string;
  vehicleNumber?: string;
  flatNumber: string;
  residentName: string;
  purpose: string;
  status: "PENDING" | "APPROVED" | "CHECKED_IN" | "CHECKED_OUT" | "REJECTED";
  residentDualConfirmed: boolean;
  expectedAt: string;
  checkedInAt?: string;
  checkedOutAt?: string;
}

export interface IncidentLifecycle {
  incidentId: number;
  incidentCode: string;
  title: string;
  category: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  location: string;
  reportedById: number;
  reportedByName: string;
  assignedToId?: number;
  assignedToName?: string;
  description: string;
  evidenceUrls: string[];
  resolutionNotes?: string;
  reportedAt: string;
  slaDeadline: string;
  slaBreached: boolean;
  resolvedAt?: string;
}

export interface LocationConsent {
  id: number;
  userId: number;
  communityId: number;
  purpose: LocationConsentPurpose;
  isGranted: boolean;
  consentVersion: string;
  grantedAt?: string;
  expiresAt?: string;
  revokedAt?: string;
}

export interface LocationAccessVerificationResponse {
  allowed: boolean;
  reason: string;
  consentGrantedAt?: string;
  auditReference: string;
}

export interface AuditableAdminAction {
  id: number;
  action: string;
  operatorId: number;
  operatorName: string;
  targetResource: string;
  justification: string;
  clientIp: string;
  correlationId: string;
  sha256Hash: string;
  timestamp: string;
}

export interface TrustSafetyOverview {
  totalVerifiedMembers: number;
  pendingKycCount: number;
  averageTrustScore: number;
  activeVisitorsInside: number;
  openIncidentsCount: number;
  criticalSlaPendingCount: number;
  locationConsentAdherencePercent: number;
  totalAuditedActions: number;
  recentMemberships: VerifiedMembership[];
  activeVisitorApprovals: VisitorApproval[];
  activeIncidents: IncidentLifecycle[];
  recentAuditTrail: AuditableAdminAction[];
}

export const trustAndSafetyService = {
  async getOverview(communityId = 1): Promise<TrustSafetyOverview> {
    const resp = await apiClient.get<TrustSafetyOverview>(`/api/safety/trust/overview?communityId=${communityId}`);
    return resp;
  },

  async verifyMembership(userId: number, status: KycStatus, justification: string): Promise<VerifiedMembership> {
    const resp = await apiClient.post<VerifiedMembership>(`/api/safety/trust/memberships/${userId}/verify`, {
      status,
      justification,
    });
    return resp;
  },

  async setLocationConsent(purpose: LocationConsentPurpose, granted: boolean, userId = 101, communityId = 1): Promise<LocationConsent> {
    const resp = await apiClient.post<LocationConsent>("/api/safety/trust/location-consent", {
      purpose,
      granted,
      userId,
      communityId,
    });
    return resp;
  },

  async verifyLocationAccess(userId: number, purpose: LocationConsentPurpose, requesterRole = "GUARD"): Promise<LocationAccessVerificationResponse> {
    const resp = await apiClient.post<LocationAccessVerificationResponse>("/api/safety/trust/location-consent/verify-access", {
      userId,
      purpose,
      requesterRole,
    });
    return resp;
  },
};