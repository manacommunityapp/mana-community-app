import { apiClient, getStoredUser } from "../common/apiClient";

/**
 * apiClient returns the raw parsed body, so a response wrapped in the standard
 * {success, data, message, correlationId, timestamp} envelope arrives here as
 * the envelope itself — every field of the expected payload reads undefined.
 *
 * This unwraps tolerantly rather than unconditionally: not every endpoint in
 * this service is confirmed to use the envelope, so a bare payload is passed
 * through untouched. A response that is an envelope reporting failure throws.
 */
function unwrap<T>(res: unknown): T {
  if (res && typeof res === "object" && "success" in res) {
    const env = res as { success?: boolean; data?: unknown; message?: string };
    if (env.success === false) {
      throw new Error(env.message || "Request failed");
    }
    if ("data" in env) return env.data as T;
  }
  return res as T;
}

// ── Types ─────────────────────────────────────────────────────────────────────

export type BillStatus = "PAID" | "PARTIAL" | "OVERDUE" | "PENDING" | "ISSUED" | "CANCELLED";
export type CalculationType = "FIXED_PER_FLAT" | "PER_SQUARE_FEET" | "HYBRID" | "FLAT_TYPE" | "TOWER" | "PARKING";
export type PaymentMode = "UPI" | "CARD" | "NET_BANKING" | "BANK_TRANSFER" | "WALLET" | "CHEQUE" | "CASH";
export type AccountType = "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";
export type EntryType = "DEBIT" | "CREDIT";

export interface BillCharge {
  item: string;
  amount: number;
  componentType?: string;
}

export interface MaintenanceBill {
  id: string;
  billNumber: string;
  flatNumber: string;
  tower: string;
  month: number;
  year: number;
  charges: BillCharge[];
  subtotal: number;
  penaltyAmount: number;
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  dueDate: string;
  status: BillStatus;
  generatedAt: string;
  paidAt?: string;
  receiptNumber?: string;
  pdfUrl?: string;
}

export interface MaintenancePlan {
  id: string;
  name: string;
  calculationType: CalculationType;
  fixedAmountPerFlat: number;
  ratePerSqFt: number;
  billingFrequency: string;
  isActive: boolean;
}

export interface ChargeRule {
  id: string;
  ruleName: string;
  componentType: string;
  calculationType: string;
  rate: number;
  tower?: string;
  flatType?: string;
  isActive: boolean;
}

export interface PenaltyConfig {
  gracePeriodDays: number;
  penaltyType: string;
  penaltyValue: number;
  maxPenaltyCap: number;
}

export interface AgingBucket {
  period: string;
  amount: number;
  count: number;
  percentage: number;
}

export interface FinanceSummary {
  totalCollected: number;
  totalDue: number;
  totalOverdue: number;
  collectionPercent: number;
  activeFlats: number;
  paidFlats: number;
  overdueFlats: number;
  agingBuckets: AgingBucket[];
  towerPerformance: { tower: string; billed: number; collected: number; percent: number }[];
}

export interface GeneralLedgerEntry {
  id: string;
  accountCode: string;
  accountName: string;
  entryType: EntryType;
  amount: number;
  notes?: string;
}

export interface GeneralLedgerTransaction {
  id: string;
  transactionRef: string;
  transactionDate: string;
  referenceType: string;
  referenceId: string;
  narration: string;
  totalAmount: number;
  entries: GeneralLedgerEntry[];
}

export interface TrialBalanceItem {
  accountCode: string;
  accountName: string;
  accountType: AccountType;
  debitAmount: number;
  creditAmount: number;
}

export interface AdvanceWallet {
  flatNumber: string;
  balanceAmount: number;
  totalDeposited: number;
  totalUtilized: number;
  lastUpdated: string;
}

export interface CommunityReceipt {
  receiptNumber: string;
  receiptDate: string;
  invoiceNumber: string;
  flatNumber: string;
  tower: string;
  amountPaid: number;
  paymentMode: PaymentMode;
  transactionRef: string;
  payerName: string;
  allocations: { item: string; amount: number }[];
}

