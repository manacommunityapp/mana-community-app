import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../common/apiClient";
import { analyticsService, invalidateAnalyticsSnapshotCache, prefetchAnalyticsSnapshot } from "./analyticsService";

vi.mock("../common/apiClient", () => ({
  apiClient: { get: vi.fn() },
  getActiveContextIds: () => ({ communityId: 7, userId: 11 }),
  getStoredUser: () => ({ userId: 11, communityId: 7, roles: ["SPORTS_ADMIN"] }),
}));

vi.mock("../sports/sportsAdminService", () => ({
  sportsAdminService: { getOverview: vi.fn() },
}));
vi.mock("../sports/sportsEventService", () => ({
  sportsEventService: {
    getAllSportsEventsPaged: vi.fn(),
    getRegistrationsBatch: vi.fn(),
    getPartnerRequestSummary: vi.fn(),
  },
}));
vi.mock("../sports/tournamentService", () => ({
  tournamentService: {
    getConfigsForAnalytics: vi.fn(),
    getMatchesByConfigIdForAnalytics: vi.fn(),
    getMatchDetailForAnalytics: vi.fn(),
  },
}));
vi.mock("../sports/tournamentStageService", () => ({ tournamentStageService: { getStages: vi.fn() } }));
vi.mock("../sports/tournamentPaymentService", () => ({ tournamentPaymentService: { getPaymentsWithSource: vi.fn() } }));
vi.mock("../sports/auctionService", () => ({ auctionService: { getAllCommunityConfigs: vi.fn(), getTeamsSummary: vi.fn() } }));

function dashboardPayload() {
  return {
    tournaments: [
      { id: 1, name: "Monsoon Cup", registrationStatus: "OPEN" },
      { id: 2, name: "Winter League", registrationStatus: "OPEN" },
    ],
    events: [
      { id: 10, name: "Monsoon Singles", sportName: "Cricket", tournamentId: 1, format: ["SINGLES"], registrationStatus: "OPEN", maxParticipants: 16 },
      { id: 11, name: "Monsoon Doubles", sportName: "Cricket", tournamentId: 1, format: ["DOUBLES"], registrationStatus: "OPEN", maxParticipants: 16 },
      { id: 20, name: "Winter 5K", sportName: "Athletics", tournamentId: 2, format: ["SINGLES"], registrationStatus: "OPEN", maxParticipants: 50 },
    ],
    registrations: [
      { id: 100, eventId: 10, participantName: "Asha Rao", gender: "FEMALE", age: 29, flatNumber: "A-101", status: "CONFIRMED", registeredAt: "2026-01-02T10:00:00" },
      { id: 101, eventId: 10, participantName: "Asha Rao", gender: "FEMALE", age: 29, flatNumber: "A-101", status: "CONFIRMED", registeredAt: "2026-01-02T10:00:00" },
      // Backend always sends eventId; the event name/sport are resolved from it.
      { id: 102, eventId: 20, participantName: "Ravi Kumar", gender: "MALE", age: 35, flatNumber: "B-204", status: "PENDING", registeredAt: "2026-01-03T10:00:00" },
    ],
    payments: [],
    scheduleConfigs: [],
    matches: [],
    stages: [],
    teams: [],
    partnerRequestCounts: [],
  };
}

describe("analyticsService snapshot cache", () => {
  beforeEach(() => {
    invalidateAnalyticsSnapshotCache();
    vi.mocked(apiClient.get).mockReset();
    vi.mocked(apiClient.get).mockImplementation(async () => dashboardPayload());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("deduplicates a prefetch and the page load into one dashboard request", async () => {
    prefetchAnalyticsSnapshot();
    const data = await analyticsService.getAnalyticsData();

    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(data.kpis.totalEvents).toBe(3);
  });

  it("serves repeated filter changes from memory inside the fresh window", async () => {
    await analyticsService.getAnalyticsData();
    await analyticsService.getAnalyticsData({ sport: "Cricket" });

    expect(apiClient.get).toHaveBeenCalledTimes(1);
  });

  it("resolves each registration to its event, tournament and sport", async () => {
    const data = await analyticsService.getAnalyticsData();

    const winter = data.registrationInventory.find((row) => row.participant === "Ravi Kumar");
    expect(winter?.event).toBe("Winter 5K");
    expect(winter?.tournament).toBe("Winter League");
    expect(winter?.sport).toBe("Athletics");
  });

  it("groups leaders per sport without dropping sports", async () => {
    const data = await analyticsService.getAnalyticsData();

    expect(data.sportLeaders.Cricket[0]).toMatchObject({ name: "Asha Rao", metricValue: 2 });
    expect(data.sportLeaders.Athletics[0]).toMatchObject({ name: "Ravi Kumar", metricValue: 1 });
  });

  it("serves a stale snapshot immediately and revalidates in the background", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    await analyticsService.getAnalyticsData();
    expect(apiClient.get).toHaveBeenCalledTimes(1);

    vi.setSystemTime(new Date("2026-01-01T00:06:00Z"));
    const data = await analyticsService.getAnalyticsData();

    expect(data.kpis.totalEvents).toBe(3);
    await vi.waitFor(() => expect(apiClient.get).toHaveBeenCalledTimes(2));
  });

  it("forces a network refresh when forceRefresh is set", async () => {
    await analyticsService.getAnalyticsData();
    await analyticsService.getAnalyticsData({ forceRefresh: true });

    expect(apiClient.get).toHaveBeenCalledTimes(2);
  });
});
