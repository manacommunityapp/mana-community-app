import { apiClient } from "../common/apiClient";

// ── Types & Interfaces ────────────────────────────────────────────────────────

export type TankType =
  | "UG_RAW"
  | "UG_TREATED"
  | "UG_SOFT"
  | "UG_FIRE_RESERVE"
  | "OHT_TOWER_A"
  | "OHT_TOWER_B"
  | "OHT_TOWER_C";

export interface WaterStorageTank {
  id: string;
  name: string;
  tankType: TankType;
  location?: string | null;
  capacityLiters: number;
  currentLevelLiters: number;
  lowLevelThresholdLiters: number;
  sensorStatus: "ONLINE" | "OFFLINE" | "CALIBRATING";
  lastTelemetryTime?: string | null;
}

export interface WaterTankerDelivery {
  id: string;
  deliveryDate: string;
  vendorName: string;
  vehicleNumber: string;
  capacityLiters: number;
  cost: number;
  invoiceNumber?: string | null;
  driverPhone?: string | null;
  targetTankId?: string | null;
  approvedBy?: string | null;
  status: "RECEIVED" | "PENDING_VERIFICATION" | "REJECTED";
  notes?: string | null;
}

export type PumpType =
  | "TRANSFER_PUMP"
  | "BOOSTER_PUMP"
  | "BOREWELL_PUMP"
  | "DRAINAGE_PUMP"
  | "FIRE_HYDRANT";

export interface WaterPump {
  id: string;
  name: string;
  pumpType: PumpType;
  location?: string | null;
  ratedKw: number;
  dutyCycleHours: number;
  totalRunHours: number;
  status: "RUNNING" | "STANDBY" | "MAINTENANCE" | "FAULT";
  isDutyPump: boolean;
  /** Null until someone inspects the motor. */
  motorHealthRating?: "EXCELLENT" | "GOOD" | "ATTENTION_NEEDED" | "CRITICAL" | null;
  lastServiceDate?: string | null;
}

export interface WaterTreatmentLog {
  id: string;
  plantType: "WTP" | "STP";
  operationType:
    | "MGF_BACKWASH"
    | "ACF_BACKWASH"
    | "SOFTENER_SALT_RECHARGE"
    | "STP_AERATION_CHECK"
    | "CHLORINE_DOSING"
    | "SLUDGE_DISPOSAL";
  logDate: string;
  quantityUsedKg: number;
  operatorName?: string | null;
  notes?: string | null;
}

export interface WaterQualityTest {
  id: string;
  testDate: string;
  sourceLocation:
    | "MUNICIPAL_INFLOW"
    | "BOREWELL_1"
    | "WTP_OUTLET"
    | "STP_TREATED"
    | "TOWER_A_TAP";
  ph: number;
  tdsPpm: number;
  hardnessPpm: number;
  residualChlorinePpm?: number | null;
  turbidityNtu?: number | null;
  status: "SAFE" | "MARGINAL" | "CONTAMINATED";
  testedBy?: string | null;
  labReportUrl?: string | null;
  notes?: string | null;
}

export interface TankCleaningSchedule {
  id: string;
  tankId: string;
  tankName: string;
  lastCleanedDate: string;
  nextDueDate: string;
  cleaningType: "MECHANIZED_DEWATERING_UV" | "CHEMICAL_DISINFECTION" | "MANUAL_SCRUB";
  vendorName?: string | null;
  cost: number;
  status: "SCHEDULED" | "COMPLETED" | "OVERDUE";
  certificateUrl?: string | null;
  notes?: string | null;
}

export interface WaterOverviewSummary {
  totalCapacityLiters: number;
  currentStorageLiters: number;
  currentStoragePercentage: number;
  totalTankersThisMonth: number;
  totalTankerExpenditureThisMonth: number;
  totalPumpsCount: number;
  runningPumpsCount: number;
  lowStorageAlert: boolean;
}

export type NewTankerDelivery = Omit<WaterTankerDelivery, "id" | "deliveryDate" | "status">;
export type NewTreatmentLog = Omit<WaterTreatmentLog, "id" | "logDate">;
export type NewQualityTest = Omit<WaterQualityTest, "id" | "testDate" | "status" | "notes">;
export type NewTankCleaning = Omit<TankCleaningSchedule, "id" | "tankName" | "status">;