// ── API-backed service ────────────────────────────────────────────────────────

export const communityFinanceService = {
  // ── Resident Bills & Invoices ─────────────────────────────────────────────

  async getMyBill(communityId: number, flatNumber?: string): Promise<MaintenanceBill | null> {
    try {
      const params = new URLSearchParams({ communityId: String(communityId) });
      if (flatNumber) params.append("flatNumber", flatNumber);
      return unwrap<MaintenanceBill | null>(await apiClient.get(`/billing/my-bill?${params}`));
    } catch (err: unknown) {
      const status =
        (err as { response?: { status?: number }; status?: number })?.response?.status ??
        (err as { status?: number })?.status;
      if (status === 404) {
        return null;
      }
      throw err;
    }
  },

  async getAllBills(
    communityId: number,
    filter?: { tower?: string; status?: BillStatus; month?: number; year?: number; page?: number; size?: number }
  ): Promise<{ content: MaintenanceBill[]; totalElements: number }> {
    const params = new URLSearchParams({ communityId: String(communityId) });
    if (filter?.tower) params.append("tower", filter.tower);
    if (filter?.status) params.append("status", filter.status);
    if (filter?.month) params.append("month", String(filter.month));
    if (filter?.year) params.append("year", String(filter.year));
    params.append("page", String(filter?.page ?? 0));
    params.append("size", String(filter?.size ?? 20));
    return unwrap(await apiClient.get(`/billing/invoices?${params}`));
  },

  async getMyBillHistory(communityId: number, flatNumber?: string): Promise<MaintenanceBill[]> {
    const params = new URLSearchParams({ communityId: String(communityId) });
    if (flatNumber) params.append("flatNumber", flatNumber);
    const raw = unwrap<MaintenanceBill[] | { content?: MaintenanceBill[] }>(
      await apiClient.get(`/billing/invoices/my?${params}`)
    );
    return Array.isArray(raw) ? raw : (raw?.content ?? []);
  },

  // ── Summary & Aging Analytics ─────────────────────────────────────────────

  async getSummary(communityId: number): Promise<FinanceSummary> {
    return unwrap<FinanceSummary>(await apiClient.get(`/cfbos/dashboard/summary?communityId=${communityId}`));
  },

  // ── Payment Processing & Receipts ─────────────────────────────────────────

  async recordPayment(
    billId: string,
    amount: number,
    mode: PaymentMode,
    communityId: number
  ): Promise<{ bill: MaintenanceBill; receipt: CommunityReceipt }> {
    return unwrap(await apiClient.post(`/billing/invoices/${billId}/pay`, { amount, paymentMode: mode, communityId }));
  },

  async getReceipt(receiptNumber: string): Promise<CommunityReceipt> {
    const residentId = Number(getStoredUser()?.userId ?? 0);
    const list = unwrap<CommunityReceipt[]>(
      await apiClient.get(`/cfbos/payments/resident/${residentId}/receipts`)
    ) ?? [];
    const matched = list.find((r: any) => String(r?.receiptNumber ?? r?.id ?? "") === String(receiptNumber));
    return matched ?? list[0];
  },

  // ── Advance Wallet ────────────────────────────────────────────────────────

  async getAdvanceWallet(communityId: number, flatNumber: string, residentId?: number): Promise<AdvanceWallet> {
    const resolvedId = residentId ?? Number(getStoredUser()?.userId ?? 0);
    return unwrap<AdvanceWallet>(await apiClient.get(
      `/cfbos/wallets/resident/${resolvedId}?communityId=${communityId}&flatNumber=${encodeURIComponent(flatNumber)}`
    ));
  },

  async depositAdvance(communityId: number, flatNumber: string, amount: number, residentId?: number): Promise<AdvanceWallet> {
    const resolvedId = residentId ?? Number(getStoredUser()?.userId ?? 0);
    return unwrap<AdvanceWallet>(await apiClient.post(`/cfbos/wallets/topup`, {
      residentId: resolvedId,
      communityId,
      flatNumber,
      amount,
    }));
  },

  // ── Rules & Plans ─────────────────────────────────────────────────────────

  async getPlans(communityId: number): Promise<MaintenancePlan[]> {
    const res = unwrap<MaintenancePlan[] | { content?: MaintenancePlan[] }>(
      await apiClient.get(`/cfbos/billing/schedules?communityId=${communityId}`)
    );
    return Array.isArray(res) ? res : (res?.content ?? []);
  },

  async getRules(communityId: number): Promise<ChargeRule[]> {
    const res = unwrap<any[] | { content?: any[] }>(
      await apiClient.get(`/cfbos/billing/charge-heads?communityId=${communityId}`)
    );
    const list = Array.isArray(res) ? res : (res?.content ?? []);
    return list.map((r: any) => ({
      id: r.id,
      ruleName: r.ruleName ?? r.name ?? r.headName ?? "Maintenance Charge",
      componentType: r.componentType ?? r.chargeType ?? r.code ?? "MAINTENANCE",
      calculationType: r.calculationType ?? "FIXED_PER_FLAT",
      rate: Number(r.rate ?? r.defaultAmount ?? r.amount ?? 0),
      frequency: r.frequency ?? "MONTHLY",
      isActive: r.isActive ?? r.active ?? true,
    }));
  },

  async getPenaltyConfig(communityId: number): Promise<PenaltyConfig> {
    return unwrap<PenaltyConfig>(await apiClient.get(`/cfbos/penalties/config?communityId=${communityId}`));
  },

  async generateMonthlyCycle(
    communityId: number,
    month: number,
    year: number
  ): Promise<{ generatedCount: number; totalBilled: number }> {
    return unwrap(await apiClient.post(`/cfbos/billing/runs/generate`, { communityId, month, year }));
  },

  // ── General Ledger & Double Entry ─────────────────────────────────────────

  async getLedgerTransactions(
    communityId: number,
    page = 0,
    size = 20
  ): Promise<{ content: GeneralLedgerTransaction[]; totalElements: number }> {
    const to = new Date().toISOString().slice(0, 10);
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 180);
    const from = fromDate.toISOString().slice(0, 10);
    const res = unwrap<any>(await apiClient.get(
      `/cfbos/v1/accounting/journal-entries?communityId=${communityId}&from=${from}&to=${to}&page=${page}&size=${size}`
    ));
    if (Array.isArray(res)) {
      return { content: res, totalElements: res.length };
    }
    return {
      content: res?.content ?? [],
      totalElements: res?.totalElements ?? (Array.isArray(res?.content) ? res.content.length : 0),
    };
  },

  async getTrialBalance(communityId: number): Promise<TrialBalanceItem[]> {
    const fiscalYears = unwrap<Array<{ id: number; status?: string; isCurrent?: boolean }>>(
      await apiClient.get(`/cfbos/v1/accounting/fiscal-years?communityId=${communityId}`)
    ) ?? [];
    if (!fiscalYears.length) {
      return [];
    }
    const activeFy = fiscalYears.find((fy) => fy.isCurrent || fy.status === "OPEN" || fy.status === "ACTIVE") ?? fiscalYears[0];
    const tb = unwrap<any>(await apiClient.get(`/cfbos/v1/accounting/trial-balance?fiscalYearId=${activeFy.id}`));
    const lines: any[] = Array.isArray(tb) ? tb : (tb?.lines ?? tb?.content ?? []);
    return lines.map((line) => ({
      accountCode: line.accountCode,
      accountName: line.accountName,
      accountType: line.accountType,
      debitAmount: Number(line.debitBalance ?? line.debitAmount ?? 0),
      creditAmount: Number(line.creditBalance ?? line.creditAmount ?? 0),
    }));
  },
};
