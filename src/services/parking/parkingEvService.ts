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

/** A visitor booking on which a violation was reported. */
export interface ParkingViolation {
  id: number;
  vehicleNumber: string;
  visitorName?: string | null;
  hostFlat?: string | null;
  assignedBasement?: string | null;
  assignedBayNumber?: string | null;
  violationType?: string | null;
}

export interface ViolationResult {
  /** Whether the report was stored; only a visitor's booking can hold one. */
  recorded: boolean;
  /** Whether a message reached the registered owner's inbox. */
  ownerNotified: boolean;
  vehicleNumber: string;
  violationType: string;
  isWrongSlot: boolean;
  message: string;
}

export interface ViolationCheckResult {
  registered: boolean;
  inCorrectSpot: boolean;
  vehicleNumber: string;
  /** Only for the gate and the office. */
  flatNumber: string | null;
  assignedBay: string | null;
  message: string;
}

// The server works on the signed-in person's own society when no communityId is given, so none is sent by default.

// Visitor Parking
export const allocateVisitor = (data: { vehicleNumber: string; vehicleType: string; visitorName: string; hostFlat: string; preferredBasement?: string; communityId?: string }) =>
  apiClient.post<AllocationResult>(`${API_BASE}/visitor/allocate`, data);

export const releaseParking = (vehicleNumber: string, communityId?: number) =>
  apiClient.post<ReleaseResult>(`${API_BASE}/visitor/release`, { vehicleNumber, ...(communityId == null ? {} : { communityId: String(communityId) }) });

export const getParkingStatus = (communityId?: number) =>
  apiClient.get<ParkingStatus>(`${API_BASE}/status`, { params: { communityId }, bypassCache: true });

export const getBays = (communityId?: number) =>
  apiClient.get<ParkingBay[]>(`${API_BASE}/bays`, { params: { communityId }, bypassCache: true });

// EV Charging
/** A resident is always charged to their own flat; flatNumber is only used for office staff. */
export const reserveCharger = (data: { flatNumber?: string; vehicleNumber: string; communityId?: string; preferredChargerId?: string }) =>
  apiClient.post<ReservationResult>(`${API_BASE}/ev/reserve`, data);

export const endSession = (sessionId: number) =>
  apiClient.post<SessionEndResult>(`${API_BASE}/ev/end-session/${sessionId}`);

export const runAutoCutoff = (communityId?: number) =>
  apiClient.post<any[]>(`${API_BASE}/ev/auto-cutoff`, undefined, { params: { communityId } });

export const getChargers = (communityId?: number) =>
  apiClient.get<EvCharger[]>(`${API_BASE}/ev/chargers`, { params: { communityId }, bypassCache: true });

// Violations
export const reportViolation = (data: { vehicleNumber: string; violationType: string; communityId?: string; scannedBayId?: string }) =>
  apiClient.post<ViolationResult>(`${API_BASE}/violation/report`, data);

export const checkVehicle = (vehicleNumber: string, communityId?: number) =>
  apiClient.get<ViolationCheckResult>(`${API_BASE}/violation/check`, { params: { communityId, vehicleNumber }, bypassCache: true });

export const getViolations = (communityId?: number) =>
  apiClient.get<ParkingViolation[]>(`${API_BASE}/violations`, { params: { communityId }, bypassCache: true });
