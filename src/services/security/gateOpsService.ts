import { apiClient } from "../common/apiClient";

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

const MATERIAL = "/gate/material-passes";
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
};
