import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, postMock, patchMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  patchMock: vi.fn(),
}));

vi.mock("../common/apiClient", () => ({
  apiClient: {
    get: getMock,
    post: postMock,
    patch: patchMock,
  },
}));

import { hrmService } from "./hrmService";

describe("hrmService route contract synchronization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getMock.mockResolvedValue([]);
    postMock.mockResolvedValue({});
    patchMock.mockResolvedValue({});
  });

  it("targets /leaves/organizations/{orgId}/leave-types for leave type CRUD", async () => {
    await hrmService.getLeaveTypes(12);
    expect(getMock).toHaveBeenCalledWith("/api/v1/hr/leaves/organizations/12/leave-types");

    const payload = { leaveTypeName: "Casual Leave", defaultBalance: 12 };
    await hrmService.createLeaveType(12, payload);
    expect(postMock).toHaveBeenCalledWith("/api/v1/hr/leaves/organizations/12/leave-types", payload);
  });

  it("targets /organizations/{orgId}/employees/me for employee self-service profile", async () => {
    await hrmService.getMyProfile(12);
    expect(getMock).toHaveBeenCalledWith("/api/v1/hr/organizations/12/employees/me");

    await hrmService.updateMyProfile(12, { phone: "9876543210" });
    expect(patchMock).toHaveBeenCalledWith("/api/v1/hr/organizations/12/employees/me", { phone: "9876543210" });
  });

  it("targets organization-scoped onboarding, offboarding, and holiday routes", async () => {
    await hrmService.getOnboardingTasks(12, 44);
    expect(getMock).toHaveBeenCalledWith("/api/v1/hr/organizations/12/onboarding/employees/44/tasks");

    await hrmService.completeOnboardingTask(12, 77);
    expect(postMock).toHaveBeenCalledWith("/api/v1/hr/organizations/12/onboarding/tasks/77/complete");

    await hrmService.getPendingOnboarding(12);
    expect(getMock).toHaveBeenCalledWith("/api/v1/hr/organizations/12/onboarding/pending");

    await hrmService.getOffboardingTasks(12, 44);
    expect(getMock).toHaveBeenCalledWith("/api/v1/hr/organizations/12/offboarding/employees/44/tasks");

    await hrmService.completeOffboardingTask(12, 88);
    expect(postMock).toHaveBeenCalledWith("/api/v1/hr/organizations/12/offboarding/tasks/88/complete");

    await hrmService.getHolidays(12, 2026);
    expect(getMock).toHaveBeenCalledWith("/api/v1/hr/organizations/12/holidays?year=2026");

    await hrmService.createHoliday(12, { holidayName: "Republic Day", holidayDate: "2026-01-26" });
    expect(postMock).toHaveBeenCalledWith("/api/v1/hr/organizations/12/holidays", {
      holidayName: "Republic Day",
      holidayDate: "2026-01-26",
    });
  });
});
