export interface VendorCommerceVariant {
  id: string;
  variantName?: string | null;
  sku?: string | null;
  availableStock?: number | null;
  reservedStock?: number | null;
  committedStock?: number | null;
}

export interface VendorCommerceProduct {
  id: string;
  name?: string | null;
  productName?: string | null;
  category?: string | null;
  status?: string | null;
  totalStock?: number | null;
  variants?: VendorCommerceVariant[] | null;
}

export interface VendorInventoryBatch {
  id: string;
  batchNumber?: string | null;
  variantId?: string | null;
  variantName?: string | null;
  productName?: string | null;
  mfgDate?: string | null;
  expiryDate?: string | null;
  initialQuantity?: number | null;
  remainingQuantity?: number | null;
  unitCost?: number | null;
  status?: string | null;
}

export interface VendorCommerceStats {
  totalProducts: number;
  activeProducts: number;
  outOfStockProducts: number;
  draftProducts: number;
  totalInventoryUnits: number;
  reservedUnits: number;
  committedUnits: number;
}

export interface VendorSettlementSummary {
  id: number;
  reference: string;
  orderNumber: string;
  grossAmount: number;
  platformFee: number | null;
  taxDeduction: number | null;
  netPayoutAmount: number;
  payoutMode: string | null;
  payoutReference: string | null;
  status: string | null;
  createdAt: string;
  settledAt: string | null;
}

export interface VendorCustomerSummary {
  buyerId: number;
  buyerName: string | null;
  orderCount: number;
  latestOrderAt: string;
}
