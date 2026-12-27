import { describe, expect, it } from "vitest";
import type { GeneratorAmcContract, GeneratorAsset, GeneratorFuelRefill, GeneratorRunLog } from "../../../services/maintenance/generatorMaintenanceService";
import type { WaterQualityTest, WaterStorageTank, WaterTankerDelivery } from "../../../services/maintenance/waterMaintenanceService";
import {
  auditRan,
  averageFuelPrice,
  backupHours,
  currentAmc,
  dateField,
  fuelAuditInput,
  monthsAfter,
  percentOf,
  phoneLink,
  reading,
  waterAuditInput,
} from "./maintenanceFigures";

const generator = {
  id: "7",
  name: "Main generator",
  fuelTankCapacityLiters: 800,
  currentFuelLiters: 500,
  totalRunHours: 120,
  lastServiceHours: 100,
} as GeneratorAsset;

const run = (startTime: string, over: Partial<GeneratorRunLog> = {}) =>
  ({ startTime, durationHours: 2, startFuelLiters: 540, dieselConsumedLiters: 40, ...over }) as GeneratorRunLog;
const refill = (refillDate: string, over: Partial<GeneratorFuelRefill> = {}) =>
  ({ refillDate, quantityLiters: 100, totalCost: 9000, ...over }) as GeneratorFuelRefill;

describe("maintenance figures", () => {
  it("says a reading was not recorded, but shows a real zero", () => {
    expect(reading(null, " bar")).toBe("Not recorded");
    expect(reading(undefined, " bar")).toBe("Not recorded");
    expect(reading(0, " bar")).toBe("0 bar");
  });

  it("keeps percentages between 0 and 100, also for an empty capacity", () => {
    expect([percentOf(50, 200), percentOf(300, 200), percentOf(5, 0)]).toEqual([25, 100, 0]);
  });

  it("does not run past the end of a short month", () => {
    expect(dateField(monthsAfter(new Date(2026, 7, 31), 6))).toBe("2027-02-28");
    expect(dateField(monthsAfter(new Date(2026, 5, 15), 6))).toBe("2026-12-15");
  });

  it("works out backup time and fuel price only from recorded entries", () => {
    expect(backupHours(500, [])).toBeNull();
    expect(backupHours(500, [run("2026-05-01T10:00:00")])).toBe(25);
    expect(averageFuelPrice([])).toBeNull();
    expect(averageFuelPrice([refill("2026-05-01"), refill("2026-05-02", { totalCost: 9500 })])).toBe(92.5);
  });

  it("picks the running contract and its phone number", () => {
    const contract = (endDate: string, status: string) => ({ endDate, status }) as GeneratorAmcContract;
    expect(currentAmc([contract("2027-01-01", "ACTIVE"), contract("2028-01-01", "EXPIRED")])?.endDate).toBe("2027-01-01");
    expect(currentAmc([contract("2028-01-01", "EXPIRED")])).toBeUndefined();
    expect(phoneLink("Desk: +91 98450 00000 / 24x7")).toBe("tel:+919845000000");
    expect(phoneLink("Ask the office")).toBeNull();
    expect(phoneLink(null)).toBeNull();
  });

  it("asks for a fuel check only once a run is logged, with recorded figures", () => {
    expect(fuelAuditInput(generator, [], [])).toBeNull();
    const runs = [run("2026-05-02T10:00:00"), run("2026-05-09T10:00:00", { startFuelLiters: 530, durationHours: 1.5 })];
    expect(fuelAuditInput(generator, runs, [refill("2026-05-05")])).toEqual({
      generatorId: "7",
      generatorName: "Main generator",
      fuelCapacityLiters: 800,
      currentFuelLevelLiters: 500,
      totalRunHours: 120,
      lastServiceHours: 100,
      previousFuelLevelLiters: 530,
      runHoursSinceLastRefill: 1.5,
    });
  });

  it("leaves out the level before the run once fuel was added after it", () => {
    const input = fuelAuditInput(generator, [run("2026-05-02T10:00:00")], [refill("2026-05-05")]);
    expect(input).not.toHaveProperty("previousFuelLevelLiters");
    expect(input?.runHoursSinceLastRefill).toBe(0);
  });

  it("asks for a water check only with a tank and a test, with recorded figures", () => {
    const tank = (tankType: string, capacityLiters: number, currentLevelLiters: number) =>
      ({ tankType, capacityLiters, currentLevelLiters }) as WaterStorageTank;
    const test = (testDate: string, tdsPpm: number) => ({ testDate, tdsPpm, ph: 7 }) as WaterQualityTest;
    const delivery = (deliveryDate: string) => ({ deliveryDate, capacityLiters: 12000 }) as WaterTankerDelivery;
    const today = new Date(2026, 4, 20, 9);

    expect(waterAuditInput([], [], [test("2026-05-01T08:00:00", 200)], today)).toBeNull();
    expect(waterAuditInput([tank("UG_RAW", 100, 50)], [], [], today)).toBeNull();
    expect(
      waterAuditInput(
        [tank("UG_RAW", 1000, 400), tank("OHT_TOWER_A", 300, 200)],
        [delivery("2026-05-20T07:00:00"), delivery("2026-05-19T07:00:00")],
        [test("2026-05-01T08:00:00", 200), test("2026-05-10T08:00:00", 310)],
        today,
      ),
    ).toEqual({
      sumpCapacityLiters: 1000,
      currentSumpLevelLiters: 400,
      overheadTankLevelLiters: 200,
      tankerReceiptsTodayLiters: 12000,
      testedTds: 310,
      testedPh: 7,
    });
  });

  it("does not accept the sample figures a failed check sends back", () => {
    expect([auditRan({ status: "success" }), auditRan({ status: "fallback" }), auditRan({ status: "error" })]).toEqual([true, false, false]);
  });
});
