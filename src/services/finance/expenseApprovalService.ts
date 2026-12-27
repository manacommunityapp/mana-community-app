import { apiClient } from "../common/apiClient";
import type { FinanceDocument } from "./ledgerFinanceService";

/** How far an expense has got through the society's approval steps, for the person looking at it. */
export interface ApprovalProgress {
  step: number;
  totalSteps: number;
  waitingForRole?: string | null;
  mayDecide: boolean;
  rejectionReason?: string | null;
}

export interface ApproverRole {
  role: string;
  people: number;
}

export interface ExpenseApprovalSteps {
  steps: string[];
  autoApproveBelow?: number | null;
  roles: ApproverRole[];
  mayChange: boolean;
}

export const PENDING_APPROVAL = "Pending approval";
export const REJECTED = "Rejected";

/** Whether an expense has not been approved, so it is not in the books and cannot be paid. */
export const isUnapproved = (status?: string) => status === PENDING_APPROVAL || status === REJECTED;

/** COMMUNITY_ADMIN reads "Community Admin". */
export const roleLabel = (role: string) =>
  role.toLowerCase().split(/[_\s]+/).filter(Boolean).map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");

/** One line on where an expense stands; empty when there is nothing to say. */
export function approvalNote(approval?: ApprovalProgress | null): string {
  if (approval?.rejectionReason) return approval.rejectionReason;
  if (!approval?.waitingForRole) return "";
  const step = approval.totalSteps > 1 ? `Step ${approval.step} of ${approval.totalSteps}: ` : "";
  return `${step}waiting for ${roleLabel(approval.waitingForRole)}`;
}

export const expenseApprovalService = {
  getSteps: () => apiClient.get<ExpenseApprovalSteps>("/expenses/approval-steps"),
  saveSteps: (steps: string[], autoApproveBelow: number | null) =>
    apiClient.put<ExpenseApprovalSteps>("/expenses/approval-steps", { steps, autoApproveBelow }),
  approve: (id: number) => apiClient.post<FinanceDocument>(`/finance/business-expenses/${id}/approve`),
  reject: (id: number, reason: string) =>
    apiClient.post<FinanceDocument>(`/finance/business-expenses/${id}/reject`, { reason }),
};
