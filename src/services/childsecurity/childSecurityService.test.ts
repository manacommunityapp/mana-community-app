import { describe, it, expect, vi } from "vitest";
import { apiClient } from "../common/apiClient";
import { childSecurityService, toExitDashboard, type ChildExitRequest } from "./childSecurityService";

vi.mock("../common/apiClient", () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }));

const request = (over: Partial<ChildExitRequest>) => ({ id: 1, status: "PENDING", totalEscalationAttempts: 1, requestedAt: "2026-12-05T09:00:00", ...over }) as ChildExitRequest;

describe("childSecurityService", () => {
  it("builds the dashboard figures from what the server sends", () => {
    const view = toExitDashboard(
      {
        totalChildren: 2, exitLockedChildren: 1, pendingRequests: 1, avgResponseTimeSeconds: 30, children: [], escalationLogs: [],
        exitRequests: [
          request({ id: 1 }),
          request({ id: 2, status: "APPROVED", approvedAt: "2026-12-05T10:00:00", totalEscalationAttempts: 3, requestedAt: "2026-12-05T09:30:00" }),
          request({ id: 3, status: "APPROVED", approvedAt: "2026-12-01T10:00:00", requestedAt: "2026-12-01T09:00:00" }),
        ],
      },
      new Date(2026, 11, 5, 12),
    );

    expect(view.exitLockEnabled).toBe(1);
    expect(view.approvedToday).toBe(1);
    expect(view.escalationRate).toBe(33);
    expect(view.recentExitRequests.map((r) => r.id)).toEqual([2, 1, 3]);
  });

  it("sends a guardian's answer through the shared client", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({});

    await childSecurityService.guardianRespond(5, 9, false);

    expect(apiClient.post).toHaveBeenCalledWith("/child-security/exit/5/respond?guardianId=9&approved=false", {});
  });
});
