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

  pettyCash: (from: string, to: string) => apiClient.get<PettyCashBook>(`${BOOKS}/petty-cash?from=${from}&to=${to}`),
  addPettyCash: (input: PettyCashInput) => apiClient.post(`${BOOKS}/petty-cash`, input),
  voidPettyCash: (id: number, reason: string) => apiClient.put(`${BOOKS}/petty-cash/${id}/void`, { reason }),
};
