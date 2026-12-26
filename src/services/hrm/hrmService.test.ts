import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, getBlobMock, postMock, putMock, patchMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  getBlobMock: vi.fn(),
  putMock: vi.fn(),
  deleteMock: vi.fn(),
  postMock: vi.fn(),
  patchMock: vi.fn(),
}));

vi.mock("../common/apiClient", () => ({
  apiClient: {
    get: getMock,
    getBlob: getBlobMock,
    post: postMock,
    put: putMock,
    patch: patchMock,
    delete: deleteMock,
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

const HR = "/api/v1/hr";
const asha = { id: 44, employeeCode: "EMP-1", firstName: "Asha", lastName: "Rao" };

describe("HR calls and the server's addresses", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getMock.mockResolvedValue([]);
    postMock.mockResolvedValue({ employee: asha });
  });

  it("puts organizations/ before the organisation in the area addresses", async () => {
    await hrmService.getRoleAssignments(12);
    await hrmService.getAuditLogs(12, { page: 0, size: 20, entityType: "PAYSLIP" });
    await hrmService.getComplianceAlerts(12);
    await hrmService.getHrAnalyticsDashboard(12);
    await hrmService.getAttritionTrend(12);
    await hrmService.getHeadcountTrend(12, 6);
    await hrmService.getWorkforceMetrics(12);
    await hrmService.getReportConfigs(12);
    expect(getMock.mock.calls.map(([path]) => path)).toEqual([
      `${HR}/rbac/organizations/12/roles`,
      `${HR}/audit/organizations/12/logs?page=0&size=20&entityType=PAYSLIP`,
      `${HR}/compliance/organizations/12/alerts?all=true`,
      `${HR}/analytics/organizations/12/dashboard`,
      `${HR}/analytics/organizations/12/attrition-trend?months=12`,
      `${HR}/analytics/organizations/12/headcount-trend?months=6`,
      `${HR}/analytics/organizations/12/workforce-metrics`,
      `${HR}/reports/organizations/12/configs`,
    ]);

    await hrmService.acknowledgeAlert(12, 5);
    expect(putMock).toHaveBeenCalledWith(`${HR}/compliance/organizations/12/alerts/5/acknowledge`);
    await hrmService.revokeRole(12, 5);
    expect(deleteMock).toHaveBeenCalledWith(`${HR}/rbac/organizations/12/roles/5`);
    await hrmService.exportReport(12, "HEADCOUNT");
    expect(getBlobMock).toHaveBeenCalledWith(`${HR}/reports/organizations/12/export?reportType=HEADCOUNT`);
  });

  it("says which organisation a person's own records belong to", async () => {
    await hrmService.getGoals(12, 44);
    await hrmService.getOkrs(12, 44);
    await hrmService.getMyEnrollments(12, 44);
    await hrmService.getMyCertifications(12, 44);
    await hrmService.getCareerPath(12, 44);
    expect(getMock.mock.calls.map(([path]) => path)).toEqual([
      `${HR}/performance/employees/44/goals?orgId=12`,
      `${HR}/performance/employees/44/okrs?orgId=12`,
      `${HR}/learning/employees/44/enrollments?orgId=12`,
      `${HR}/learning/employees/44/certifications?orgId=12`,
      `${HR}/learning/employees/44/career-path?orgId=12`,
    ]);
  });

  it("sends review values where the server reads them, in the address", async () => {
    await hrmService.updateGoalProgress(12, 7, 50);
    await hrmService.updateKeyResult(12, 8, 75, "3 shops");
    expect(patchMock.mock.calls).toEqual([
      [`${HR}/performance/goals/7/progress?orgId=12&achievementPercent=50`],
      [`${HR}/performance/key-results/8/progress?orgId=12&progressPercent=75&currentValue=3+shops`],
    ]);

    await hrmService.submitSelfAppraisal(12, 44, 3, 4, "Good & steady");
    await hrmService.submitManagerReview(12, 9, 5);
    await hrmService.createFeedbackRequest(12, { subjectEmployeeId: 44, isAnonymous: false });
    expect(postMock.mock.calls).toEqual([
      [`${HR}/performance/employees/44/self-appraisal?orgId=12&cycleId=3&rating=4&comments=Good+%26+steady`],
      [`${HR}/performance/forms/9/manager-review?orgId=12&rating=5`],
      [`${HR}/performance/organizations/12/feedback-requests?subjectEmployeeId=44&isAnonymous=false`],
    ]);
  });

  it("reads the shift schedule for each date, every page of it", async () => {
    const shift = { id: 2, shiftName: "Morning", startTime: "09:00", endTime: "17:00" };
    getMock.mockImplementation(async (path: string) => ({
      content: [{ id: path.includes("page=1") ? 2 : 1, employee: asha, shift, shiftDate: path.match(/date=([\d-]+)/)![1], status: "ASSIGNED" }],
      totalPages: path.includes("2026-12-22") ? 2 : 1,
    }));

    const schedule = await hrmService.getShiftSchedule(12, ["2026-12-21", "2026-12-22"]);

    expect(getMock).toHaveBeenCalledWith(`${HR}/organizations/12/shifts/schedule?date=2026-12-21&page=0&size=200`);
    expect(schedule.map((s) => s.shiftDate)).toEqual(["2026-12-21", "2026-12-22", "2026-12-22"]);
    expect(schedule[0]).toMatchObject({ employeeId: 44, employeeName: "Asha Rao", shiftId: 2, shiftName: "Morning" });
  });

  it("names the person who holds a role, and sends who becomes the first HR admin", async () => {
    getMock.mockResolvedValue([{ id: 1, employee: asha, role: "MANAGER", isActive: true }, { id: 2, employee: { id: 45 }, role: "EMPLOYEE", isActive: true }]);
    const roles = await hrmService.getRoleAssignments(12);
    expect(roles.map((r) => [r.employeeId, r.employeeName])).toEqual([[44, "Asha Rao"], [45, undefined]]);

    await hrmService.appointFirstHrAdmin(12, 900);
    expect(postMock).toHaveBeenCalledWith(`${HR}/rbac/organizations/12/first-admin`, { manaUserId: 900 });
  });

  it("turns the analytics answers into what the charts draw", async () => {
    getMock.mockResolvedValueOnce({ totalEmployees: 5, departmentBreakdown: { Operations: 3, Finance: 2 } });
    expect((await hrmService.getHrAnalyticsDashboard(12)).departmentBreakdown)
      .toEqual([{ department: "Operations", count: 3 }, { department: "Finance", count: 2 }]);
    getMock.mockResolvedValueOnce([{ label: "DEC 2026", exits: 1 }]);
    expect(await hrmService.getAttritionTrend(12)).toEqual([{ label: "DEC 2026", value: 1 }]);
    getMock.mockResolvedValueOnce([{ label: "DEC 2026", headcount: 5 }]);
    expect(await hrmService.getHeadcountTrend(12)).toEqual([{ label: "DEC 2026", value: 5 }]);
  });

  it("links to a document under its organisation and employee", () => {
    expect(hrmService.employeeDocumentUrl(12, 44, 6)).toBe(`${HR}/organizations/12/employees/44/documents/6/download`);
  });
});