// ── Service Implementation ───────────────────────────────────────────────────

const BASE = "/v1/water-maintenance";

type ServerId = number | string;
type OnServer<T> = Omit<T, "id"> & { id: ServerId };

/** Server ids are numbers; the pages compare and select them as text. */
function withId<T extends { id: ServerId }>(record: T) {
  return { ...record, id: String(record.id) };
}

function toDelivery(record: OnServer<WaterTankerDelivery>): WaterTankerDelivery {
  return { ...withId(record), targetTankId: record.targetTankId == null ? null : String(record.targetTankId) };
}

function toCleaning(record: Omit<OnServer<TankCleaningSchedule>, "tankName">, tankName: string): TankCleaningSchedule {
  return { ...withId(record), tankId: String(record.tankId), tankName };
}

/**
 * Everything here comes from, and is saved by, the server. A failed request rejects, so a page
 * can never mistake "could not load" for "nothing there" or report a save that did not happen.
 * The server sets the test and cleaning status, and raises the tank level after a delivery.
 */
export const waterMaintenanceService = {
  async getStorageTanks(): Promise<WaterStorageTank[]> {
    return (await apiClient.get<OnServer<WaterStorageTank>[]>(`${BASE}/tanks`)).map(withId);
  },

  async getTankerDeliveries(): Promise<WaterTankerDelivery[]> {
    return (await apiClient.get<OnServer<WaterTankerDelivery>[]>(`${BASE}/tankers`)).map(toDelivery);
  },

  async logTankerDelivery(data: NewTankerDelivery): Promise<WaterTankerDelivery> {
    const body = { ...data, targetTankId: data.targetTankId || null };
    return toDelivery(await apiClient.post<OnServer<WaterTankerDelivery>>(`${BASE}/tankers`, body));
  },

  async getPumps(): Promise<WaterPump[]> {
    return (await apiClient.get<OnServer<WaterPump>[]>(`${BASE}/pumps`)).map(withId);
  },

  async togglePumpDuty(id: string): Promise<WaterPump> {
    return withId(await apiClient.post<OnServer<WaterPump>>(`${BASE}/pumps/${encodeURIComponent(id)}/toggle-duty`, {}));
  },

  async getTreatmentLogs(): Promise<WaterTreatmentLog[]> {
    return (await apiClient.get<OnServer<WaterTreatmentLog>[]>(`${BASE}/treatment`)).map(withId);
  },

  async logTreatment(data: NewTreatmentLog): Promise<WaterTreatmentLog> {
    return withId(await apiClient.post<OnServer<WaterTreatmentLog>>(`${BASE}/treatment`, data));
  },

  async getQualityTests(): Promise<WaterQualityTest[]> {
    return (await apiClient.get<OnServer<WaterQualityTest>[]>(`${BASE}/quality-tests`)).map(withId);
  },

  async logQualityTest(data: NewQualityTest): Promise<WaterQualityTest> {
    return withId(await apiClient.post<OnServer<WaterQualityTest>>(`${BASE}/quality-tests`, data));
  },

  /** Cleaning records are kept per tank, so this asks for each tank in turn. */
  async getCleaningSchedules(tanks: Pick<WaterStorageTank, "id" | "name">[]): Promise<TankCleaningSchedule[]> {
    const perTank = await Promise.all(
      tanks.map(async (tank) => {
        const path = `${BASE}/tanks/${encodeURIComponent(tank.id)}/cleaning`;
        const records = await apiClient.get<Omit<OnServer<TankCleaningSchedule>, "tankName">[]>(path);
        return records.map((record) => toCleaning(record, tank.name));
      }),
    );
    return perTank.flat().sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
  },

  async recordCleaning(data: NewTankCleaning, tankName: string): Promise<TankCleaningSchedule> {
    const path = `${BASE}/tanks/${encodeURIComponent(data.tankId)}/cleaning`;
    return toCleaning(await apiClient.post<Omit<OnServer<TankCleaningSchedule>, "tankName">>(path, data), tankName);
  },

  async getOverviewSummary(): Promise<WaterOverviewSummary> {
    return apiClient.get<WaterOverviewSummary>(`${BASE}/overview`);
  },
};
