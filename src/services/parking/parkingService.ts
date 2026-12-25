import { apiClient } from "../common/apiClient";

export interface ParkingSlotResponse {
  id: number;
  slotNumber: string;
  zone: string;
  floor: string;
  slotType: string;
  status: string;
  assignedToId: number | null;
  assignedToName: string | null;
  vehicleId: number | null;
  vehicleNumberPlate: string | null;
  notes: string | null;
  createdAt: string;
}

export interface ParkingSlotRequest {
  slotNumber: string;
  zone?: string;
  floor?: string;
  slotType?: string;
  notes?: string;
}

export interface ResidentVehicleResponse {
  id: number;
  ownerId: number;
  ownerName: string;
  vehicleType: string;
  make: string;
  model: string;
  color: string;
  numberPlate: string;
  parkingSlotId: number | null;
  parkingSlotNumber: string | null;
  stickerNumber: string | null;
  primary: boolean;
  status: string;
  createdAt: string;
}

export interface ResidentVehicleRequest {
  vehicleType?: string;
  make?: string;
  model?: string;
  color?: string;
  numberPlate: string;
  parkingSlotId?: number | null;
  stickerNumber?: string;
  primary?: boolean;
}

// ── Mobile Parity DTOs ────────────────────────────────────────────────────────

export type MarketplacePricingType = "DAILY_RATE" | "FREE_GOOD_NEIGHBOR" | "MONTHLY_RATE";

export interface ParkingMarketplaceListingDto {
  id: string;
  spotId?: number;
  spotNumber: string;
  level: string;
  spotType: "CAR" | "BIKE" | "EV";
  hasEVCharger?: boolean;
  ownerName: string;
  ownerFlat: string;
  startDate: string;
  endDate: string;
  pricingType: MarketplacePricingType;
  rateINR: number;
  status: "AVAILABLE" | "BOOKED" | "EXPIRED";
  notes?: string;
  createdAt: string;
}

export interface CreateMarketplaceListingRequest {
  spotNumber: string;
  level: string;
  spotType?: "CAR" | "BIKE" | "EV";
  hasEVCharger?: boolean;
  startDate: string;
  endDate: string;
  pricingType: MarketplacePricingType;
  rateINR: number;
  notes?: string;
}

export interface ParkingMarketplaceBookingDto {
  id: string;
  listingId: string;
  spotNumber: string;
  level: string;
  ownerFlat: string;
  ownerName: string;
  borrowerFlat: string;
  borrowerName: string;
  vehicleNumber: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  totalAmountINR: number;
  status: "CONFIRMED" | "COMPLETED" | "CANCELLED";
  anprWhitelisted: boolean;
  bookingCode: string;
  createdAt: string;
}

export interface BookMarketplaceSlotRequest {
  listingId: string;
  vehicleNumber: string;
  startDate: string;
  endDate: string;
}

export type ViolationType =
  | "WRONG_SLOT"
  | "BLOCKING_DRIVEWAY"
  | "NO_STICKER"
  | "NON_EV_ON_CHARGER"
  | "SPEEDING_IN_BASEMENT";

export interface ParkingViolationReportDto {
  id: string;
  spotNumber: string;
  level: string;
  offendingVehicleNumber: string;
  offenderFlat?: string;
  reporterFlat: string;
  violationType: ViolationType;
  severity: "MINOR" | "MODERATE" | "MAJOR";
  status: "REPORTED" | "WARNED" | "FINED" | "RESOLVED";
  fineAmountINR?: number;
  timestamp: string;
  remarks: string;
  imageUrl?: string;
}

export interface ReportViolationRequest {
  spotNumber: string;
  level: string;
  offendingVehicleNumber: string;
  violationType: ViolationType;
  remarks: string;
  imageUrl?: string;
}

export interface ParkingSlotSwapRequestDto {
  id: string;
  requesterName: string;
  requesterFlat: string;
  currentSpotNumber: string;
  currentLevel: string;
  targetSpotNumber: string;
  targetLevel: string;
  targetOwnerFlat: string;
  reason: string;
  status: "PENDING_NEIGHBOR" | "ACCEPTED" | "REJECTED" | "ADMIN_APPROVED";
  createdAt: string;
}

