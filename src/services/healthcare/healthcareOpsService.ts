import { apiClient } from '@/services/common/apiClient';

export type NoShowStatus = 'PENDING' | 'CONFIRMED_NO_SHOW' | 'EXCUSED';
export type CredentialType = 'MEDICAL_LICENSE' | 'DEGREE' | 'SPECIALIZATION' | 'DEA' | 'BOARD_CERTIFICATION' | 'INSURANCE' | 'OTHER';
export type CredentialStatus = 'VALID' | 'EXPIRING_SOON' | 'EXPIRED';
/** The backend keeps when a report is due and delivered, and whether it was escalated. */
export type DiagnosticsStatus = 'ORDERED' | 'DELAYED' | 'DELIVERED';
export type ReferralStatus = 'ISSUED' | 'BOOKED' | 'COMPLETED' | 'CLOSED';
export type FollowupStatus = 'SCHEDULED' | 'COMPLETED' | 'OVERDUE';

// Runtime constants for bundler/Babel compatibility when imported as values
export const NoShowStatus = {};
export const CredentialType = {};
export const CredentialStatus = {};
export const DiagnosticsStatus = {};
export const ReferralStatus = {};
export const FollowupStatus = {};
export const AppointmentNoShow = {};
export const DoctorSlotUtilization = {};
export const UtilizationSummary = {};
export const ProviderCredential = {};
export const PrescriptionFollowup = {};
export const DiagnosticsOrder = {};
export const DoctorReferral = {};
export const CaregiverConsent = {};

export interface AppointmentNoShow {
  id: number;
  appointmentId: number;
  doctorId: number;
  patientUserId: number;
  status: NoShowStatus;
  noShowFee: number;
  feeWaived: boolean;
  noShowAt?: string;
}

export interface DoctorSlotUtilization {
  id: number;
  doctorId: number;
  slotDate: string;
  totalSlots: number;
  bookedSlots: number;
  attendedSlots: number;
  noShowSlots: number;
  cancelledSlots: number;
  avgWaitMinutes?: number;
}

export interface UtilizationSummary {
  totalSlots: number;
  bookedSlots: number;
  attendedSlots: number;
  noShowSlots: number;
  cancelledSlots: number;
  utilizationPct: number;
  byWeek: DoctorSlotUtilization[];
}

export interface ProviderCredential {
  id: number;
  doctorId: number;
  credentialType: CredentialType;
  credentialNumber?: string;
  issuingBody?: string;
  issuedDate?: string;
  expiryDate: string;
  status: CredentialStatus;
}

export interface NewProviderCredential {
  doctorId: number;
  credentialType: CredentialType;
  credentialNumber?: string;
  issuingBody?: string;
  expiryDate: string;
}

export interface PrescriptionFollowup {
  id: number;
  patientUserId: number;
  doctorId: number;
  medicationName: string;
  dosage?: string;
  followupDate: string;
  followupNotes?: string;
  status: FollowupStatus;
}

export interface DiagnosticsOrder {
  id: number;
  patientUserId: number;
  partnerName: string;
  testNames: string;
  expectedAt: string;
  status: DiagnosticsStatus;
  notes?: string;
  slaBreached: boolean;
  completedAt?: string;
}

export interface DoctorReferral {
  id: number;
  referringDoctorId: number;
  patientUserId: number;
  referredToName: string;
  specialty: string;
  reason: string;
  status: ReferralStatus;
  referredAt?: string;
  appointmentDate?: string;
}

export interface CaregiverConsent {
  id: number;
  patientUserId: number;
  caregiverUserId: number;
  caregiverName: string;
  relationship: string;
  /** What the patient agreed to, as stored: free text or a comma-separated list. */
  consentScope: string;
  validFrom: string;
  validUntil?: string | null;
  revoked: boolean;
}

// ── What the backend sends ────────────────────────────────────────────────────

