import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../common/apiClient";
import { fetchAnalyticsSummary, fetchRegistrationPage } from "./sportsAnalyticsPaging";

vi.mock("../common/apiClient", () => ({
  apiClient: {
    get: vi.fn(),
  },
}));

const pageResponse = {
  content: [
    {
      id: 1,
      eventId: 11,
      userId: 2,
      familyMemberId: null,
      participantName: "Asha Rao",
      gender: "FEMALE",
      age: 29,
      categoryName: "Open",
      flatNumber: "A-101",
      relation: "Self",
      role: "PLAYER",
      status: "CONFIRMED",
      registeredAt: "2026-01-01T10:00",
      verifiedAt: null,
      lookingForPartner: false,
      partnerConfirmationStatus: null,
    },
  ],
  meta: { page: 1, size: 25, totalElements: 1, totalPages: 1, hasNext: false, hasPrevious: false },
};

describe("sportsAnalyticsPaging", () => {
  beforeEach(() => {
    vi.mocked(apiClient.get).mockReset();
  });

  it("requests the first active page of registrations by default", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(pageResponse);

    const result = await fetchRegistrationPage();

    expect(result.meta.totalElements).toBe(1);
    expect(apiClient.get).toHaveBeenCalledWith("/api/sports/analytics/registrations", {
      bypassCache: true,
      params: {
        page: 1,
        size: 25,
        eventId: undefined,
        tournamentId: undefined,
        sport: undefined,
        status: undefined,
        q: undefined,
        sortBy: undefined,
        sortDirection: undefined,
        year: undefined,
        timeRange: undefined,
        communityId: undefined,
      },
    });
  });

  it("forwards filters, search, sort and page size to the server", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(pageResponse);

    await fetchRegistrationPage({
      page: 3,
      size: 50,
      eventId: 11,
      tournamentId: 4,
      sport: "Badminton",
      status: ["CONFIRMED", "PENDING"],
      search: "  asha  ",
      sortBy: "name",
      sortDirection: "asc",
      year: 2026,
      timeRange: "THIS_YEAR",
      communityId: 7,
    });

    expect(apiClient.get).toHaveBeenCalledWith("/api/sports/analytics/registrations", {
      bypassCache: true,
      params: {
        page: 3,
        size: 50,
        eventId: 11,
        tournamentId: 4,
        sport: "Badminton",
        status: "CONFIRMED,PENDING",
        q: "asha",
        sortBy: "name",
        sortDirection: "asc",
        year: 2026,
        timeRange: "THIS_YEAR",
        communityId: 7,
      },
    });
  });

  it("drops ALL sentinels and clamps the page window", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(pageResponse);

    await fetchRegistrationPage({ page: -2, size: 5000, sport: "ALL", status: "ALL", search: "   " });

    expect(apiClient.get).toHaveBeenCalledWith("/api/sports/analytics/registrations", {
      bypassCache: true,
      params: {
        page: 1,
        size: 200,
        eventId: undefined,
        tournamentId: undefined,
        sport: undefined,
        status: undefined,
        q: undefined,
        sortBy: undefined,
        sortDirection: undefined,
        year: undefined,
        timeRange: undefined,
        communityId: undefined,
      },
    });
  });

  it("requests the aggregate summary with the active filters", async () => {
    const summary = {
      registrationAggregates: {
        totalRegistrations: 12,
        confirmedRegistrations: 10,
        pendingRegistrations: 2,
        uniqueParticipants: 9,
        statusCounts: [],
        genders: [],
        ageGroups: [],
        flats: [],
        sports: [],
        tournaments: [],
        events: [],
        monthlyTrend: [],
      },
      totalEvents: 4,
      totalTournaments: 2,
      generatedAt: "2026-12-16T00:00:00Z",
    };
    vi.mocked(apiClient.get).mockResolvedValueOnce(summary);

    const result = await fetchAnalyticsSummary({
      sport: "Badminton",
      tournamentId: 4,
      year: "2026",
      timeRange: "THIS_YEAR",
      communityId: 7,
    });

    expect(result.registrationAggregates.uniqueParticipants).toBe(9);
    expect(apiClient.get).toHaveBeenCalledWith("/api/sports/analytics/summary", {
      params: {
        sport: "Badminton",
        tournamentId: 4,
        year: 2026,
        timeRange: "THIS_YEAR",
        communityId: 7,
      },
    });
  });

  it("omits ALL sentinels from the summary request", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      registrationAggregates: {
        totalRegistrations: 0,
        confirmedRegistrations: 0,
        pendingRegistrations: 0,
        uniqueParticipants: 0,
        statusCounts: [],
        genders: [],
        ageGroups: [],
        flats: [],
        sports: [],
        tournaments: [],
        events: [],
        monthlyTrend: [],
      },
      totalEvents: 0,
      totalTournaments: 0,
      generatedAt: "2026-12-16T00:00:00Z",
    });

    await fetchAnalyticsSummary({ sport: "ALL", year: "ALL", timeRange: "ALL" });

    expect(apiClient.get).toHaveBeenCalledWith("/api/sports/analytics/summary", {
      params: {
        sport: undefined,
        tournamentId: undefined,
        year: undefined,
        timeRange: undefined,
        communityId: undefined,
      },
    });
  });
});
