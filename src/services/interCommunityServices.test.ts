import { describe, it, expect, vi, beforeEach } from "vitest";
import { portabilityService } from "./portabilityService";
import { cpnService } from "./cpnService";
import { apiClient } from "./common/apiClient";

vi.mock("./common/apiClient", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

describe("Inter-community network client services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requests refreshed reputation score and federation lifecycle endpoints", async () => {
    (apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ score: 88 });
    const score = await portabilityService.getMyScore(true);
    expect(score.score).toBe(88);
    expect(apiClient.get).toHaveBeenCalledWith("/identity/reputation/my?refresh=true");

    (apiClient.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ id: 7, status: "PENDING" });
    await portabilityService.initiateFederation(2, "FULL");
    expect(apiClient.post).toHaveBeenCalledWith("/identity/federation", {
      targetCommunityId: 2,
      linkType: "FULL",
    });

    (apiClient.put as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ id: 7, status: "ACTIVE" });
    await portabilityService.approveFederation(7);
    expect(apiClient.put).toHaveBeenCalledWith("/identity/federation/7/approve", {});
  });

  it("calls federated vendor ratings and cross-community sports tournament endpoints", async () => {
    (apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ aggregatedAverageRating: 4.7 });
    await portabilityService.getFederatedVendorRatings(101, 1, 20);
    expect(apiClient.get).toHaveBeenCalledWith("/vendor/ratings/federated/101?page=1&size=20");

    (apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce([]);
    await portabilityService.getFederatedTournaments();
    expect(apiClient.get).toHaveBeenCalledWith("/tournaments/federated");

    (apiClient.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ status: "INVITED" });
    await portabilityService.inviteTournamentPartner(50, 2);
    expect(apiClient.post).toHaveBeenCalledWith("/tournaments/50/federation/invite", {
      partnerCommunityId: 2,
    });

    (apiClient.put as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ status: "ACCEPTED" });
    await portabilityService.respondTournamentInvite(50, true);
    expect(apiClient.put).toHaveBeenCalledWith("/tournaments/50/federation/respond", { accept: true });
  });

  it("calls persisted CPN alumni directory, referrals, mentorship, and AI coach APIs", async () => {
    (apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce([]);
    await cpnService.getDirectory({ alumniOnly: true, domain: "Engineering" });
    expect(apiClient.get).toHaveBeenCalledWith("/cpn/directory?domain=Engineering&alumniOnly=true");

    (apiClient.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ id: 9, referralCount: 1 });
    await cpnService.referJob(9);
    expect(apiClient.post).toHaveBeenCalledWith("/cpn/jobs/9/referral", {});

    (apiClient.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ id: 12, status: "REQUESTED" });
    await cpnService.bookMentor(301, { topic: "System Design" });
    expect(apiClient.post).toHaveBeenCalledWith("/cpn/mentors/301/book", { topic: "System Design" });

    (apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ summary: "ok" });
    await cpnService.getAiCoachInsights();
    expect(apiClient.get).toHaveBeenCalledWith("/cpn/ai-coach");
  });
});
