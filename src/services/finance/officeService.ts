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
  /** Account billed for registered flats that have no owner on record. */
  vacantFlatsPayerEmail?: string | null;
  societyName: string | null;
  address: string | null;
  gstin: string | null;
  gstRegistered: boolean | null;
  annualTurnover: number | null;
  gstTurnoverThreshold: number | null;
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
const LEDGER = "/finance/ledger";

export interface CashBankAccount {
  code: string;
  name: string;
  bank: boolean;
}

export interface BulkRow {
  date: string;
  debitCode: string;
  creditCode: string;
  amount: number;
  narration?: string;
}

export interface BulkRowResult {
  row: number;
  error: string | null;
  entryNumber: string | null;
}

export interface BulkResult {
  committed: boolean;
  rows: number;
  failed: number;
  results: BulkRowResult[];
}

export interface CashCount {
  id: number;
  countedAt: string;
  counted: number;
  bookBalance: number;
  difference: number;
  note: string | null;
  countedBy: string | null;
}

export interface CashCountOverview {
  bookBalance: number;
  counts: CashCount[];
}

export interface OpenBill {
  id: number;
  invoiceNumber: string | null;
  flat: string;
  resident: string | null;
  dueDate: string | null;
  daysLate: number;
  total: number;
  paid: number;
  owed: number;
  status: string;
}

export interface OpenBills {
  totalOwed: number;
  count: number;
  bills: OpenBill[];
}

export interface DuesByHead {
  byHead: Record<string, number>;
  total: number;
  flats: { flat: string; heads: Record<string, number>; total: number }[];
}
const CHEQUES = "/finance/cheques";
const CREDIT_NOTES = "/finance/credit-notes";

export interface CreditNote {
  id: number;
  code: string | null;
  status: string;
  customerName: string | null;
  docDate: string | null;
  notes: string | null;
  tax: number | null;
  grandTotal: number | null;
}

export interface StatementLine {
  date: string;
  kind: "BILL" | "PAYMENT" | "DEPOSIT";
  description: string;
  charged: number;
  paid: number;
  balance: number;
}

export interface FlatStatement {
  flat: string;
  lines: StatementLine[];
  billed: number;
  received: number;
  owed: number;
  advance: number;
  depositsHeld: number;
}

export type ChequeStatus = "IN_HAND" | "DEPOSITED" | "CLEARED" | "BOUNCED";

export interface Cheque {
  id: number;
  flatNo: string | null;
  amount: number;
  chequeNumber: string | null;
  bankName: string | null;
  chequeDate: string | null;
  depositedDate: string | null;
  clearedDate: string | null;
  status: ChequeStatus;
  invoiceId: number | null;
  remarks: string | null;
}

export interface ChequeInput {
  flatNo: string;
  amount: number;
  chequeNumber: string;
  bankName?: string;
  chequeDate?: string;
  invoiceId?: number;
  remarks?: string;
}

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

export interface AgingRow {
  flat: string;
  resident: string | null;
  notDue: number;
  days1to30: number;
  days31to60: number;
  days61to90: number;
  over90: number;
  total: number;
  oldestDue: string | null;
  openInvoices: number;
}

export interface Aging {
  asOn: string;
  notDue: number;
  days1to30: number;
  days31to60: number;
  days61to90: number;
  over90: number;
  total: number;
  rows: AgingRow[];
}

export interface Position {
  totalDues: number;
  totalAdvance: number;
  totalDeposits: number;
  rows: PositionRow[];
}

export type CodStatus = "COLLECTED_BY_RIDER" | "REMITTED_TO_HUB" | "VERIFIED_SHORT" | "DEPOSITED_TO_BANK";

export interface CodCollectionRecord {
  id: number;
  communityId: number;
  orderDomain: string;
  orderId: number;
  orderReference: string | null;
  riderUserId: number | null;
  riderName: string | null;
  deliveryBatchId: number | null;
  expectedAmount: number;
  collectedAmount: number;
  remittedAmount: number;
  varianceAmount: number;
  status: CodStatus;
  collectedAt: string;
  remittedAt: string | null;
  verifiedBy: string | null;
  remittanceBatchRef: string | null;
  bankDepositRef: string | null;
  depositedAt: string | null;
  notes: string | null;
}

