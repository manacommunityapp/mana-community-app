import { apiClient } from "../common/apiClient";

export type ClaimStatus = "PENDING" | "VERIFIED" | "REJECTED";

export interface OfflinePaymentClaim {
  id: number;
  invoiceId: number;
  residentName: string | null;
  flatNumber: string | null;
  mode: string;
  amount: number;
  referenceNo: string | null;
  paidOn: string;
  proofUrl: string | null;
  note: string | null;
  status: ClaimStatus;
  decidedBy: string | null;
  decisionNote: string | null;
  createdAt: string;
}

export interface OfflinePaymentInput {
  invoiceId: number;
  mode: string;
  amount: number;
  referenceNo?: string;
  paidOn: string;
  proofUrl?: string;
  note?: string;
}

export interface BillingSettings {
  societyName: string | null;
  address: string | null;
  gstin: string | null;
  footerText: string | null;
  upiId: string | null;
  showUpiQr: boolean;
  autoUseAdvance: boolean;
  lateFeeType: "NONE" | "FIXED" | "PERCENT";
  lateFeeValue: number;
  lateFeeGraceDays: number;
  lateFeeCap: number | null;
  lateFeeDueDays: number;
}

export interface LateFee {
  id: number;
  sourceInvoiceId: number;
  feeInvoiceId: number;
  residentId: number;
  amount: number;
  assessedOn: string;
  status: "ASSESSED" | "WAIVED";
  waivedBy: string | null;
  waiveReason: string | null;
}

export interface FixedDepositInput {
  bankName: string;
  accountRef?: string;
  principal: number;
  interestRate: number;
  startDate: string;
  maturityDate: string;
  compounding: string;
  purpose?: string;
  autoRenew?: boolean;
}

export interface FixedDepositView {
  deposit: {
    id: number;
    bankName: string;
    accountRef: string | null;
    principal: number;
    interestRate: number;
    startDate: string;
    maturityDate: string;
    compounding: string;
    purpose: string | null;
    status: "ACTIVE" | "MATURED" | "CLOSED";
    closedOn: string | null;
    closedAmount: number | null;
  };
  accruedInterest: number;
  maturityValue: number;
  daysToMaturity: number;
}

export interface FixedDepositSummary {
  principal: number;
  accruedInterest: number;
  maturityValue: number;
  active: number;
  deposits: FixedDepositView[];
}

export interface PettyCashInput {
  kind: "RECEIPT" | "PAYMENT";
  amount: number;
  entryDate?: string;
  category?: string;
  description: string;
  paidTo?: string;
}

export interface PettyCashBook {
  from: string;
  to: string;
  opening: number;
  receipts: number;
  payments: number;
  closing: number;
  balanceNow: number;
  rows: {
    entry: {
      id: number;
      entryDate: string;
      kind: "RECEIPT" | "PAYMENT";
      amount: number;
      category: string | null;
      description: string;
      voucherNo: string | null;
      paidTo: string | null;
      status: "ACTIVE" | "VOID";
      voidReason: string | null;
    };
    balance: number;
  }[];
}

const OFFLINE = "/finance/offline-payments";
const SETTINGS = "/finance/billing-settings";
const BOOKS = "/finance/books";
const AUTOMATION = "/finance/automation";

export interface BillingPlanInput {
  name: string;
  ratePerSqft?: number;
  flatRate?: number;
  sinkingFund?: number;
  waterCharges?: number;
  parkingCharges?: number;
  applyGst?: boolean;
  dueDays?: number;
  billingDay?: number;
  includeVacant?: boolean;
  tower?: string;
  occupancy?: string;
  reference?: string;
}

export interface BillingPlan extends Required<Pick<BillingPlanInput, "name">> {
  id: number;
  ratePerSqft: number;
  flatRate: number;
  sinkingFund: number;
  waterCharges: number;
  parkingCharges: number;
  applyGst: boolean;
  dueDays: number;
  billingDay: number;
  includeVacant: boolean;
  tower: string | null;
  occupancy: string | null;
  reference: string | null;
  active: boolean;
  lastRunPeriod: string | null;
  lastRunAt: string | null;
  lastRunNote: string | null;
}

