export interface HealthcareDiagnosticsSla {
  id: number;
  communityId: number;
  partnerId: number;
  partnerName: string;
  testCategory: string;
  slaHours: number;
  reportDueAt: string;
  reportDeliveredAt?: string | null;
  orderId: number;
  patientUserId: number;
  breach?: boolean;
  breachNotified?: boolean;
  escalated?: boolean;
  escalatedAt?: string | null;
  notes?: string | null;
  createdAt?: string;
}

export type HealthcareDiagnosticsStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'DELIVERED' | 'CANCELLED';

export interface HealthcareDoctorUtilization {
  id: number;
  communityId: number;
  doctorId: number;
  slotDate: string;
  totalSlots: number;
  bookedSlots: number;
  attendedSlots: number;
  noShowSlots: number;
  cancelledSlots: number;
  calculatedAt?: string;
}

export interface HealthcareUtilizationSummary {
  [key: string]: number | string | null | undefined;
}

export interface HealthcareReferral {
  id: number;
  communityId: number;
  referringDoctorId: number;
  patientUserId: number;
  referredToName: string;
  referredToType: string;
  specialization?: string | null;
  reason: string;
  urgency?: string | null;
  referralDate?: string;
  appointmentBooked?: boolean;
  appointmentDate?: string | null;
  outcomeNotes?: string | null;
  feedbackToReferrer?: string | null;
  status: string;
  createdAt?: string;
}

export interface HealthcareAppointmentNoShow {
  id: number;
  communityId: number;
  appointmentId: number;
  doctorId: number;
  patientUserId: number;
  noShowAt?: string;
  feeCharged?: number | string | null;
  feeWaived?: boolean;
  waiverReason?: string | null;
  reviewedBy?: number | null;
  notes?: string | null;
  createdAt?: string;
}

export interface HealthcareProviderCredential {
  id: number;
  communityId: number;
  providerId: number;
  credentialType: string;
  issuedBy?: string | null;
  issuedDate?: string | null;
  expiryDate: string;
  verified?: boolean;
  verifiedBy?: number | null;
  verifiedAt?: string | null;
}
