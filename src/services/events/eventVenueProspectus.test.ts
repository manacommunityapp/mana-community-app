import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../common/apiClient";
import { eventVenueService } from "./eventVenueService";
import { EMPTY_PROSPECTUS, eventProspectusService } from "./eventProspectusService";

describe("eventVenueService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns persisted zones and facilities", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValue({
      id: 3,
      venueName: "Main Grounds",
      zonesJson: JSON.stringify([{ id: "A", name: "Zone A", capacity: 100, occupied: 40, type: "gate", color: "#6366f1" }]),
      facilitiesJson: JSON.stringify([{ name: "Parking", status: "ok", note: "Available" }]),
    } as any);

    const cfg = await eventVenueService.getVenueConfig();
    expect(cfg.id).toBe(3);
    expect(cfg.venueName).toBe("Main Grounds");
    expect(cfg.zones).toHaveLength(1);
    expect(cfg.facilities[0].name).toBe("Parking");
  });

  it("does not fabricate zone/facility data on failure", async () => {
    vi.spyOn(apiClient, "get").mockRejectedValue(new Error("server error"));
    await expect(eventVenueService.getVenueConfig()).rejects.toThrow("server error");
  });

  it("propagates save errors", async () => {
    vi.spyOn(apiClient, "post").mockRejectedValue(new Error("forbidden"));
    await expect(
      eventVenueService.saveVenueConfig({ venueName: "X", zones: [], facilities: [] }),
    ).rejects.toThrow("forbidden");
  });
});

describe("eventProspectusService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("resolves a 404 to an empty prospectus", async () => {
    vi.spyOn(apiClient, "get").mockRejectedValue({ status: 404, message: "Not found" });
    await expect(eventProspectusService.getProspectus()).resolves.toEqual(EMPTY_PROSPECTUS);
  });

  it("propagates non-404 load errors", async () => {
    vi.spyOn(apiClient, "get").mockRejectedValue({ status: 500, message: "Server error" });
    await expect(eventProspectusService.getProspectus(5)).rejects.toMatchObject({ status: 500 });
  });

  it("normalises missing arrays in a partially populated record", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValue({
      bankName: "SBI",
      upiId: "x@upi",
      helplines: null,
      contacts: "bad",
      packages: undefined,
      donations: null,
    } as any);
    const result = await eventProspectusService.getProspectus();
    expect(result.bankName).toBe("SBI");
    expect(result.helplines).toEqual([]);
    expect(result.contacts).toEqual([]);
    expect(result.packages).toEqual([]);
    expect(result.donations).toEqual([]);
  });

  it("propagates save errors instead of swallowing them", async () => {
    vi.spyOn(apiClient, "post").mockRejectedValue(new Error("bad request"));
    await expect(eventProspectusService.saveProspectus(EMPTY_PROSPECTUS)).rejects.toThrow("bad request");
  });
});
