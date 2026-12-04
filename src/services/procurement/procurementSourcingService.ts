import axios from 'axios';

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
  listRfqs: () => axios.get<ProcurementRfq[]>(`${BASE}/rfqs`).then((r) => r.data),
  listVerifiedSuppliers: () => axios.get<SupplierOption[]>(`${BASE}/suppliers?verified=true`).then((r) => r.data),
  createRfq: (payload: unknown) => axios.post<ProcurementRfq>(`${BASE}/rfqs`, payload).then((r) => r.data),
  publishRfq: (id: number, supplierIds: number[]) => axios.post<ProcurementRfq>(`${BASE}/rfqs/${id}/publish`, { supplierIds }).then((r) => r.data),
  listInvitedSupplierRfqs: () => axios.get<ProcurementRfq[]>(`${BASE}/supplier/rfqs`).then((r) => r.data),
  submitSupplierQuote: (rfqId: number, payload: SupplierQuoteSubmission) => axios.post<SupplierQuote>(`${BASE}/rfqs/${rfqId}/quotes`, payload).then((r) => r.data),
  listQuotes: (id: number) => axios.get<SupplierQuote[]>(`${BASE}/rfqs/${id}/quotes`).then((r) => r.data),
  awardQuote: (rfqId: number, quoteId: number) => axios.post<ProcurementPurchaseOrder>(`${BASE}/rfqs/${rfqId}/award/${quoteId}`).then((r) => r.data),
  listPurchaseOrders: () => axios.get<ProcurementPurchaseOrder[]>(`${BASE}/purchase-orders`).then((r) => r.data),
};
