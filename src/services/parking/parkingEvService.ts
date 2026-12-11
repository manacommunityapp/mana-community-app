import { apiClient } from "../common/apiClient";

const API_BASE = '/api/parking-ev';

export interface ParkingBay {
  id?: number;
  communityId: number;
  basement: string;
  bayNumber: string;
  bayType: string;
  vehicleClearance: string;
  maxHeightCm?: number;
  floorDistanceRank?: number;
  status: string;
  assignedFlat?: string;
  currentVehicleNumber?: string;
  hasEvCharger?: boolean;
}

export interface AllocationResult {
  allocated: boolean;
  basement: string | null;
  bayNumber: string | null;
  bookingId: number | null;
  message: string;
  remainingSpots: number;
}

export interface ReleaseResult {
  basement: string;
  bayNumber: string;
  durationMinutes: number;
  message: string;
}

export interface ParkingStatus {
  totalVisitorBays: number;
  available: number;
  occupied: number;
  activeBookings: number;
  availableByBasement: Record<string, number>;
}

export interface EvCharger {
  id?: number;
  communityId: number;
  chargerCode: string;
  powerKw: number;
  status: string;
  connectorType?: string;
  maxSessionMinutes?: number;
  overstayPenaltyPerHour?: number;
  ratePerKwh?: number;
}

export interface ReservationResult {
  startedCharging: boolean;
  sessionId: number;
  chargerCode: string | null;
  queuePosition: number;
  message: string;
}

export interface SessionEndResult {
  sessionId: number;
  energyKwh: number;
  energyCost: number;
  overstayMinutes: number;
  overstayPenalty: number;
  totalAmount: number;
  status: string;
}

export interface NotificationAction {
  channel: string;
  description: string;
  timing: string;
}

export interface ViolationResult {
  recorded: boolean;
  vehicleNumber: string;
  ownerFlat: string;
  assignedBay: string;
  violationType: string;
  isWrongSlot: boolean;
  notificationToken: string;
  message: string;
  notificationActions: NotificationAction[];
}

export interface ViolationCheckResult {
  registered: boolean;
  inCorrectSpot: boolean;
  vehicleNumber: string;
  flatNumber: string;
  assignedBay: string;
  message: string;
}

// Visitor Parking
export const allocateVisitor = (data: { vehicleNumber: string; vehicleType: string; visitorName: string; hostFlat: string; preferredBasement?: string; communityId?: string }) =>
  apiClient.post<AllocationResult>(`${API_BASE}/visitor/allocate`, data);

export const releaseParking = (communityId: number, vehicleNumber: string) =>
  apiClient.post<ReleaseResult>(`${API_BASE}/visitor/release`, { communityId: String(communityId), vehicleNumber });

export const getParkingStatus = (communityId: number) =>
  apiClient.get<ParkingStatus>(`${API_BASE}/status`, { params: { communityId } });

export const getBays = (communityId: number) =>
  apiClient.get<ParkingBay[]>(`${API_BASE}/bays`, { params: { communityId } });

// EV Charging
export const reserveCharger = (data: { flatNumber: string; vehicleNumber: string; communityId?: string; userId?: string; preferredChargerId?: string }) =>
  apiClient.post<ReservationResult>(`${API_BASE}/ev/reserve`, data);

export const endSession = (sessionId: number) =>
  apiClient.post<SessionEndResult>(`${API_BASE}/ev/end-session/${sessionId}`);

export const runAutoCutoff = (communityId: number) =>
  apiClient.post<any[]>(`${API_BASE}/ev/auto-cutoff`, undefined, { params: { communityId } });

export const getChargers = (communityId: number) =>
  apiClient.get<EvCharger[]>(`${API_BASE}/ev/chargers`, { params: { communityId } });

// Violations
export const reportViolation = (data: { vehicleNumber: string; violationType: string; communityId?: string; scannedBayId?: string }) =>
  apiClient.post<ViolationResult>(`${API_BASE}/violation/report`, data);

export const checkVehicle = (communityId: number, vehicleNumber: string) =>
  apiClient.get<ViolationCheckResult>(`${API_BASE}/violation/check`, { params: { communityId, vehicleNumber } });