export interface SocietyDeposit {
  id: number;
  flatNumber: string;
  payerName: string | null;
  kind: string;
  amount: number;
  receivedOn: string;
  payMode: string | null;
  reference: string | null;
  status: "HELD" | "REFUNDED";
  deductions: number;
  deductionReason: string | null;
  refundedAmount: number | null;
  refundedOn: string | null;
}

export interface DepositRegister {
  held: number;
  refunded: number;
  withheld: number;
  heldCount: number;
  deposits: SocietyDeposit[];
}

export interface DepositInput {
  flatNumber: string;
  payerName?: string;
  kind?: string;
  amount: number;
  receivedOn?: string;
  payMode?: string;
  reference?: string;
  notes?: string;
}

export interface RefundInput {
  deductions?: number;
  deductionReason?: string;
  refundedOn?: string;
  refundMode?: string;
}

export interface PositionRow {
  flat: string;
  dues: number;
  advance: number;
  depositsHeld: number;
  net: number;
}

export interface Position {
  totalDues: number;
  totalAdvance: number;
  totalDeposits: number;
  rows: PositionRow[];
}

export const officeService = {
  claims: (status?: ClaimStatus) => apiClient.get<OfflinePaymentClaim[]>(status ? `${OFFLINE}?status=${status}` : OFFLINE),
  submitClaim: (input: OfflinePaymentInput) => apiClient.post<OfflinePaymentClaim>(OFFLINE, input),
  decideClaim: (id: number, approved: boolean, note?: string) =>
    apiClient.put<OfflinePaymentClaim>(`${OFFLINE}/${id}/decision`, { approved, note }),

  settings: () => apiClient.get<BillingSettings>(SETTINGS),
  saveSettings: (settings: BillingSettings) => apiClient.put<BillingSettings>(SETTINGS, settings),
  lateFees: (from: string, to: string) => apiClient.get<LateFee[]>(`${SETTINGS}/late-fees?from=${from}&to=${to}`),
  assessLateFees: () => apiClient.post<{ raised: number }>(`${SETTINGS}/late-fees/assess`, {}),
  waiveLateFee: (id: number, reason: string) => apiClient.put<LateFee>(`${SETTINGS}/late-fees/${id}/waive`, { reason }),
  applyAdvances: () => apiClient.post<{ residents: number; invoices: number; applied: number }>(`${SETTINGS}/apply-advances`, {}),

  fixedDeposits: () => apiClient.get<FixedDepositSummary>(`${BOOKS}/fixed-deposits`),
  addFixedDeposit: (input: FixedDepositInput) => apiClient.post(`${BOOKS}/fixed-deposits`, input),
  closeFixedDeposit: (id: number, closedOn: string, received: number) =>
    apiClient.put(`${BOOKS}/fixed-deposits/${id}/close`, { closedOn, received }),

  billingPlans: () => apiClient.get<BillingPlan[]>(`${AUTOMATION}/plans`),
  addBillingPlan: (input: BillingPlanInput) => apiClient.post<BillingPlan>(`${AUTOMATION}/plans`, input),
  setBillingPlanActive: (id: number, active: boolean) => apiClient.put<BillingPlan>(`${AUTOMATION}/plans/${id}/active`, { active }),
  runBillingPlan: (id: number) => apiClient.post<BillingPlan>(`${AUTOMATION}/plans/${id}/run`, {}),
  societyDeposits: (status?: "HELD" | "REFUNDED") =>
    apiClient.get<DepositRegister>(`${AUTOMATION}/deposits${status ? `?status=${status}` : ""}`),
  recordDeposit: (input: DepositInput) => apiClient.post<SocietyDeposit>(`${AUTOMATION}/deposits`, input),
  refundDeposit: (id: number, input: RefundInput) => apiClient.put<SocietyDeposit>(`${AUTOMATION}/deposits/${id}/refund`, input),
  position: () => apiClient.get<Position>(`${AUTOMATION}/position`),

  pettyCash: (from: string, to: string) => apiClient.get<PettyCashBook>(`${BOOKS}/petty-cash?from=${from}&to=${to}`),
  addPettyCash: (input: PettyCashInput) => apiClient.post(`${BOOKS}/petty-cash`, input),
  voidPettyCash: (id: number, reason: string) => apiClient.put(`${BOOKS}/petty-cash/${id}/void`, { reason }),
};
