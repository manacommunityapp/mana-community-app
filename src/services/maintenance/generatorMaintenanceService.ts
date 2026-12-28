import { apiClient } from "../common/apiClient";

// ── Types & Interfaces ────────────────────────────────────────────────────────

export interface GeneratorAsset {
  id: string;
  name: string;
  makeModel: string;
  serialNumber: string;
  capacityKva: number;
  location?: string | null;
  fuelTankCapacityLiters: number;
  currentFuelLiters: number;
  totalRunHours: number;
  lastServiceHours: number;
  serviceIntervalHours: number;
  /** Sensor readings are null until someone records them. */
  batteryVoltage?: number | null;
  coolantTempCelsius?: number | null;
  oilPressureBar?: number | null;
  status: "RUNNING" | "STANDBY" | "MAINTENANCE" | "FAULT";
  amcVendor?: string | null;
  amcExpiryDate?: string | null;
  meterSerialNumber?: string | null;
}

export interface GeneratorRunLog {
  id: string;
  generatorId: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  startFuelLiters: number;
  endFuelLiters: number;
  dieselConsumedLiters: number;
  unitsGeneratedKwh: number;
  fuelEfficiencyKwhPerLiter: number;
  reason: "GRID_OUTAGE" | "SCHEDULED_TEST_RUN" | "MAINTENANCE_RUN" | "PEAK_SHAVING";
  operatorName?: string | null;
  notes?: string | null;
  createdAt?: string;
}

export interface GeneratorServiceRecord {
  id: string;
  generatorId: string;
  serviceType: "A_CHECK_ROUTINE" | "B_CHECK_250H" | "C_CHECK_MAJOR" | "EMERGENCY_REPAIR" | "BATTERY_REPLACEMENT";
  serviceDate: string;
  runHoursAtService: number;
  vendorName?: string | null;
  technicianName?: string | null;
  cost: number;
  partsReplaced: string[];
  notes?: string | null;
  status: "COMPLETED" | "SCHEDULED" | "IN_PROGRESS";
  ticketId?: string | null;
}

export interface GeneratorAmcContract {
  id: string;
  generatorId: string;
  vendorName: string;
  contractNumber: string;
  startDate: string;
  endDate: string;
  annualCost: number;
  visitsIncluded: number;
  visitsCompleted: number;
  emergencyHelpline?: string | null;
  slaHours?: number | null;
  status: "ACTIVE" | "EXPIRING_SOON" | "EXPIRED";
}

export interface GeneratorFuelRefill {
  id: string;
  generatorId: string;
  refillDate: string;
  quantityLiters: number;
  pricePerLiter: number;
  totalCost: number;
  supplierName?: string | null;
  billNumber?: string | null;
  enteredBy?: string | null;
}

export interface ServiceAlertInfo {
  generatorId: string;
  generatorName: string;
  hoursSinceLastService: number;
  intervalHours: number;
  hoursRemainingOrOverdue: number;
  isOverdue: boolean;
  alertSeverity: "NORMAL" | "UPCOMING" | "OVERDUE";
  recommendedService: string;
}

export type NewGeneratorRun = Pick<
  GeneratorRunLog,
  "generatorId" | "startTime" | "endTime" | "startFuelLiters" | "endFuelLiters" | "unitsGeneratedKwh" | "reason" | "operatorName" | "notes"
>;
export type NewGeneratorRefill = Omit<GeneratorFuelRefill, "id" | "totalCost">;
export type NewGeneratorService = Omit<GeneratorServiceRecord, "id">;

// ── Server shapes ─────────────────────────────────────────────────────────────

type ServerId = number | string;
type OnServer<T> = Omit<T, "id" | "generatorId"> & { id: ServerId; generator: { id: ServerId } };
type ServerRunLog = Omit<OnServer<GeneratorRunLog>, "fuelEfficiencyKwhPerLiter"> & { fuelEfficiencyKwhPerL: number | null };
type ServerServiceRecord = Omit<OnServer<GeneratorServiceRecord>, "partsReplaced"> & { partsReplaced: string | null };
type ServerAlert = Omit<ServiceAlertInfo, "generatorId" | "isOverdue"> & { generatorId: ServerId };

