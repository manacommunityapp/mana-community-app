import { apiClient } from "../common/apiClient";
import type { AcademyInstructor, TrainerSlot, TrainerSlotBooking } from "../../types/academy";

interface BackendSportsTrainer {
  id: number;
  communityId: number;
  userId: number;
  fullName: string;
  email?: string;
  phone?: string;
  sport: string;
  certBody?: string;
  certNumber?: string;
  certYear?: number;
  ageGroupsCoached?: string;
  bio?: string;
  experienceYears?: number;
  profilePicUrl?: string;
  status: AcademyInstructor["status"];
  approvedAt?: string;
  createdAt?: string;
}

interface BackendTrainerSlot {
  id: number;
  trainerId: number;
  trainerName: string;
  sport: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  slotType: "INDIVIDUAL" | "GROUP";
  maxCapacity: number;
  bookedCount: number;
  venueId?: number;
  venueName?: string;
  price: number;
  status: TrainerSlot["status"];
  notes?: string;
}

interface BackendTrainerSlotBooking {
  id: number;
  slotId: number;
  trainerId: number;
  userId: number;
  userName: string;
  tower?: string;
  flatNumber?: string;
  status: "CONFIRMED" | "CANCELLED";
  amountPaid: number;
  bookedAt?: string;
  slot?: BackendTrainerSlot;
}

function mapTrainer(t: BackendSportsTrainer): AcademyInstructor {
  return {
    id: String(t.id),
    communityId: String(t.communityId),
    residentUserId: String(t.userId),
    fullName: t.fullName,
    email: t.email,
    phone: t.phone,
    profession: `${t.sport} Coach`,
    bio: t.bio,
    profilePicUrl: t.profilePicUrl,
    skills: t.sport,
    experienceYears: t.experienceYears,
    status: t.status,
    totalSessions: 0,
    totalLearners: 0,
    averageRating: 5.0,
    reviewCount: 0,
    approvedAt: t.approvedAt,
    createdAt: t.createdAt,
    isSportsTrainer: true,
    sportSpecializations: [
      {
        sport: t.sport,
        certificationBody: t.certBody,
        certificationNumber: t.certNumber,
        certifiedYear: t.certYear,
        ageGroupsCoached: t.ageGroupsCoached,
      },
    ],
  };
}

function mapSlot(s: BackendTrainerSlot): TrainerSlot {
  return {
    id: String(s.id),
    trainerId: String(s.trainerId),
    trainerName: s.trainerName,
    sport: s.sport,
    date: s.slotDate,
    startTime: s.startTime,
    endTime: s.endTime,
    durationMinutes: s.durationMinutes,
    slotType: s.slotType,
    maxCapacity: s.maxCapacity,
    bookedCount: s.bookedCount,
    venueId: s.venueId,
    venueName: s.venueName,
    price: Number(s.price ?? 0),
    status: s.status,
    notes: s.notes,
  };
}

function mapBooking(b: BackendTrainerSlotBooking): TrainerSlotBooking {
  return {
    id: String(b.id),
    slotId: String(b.slotId),
    trainerId: String(b.trainerId),
    trainerName: b.slot?.trainerName,
    userId: String(b.userId),
    userName: b.userName,
    tower: b.tower,
    flatNumber: b.flatNumber,
    status: b.status,
    amountPaid: Number(b.amountPaid ?? 0),
    bookedAt: b.bookedAt,
  };
}

