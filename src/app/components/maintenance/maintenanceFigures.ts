import type {
  GeneratorAmcContract,
  GeneratorAsset,
  GeneratorFuelRefill,
  GeneratorRunLog,
} from "../../../services/maintenance/generatorMaintenanceService";
import type {
  WaterQualityTest,
  WaterStorageTank,
  WaterTankerDelivery,
} from "../../../services/maintenance/waterMaintenanceService";
import type { GeneratorFuelAnomalyRequest, WaterLeakSentinelRequest } from "../../../services/automation/automationService";

export const NOT_RECORDED = "Not recorded";

export function problemMessage(error: unknown): string {
  return (error instanceof Error && error.message) || "Check your connection and try again.";
}

/** A sensor or test reading with its unit, or plain words when nobody has recorded one. */
export function reading(value: number | null | undefined, unit: string): string {
  return value == null ? NOT_RECORDED : `${value}${unit}`;
}

/** Turns a stored code such as SCHEDULED_TEST_RUN into words. */
export function words(code: string): string {
  return code.replace(/_/g, " ");
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** The calendar date where the person is, in the form a date field takes. */
export function dateField(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Same day some months later, or the last day of that month when it is shorter. */
export function monthsAfter(date: Date, months: number): Date {
  const lastDay = new Date(date.getFullYear(), date.getMonth() + months + 1, 0).getDate();
  return new Date(date.getFullYear(), date.getMonth() + months, Math.min(date.getDate(), lastDay));
}

export function percentOf(part: number, whole: number): number {
  return whole > 0 ? Math.min(100, Math.max(0, Math.round((part / whole) * 100))) : 0;
}

function newest<T>(records: T[], when: (record: T) => string): T | undefined {
  return records.reduce<T | undefined>((latest, record) => (!latest || when(record) > when(latest) ? record : latest), undefined);
}

function total(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}

/** Hours the fuel in the tank would last at the average burn of the logged runs. Null without enough runs. */
export function backupHours(currentFuelLiters: number, runs: GeneratorRunLog[]): number | null {
  const burned = total(runs.map((run) => run.dieselConsumedLiters));
  const hours = total(runs.map((run) => run.durationHours));
  return burned > 0 && hours > 0 ? Math.round(currentFuelLiters / (burned / hours)) : null;
}

export function averageFuelPrice(refills: GeneratorFuelRefill[]): number | null {
  const liters = total(refills.map((refill) => refill.quantityLiters));
  return liters > 0 ? total(refills.map((refill) => refill.totalCost)) / liters : null;
}

/** The contract to call on: the one that runs longest, unless every contract has ended. */
export function currentAmc(contracts: GeneratorAmcContract[]): GeneratorAmcContract | undefined {
  return newest(contracts.filter((contract) => contract.status !== "EXPIRED"), (contract) => contract.endDate);
}

/** A phone link for the first number in a helpline note, or null when it holds none. */
export function phoneLink(helpline: string | null | undefined): string | null {
  const number = helpline?.match(/\+?\d[\d\s-]{5,}\d/)?.[0];
  return number ? `tel:${number.replace(/[\s-]/g, "")}` : null;
}

/**
 * What the fuel check may look at: recorded figures only. Null until a run is logged, because
 * the check compares fuel before and after a run.
 */
export function fuelAuditInput(
  generator: GeneratorAsset,
  runs: GeneratorRunLog[],
  refills: GeneratorFuelRefill[],
): GeneratorFuelAnomalyRequest | null {
  const lastRun = newest(runs, (run) => run.startTime);
  if (!lastRun) return null;
  const lastRefill = newest(refills, (refill) => refill.refillDate);
  const input: GeneratorFuelAnomalyRequest = {
    generatorId: generator.id,
    generatorName: generator.name,
    fuelCapacityLiters: generator.fuelTankCapacityLiters,
    currentFuelLevelLiters: generator.currentFuelLiters,
    totalRunHours: generator.totalRunHours,
    lastServiceHours: generator.lastServiceHours,
  };
  // After a later refill, the level before the run says nothing about fuel lost since.
  if (!lastRefill || lastRefill.refillDate < lastRun.startTime.slice(0, 10)) {
    input.previousFuelLevelLiters = lastRun.startFuelLiters;
  }
  if (lastRefill) {
    const since = runs.filter((run) => run.startTime.slice(0, 10) >= lastRefill.refillDate);
    input.runHoursSinceLastRefill = Number(total(since.map((run) => run.durationHours)).toFixed(2));
  }
  return input;
}

export function latestQualityTest(tests: WaterQualityTest[]): WaterQualityTest | undefined {
  return newest(tests, (test) => test.testDate);
}

/** What the water check may look at: recorded figures only. Null without a tank and a water test. */
export function waterAuditInput(
  tanks: WaterStorageTank[],
  tankers: WaterTankerDelivery[],
  tests: WaterQualityTest[],
  today: Date,
): WaterLeakSentinelRequest | null {
  const test = latestQualityTest(tests);
  if (tanks.length === 0 || !test) return null;
  const overhead = tanks.filter((tank) => tank.tankType.startsWith("OHT_"));
  const sumps = tanks.filter((tank) => !tank.tankType.startsWith("OHT_"));
  const deliveredToday = tankers.filter((tanker) => dateField(new Date(tanker.deliveryDate)) === dateField(today));
  const input: WaterLeakSentinelRequest = {
    tankerReceiptsTodayLiters: total(deliveredToday.map((tanker) => tanker.capacityLiters)),
    testedTds: test.tdsPpm,
    testedPh: test.ph,
  };
  if (sumps.length > 0) {
    input.sumpCapacityLiters = total(sumps.map((tank) => tank.capacityLiters));
    input.currentSumpLevelLiters = total(sumps.map((tank) => tank.currentLevelLiters));
  }
  if (overhead.length > 0) input.overheadTankLevelLiters = total(overhead.map((tank) => tank.currentLevelLiters));
  return input;
}

/** The workflow sends fixed sample figures, marked "fallback", when its check did not run. */
export function auditRan(result: { status?: string }): boolean {
  return result.status !== "fallback" && result.status !== "error";
}
