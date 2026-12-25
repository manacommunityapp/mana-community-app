import { apiClient } from "../common/apiClient";

export interface EvChargerResponse {
  id: number;
  deviceId: string;
  slotNumber: string | null;
  connectorType: string | null;
  maxKwRating: number | null;
  status: "AVAILABLE" | "CHARGING" | "OCCUPIED_IDLE" | "FAULT" | "OFFLINE";
  lastHeartbeatAt: string | null;
}

export interface EvChargingSessionResponse {
  id: number;
  chargerId: number;
  chargerDeviceId: string;
  slotNumber: string | null;
  residentId: number;
  residentName: string;
  vehicleNumber: string | null;
  startedAt: string;
  endedAt: string | null;
  startMeterKwh: number | null;
  endMeterKwh: number | null;
  totalKwh: number | null;
  totalCost: number | null;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED" | "FAILED";
  cfbosWalletTransactionId: number | null;
  stopReason: string | null;
}

/** What the charger last reported. A value it did not report is null. */
export interface EvLiveTelemetryResponse {
  chargerId: number;
  currentPowerKw: number | null;
  voltage: number | null;
  currentAmps: number | null;
  temperatureCelsius: number | null;
  meterReadingKwh: number | null;
  stateOfChargePercent: number | null;
  timestamp: string | null;
}

export interface StartChargingRequest {
  chargerId: number;
  vehicleId?: number;
  /** Left out, the server uses the charger's own last reading. */
  currentMeterReading?: number;
}

export interface StopChargingRequest {
  finalMeterReading: number;
  stopReason?: string;
}

export interface EvBookingRequest {
  chargerId: number;
  vehicleNumber: string;
  date: string;
  startTime: string;
  durationHours: number;
}

export interface EvBookingResponse {
  bookingId: string | number;
}

export const evChargingService = {
  getChargers: () => apiClient.get<EvChargerResponse[]>("/parking/ev/chargers", { bypassCache: true }),

  /** The signed-in person's sessions, newest first: the one running now and the finished ones. */
  getMySessions: () => apiClient.get<EvChargingSessionResponse[]>("/parking/ev/sessions/my", { bypassCache: true }),

  getLiveTelemetry: (chargerId: number) =>
    apiClient.get<EvLiveTelemetryResponse>(`/parking/ev/chargers/${chargerId}/live`, { bypassCache: true }),

  startSession: (data: StartChargingRequest) =>
    apiClient.post<EvChargingSessionResponse>("/parking/ev/sessions/start", data),

  stopSession: (sessionId: number, data: StopChargingRequest) =>
    apiClient.post<EvChargingSessionResponse>(`/parking/ev/sessions/${sessionId}/stop`, data),

  bookStation: (data: EvBookingRequest) => apiClient.post<EvBookingResponse>("/parking/ev/book", data),
};
