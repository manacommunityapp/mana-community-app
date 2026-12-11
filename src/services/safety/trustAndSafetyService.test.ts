import { describe, it, expect, vi, beforeEach } from "vitest";
import { apiClient } from "../common/apiClient";
import { trustAndSafetyService } from "./trustAndSafetyService";

vi.mock("../common/apiClient", () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }));

describe("trustAndSafetyService", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("passes on the server's answer", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ allowed: false, reason: "No consent", auditReference: "a-1" });

    await expect(trustAndSafetyService.verifyLocationAccess(101, "EMERGENCY_SOS")).resolves.toMatchObject({ allowed: false });
  });

  it("never invents an answer when the server cannot be reached", async () => {
    vi.mocked(apiClient.get).mockRejectedValue(new Error("offline"));
    vi.mocked(apiClient.post).mockRejectedValue(new Error("offline"));

    await expect(trustAndSafetyService.getOverview()).rejects.toThrow("offline");
    await expect(trustAndSafetyService.verifyMembership(103, "VERIFIED", "checked")).rejects.toThrow("offline");
    await expect(trustAndSafetyService.setLocationConsent("GEOFENCE_GATE", true)).rejects.toThrow("offline");
    await expect(trustAndSafetyService.verifyLocationAccess(101, "EMERGENCY_SOS")).rejects.toThrow("offline");
  });
});
