import { apiClient } from "../common/apiClient";

const BASE = '/api/procurement-hub';

export interface RfqItem {
  id: number;
  productName: string;
  description?: string;
  category: string;
  unit: string;
  quantity: number;
  targetPricePerUnit?: number;
  specifications?: string;
}

export interface ProcurementRfq {
  id: number;
  rfqNumber: string;
  title: string;
  description?: string;
  status: string;
  communityId: number;
  requestedBy: string;
  items: RfqItem[];
  deliveryLocation: string;
  deliveryDeadline: string;
  quotationDeadline: string;
  estimatedValue?: number;
  approvedBudget?: number;
  invitedSupplierIds?: string;
  quotesReceived: number;
  createdAt: string;
}

export interface SupplierOption {
  id: number;
  businessName: string;
  categories?: string;
  city?: string;
  verificationStatus: string;
}

export interface SupplierQuote {
  id: number;
  rfqId: number;
  supplierId: number;
  supplierName: string;
  supplierRating: number;
  status: string;
  items: Array<{ id: number; productName: string; quantity: number; unit: string; pricePerUnit: number; gstPercent: number; totalPrice: number; leadTimeDays: number }>;
  subTotal: number;
  gstAmount: number;
  deliveryCharge: number;
  grandTotal: number;
  validUntil: string;
  deliveryDate: string;
  paymentTerms?: string;
  notes?: string;
  createdAt: string;
}

export interface SupplierQuoteSubmission {
  items: Array<{ rfqItemId: number; productName: string; unit: string; quantity: number; pricePerUnit: number; gstPercent: number; leadTimeDays: number; notes?: string }>;
  deliveryCharge: number;
  validUntil: string;
  deliveryDate: string;
  paymentTerms?: string;
  notes?: string;
}

export interface ProcurementPurchaseOrder {
  id: number;
  poNumber: string;
  rfqId: number;
  rfqNumber: string;
  supplierId: number;
  supplierName: string;
  status: string;
  grandTotal: number;
  deliveryDeadline: string;
  createdAt: string;
}

export const procurementSourcingService = {
  listRfqs: () => apiClient.get<ProcurementRfq[]>(`${BASE}/rfqs`),
  listVerifiedSuppliers: () => apiClient.get<SupplierOption[]>(`${BASE}/suppliers?verified=true`),
  createRfq: (payload: unknown) => apiClient.post<ProcurementRfq>(`${BASE}/rfqs`, payload),
  publishRfq: (id: number, supplierIds: number[]) => apiClient.post<ProcurementRfq>(`${BASE}/rfqs/${id}/publish`, { supplierIds }),
  listInvitedSupplierRfqs: () => apiClient.get<ProcurementRfq[]>(`${BASE}/supplier/rfqs`),
  // Suppliers quote through their own endpoint, which binds the quote to the signed-in supplier.
  submitSupplierQuote: (rfqId: number, payload: SupplierQuoteSubmission) => apiClient.post<SupplierQuote>(`${BASE}/supplier/rfqs/${rfqId}/quotes`, payload),
  listQuotes: (id: number) => apiClient.get<SupplierQuote[]>(`${BASE}/rfqs/${id}/quotes`),
  awardQuote: (rfqId: number, quoteId: number) => apiClient.post<ProcurementPurchaseOrder>(`${BASE}/rfqs/${rfqId}/award/${quoteId}`),
  listPurchaseOrders: () => apiClient.get<ProcurementPurchaseOrder[]>(`${BASE}/purchase-orders`),
};
