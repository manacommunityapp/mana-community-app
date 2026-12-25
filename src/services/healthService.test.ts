import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./common/apiClient";
import { dayLabel, healthService, homecareFee, indianDate, timeLabel } from "./healthService";

vi.mock("./common/apiClient", () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));

const reply = (routes: Record<string, unknown>) =>
  vi.mocked(apiClient.get).mockImplementation((url: string) =>
    url in routes ? Promise.resolve(routes[url] as never) : Promise.reject(new Error(`unexpected ${url}`)));

describe("healthService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("fails when the server fails instead of filling in samples", async () => {
    vi.mocked(apiClient.get).mockRejectedValue(new Error("down"));
    await expect(healthService.getDoctors()).rejects.toThrow("down");
    await expect(healthService.getRecords()).rejects.toThrow("down");
    await expect(healthService.getAllowance()).rejects.toThrow("down");
  });

  it("asks for a slot with the server's field names", async () => {
    await healthService.requestAppointment({
      doctorId: 4, patientId: null, slot: { date: "2027-01-05", startTime: "10:30", endTime: "11:00" }, mode: "VIDEO", note: "  ",
    });
    expect(apiClient.post).toHaveBeenCalledWith("/api/health/appointments", {
      doctorId: 4, patientId: null, slotDate: "2027-01-05", slotStartTime: "10:30", mode: "VIDEO", symptomsSummary: null,
    });
  });

  it("collects each family member's records, newest first", async () => {
    reply({
      "/api/health/patients/family": [{ patientUuid: "a", fullName: "Asha" }, { patientUuid: "b", fullName: "Ravi" }],
      "/api/health/records/a": [{ id: 1, title: "Old", recordDate: "2025-01-01" }],
      "/api/health/records/b": [{ id: 2, title: "New", recordDate: "2026-01-01" }],
    });
    expect((await healthService.getRecords()).map((r) => [r.title, r.patientName])).toEqual([["New", "Ravi"], ["Old", "Asha"]]);
  });

  it("sends no patient for a camp when the resident goes themselves", async () => {
    await healthService.registerForCamp(7, null);
    expect(apiClient.post).toHaveBeenCalledWith("/api/health/camps/7/register", {});
  });

  it("reads a missing allowance as none", async () => {
    vi.mocked(apiClient.get).mockResolvedValue(null as never);
    expect(await healthService.getAllowance()).toEqual({ communityAllowance: 0, usedAllowance: 0, remainingAllowance: 0 });
  });

  it("shows the home care charge the server bills", () => {
    const provider = { id: "1", name: "Care", role: "Nurse", dailyRate: 1500, hourlyRate: 400, available: true };
    expect(homecareFee(provider, "Per Visit")).toBe(400);
    expect(homecareFee(provider, "12 Hours")).toBe(1500);
  });

  it("names days and times, and leaves older free-text dates alone", () => {
    expect(dayLabel(indianDate(0))).toBe("Today");
    expect(dayLabel("2024-02-29")).toBe("Thu 29 Feb");
    expect(dayLabel("In 3 Days")).toBe("In 3 Days");
    expect(timeLabel("00:05:00")).toBe("12:05 AM");
    expect(timeLabel("12:30")).toBe("12:30 PM");
  });
});