export interface CodSummary {
  pendingWithRiders: number;
  pendingWithRidersCount: number;
  readyForBankDeposit: number;
  readyForBankDepositCount: number;
  totalShortageVariance: number;
  depositedToBankTotal: number;
  records: CodCollectionRecord[];
}

export interface CodRemitResult {
  batchRef: string;
  expectedTotal: number;
  remittedTotal: number;
  varianceAmount: number;
  recordCount: number;
}

export interface CodDepositResult {
  bankDepositRef: string;
  depositedTotal: number;
  recordCount: number;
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
  openBills: (month?: string) => apiClient.get<OpenBills>(`${AUTOMATION}/open-bills${month ? `?month=${month}` : ""}`),
  duesByHead: () => apiClient.get<DuesByHead>(`${AUTOMATION}/dues-by-head`),
  collectionsByHead: (from: string, to: string) =>
    apiClient.get<DuesByHead>(`${AUTOMATION}/collections-by-head?from=${from}&to=${to}`),
  cashCounts: () => apiClient.get<CashCountOverview>(`${LEDGER}/cash-count`),
  recordCashCount: (counted: number, note?: string) => apiClient.post<CashCount>(`${LEDGER}/cash-count`, { counted, note }),
  cashAndBank: () => apiClient.get<CashBankAccount[]>(`${LEDGER}/cash-and-bank`),
  contra: (input: { fromCode: string; toCode: string; amount: number; date?: string; narration?: string }) =>
    apiClient.post<{ entryId: number; entryNumber: string }>(`${LEDGER}/contra`, input),
  bulkEntries: (rows: BulkRow[], commit: boolean) => apiClient.post<BulkResult>(`${LEDGER}/bulk`, { rows, commit }),
  creditNotes: (status?: string) => apiClient.get<CreditNote[]>(`${CREDIT_NOTES}${status ? `?status=${encodeURIComponent(status)}` : ""}`),
  flatStatement: (flat: string, from?: string, to?: string) =>
    apiClient.get<FlatStatement>(`${AUTOMATION}/statement?flat=${encodeURIComponent(flat.trim())}${from ? `&from=${from}` : ""}${to ? `&to=${to}` : ""}`),
  cheques: (status?: ChequeStatus) => apiClient.get<Cheque[]>(`${CHEQUES}${status ? `?status=${status}` : ""}`),
  recordCheque: (input: ChequeInput) => apiClient.post<Cheque>(CHEQUES, input),
  depositCheque: (id: number) => apiClient.put<Cheque>(`${CHEQUES}/${id}/deposit`, {}),
  clearCheque: (id: number) => apiClient.put<Cheque>(`${CHEQUES}/${id}/clear`, {}),
  bounceCheque: (id: number, remarks?: string) => apiClient.put<Cheque>(`${CHEQUES}/${id}/bounce`, { remarks }),
  aging: (onlyOverdue = true, asOn?: string) =>
    apiClient.get<Aging>(`${AUTOMATION}/aging?onlyOverdue=${onlyOverdue}${asOn ? `&asOn=${asOn}` : ""}`),

  pettyCash: (from: string, to: string) => apiClient.get<PettyCashBook>(`${BOOKS}/petty-cash?from=${from}&to=${to}`),
  addPettyCash: (input: PettyCashInput) => apiClient.post(`${BOOKS}/petty-cash`, input),
  voidPettyCash: (id: number, reason: string) => apiClient.put(`${BOOKS}/petty-cash/${id}/void`, { reason }),

  codSummary: (status?: CodStatus) =>
    apiClient.get<CodSummary>(`/finance/cod/summary${status ? `?status=${status}` : ""}`),
  remitCodBatch: (recordIds: number[], cashHandedIn: number, notes?: string) =>
    apiClient.post<CodRemitResult>("/finance/cod/remit", { recordIds, cashHandedIn, notes }),
  depositCodToBank: (recordIds: number[], bankDepositRef?: string, notes?: string) =>
    apiClient.post<CodDepositResult>("/finance/cod/deposit-bank", { recordIds, bankDepositRef, notes }),
};
