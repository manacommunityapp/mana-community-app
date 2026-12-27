import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../common/apiClient";
import { waterMaintenanceService } from "./waterMaintenanceService";

vi.mock("../common/apiClient", () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }));

const get = vi.mocked(apiClient.get);
const post = vi.mocked(apiClient.post);

const newDelivery = { vendorName: "Vendor", vehicleNumber: "V-1", capacityLiters: 12000, cost: 1300 };
const newTreatment = { plantType: "WTP" as const, operationType: "MGF_BACKWASH" as const, quantityUsedKg: 0 };
const newTest = { sourceLocation: "WTP_OUTLET" as const, ph: 8.7, tdsPpm: 650, hardnessPpm: 350 };
const newCleaning = {
  tankId: "3",
  lastCleanedDate: "2026-06-01",
  nextDueDate: "2026-12-01",
  cleaningType: "MANUAL_SCRUB" as const,
  cost: 0,
};

describe("waterMaintenanceService", () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it("returns empty lists when the server holds nothing", async () => {
    get.mockResolvedValue([]);
    await expect(waterMaintenanceService.getStorageTanks()).resolves.toEqual([]);
    await expect(waterMaintenanceService.getPumps()).resolves.toEqual([]);
    await expect(waterMaintenanceService.getQualityTests()).resolves.toEqual([]);
  });

  it("keeps a motor rating that nobody has recorded as null", async () => {
    get.mockResolvedValue([{ id: 4, name: "Pump", motorHealthRating: null }]);
    expect((await waterMaintenanceService.getPumps())[0]).toMatchObject({ id: "4", motorHealthRating: null });
  });

  it("links a delivery to its tank, or to none", async () => {
    post.mockResolvedValue({ ...newDelivery, id: 9, targetTankId: 3 });
    expect((await waterMaintenanceService.logTankerDelivery({ ...newDelivery, targetTankId: "3" })).targetTankId).toBe("3");
    expect(post.mock.calls[0]).toEqual(["/v1/water-maintenance/tankers", { ...newDelivery, targetTankId: "3" }]);

    post.mockResolvedValue({ ...newDelivery, id: 10, targetTankId: null });
    expect((await waterMaintenanceService.logTankerDelivery({ ...newDelivery, targetTankId: "" })).targetTankId).toBeNull();
    expect(post.mock.calls[1][1]).toMatchObject({ targetTankId: null });
  });

  it("returns the pump as the server switched it", async () => {
    post.mockResolvedValue({ id: 4, status: "RUNNING", isDutyPump: true });
    await expect(waterMaintenanceService.togglePumpDuty("4")).resolves.toEqual({ id: "4", status: "RUNNING", isDutyPump: true });
    expect(post.mock.calls[0][0]).toBe("/v1/water-maintenance/pumps/4/toggle-duty");
  });

  it("uses the server's verdict on a water test", async () => {
    post.mockResolvedValue({ ...newTest, id: 2, status: "MARGINAL" });
    expect((await waterMaintenanceService.logQualityTest(newTest)).status).toBe("MARGINAL");
    expect(post.mock.calls[0][1]).not.toHaveProperty("status");
  });

  it("collects the cleaning records of every tank, soonest due first", async () => {
    get.mockImplementation(async (path: string) =>
      path.includes("/tanks/3/")
        ? [{ ...newCleaning, id: 1, tankId: 3, nextDueDate: "2027-01-01" }]
        : [{ ...newCleaning, id: 2, tankId: 5, nextDueDate: "2026-11-01" }],
    );
    const records = await waterMaintenanceService.getCleaningSchedules([
      { id: "3", name: "Raw sump" },
      { id: "5", name: "Tower A" },
    ]);
    expect(records.map((record) => [record.id, record.tankId, record.tankName])).toEqual([
      ["2", "5", "Tower A"],
      ["1", "3", "Raw sump"],
    ]);
  });

  it.each([
    ["tanks", () => waterMaintenanceService.getStorageTanks()],
    ["deliveries", () => waterMaintenanceService.getTankerDeliveries()],
    ["pumps", () => waterMaintenanceService.getPumps()],
    ["treatment logs", () => waterMaintenanceService.getTreatmentLogs()],
    ["water tests", () => waterMaintenanceService.getQualityTests()],
    ["cleaning records", () => waterMaintenanceService.getCleaningSchedules([{ id: "3", name: "Raw sump" }])],
    ["the overview", () => waterMaintenanceService.getOverviewSummary()],
  ])("reports it when %s cannot be loaded", async (_name, load) => {
    get.mockRejectedValue(new Error("offline"));
    await expect(load()).rejects.toThrow("offline");
  });

  it.each([
    ["delivery", () => waterMaintenanceService.logTankerDelivery(newDelivery)],
    ["pump switch", () => waterMaintenanceService.togglePumpDuty("4")],
    ["treatment log", () => waterMaintenanceService.logTreatment(newTreatment)],
    ["water test", () => waterMaintenanceService.logQualityTest(newTest)],
    ["tank cleaning", () => waterMaintenanceService.recordCleaning(newCleaning, "Raw sump")],
  ])("reports it when a %s cannot be saved", async (_name, save) => {
    post.mockRejectedValue(new Error("refused"));
    await expect(save()).rejects.toThrow("refused");
  });
});
