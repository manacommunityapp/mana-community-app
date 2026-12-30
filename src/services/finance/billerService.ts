import { apiClient } from "../common/apiClient";

export type BillerCategory =
  | "ELECTRICITY" | "WATER" | "GAS" | "BROADBAND" | "DTH"
  | "FASTAG" | "MUNICIPAL_TAX" | "CREDIT_CARD"
  | "EDUCATION" | "LPG" | "LANDLINE";

export interface BillerDto {
  id: string;
  name: string;
  shortName: string;
  category: BillerCategory;
  icon: string;
  state: string;
  consumerIdLabel: string;
  consumerIdHint: string;
  consumerIdLength?: number;
}

export interface FetchedBillDto {
  billerId: string;
  billerName: string;
  consumerId: string;
  customerName: string;
  billNumber: string;
  billDate: string;
  dueDate: string;
  amount: number;
  overdueAmount?: number;
  units?: number;
  periodFrom?: string;
  periodTo?: string;
  status: "DUE" | "OVERDUE" | "PAID";
}

export interface BillPaymentResponse {
  paymentOrderId: string;
  transactionRef: string;
  amount: number;
  status: string;
}

export type Biller = BillerDto;
export type FetchedBill = FetchedBillDto;

export const billerService = {
  async getBillersByCategory(category: BillerCategory): Promise<BillerDto[]> {
    const res = await apiClient.get<BillerDto[]>(`/v1/bbps/billers?category=${encodeURIComponent(category)}`);
    if (!Array.isArray(res)) {
      throw new Error("Utility billers could not be loaded.");
    }
    return res;
  },

  async fetchBill(billerId: string, param2: string, param3?: string): Promise<FetchedBillDto> {
    const consumerId = param3 ? param3 : param2;
    const res = await apiClient.post<FetchedBillDto>("/v1/bbps/bill/fetch", { billerId, consumerId });
    if (!res || !res.billNumber) {
      throw new Error("Could not fetch bill from biller. No bill data was returned.");
    }
    return res;
  },

  async payBill(payload: { billerId: string; consumerId: string; amount: number; billNumber: string }): Promise<BillPaymentResponse> {
    const res = await apiClient.post<BillPaymentResponse>("/v1/bbps/bill/pay", payload);
    if (!res || !res.transactionRef) {
      throw new Error("Utility bill payment could not be initiated. No payment was made.");
    }
    return res;
  }
};
