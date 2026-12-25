import { apiClient } from "./common/apiClient";
import type {
  AdmissionRequest, Appointment, AppointmentStatus, CampRegistration, ConsultationMode, Doctor, DoctorSlot, FamilyMember,
  HealthAllowance, HealthCamp, HomecareBooking, HomecareProvider, LabBooking, LabPackage, MedicalRecord,
  MedicineOrder, NewFamilyMember, WardType,
} from "../types/health";

const BASE = "/api/health";
const INDIA_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** The day in India, as YYYY-MM-DD, this many days from today. */
export const indianDate = (daysAhead: number) =>
  new Date(Date.now() + INDIA_OFFSET_MS + daysAhead * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** "Today", "Tomorrow" or "Thu 24 Dec" for a YYYY-MM-DD day. Anything else is returned as it is. */
export function dayLabel(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  if (date === indianDate(0)) return "Today";
  if (date === indianDate(1)) return "Tomorrow";
  const day = new Date(`${date}T00:00:00Z`);
  const name = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day.getUTCDay()];
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][day.getUTCMonth()];
  return `${name} ${day.getUTCDate()} ${month}`;
}

/** "10:30 AM" for HH:mm or HH:mm:ss. */
export function timeLabel(time: string): string {
  const [hour, minute] = time.split(":");
  const h = Number(hour);
  return `${h % 12 || 12}:${minute} ${h < 12 ? "AM" : "PM"}`;
}

export const MODE_LABELS: Record<ConsultationMode, string> = {
  IN_PERSON: "Clinic visit", VIDEO: "Video call", PHONE: "Phone call", HOME_VISIT: "Home visit",
};

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  REQUESTED: "Waiting for the doctor", CONFIRMED: "Confirmed", IN_PROGRESS: "In progress", COMPLETED: "Completed",
  CANCELLED: "Cancelled", RESCHEDULED: "Rescheduled", NO_SHOW: "Missed",
};

export const HOMECARE_SHIFTS = ["Per Visit", "8 Hours", "12 Hours", "24 Hours"] as const;

/** The server charges the hourly rate for a visit and the day rate for any longer shift. */
export const homecareFee = (provider: HomecareProvider, shift: string) =>
  /visit|hourly/i.test(shift) ? provider.hourlyRate : provider.dailyRate;

/** A new request has only reached the society's admins: no pharmacy or hospital has answered. */
export const MEDICINE_STATUS: Record<MedicineOrder["status"], string> = {
  PLACED: "Sent to society office", PROCESSING: "Being arranged", DISPATCHED: "On the way", DELIVERED: "Delivered", CANCELLED: "Cancelled",
};

export const ADMISSION_STATUS: Record<AdmissionRequest["status"], string> = {
  REQUESTED: "Sent to society office", CONFIRMED: "Confirmed", ADMITTED: "Admitted", DISCHARGED: "Discharged", CANCELLED: "Cancelled",
};

const list = async <T>(path: string): Promise<T[]> => {
  const data = await apiClient.get<T[]>(`${BASE}${path}`);
  return Array.isArray(data) ? data : [];
};

export const healthService = {
  getDoctors: () => list<Doctor>("/doctors"),

  getAppointments: () => list<Appointment>("/appointments/my"),

  /** Asks for a slot. The doctor then confirms it. A null patient is the person booking. */
  requestAppointment: (request: {
    doctorId: number; patientId: string | null; slot: DoctorSlot; mode: ConsultationMode; note?: string;
  }) => apiClient.post<Appointment>(`${BASE}/appointments`, {
    doctorId: request.doctorId,
    patientId: request.patientId,
    slotDate: request.slot.date,
    slotStartTime: request.slot.startTime,
    mode: request.mode,
    symptomsSummary: request.note?.trim() || null,
  }),

  cancelAppointment: (uuid: string) =>
    apiClient.put<void>(`${BASE}/appointments/${encodeURIComponent(uuid)}/cancel`, { reason: "Cancelled by resident" }),

  getFamily: () => list<FamilyMember>("/patients/family"),

  addFamilyMember: (member: NewFamilyMember) =>
    apiClient.post<FamilyMember>(`${BASE}/patients/family`, member),

  /** Records of everyone in the family, newest first. The server keeps them per patient. */
  async getRecords(): Promise<MedicalRecord[]> {
    const family = await healthService.getFamily();
    const lists = await Promise.all(family.map(async (person) =>
      (await list<Omit<MedicalRecord, "patientName">>(`/records/${encodeURIComponent(person.patientUuid)}`))
        .map((record) => ({ ...record, patientName: person.fullName }))));
    return lists.flat().sort((a, b) => (b.recordDate ?? "").localeCompare(a.recordDate ?? ""));
  },

  getCamps: () => list<HealthCamp>("/camps/upcoming"),

  registerForCamp: (campId: number, patientId: string | null) =>
    apiClient.post<CampRegistration>(`${BASE}/camps/${campId}/register`, patientId ? { patientId } : {}),

  getLabPackages: () => list<LabPackage>("/labs/packages"),

  getLabBookings: () => list<LabBooking>("/labs/home-collection/my"),

  bookLab: (request: {
    packageId: string; patientId: string; collectionDate: string; collectionSlot: string; address: string;
  }) => apiClient.post<LabBooking>(`${BASE}/labs/home-collection/book`, request),

  getHomecareProviders: () => list<HomecareProvider>("/homecare/providers"),

  getHomecareBookings: () => list<HomecareBooking>("/homecare/bookings/my"),

  bookHomecare: (request: {
    providerId: string; patientName: string; serviceType: string; shiftType: string;
    serviceDate: string; startTime: string; address: string; notes?: string;
  }) => apiClient.post<HomecareBooking>(`${BASE}/homecare/bookings`, request),

  getMedicineOrders: () => list<MedicineOrder>("/pharmacy/orders/my"),

  /** Asks the society's admins for medicines. The server refuses it when there is nobody to tell. */
  requestMedicines: (request: {
    items: { medicineName: string; quantity: number }[]; deliverySlot: string; deliveryAddress: string;
  }) => apiClient.post<MedicineOrder>(`${BASE}/pharmacy/orders`, request),

  getAdmissions: () => list<AdmissionRequest>("/ipd/my"),

  /** Asks the society's admins for help with a hospital admission. It does not reserve a bed. */
  requestAdmission: (request: {
    patientName: string; hospitalName: string; department?: string; wardPreference: WardType;
    expectedAdmissionDate?: string; contactPhone: string;
  }) => apiClient.post<AdmissionRequest>(`${BASE}/ipd/book`, request),

  async getAllowance(): Promise<HealthAllowance> {
    const data = await apiClient.get<Partial<HealthAllowance> | null>(`${BASE}/benefits/summary`);
    return {
      communityAllowance: Number(data?.communityAllowance ?? 0),
      usedAllowance: Number(data?.usedAllowance ?? 0),
      remainingAllowance: Number(data?.remainingAllowance ?? 0),
    };
  },
};
