import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../common/apiClient";
import { generatorMaintenanceService } from "./generatorMaintenanceService";

vi.mock("../common/apiClient", () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }));

const get = vi.mocked(apiClient.get);
const post = vi.mocked(apiClient.post);

const generator = { id: 7, name: "Main generator" };
const run = {
  id: 31,
  generator,
  startTime: "2026-05-20T10:00:00",
  endTime: "2026-05-20T12:00:00",
  durationHours: 2,
  startFuelLiters: 600,
  endFuelLiters: 560,
  dieselConsumedLiters: 40,
  unitsGeneratedKwh: 140,
  fuelEfficiencyKwhPerL: 3.5,
  reason: "GRID_OUTAGE",
};
const newRun = {
  generatorId: "7",
  startTime: "2026-05-20T10:00",
  endTime: "2026-05-20T12:00",
  startFuelLiters: 600,
  endFuelLiters: 560,
  unitsGeneratedKwh: 140,
  reason: "GRID_OUTAGE" as const,
};
const newRefill = { generatorId: "7", refillDate: "2026-05-21", quantityLiters: 100, pricePerLiter: 90 };
const newService = {
  generatorId: "7",
  serviceType: "B_CHECK_250H" as const,
  serviceDate: "2026-05-22",
  runHoursAtService: 250,
  cost: 0,
  partsReplaced: ["Oil filter", "Fuel filter"],
  status: "COMPLETED" as const,
};

describe("generatorMaintenanceService", () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it("returns an empty list when the server holds no generators", async () => {
    get.mockResolvedValue([]);
    await expect(generatorMaintenanceService.getGenerators()).resolves.toEqual([]);
  });

  it("keeps readings that nobody has recorded as null", async () => {
    get.mockResolvedValue([{ ...generator, batteryVoltage: null, coolantTempCelsius: null, oilPressureBar: null }]);
    const [first] = await generatorMaintenanceService.getGenerators();
    expect(first).toMatchObject({ id: "7", batteryVoltage: null, coolantTempCelsius: null, oilPressureBar: null });
  });

  it("reads the runs of one generator and flattens the server's record", async () => {
    get.mockResolvedValue([run]);
    const [log] = await generatorMaintenanceService.getRunLogs("7");
    expect(get).toHaveBeenCalledWith("/v1/generator-maintenance/runs?generatorId=7");
    expect(log).toMatchObject({ id: "31", generatorId: "7", fuelEfficiencyKwhPerLiter: 3.5 });
    expect(log).not.toHaveProperty("generator");
  });

  it("returns the run as the server worked it out", async () => {
    post.mockResolvedValue(run);
    const saved = await generatorMaintenanceService.logRun(newRun);
    expect(post).toHaveBeenCalledWith("/v1/generator-maintenance/runs", newRun);
    expect(saved).toMatchObject({ durationHours: 2, dieselConsumedLiters: 40 });
  });

  it("sends replaced parts as text and reads them back as a list", async () => {
    post.mockResolvedValue({ ...newService, id: 5, generator, partsReplaced: "Oil filter, Fuel filter" });
    const saved = await generatorMaintenanceService.recordService(newService);
    expect(post.mock.calls[0][1]).toMatchObject({ partsReplaced: "Oil filter, Fuel filter" });
    expect(saved.partsReplaced).toEqual(["Oil filter", "Fuel filter"]);

    get.mockResolvedValue([{ id: 6, generator, partsReplaced: null }]);
    expect((await generatorMaintenanceService.getServiceRecords())[0].partsReplaced).toEqual([]);
  });

  it("marks a service overdue from the server's severity", async () => {
    get.mockResolvedValue([
      { generatorId: 7, alertSeverity: "OVERDUE" },
      { generatorId: 8, alertSeverity: "UPCOMING" },
    ]);
    const alerts = await generatorMaintenanceService.checkServiceAlerts();
    expect(alerts.map((alert) => [alert.generatorId, alert.isOverdue])).toEqual([["7", true], ["8", false]]);
  });

  it.each([
    ["generators", () => generatorMaintenanceService.getGenerators()],
    ["runs", () => generatorMaintenanceService.getRunLogs("7")],
    ["services", () => generatorMaintenanceService.getServiceRecords("7")],
    ["refills", () => generatorMaintenanceService.getFuelRefills("7")],
    ["contracts", () => generatorMaintenanceService.getAmcContracts("7")],
    ["alerts", () => generatorMaintenanceService.checkServiceAlerts("7")],
  ])("reports it when %s cannot be loaded", async (_name, load) => {
    get.mockRejectedValue(new Error("offline"));
    await expect(load()).rejects.toThrow("offline");
  });

  it.each([
    ["run", () => generatorMaintenanceService.logRun(newRun)],
    ["refill", () => generatorMaintenanceService.logFuelRefill(newRefill)],
    ["service", () => generatorMaintenanceService.recordService(newService)],
  ])("reports it when a %s cannot be saved", async (_name, save) => {
    post.mockRejectedValue(new Error("refused"));
    await expect(save()).rejects.toThrow("refused");
  });
});
