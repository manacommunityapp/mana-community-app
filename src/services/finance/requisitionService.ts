import { apiClient } from "../common/apiClient";

export interface Requisition {
  id: number;
  title: string;
  department: string | null;
  justification: string | null;
  estimatedAmount: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "ORDERED";
  levelsRequired: number;
  requestedBy: number;
  requestedByName: string | null;
  requestedAt: string;
  purchaseOrderId: number | null;
  items: { description: string; quantity: number; unit: string | null; estimatedRate: number }[];
  decisions: { approverName: string | null; approved: boolean; comment: string | null; decidedAt: string }[];
}

export interface RequisitionInput {
  title: string;
  department?: string;
  justification?: string;
  items: { description: string; quantity: number; unit?: string; estimatedRate: number }[];
}

const BASE = "/finance/requisitions";

export const requisitionService = {
  list: () => apiClient.get<Requisition[]>(BASE),
  raise: (input: RequisitionInput) => apiClient.post<Requisition>(BASE, input),
  decide: (id: number, approved: boolean, comment?: string) => apiClient.post<Requisition>(`${BASE}/${id}/decision`, { approved, comment }),
  order: (id: number, vendorName: string) => apiClient.post<Requisition>(`${BASE}/${id}/purchase-order`, { vendorName }),
};
