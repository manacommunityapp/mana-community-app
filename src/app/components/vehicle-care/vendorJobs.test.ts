import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, postMock, patchMock } = vi.hoisted(() => ({ getMock: vi.fn(), postMock: vi.fn(), patchMock: vi.fn() }));
vi.mock("../../../services/common/apiClient", () => ({
  apiClient: { get: getMock, post: postMock, patch: patchMock, delete: vi.fn() },
}));

import { vehicleCareService } from "../../../services/vehicleCareService";
import { NEXT_STEP, canGiveBack, canMarkNoShow, completedValue, formatSlot, rupees } from "./vendorJobs";

describe("vehicle care vendor routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getMock.mockResolvedValue([]);
    postMock.mockResolvedValue({});
    patchMock.mockResolvedValue({});
  });

  it("lists open, active and history jobs", async () => {
    await vehicleCareService.getVendorJobs("open");
    expect(getMock).toHaveBeenCalledWith("/vehicle-care/vendor/jobs?filter=open");
    await vehicleCareService.getVendorJobs();
    expect(getMock).toHaveBeenCalledWith("/vehicle-care/vendor/jobs?filter=active");
    await vehicleCareService.getVendorJobs("history");
    expect(getMock).toHaveBeenCalledWith("/vehicle-care/vendor/jobs?filter=history");
  });

  it("accepts a job with the claim endpoint, not a status change", async () => {
    await vehicleCareService.acceptJob(42);
    expect(postMock).toHaveBeenCalledWith("/vehicle-care/vendor/jobs/42/accept", {});
    expect(patchMock).not.toHaveBeenCalled();
  });

  it("moves jobs forward and gives them back with a status change", async () => {
    await vehicleCareService.updateJobStatus(42, "EN_ROUTE");
    expect(patchMock).toHaveBeenCalledWith("/vehicle-care/vendor/jobs/42/status?status=EN_ROUTE");
  });
});

describe("vendor job flow", () => {
  it("only offers forward steps the server allows", () => {
    expect(NEXT_STEP.CONFIRMED).toBeUndefined();
    expect(NEXT_STEP.ASSIGNED.status).toBe("EN_ROUTE");
    expect(NEXT_STEP.EN_ROUTE.status).toBe("ARRIVED");
    expect(NEXT_STEP.ARRIVED.status).toBe("IN_PROGRESS");
    expect(NEXT_STEP.IN_PROGRESS.status).toBe("COMPLETED");
    expect(NEXT_STEP.COMPLETED).toBeUndefined();
  });

  it("allows give-back before arrival and no-show only after arrival", () => {
    expect(["ASSIGNED", "EN_ROUTE"].every(canGiveBack)).toBe(true);
    expect(["CONFIRMED", "ARRIVED", "IN_PROGRESS", "COMPLETED"].some(canGiveBack)).toBe(false);
    expect(canMarkNoShow("ARRIVED")).toBe(true);
    expect(["ASSIGNED", "EN_ROUTE", "IN_PROGRESS"].some(canMarkNoShow)).toBe(false);
  });

  it("formats the slot from the booking's date and times", () => {
    const s = formatSlot({ scheduledDate: "2026-12-23", scheduledStart: "09:00:00", scheduledEnd: "09:45:00" });
    expect(s).toContain("09:00–09:45");
    expect(s).toContain("23");
    expect(formatSlot({ scheduledDate: "", scheduledStart: "", scheduledEnd: "" })).toBe("Time not set");
  });

  it("totals only completed jobs", () => {
    expect(completedValue([
      { status: "COMPLETED", totalAmount: 599 },
      { status: "NO_SHOW", totalAmount: 249 },
      { status: "COMPLETED", totalAmount: 249 },
    ])).toBe(848);
    expect(rupees(1234.6)).toBe("₹1,235");
  });
});
