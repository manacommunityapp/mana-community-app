export type ConsultationMode = "IN_PERSON" | "VIDEO" | "PHONE" | "HOME_VISIT";
export type AppointmentStatus =
  | "REQUESTED" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "RESCHEDULED" | "NO_SHOW";
export type FamilyRelationship = "SELF" | "SPOUSE" | "CHILD" | "PARENT" | "DEPENDENT";
export type RecordType =
  | "PRESCRIPTION" | "LAB_REPORT" | "VACCINATION" | "ALLERGY" | "CONDITION" | "DISCHARGE_SUMMARY";

/** Dates are YYYY-MM-DD and times HH:mm or HH:mm:ss, both in Indian time. */
export interface DoctorSlot {
  date: string;
  startTime: string;
  endTime: string;
}

export interface Doctor {
  id: number;
  name: string;
  specialty: string | null;
  qualifications: string[];
  experienceYears: number | null;
  consultationFee: number;
  verifiedBadge: boolean;
  registrationNumber: string | null;
  medicalCouncil: string | null;
  clinicName: string | null;
  clinicAddress: string | null;
  consultationModes: ConsultationMode[];
  slots: DoctorSlot[];
}

export interface Appointment {
  appointmentUuid: string;
  doctorId: number;
  doctorName: string | null;
  specialty: string | null;
  patientName: string | null;
  slotDate: string;
  slotStartTime: string;
  mode: ConsultationMode;
  status: AppointmentStatus;
  consultationFee: number;
  cancellationReason: string | null;
}

export interface FamilyMember {
  patientUuid: string;
  fullName: string;
  relationship: FamilyRelationship;
  dateOfBirth: string | null;
  gender: string | null;
  bloodGroup: string | null;
}

export interface NewFamilyMember {
  fullName: string;
  relationship: FamilyRelationship;
  dateOfBirth?: string;
}

export interface MedicalRecord {
  id: number;
  recordType: RecordType;
  title: string;
  recordDate: string | null;
  clinicalNotes?: string | null;
  documentFileUrl?: string | null;
  patientName: string;
}

export interface HealthCamp {
  id: number;
  title: string;
  partnerProviderName?: string | null;
  venue?: string | null;
  campDate: string;
  startTime: string;
  endTime: string;
  maxSlots?: number | null;
  registeredSlots?: number | null;
  isFree?: boolean | null;
  feeAmount?: number | null;
  description?: string | null;
}

export interface CampRegistration {
  id: number;
  tokenNumber?: string | null;
}

export interface LabPackage {
  id: string;
  providerName?: string | null;
  name: string;
  price: number;
  testCount?: number | null;
  testsIncluded?: string[] | null;
  homeCollectionAvailable: boolean;
  fastingRequired: boolean;
  reportTurnaroundHours?: number | null;
}

export interface LabBooking {
  bookingUuid: string;
  packageName: string;
  providerName?: string | null;
  price?: number | null;
  collectionDate: string;
  collectionSlot: string;
  status: string;
}

/**
 * The server also sends experience, rating and licence values here. They are placeholders it fills in
 * itself, so they are left out and must not be shown.
 */
export interface HomecareProvider {
  id: string;
  name: string;
  role: string;
  dailyRate: number;
  hourlyRate: number;
  available: boolean;
  description?: string | null;
}

export interface HomecareBooking {
  bookingUuid: string;
  providerName?: string | null;
  patientName: string;
  serviceType: string;
  shiftType: string;
  serviceDate: string;
  startTime: string;
  fee: number;
  status: string;
}

export interface HealthAllowance {
  communityAllowance: number;
  usedAllowance: number;
  remainingAllowance: number;
}

export interface MedicineOrder {
  orderUuid: string;
  items: { medicineName: string; quantity: number }[];
  deliverySlot?: string | null;
  status: "PLACED" | "PROCESSING" | "DISPATCHED" | "DELIVERED" | "CANCELLED";
  placedAt?: string | null;
}

export type WardType = "GENERAL" | "SEMI_PRIVATE" | "PRIVATE" | "ICU";

export interface AdmissionRequest {
  admissionUuid: string;
  patientName: string;
  hospitalName: string;
  department?: string | null;
  wardType: WardType;
  status: "REQUESTED" | "CONFIRMED" | "ADMITTED" | "DISCHARGED" | "CANCELLED";
  expectedAdmissionDate?: string | null;
}
