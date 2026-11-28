import axios from 'axios';

const API_BASE = '/api/erp-audit';

export interface InvoiceTestCase {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; flatNumber: string; moveInDate: string;
  billingPeriodStart: string; billingPeriodEnd: string;
  totalDaysInMonth: number; occupiedDays: number;
  fullMonthAmount: number; proRataAmount: number; gstRate: number; gstAmount: number;
  gstExempt: boolean; gstExemptionReason: string;
  lateFeeRate: number; lateFeeAmount: number; compoundInterest: boolean; overdueDays: number;
  totalExpected: number; totalActual: number; variance: number;
  manualWaiverApplied: boolean; waiverApprovedBy: string; waiverReason: string;
  testResult: string; failureReason: string;
}

export interface PaymentWebhookTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; transactionId: string; gatewayName: string; amount: number;
  webhookStatus: string; paymentInitiatedAt: string; webhookReceivedAt: string;
  webhookDelaySeconds: number; duplicateCallbackCount: number; idempotencyHandled: boolean;
  walletAutoAdjusted: boolean; walletBalanceBefore: number; walletBalanceAfter: number;
  bounceType: string; bounceReason: string; autoReversalTriggered: boolean;
  testResult: string; failureReason: string;
}

export interface MakerCheckerTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; expenseDescription: string; expenseAmount: number;
  makerRole: string; makerName: string; checkerRole: string; checkerName: string;
  finalApproverRole: string; finalApproverName: string; approvalChain: string;
  makerApproved: boolean; checkerApproved: boolean; finalApproved: boolean;
  autoEscalated: boolean; escalationHours: number;
  tallyLedgerName: string; tallyVoucherType: string;
  debitTotal: number; creditTotal: number; balanceDifference: number;
  doubleEntryValid: boolean; exportFormat: string;
  testResult: string; failureReason: string;
}

export interface AuditDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  invoiceTests: InvoiceTestCase[];
  webhookTests: PaymentWebhookTest[];
  makerCheckerTests: MakerCheckerTest[];
}

export const erpAuditService = {
  getDashboard: () => axios.get<AuditDashboard>(`${API_BASE}/dashboard`).then(r => r.data),
  seedDemo: () => axios.post(`${API_BASE}/seed-demo`).then(r => r.data),
};
