import { describe, it, expect, vi, beforeEach } from "vitest";
import { apiClient } from "../common/apiClient";
import { emergencyService, toIncident, NATIONAL_EMERGENCY } from "./emergencyService";
import type { SosIncidentResponse } from "./sosService";

vi.mock("../common/apiClient", () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }));

const incident = (over: Partial<SosIncidentResponse> = {}): SosIncidentResponse => ({
  id: 7,
  communityId: 1,
  residentId: 2,
  residentName: "Asha",
  residentPhone: "+919000000001",
  flatNumber: "502",
  buildingBlock: "A",
  emergencyType: "GENERAL_PANIC",
  severity: "CRITICAL",
  status: "TRIGGERED",
  latitude: null,
  longitude: null,
  locationDetails: null,
  notes: "[category:FLOOD] Water in the basement",
  lockdownInitiated: false,
  slaTargetSeconds: 120,
  triggeredAt: "2026-12-05T10:00:00",
  acknowledgedAt: null,
  arrivedAt: null,
  resolvedAt: null,
  resolutionNotes: null,
  etaMinutes: null,
  responderName: null,
  ...over,
});

describe("emergencyService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("raises the SOS on the server", async () => {
    vi.mocked(apiClient.post).mockResolvedValue(incident());

    const created = await emergencyService.triggerSOS({
      category: "FLOOD",
      tower: "A",
      flatNumber: "502",
      description: "Water in the basement",
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      "/emergency/sos/trigger",
      expect.objectContaining({ emergencyType: "GENERAL_PANIC", buildingBlock: "A", flatNumber: "502" }),
    );
    expect(created.id).toBe("7");
  });

  it("reports a failed SOS instead of keeping it in the browser", async () => {
    vi.mocked(apiClient.post).mockRejectedValue(new Error("offline"));

    await expect(
      emergencyService.triggerSOS({ category: "FIRE", tower: "A", flatNumber: "1", description: "" }),
    ).rejects.toThrow("offline");
  });

  it("keeps the category the server has no type for and hides the tag", () => {
    const view = toIncident(incident());

    expect(view.category).toBe("FLOOD");
    expect(view.description).toBe("Water in the basement");
    expect(view.location).toBe("Tower A, Flat 502");
  });

  it("shows a dispatched incident with an arrival estimate as responding", () => {
    expect(toIncident(incident({ status: "DISPATCHED" })).status).toBe("ASSIGNED");
    expect(toIncident(incident({ status: "DISPATCHED", etaMinutes: 4 })).status).toBe("RESPONDING");
  });

  it("shows a resident their own incidents when the society list is refused", async () => {
    vi.mocked(apiClient.get).mockImplementation(async (url: string) => {
      if (url === "/emergency/sos/my") return [incident()] as never;
      throw new Error("403");
    });

    await expect(emergencyService.getIncidents()).resolves.toHaveLength(1);
  });

  it("reports an unreachable server rather than an empty list", async () => {
    vi.mocked(apiClient.get).mockRejectedValue(new Error("offline"));

    await expect(emergencyService.getIncidents()).rejects.toThrow("offline");
  });

  it("always offers the national emergency number", async () => {
    vi.mocked(apiClient.get).mockRejectedValue(new Error("offline"));

    await expect(emergencyService.getContacts()).resolves.toEqual([NATIONAL_EMERGENCY]);
  });
});
