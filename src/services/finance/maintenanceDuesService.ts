import { apiClient, authenticatedFetch } from "../common/apiClient";

export interface MaintenanceSummary {
  totalDue: number;
  totalPaid: number;
  pendingCount: number;
  overdueCount: number;
}

export interface MaintenanceDue {
  id: number;
  unitNumber: string;
  ownerName: string;
  amount: number;
  dueDate: string;
  status: "PAID" | "PENDING" | "OVERDUE" | "PARTIAL";
  paidAmount?: number;
  paidDate?: string;
  month?: string;
}

export interface MaintenancePayment {
  id: number;
  unitNumber: string;
  amount: number;
  paymentDate: string;
  paymentMode: string;
  transactionId?: string;
  receiptNumber?: string;
  remarks?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

/** Charges applied to every flat. At least one amount must be above zero. */
export interface DuesCharges {
  /** Billing period as YYYY-MM. */
  month: string;
  maintenancePerSqft?: number;
  flatRate?: number;
  sinkingFund?: number;
  waterCharges?: number;
  parkingCharges?: number;
  applyGst: boolean;
  dueDays: number;
  includeVacantFlats?: boolean;
  /** Account that pays for vacant flats with no owner on record. */
  vacantFlatsPayerEmail?: string;
  /** Bill only this tower; needs a reference so it does not clash with the main monthly run. */
  tower?: string;
  /** Bill only Owners or only Tenants. */
  occupancy?: string;
  /** Names a separate levy in the same month, such as "Tower A lift levy". */
  additionalChargeReference?: string;
}

export interface GenerateDuesResult {
  generated: number;
  failed?: number;
  status: "SUCCESS" | "PARTIAL" | "ALREADY_GENERATED";
  message?: string;
  /** Registered flats that got no invoice. */
  unbilledFlats?: string[];
}

export interface ArrearsRow {
  residentId: number;
  residentName: string;
  flatNumber: string | null;
  openInvoices: number;
  outstanding: number;
  notYetDue: number;
  days1To30: number;
  days31To60: number;
  days61To90: number;
  over90Days: number;
  oldestDueDate: string | null;
}

export interface ArrearsReport {
  totalOutstanding: number;
  totalOverdue: number;
  rows: ArrearsRow[];
}

export interface BillingSchedule extends Omit<DuesCharges, "month"> {
  dayOfMonth: number;
  enabled: boolean;
  lastBilledPeriod?: string | null;
  lastError?: string | null;
}

export const maintenanceDuesService = {
  async downloadMyStatement(filters: { fromDate?: string; toDate?: string; status?: string }): Promise<Blob> {
    const params = new URLSearchParams();
    if (filters.fromDate) params.set("fromDate", filters.fromDate);
    if (filters.toDate) params.set("toDate", filters.toDate);
    if (filters.status) params.set("status", filters.status);
    const query = params.toString();
    const response = await authenticatedFetch(
      `/api/finance/maintenance/bills/statement${query ? `?${query}` : ""}`
    );
    if (!response.ok) throw new Error("Could not download the maintenance statement.");
    return response.blob();
  },

  async getSummary(societyId: number): Promise<MaintenanceSummary> {
    return apiClient.get<MaintenanceSummary>(`/finance/maintenance/summary?societyId=${societyId}`);
  },

  async getDues(societyId: number, page = 0, size = 20, status?: string): Promise<PageResponse<MaintenanceDue>> {
    const params = new URLSearchParams({ societyId: String(societyId), page: String(page), size: String(size) });
    if (status) params.set("status", status);
    return apiClient.get<PageResponse<MaintenanceDue>>(`/finance/maintenance/dues?${params}`);
  },

  async getMyDues(page = 0, size = 20): Promise<PageResponse<MaintenanceDue>> {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    return apiClient.get<PageResponse<MaintenanceDue>>(`/finance/maintenance/dues/mine?${params}`);
  },

  async getDueById(id: number): Promise<MaintenanceDue> {
    return apiClient.get<MaintenanceDue>(`/finance/maintenance/dues/${id}`);
  },

  async recordPayment(dueId: number, data: {
    amount: number;
    paymentMode: string;
    transactionId?: string;
    remarks?: string;
  }): Promise<MaintenancePayment> {
    return apiClient.post<MaintenancePayment>(`/finance/maintenance/dues/${dueId}/pay`, data);
  },

  async getPayments(societyId: number, page = 0, size = 20): Promise<PageResponse<MaintenancePayment>> {
    const params = new URLSearchParams({ societyId: String(societyId), page: String(page), size: String(size) });
    return apiClient.get<PageResponse<MaintenancePayment>>(`/finance/maintenance/payments?${params}`);
  },

  async getMyPayments(page = 0, size = 20): Promise<PageResponse<MaintenancePayment>> {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    return apiClient.get<PageResponse<MaintenancePayment>>(`/finance/maintenance/payments/mine?${params}`);
  },

  async generateBulkDues(societyId: number, charges: DuesCharges): Promise<GenerateDuesResult> {
    return apiClient.post<GenerateDuesResult>(`/finance/maintenance/dues/generate`, { societyId, ...charges });
  },

  async getArrears(societyId: number): Promise<ArrearsReport> {
    return apiClient.get<ArrearsReport>(`/finance/maintenance/arrears?societyId=${societyId}`);
  },

  /** Undefined when the society has no monthly schedule. */
  async getBillingSchedule(societyId: number): Promise<BillingSchedule | undefined> {
    return apiClient.get<BillingSchedule | undefined>(`/finance/maintenance/billing-schedule?societyId=${societyId}`);
  },

  async saveBillingSchedule(societyId: number, schedule: BillingSchedule): Promise<BillingSchedule> {
    return apiClient.put<BillingSchedule>(`/finance/maintenance/billing-schedule?societyId=${societyId}`, schedule);
  },

  async sendReminders(societyId: number, dueIds?: number[]): Promise<{ sent: number }> {
    return apiClient.post<{ sent: number }>(`/finance/maintenance/dues/remind`, { societyId, dueIds });
  },
};