export interface CreateSwapRequest {
  targetSpotNumber: string;
  targetLevel: string;
  targetOwnerFlat: string;
  reason: string;
}

export interface ParkingWaitlistEntryDto {
  id: string;
  residentName: string;
  residentFlat: string;
  vehicleType: "CAR" | "BIKE" | "EV";
  preferredLevel: string;
  queuePosition: number;
  requestDate: string;
  status: "QUEUED" | "OFFERED" | "ALLOCATED" | "CANCELLED";
}

// Every call reports the server's own answer: a refusal or failure is thrown for the screen to show.
export const parkingService = {
  getSlots: () => apiClient.get<ParkingSlotResponse[]>("/parking/slots", { bypassCache: true }),

  getAvailableSlots: () => apiClient.get<ParkingSlotResponse[]>("/parking/slots/available", { bypassCache: true }),

  createSlot: (data: ParkingSlotRequest) => apiClient.post<ParkingSlotResponse>("/parking/slots", data),

  updateSlot: (id: number, data: ParkingSlotRequest) => apiClient.put<ParkingSlotResponse>(`/parking/slots/${id}`, data),

  assignSlot: (id: number, userId: number) =>
    apiClient.post<ParkingSlotResponse>(`/parking/slots/${id}/assign?userId=${userId}`, {}),

  releaseSlot: (id: number) => apiClient.post<ParkingSlotResponse>(`/parking/slots/${id}/release`, {}),

  deleteSlot: (id: number) => apiClient.delete<void>(`/parking/slots/${id}`),

  getVehicles: () => apiClient.get<ResidentVehicleResponse[]>("/parking/vehicles", { bypassCache: true }),

  getMyVehicles: () => apiClient.get<ResidentVehicleResponse[]>("/parking/vehicles/mine", { bypassCache: true }),

  registerVehicle: (data: ResidentVehicleRequest) => apiClient.post<ResidentVehicleResponse>("/parking/vehicles", data),

  updateVehicle: (id: number, data: ResidentVehicleRequest) =>
    apiClient.put<ResidentVehicleResponse>(`/parking/vehicles/${id}`, data),

  deleteVehicle: (id: number) => apiClient.delete<void>(`/parking/vehicles/${id}`),

  // ── Marketplace, swaps, waitlist and violations. The server answers 501 to these until it can store them. ──

  getMarketplaceListings: () =>
    apiClient.get<ParkingMarketplaceListingDto[]>("/parking/marketplace/listings", { bypassCache: true }),

  createMarketplaceListing: (data: CreateMarketplaceListingRequest) =>
    apiClient.post<ParkingMarketplaceListingDto>("/parking/marketplace/listings", data),

  getMyMarketplaceBookings: () =>
    apiClient.get<ParkingMarketplaceBookingDto[]>("/parking/marketplace/bookings/my", { bypassCache: true }),

  bookMarketplaceSlot: (data: BookMarketplaceSlotRequest) =>
    apiClient.post<ParkingMarketplaceBookingDto>("/parking/marketplace/bookings", data),

  getViolations: () => apiClient.get<ParkingViolationReportDto[]>("/parking/violations", { bypassCache: true }),

  reportViolation: (data: ReportViolationRequest) => apiClient.post<ParkingViolationReportDto>("/parking/violations", data),

  getSwapRequests: () => apiClient.get<ParkingSlotSwapRequestDto[]>("/parking/swaps", { bypassCache: true }),

  createSwapRequest: (data: CreateSwapRequest) => apiClient.post<ParkingSlotSwapRequestDto>("/parking/swaps", data),

  getWaitlist: () => apiClient.get<ParkingWaitlistEntryDto[]>("/parking/waitlist", { bypassCache: true }),

  joinWaitlist: (preferredLevel: string) => apiClient.post<ParkingWaitlistEntryDto>("/parking/waitlist", { preferredLevel }),
};
