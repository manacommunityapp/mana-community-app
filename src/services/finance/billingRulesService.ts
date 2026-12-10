import { apiClient } from "../common/apiClient";

export interface GstRate {
  id: number;
  effectiveFrom: string;
  exemptionLimit: number;
  maintenanceRate: number;
  sinkingFundRate: number;
  parkingRate: number;
  waterRate: number;
  otherRate: number;
  penaltyRate: number;
}

export type GstRateInput = Omit<GstRate, "id">;

export interface ScheduledDiscount {
  id: number;
  billingMonth: string;
  discountType: "FIXED" | "PERCENT";
  discountValue: number;
  reason: string;
  cancelled: boolean;
}

export interface Advance {
  residentId: number;
  name: string | null;
  flat: string | null;
  total: number;
  maintenance: number;
  general: number;
}

export interface CreditRow {
  line: number;
  flat: string;
  residentId: number | null;
  name: string | null;
  amount: number | null;
  reason: string;
  error: string | null;
}

export interface CreditPreview {
  rows: CreditRow[];
  valid: number;
  invalid: number;
  total: number;
  alreadyUploaded: boolean;
}

export const billingRulesService = {
  gstRates: () => apiClient.get<GstRate[]>("/finance/gst-rates"),
  saveGstRate: (input: GstRateInput) => apiClient.post<GstRate>("/finance/gst-rates", input),
  deleteGstRate: (id: number) => apiClient.delete(`/finance/gst-rates/${id}`),

  discounts: () => apiClient.get<ScheduledDiscount[]>("/finance/scheduled-discounts"),
  addDiscount: (input: Omit<ScheduledDiscount, "id" | "cancelled">) =>
    apiClient.post<ScheduledDiscount>("/finance/scheduled-discounts", input),
  cancelDiscount: (id: number) => apiClient.post<ScheduledDiscount>(`/finance/scheduled-discounts/${id}/cancel`, {}),

  advances: () => apiClient.get<Advance[]>("/finance/advances"),
  keepForMaintenance: (residentId: number, maintenanceAmount: number) =>
    apiClient.post<Advance>(`/finance/advances/${residentId}/mark`, { maintenanceAmount }),

  previewCredits: (csv: string) => apiClient.post<CreditPreview>("/finance/bulk-credits/preview", { csv }),
  uploadCredits: (csv: string) => apiClient.post<CreditPreview>("/finance/bulk-credits", { csv }),
};
