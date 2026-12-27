import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../common/apiClient";
import { approvalNote, expenseApprovalService, isUnapproved, roleLabel } from "./expenseApprovalService";

vi.mock("../common/apiClient", () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));

describe("expense approval", () => {
  beforeEach(() => vi.clearAllMocks());

  it("says whose turn it is", () => {
    expect(approvalNote({ step: 1, totalSteps: 2, waitingForRole: "COMMUNITY_ADMIN", mayDecide: false })).toBe("Step 1 of 2: waiting for Community Admin");
    expect(approvalNote({ step: 1, totalSteps: 1, waitingForRole: "TREASURER", mayDecide: true })).toBe("waiting for Treasurer");
  });

  it("shows why an expense was refused", () => {
    expect(approvalNote({ step: 1, totalSteps: 2, mayDecide: false, rejectionReason: "No bill" })).toBe("No bill");
  });

  it("has nothing to say about an expense that needs no approval", () => {
    expect(approvalNote(null)).toBe("");
    expect(approvalNote(undefined)).toBe("");
  });

  it("keeps unapproved expenses out of the totals and the bills to pay", () => {
    expect(["Pending approval", "Rejected", "Paid", "Unpaid", undefined].map(isUnapproved)).toEqual([true, true, false, false, false]);
  });

  it("copes with role names that have spaces", () => {
    expect(roleLabel("Building  manager")).toBe("Building Manager");
  });

  it("calls the addresses the server has", async () => {
    await expenseApprovalService.getSteps();
    await expenseApprovalService.saveSteps(["TREASURER"], 1000);
    await expenseApprovalService.approve(7);
    await expenseApprovalService.reject(7, "No bill");
    expect(apiClient.get).toHaveBeenCalledWith("/expenses/approval-steps");
    expect(apiClient.put).toHaveBeenCalledWith("/expenses/approval-steps", { steps: ["TREASURER"], autoApproveBelow: 1000 });
    expect(apiClient.post).toHaveBeenCalledWith("/finance/business-expenses/7/approve");
    expect(apiClient.post).toHaveBeenCalledWith("/finance/business-expenses/7/reject", { reason: "No bill" });
  });
});