interface NoShowRecord {
  id: number;
  appointmentId: number;
  doctorId: number;
  patientUserId: number;
  noShowAt?: string | null;
  feeCharged?: number | null;
  feeWaived?: boolean | null;
  reviewedBy?: number | null;
}

interface CredentialRecord {
  id: number;
  providerId: number;
  credentialType: CredentialType;
  credentialNumber?: string | null;
  issuedBy?: string | null;
  issuedDate?: string | null;
  expiryDate: string;
}

interface FollowupRecord {
  id: number;
  patientUserId: number;
  doctorId: number;
  medicationName: string;
  dosage?: string | null;
  followupDueDate: string;
  followupNote?: string | null;
  completed?: boolean | null;
}

interface DiagnosticsRecord {
  id: number;
  patientUserId: number;
  partnerName: string;
  testCategory: string;
  reportDueAt: string;
  reportDeliveredAt?: string | null;
  breach?: boolean | null;
  escalated?: boolean | null;
  notes?: string | null;
}

interface ReferralRecord {
  id: number;
  referringDoctorId: number;
  patientUserId: number;
  referredToName: string;
  referredToType: string;
  specialization?: string | null;
  reason: string;
  referralDate?: string | null;
  appointmentDate?: string | null;
  status: string;
}

/** Local calendar date, `daysAhead` days from today, as YYYY-MM-DD. */
export function localDate(daysAhead = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function toNoShow(r: NoShowRecord): AppointmentNoShow {
  return {
    id: r.id,
    appointmentId: r.appointmentId,
    doctorId: r.doctorId,
    patientUserId: r.patientUserId,
    status: r.feeWaived ? 'EXCUSED' : r.reviewedBy ? 'CONFIRMED_NO_SHOW' : 'PENDING',
    noShowFee: Number(r.feeCharged ?? 0),
    feeWaived: Boolean(r.feeWaived),
    noShowAt: r.noShowAt ?? undefined,
  };
}

function toCredential(r: CredentialRecord): ProviderCredential {
  return {
    id: r.id,
    doctorId: r.providerId,
    credentialType: r.credentialType,
    credentialNumber: r.credentialNumber || undefined,
    issuingBody: r.issuedBy || undefined,
    issuedDate: r.issuedDate ?? undefined,
    expiryDate: r.expiryDate,
    status: r.expiryDate < localDate() ? 'EXPIRED' : r.expiryDate <= localDate(30) ? 'EXPIRING_SOON' : 'VALID',
  };
}

function toFollowup(r: FollowupRecord): PrescriptionFollowup {
  return {
    id: r.id,
    patientUserId: r.patientUserId,
    doctorId: r.doctorId,
    medicationName: r.medicationName,
    dosage: r.dosage || undefined,
    followupDate: r.followupDueDate,
    followupNotes: r.followupNote || undefined,
    status: r.completed ? 'COMPLETED' : r.followupDueDate < localDate() ? 'OVERDUE' : 'SCHEDULED',
  };
}

function toDiagnosticsOrder(r: DiagnosticsRecord): DiagnosticsOrder {
  return {
    id: r.id,
    patientUserId: r.patientUserId,
    partnerName: r.partnerName,
    testNames: r.testCategory,
    expectedAt: r.reportDueAt,
    status: r.reportDeliveredAt ? 'DELIVERED' : r.escalated ? 'DELAYED' : 'ORDERED',
    notes: r.notes || undefined,
    slaBreached: Boolean(r.breach),
    completedAt: r.reportDeliveredAt ?? undefined,
  };
}

const REFERRAL_STATUS: Record<string, ReferralStatus> = {
  PENDING: 'ISSUED',
  APPOINTMENT_BOOKED: 'BOOKED',
  COMPLETED: 'COMPLETED',
};

function toReferral(r: ReferralRecord): DoctorReferral {
  return {
    id: r.id,
    referringDoctorId: r.referringDoctorId,
    patientUserId: r.patientUserId,
    referredToName: r.referredToName,
    specialty: r.specialization || r.referredToType,
    reason: r.reason,
    status: REFERRAL_STATUS[r.status] ?? 'CLOSED',
    referredAt: r.referralDate ?? undefined,
    appointmentDate: r.appointmentDate ?? undefined,
  };
}

export const healthcareOpsService = {
  // No-shows
  getNoShows: async () =>
    (await apiClient.get<NoShowRecord[]>('/healthcare/no-shows')).map(toNoShow),
  confirmNoShow: (id: number, fee?: number) =>
    apiClient.put<void>(`/healthcare/no-shows/${id}/confirm`, { fee }),
  excuseNoShow: (id: number, reason: string) =>
    apiClient.put<void>(`/healthcare/no-shows/${id}/excuse`, { reason }),

  // Utilization
  getUtilization: (doctorId: number, from: string, to: string) => {
    const p = new URLSearchParams({ doctorId: String(doctorId), from, to });
    return apiClient.get<DoctorSlotUtilization[]>(`/healthcare/utilization?${p}`);
  },
  getUtilizationSummary: (communityId: number, from: string, to: string) => {
    const p = new URLSearchParams({ communityId: String(communityId), from, to });
    return apiClient.get<UtilizationSummary>(`/healthcare/utilization/summary?${p}`);
  },

  // Credentials
  getCredentials: async (doctorId: number) =>
    (await apiClient.get<CredentialRecord[]>(`/healthcare/credentials/provider/${doctorId}`)).map(toCredential),
  getExpiringCredentials: async (communityId: number, days = 30) =>
    (await apiClient.get<CredentialRecord[]>(`/healthcare/credentials/expiring?communityId=${communityId}&days=${days}`)).map(toCredential),
  addCredential: (data: NewProviderCredential) =>
    apiClient.post<void>('/healthcare/credentials', {
      providerId: data.doctorId,
      credentialType: data.credentialType,
      credentialNumber: data.credentialNumber || null,
      issuedBy: data.issuingBody || null,
      expiryDate: data.expiryDate,
    }),

  // Follow-ups not yet completed, oldest first
  getPendingFollowups: async (communityId: number) =>
    (await apiClient.get<FollowupRecord[]>(`/healthcare/followups?communityId=${communityId}`)).map(toFollowup),
  completeFollowup: (id: number) =>
    apiClient.put<void>(`/healthcare/followups/${id}/complete`, {}),

  // Diagnostics
  getDiagnosticsForPatient: async (patientId: number) =>
    (await apiClient.get<DiagnosticsRecord[]>(`/healthcare/diagnostics/patient/${patientId}`)).map(toDiagnosticsOrder),
  getBreachedDiagnostics: async (communityId: number) =>
    (await apiClient.get<DiagnosticsRecord[]>(`/healthcare/diagnostics/breached?communityId=${communityId}`)).map(toDiagnosticsOrder),
  updateDiagnosticsStatus: (id: number, status: 'DELIVERED' | 'DELAYED', notes?: string) =>
    apiClient.put<void>(`/healthcare/diagnostics/${id}/status`, { status, notes }),

  // Referrals
  getReferralsForPatient: async (patientId: number) =>
    (await apiClient.get<ReferralRecord[]>(`/healthcare/referrals/patient/${patientId}`)).map(toReferral),
  bookReferral: (id: number, appointmentDate: string) =>
    apiClient.put<void>(`/healthcare/referrals/${id}/accept`, { appointmentDate }),
  completeReferral: (id: number) =>
    apiClient.put<void>(`/healthcare/referrals/${id}/complete`, {}),

  // Caregiver consent (granted by the patient; the office can only view and revoke)
  getCaregiverConsents: (patientId: number) =>
    apiClient.get<CaregiverConsent[]>(`/healthcare/caregiver-consent?patientId=${patientId}`),
  revokeConsent: (id: number) =>
    apiClient.delete<void>(`/healthcare/caregiver-consent/${id}`),
};

export default healthcareOpsService;