export const sportsTrainerApi = {
  async listApproved(): Promise<AcademyInstructor[]> {
    const res = await apiClient.get<BackendSportsTrainer[]>("/sports/trainers");
    return (res || []).map(mapTrainer);
  },

  async listAdmin(): Promise<AcademyInstructor[]> {
    const res = await apiClient.get<BackendSportsTrainer[]>("/sports/trainers/admin");
    return (res || []).map(mapTrainer);
  },

  async applyAsTrainer(payload: {
    fullName: string;
    email?: string;
    phone?: string;
    sport: string;
    certBody?: string;
    certNumber?: string;
    certYear?: number;
    ageGroupsCoached?: string;
    bio: string;
    experienceYears?: number;
  }): Promise<AcademyInstructor> {
    const res = await apiClient.post<BackendSportsTrainer>("/sports/trainers/apply", payload);
    return mapTrainer(res);
  },

  async updateStatus(id: string, status: "APPROVED" | "REJECTED", rejectionReason?: string): Promise<AcademyInstructor> {
    const res = await apiClient.patch<BackendSportsTrainer>(`/sports/trainers/${id}/status`, {
      status,
      ...(rejectionReason ? { rejectionReason } : {}),
    });
    return mapTrainer(res);
  },

  async getSlots(trainerId?: string, sport?: string, date?: string): Promise<TrainerSlot[]> {
    if (trainerId) {
      const res = await apiClient.get<BackendTrainerSlot[]>(`/sports/trainers/${trainerId}/slots`);
      return (res || []).map(mapSlot);
    }
    const params = new URLSearchParams();
    if (sport) params.append("sport", sport);
    if (date) params.append("date", date);
    const qs = params.toString();
    const res = await apiClient.get<BackendTrainerSlot[]>(qs ? `/sports/trainer-slots?${qs}` : "/sports/trainer-slots");
    return (res || []).map(mapSlot);
  },

  async getById(id: string): Promise<AcademyInstructor> {
    const res = await apiClient.get<BackendSportsTrainer>(`/sports/trainers/${id}`);
    return mapTrainer(res);
  },

  async myApplication(): Promise<AcademyInstructor | null> {
    const res = await apiClient.get<BackendSportsTrainer | null>("/sports/trainers/my-application");
    return res ? mapTrainer(res) : null;
  },

  async updateTrainer(
    id: string,
    payload: Partial<{
      fullName: string;
      email: string;
      phone: string;
      sport: string;
      certBody: string;
      certNumber: string;
      certYear: number;
      ageGroupsCoached: string;
      bio: string;
      experienceYears: number;
      profilePicUrl: string;
    }>
  ): Promise<AcademyInstructor> {
    const res = await apiClient.put<BackendSportsTrainer>(`/sports/trainers/${id}`, payload);
    return mapTrainer(res);
  },

  async createSlot(payload: {
    trainerId: string;
    sport: string;
    slotDate: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    slotType?: "INDIVIDUAL" | "GROUP";
    maxCapacity?: number;
    venueId?: number;
    venueName?: string;
    price: number;
    notes?: string;
  }): Promise<TrainerSlot> {
    const res = await apiClient.post<BackendTrainerSlot>("/sports/trainer-slots", payload);
    return mapSlot(res);
  },

  async updateSlot(
    slotId: string,
    payload: Partial<{
      sport: string;
      slotDate: string;
      startTime: string;
      endTime: string;
      durationMinutes: number;
      slotType: "INDIVIDUAL" | "GROUP";
      maxCapacity: number;
      venueId: number;
      venueName: string;
      price: number;
      notes: string;
    }>
  ): Promise<TrainerSlot> {
    const res = await apiClient.put<BackendTrainerSlot>(`/sports/trainer-slots/${slotId}`, payload);
    return mapSlot(res);
  },

  async deleteSlot(slotId: string): Promise<void> {
    await apiClient.delete(`/sports/trainer-slots/${slotId}`);
  },

  async bookSlot(slotId: string, payload: { userName: string; tower?: string; flatNumber?: string }): Promise<TrainerSlotBooking> {
    const res = await apiClient.post<BackendTrainerSlotBooking>(`/sports/trainer-slots/${slotId}/book`, payload);
    return mapBooking(res);
  },

  async cancelBooking(bookingId: string): Promise<TrainerSlotBooking> {
    const res = await apiClient.post<BackendTrainerSlotBooking>(`/sports/trainer-bookings/${bookingId}/cancel`);
    return mapBooking(res);
  },

  async rescheduleBooking(
    bookingId: string,
    newSlotId: string,
    payload: { userName: string; tower?: string; flatNumber?: string }
  ): Promise<TrainerSlotBooking> {
    const res = await apiClient.post<BackendTrainerSlotBooking>(
      `/sports/trainer-bookings/${bookingId}/reschedule?newSlotId=${encodeURIComponent(newSlotId)}`,
      payload
    );
    return mapBooking(res);
  },

  async getTrainerBookings(trainerId: string): Promise<TrainerSlotBooking[]> {
    const res = await apiClient.get<BackendTrainerSlotBooking[]>(`/sports/trainers/${trainerId}/bookings`);
    return (res || []).map(mapBooking);
  },

  async getMyBookings(): Promise<TrainerSlotBooking[]> {
    const res = await apiClient.get<BackendTrainerSlotBooking[]>("/sports/trainer-bookings/my");
    return (res || []).map(mapBooking);
  },
};
