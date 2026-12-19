import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, postMock, putMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  putMock: vi.fn(),
  deleteMock: vi.fn(),
}));

vi.mock("../common/apiClient", () => ({
  apiClient: {
    get: getMock,
    post: postMock,
    put: putMock,
    delete: deleteMock,
  },
}));

import { privacyService } from "./privacyService";

describe("privacyService DPDP contract normalization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("normalizes backend consent catalog rows into GRANTED/REVOKED records", async () => {
    getMock.mockResolvedValue([
      { id: "ESSENTIAL", granted: true, updatedAt: "2026-12-01T10:00:00Z" },
      { id: "ANALYTICS", granted: false, updatedAt: "2026-12-02T11:00:00Z" },
    ]);

    const rows = await privacyService.getConsents();
    expect(getMock).toHaveBeenCalledWith("/privacy/consents");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ purpose: "ESSENTIAL", status: "GRANTED", grantedAt: "2026-12-01T10:00:00Z" });
    expect(rows[1]).toMatchObject({ purpose: "ANALYTICS", status: "REVOKED", revokedAt: "2026-12-02T11:00:00Z" });
  });

  it("posts grantConsent with collectionPoint and normalizes response", async () => {
    postMock.mockResolvedValue({ status: "SUCCESS", purpose: "ANALYTICS", granted: true });

    const res = await privacyService.grantConsent({
      purpose: "ANALYTICS",
      noticeVersion: "2026-10-27-v1",
      collectionPoint: "BANNER",
    });

    expect(postMock).toHaveBeenCalledWith("/privacy/consents", {
      purpose: "ANALYTICS",
      granted: true,
      collectionPoint: "BANNER",
    });
    expect(res).toMatchObject({ purpose: "ANALYTICS", status: "GRANTED" });
  });

  it("shows who opened the user's health records, a page at a time", async () => {
    const row = { recordType: "PRESCRIPTION_FOLLOWUP", accessedAt: "2026-12-19T10:00:00Z" };
    getMock.mockResolvedValue([
      { ...row, id: 3, accessorName: "Asha", byPatient: false },
      { ...row, id: 2, accessorName: "Me", byPatient: true },
      { ...row, id: 1, accessorName: "Ravi", byPatient: false },
    ]);
    const first = await privacyService.getHealthAccessLog(0, 2);
    expect(getMock).toHaveBeenCalledWith("/privacy/health-access-log");
    expect(first.totalElements).toBe(3);
    expect(first.items.map((e) => e.accessedBy)).toEqual(["Asha", "You"]);
    expect(first.items[0].dataCategory).toBe("prescription followup");
    expect((await privacyService.getHealthAccessLog(1, 2)).items.map((e) => e.accessedBy)).toEqual(["Ravi"]);
  });

  it("submits and lists DPDP data-rights requests and processes admin queue", async () => {
    postMock.mockResolvedValueOnce({
      id: 42,
      rightType: "ERASURE",
      status: "PENDING",
      dueBy: "2027-01-07T00:00:00",
    });
    const created = await privacyService.submitRightsRequest("ERASURE", "Delete my data");
    expect(postMock).toHaveBeenCalledWith("/privacy/data-rights", {
      rightType: "ERASURE",
      description: "Delete my data",
      correctionDetails: undefined,
    });
    expect(created).toMatchObject({ id: 42, type: "ERASURE", status: "PENDING" });

    getMock.mockResolvedValueOnce([
      { id: 42, rightType: "ERASURE", status: "PENDING", description: "Delete my data", userEmail: "res@example.com" },
    ]);
    const queue = await privacyService.getAdminDataRightsRequests();
    expect(getMock).toHaveBeenCalledWith("/privacy/admin/data-rights");
    expect(queue[0]).toMatchObject({ id: 42, userEmail: "res@example.com" });

    postMock.mockResolvedValueOnce({ id: 42, rightType: "ERASURE", status: "COMPLETED", adminNotes: "Done" });
    const processed = await privacyService.processAdminDataRightsRequest(42, "COMPLETED", "Done");
    expect(postMock).toHaveBeenCalledWith("/privacy/admin/data-rights/42/process", {
      status: "COMPLETED",
      notes: "Done",
    });
    expect(processed).toMatchObject({ id: 42, status: "COMPLETED", adminNotes: "Done" });
  });

  it("returns null when grievance-contact is unconfigured or 503", async () => {
    getMock.mockRejectedValueOnce(new Error("Service unavailable"));
    expect(await privacyService.getGrievanceContact()).toBeNull();

    getMock.mockResolvedValueOnce({
      grievanceOfficer: "Grievance Officer",
      organisation: "Mana Community",
      email: "privacy@manacommunity.in",
      address: "Hyderabad",
    });
    expect(await privacyService.getGrievanceContact()).toMatchObject({ email: "privacy@manacommunity.in" });
  });
});