/** The server nests the whole generator in each record; the pages only need its id. */
function withIds<T extends { id: ServerId; generator: { id: ServerId } }>(record: T) {
  const { generator, ...rest } = record;
  return { ...rest, id: String(record.id), generatorId: String(generator.id) };
}

function toRunLog(record: ServerRunLog): GeneratorRunLog {
  const { fuelEfficiencyKwhPerL, ...rest } = withIds(record);
  return { ...rest, fuelEfficiencyKwhPerLiter: fuelEfficiencyKwhPerL ?? 0 };
}

function toServiceRecord(record: ServerServiceRecord): GeneratorServiceRecord {
  const parts = (record.partsReplaced ?? "").split(",").map((part) => part.trim()).filter(Boolean);
  return { ...withIds(record), partsReplaced: parts };
}

// ── Service Implementation ───────────────────────────────────────────────────

const BASE = "/v1/generator-maintenance";

function listPath(resource: string, generatorId?: string): string {
  return generatorId ? `${BASE}/${resource}?generatorId=${encodeURIComponent(generatorId)}` : `${BASE}/${resource}`;
}

/**
 * Everything here comes from, and is saved by, the server. A failed request rejects, so a page
 * can never mistake "could not load" for "nothing there" or report a save that did not happen.
 * The server updates fuel, run hours and the last service reading itself after each entry.
 */
export const generatorMaintenanceService = {
  async getGenerators(): Promise<GeneratorAsset[]> {
    const generators = await apiClient.get<(Omit<GeneratorAsset, "id"> & { id: ServerId })[]>(`${BASE}/generators`);
    return generators.map((generator) => ({ ...generator, id: String(generator.id) }));
  },

  async getRunLogs(generatorId?: string): Promise<GeneratorRunLog[]> {
    return (await apiClient.get<ServerRunLog[]>(listPath("runs", generatorId))).map(toRunLog);
  },

  async logRun(data: NewGeneratorRun): Promise<GeneratorRunLog> {
    return toRunLog(await apiClient.post<ServerRunLog>(`${BASE}/runs`, data));
  },

  async getServiceRecords(generatorId?: string): Promise<GeneratorServiceRecord[]> {
    return (await apiClient.get<ServerServiceRecord[]>(listPath("services", generatorId))).map(toServiceRecord);
  },

  async recordService(data: NewGeneratorService): Promise<GeneratorServiceRecord> {
    const body = { ...data, partsReplaced: data.partsReplaced.join(", ") };
    return toServiceRecord(await apiClient.post<ServerServiceRecord>(`${BASE}/services`, body));
  },

  async getFuelRefills(generatorId?: string): Promise<GeneratorFuelRefill[]> {
    return (await apiClient.get<OnServer<GeneratorFuelRefill>[]>(listPath("refills", generatorId))).map(withIds);
  },

  async logFuelRefill(data: NewGeneratorRefill): Promise<GeneratorFuelRefill> {
    return withIds(await apiClient.post<OnServer<GeneratorFuelRefill>>(`${BASE}/refills`, data));
  },

  async getAmcContracts(generatorId?: string): Promise<GeneratorAmcContract[]> {
    return (await apiClient.get<OnServer<GeneratorAmcContract>[]>(listPath("amc", generatorId))).map(withIds);
  },

  async checkServiceAlerts(generatorId?: string): Promise<ServiceAlertInfo[]> {
    const alerts = await apiClient.get<ServerAlert[]>(listPath("alerts", generatorId));
    return alerts.map((alert) => ({
      ...alert,
      generatorId: String(alert.generatorId),
      isOverdue: alert.alertSeverity === "OVERDUE",
    }));
  },
};
