import { apiClient, authenticatedFetch } from "../common/apiClient";

export interface MaterialPass {
  id: number;
  direction: "IN" | "OUT";
  description: string;
  items: string | null;
  vehicleNumber: string | null;
  carrierName: string | null;
  carrierPhone: string | null;
  expectedDate: string;
  status: "REQUESTED" | "APPROVED" | "REJECTED" | "CLEARED" | "CANCELLED";
  /** Shown only to the person who asked. */
  passCode: string | null;
  requestedByName: string | null;
  flatNumber: string | null;
  decidedBy: string | null;
  decisionNote: string | null;
  clearedBy: string | null;
  clearedAt: string | null;
  gate: string | null;
  createdAt: string;
}

export interface MaterialPassRequest {
  direction: "IN" | "OUT";
  description: string;
  items?: string;
  vehicleNumber?: string;
  carrierName?: string;
  carrierPhone?: string;
  expectedDate: string;
}

export const UTILITY_VEHICLE_TYPES = ["WATER_TANKER", "DIESEL_SUPPLY", "GARBAGE", "SEPTIC", "GAS", "OTHER"] as const;

export interface UtilityVehicle {
  id: number;
  vehicleType: string;
  vehicleNumber: string;
  driverName: string | null;
  driverPhone: string | null;
  supplier: string | null;
  quantity: number | null;
  unit: string | null;
  enteredAt: string;
  exitedAt: string | null;
  loggedBy: string | null;
}

export interface UtilityVehicleInput {
  vehicleType: string;
  vehicleNumber: string;
  driverName?: string;
  driverPhone?: string;
  supplier?: string;
  quantity?: number;
  unit?: string;
}

export interface UtilityVehicleLog {
  entries: UtilityVehicle[];
  totals: { vehicleType: string; visits: number; quantity: number }[];
}

export interface PatrolCheckpointSetup {
  id: number;
  name: string;
  location: string | null;
  qrCode: string | null;
  sequenceOrder: number | null;
  active: boolean;
}

export interface GroupGuestView {
  id: number;
  name: string;
  vehicleNumber: string | null;
  checkedIn: boolean;
  checkedInAt: string | null;
  hasEntryPhoto: boolean;
}

export interface GroupEntry {
  inviteId: number;
  title: string;
  eventDate: string | null;
  status: string;
  hostName: string | null;
  flatNumber: string | null;
  totalGuests: number;
  checkedInCount: number;
  guests: GroupGuestView[];
}

export interface InsideVisitor {
  id: number;
  visitorName: string;
  flatNumber: string | null;
  vehicleNumber: string | null;
  checkedInAt: string | null;
}

export interface AmenityEntry {
  id: number;
  bookingNumber: string;
  resourceName: string | null;
  bookedBy: string | null;
  flatNumber: string | null;
  date: string;
  startTime: string;
  endTime: string;
  guests: number | null;
  status: string;
  paymentStatus: string | null;
  mayEnter: boolean;
  holdReason: string | null;
}

export interface AttendanceZone {
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number | null;
}

const MATERIAL = "/gate/material-passes";
const GROUPS = "/visitors/group-invites";
const BOOKING_GATE = "/resource-booking/bookings/gate";
const VEHICLES = "/gate/utility-vehicles";
const CHECKPOINTS = "/safety/patrol/checkpoint-setup";

export const gateOpsService = {
  materialPasses: () => apiClient.get<MaterialPass[]>(MATERIAL),
  requestMaterialPass: (input: MaterialPassRequest) => apiClient.post<MaterialPass>(MATERIAL, input),
  decideMaterialPass: (id: number, approved: boolean, note?: string) =>
    apiClient.put<MaterialPass>(`${MATERIAL}/${id}/decision`, { approved, note }),
  cancelMaterialPass: (id: number) => apiClient.put<MaterialPass>(`${MATERIAL}/${id}/cancel`, {}),

  vehicleLog: (from: string, to: string) => apiClient.get<UtilityVehicleLog>(`${VEHICLES}?from=${from}&to=${to}`),
  vehiclesInside: () => apiClient.get<UtilityVehicle[]>(`${VEHICLES}/inside`),
  logVehicleEntry: (input: UtilityVehicleInput) => apiClient.post<UtilityVehicle>(VEHICLES, input),
  logVehicleExit: (id: number) => apiClient.put<UtilityVehicle>(`${VEHICLES}/${id}/exit`, {}),

  checkpoints: () => apiClient.get<PatrolCheckpointSetup[]>(CHECKPOINTS),
  addCheckpoint: (name: string, location: string) =>
    apiClient.post<PatrolCheckpointSetup>(CHECKPOINTS, { name, location: location || undefined }),
  setCheckpointActive: (id: number, active: boolean) => apiClient.put<PatrolCheckpointSetup>(`${CHECKPOINTS}/${id}`, { active }),
  renewCheckpointTag: (id: number) => apiClient.post<PatrolCheckpointSetup>(`${CHECKPOINTS}/${id}/new-tag`, {}),

  lookupGroup: (code: string) => apiClient.get<GroupEntry>(`${GROUPS}/gate/${encodeURIComponent(code.trim())}`),
  admitGroupGuest: (inviteId: number, guestId: number) =>
    apiClient.put<GroupEntry>(`${GROUPS}/${inviteId}/guests/${guestId}/check-in`, {}),

  awaitingTower: (flatPrefix?: string) =>
    apiClient.get<InsideVisitor[]>(`/visitor-passes/awaiting-tower${flatPrefix?.trim() ? `?flatPrefix=${encodeURIComponent(flatPrefix.trim())}` : ""}`),
  confirmAtTower: (passId: number) => apiClient.put<InsideVisitor>(`/visitor-passes/${passId}/tower-arrival`, {}),

  amenityToday: () => apiClient.get<AmenityEntry[]>(`${BOOKING_GATE}/today`),
  amenityLookup: (code: string) => apiClient.get<AmenityEntry>(`${BOOKING_GATE}/${encodeURIComponent(code.trim())}`),
  amenityCheckIn: (code: string) => apiClient.put<AmenityEntry>(`${BOOKING_GATE}/${encodeURIComponent(code.trim())}/check-in`, {}),
  amenityCheckOut: (code: string) => apiClient.put<AmenityEntry>(`${BOOKING_GATE}/${encodeURIComponent(code.trim())}/check-out`, {}),

  /** The checkpoint's QR tag as an image address the page can show and print. */
  async checkpointLabelUrl(id: number): Promise<string> {
    const res = await authenticatedFetch(`/api${CHECKPOINTS}/${id}/label`);
    if (!res.ok) throw new Error(`Could not make the label (${res.status})`);
    return URL.createObjectURL(await res.blob());
  },

  attendanceZone: () => apiClient.get<AttendanceZone>("/v1/hr/attendance/zone"),
  setAttendanceZone: (zone: AttendanceZone) => apiClient.put<AttendanceZone>("/v1/hr/attendance/zone", zone),
  parkingLimit: () => apiClient.get<{ perFlat: number | null }>("/parking/limit"),
  setParkingLimit: (perFlat: number | null) => apiClient.put<{ perFlat: number | null }>("/parking/limit", { perFlat }),
};
