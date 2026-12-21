import type { PageResponse, VendorCommerceProduct, VendorCommerceStats, VendorCustomerSummary, VendorInventoryBatch } from "@manacommunityapp/types";
import type { ApiClient } from "./http";

export interface VendorCommerceApi {
  getProducts(): Promise<VendorCommerceProduct[]>;
  getInventoryBatches(): Promise<VendorInventoryBatch[]>;
  getStats(): Promise<VendorCommerceStats>;
  setVariantAvailableStock(variantId: string, availableQty: number): Promise<void>;
  getCustomers(page?: number, size?: number): Promise<PageResponse<VendorCustomerSummary>>;
}

/** Vendor commerce APIs resolve and scope records to the authenticated seller. */
export function createVendorCommerceApi(client: ApiClient): VendorCommerceApi {
  return {
    getProducts: () => client.get<VendorCommerceProduct[]>("/vendor/commerce/products"),
    getInventoryBatches: () => client.get<VendorInventoryBatch[]>("/vendor/commerce/inventory/batches"),
    getStats: () => client.get<VendorCommerceStats>("/vendor/commerce/stats"),
    setVariantAvailableStock: async (variantId, availableQty) => {
      await client.post<void>(`/vendor/commerce/variants/${encodeURIComponent(variantId)}/adjust-stock`, { availableQty });
    },
    getCustomers: (page = 0, size = 25) => client.get<PageResponse<VendorCustomerSummary>>("/vendor/commerce/customers", { params: { page, size } }),
  };
}
