import type {
  MarketplaceCoupon,
  MarketplaceCouponValidation,
  MarketplaceCheckoutOptions,
  MarketplaceCategory,
  MarketplaceListing,
  MarketplaceListingSearch,
  MarketplaceListingRequest,
  PageResponse,
  MarketplaceOrder,
  MarketplaceOrderRequest,
  MarketplaceWishlistItem,
  VendorStoreProfile,
  VendorSettlementSummary,
} from "@manacommunityapp/types";
import type { ApiClient } from "./http";

export const MARKETPLACE_ENDPOINTS = {
  wishlist: "/marketplace/wishlist",
} as const;

export interface MarketplaceApi {
  getCheckoutOptions(): Promise<MarketplaceCheckoutOptions>;
  getListings(search?: MarketplaceListingSearch): Promise<PageResponse<MarketplaceListing>>;
  getMyListings(): Promise<MarketplaceListing[]>;
  createListing(request: MarketplaceListingRequest): Promise<MarketplaceListing>;
  updateListing(listingId: number, request: MarketplaceListingRequest): Promise<MarketplaceListing>;
  updateListingStatus(listingId: number, status: "ACTIVE" | "PAUSED"): Promise<void>;
  deleteListing(listingId: number): Promise<void>;
  getMyStoreProfile(): Promise<VendorStoreProfile>;
  setMyStoreOpen(isOpen: boolean): Promise<VendorStoreProfile>;
  getListing(listingId: number): Promise<MarketplaceListing>;
  getCategories(): Promise<MarketplaceCategory[]>;
  getWishlist(): Promise<MarketplaceWishlistItem[]>;
  addToWishlist(listingId: number): Promise<MarketplaceWishlistItem>;
  removeFromWishlist(listingId: number): Promise<void>;
  createOrder(request: MarketplaceOrderRequest): Promise<MarketplaceOrder>;
  getMyPurchases(page?: number, size?: number): Promise<PageResponse<MarketplaceOrder>>;
  getMySales(page?: number, size?: number): Promise<PageResponse<MarketplaceOrder>>;
  updateOrderStatus(orderId: number, status: string): Promise<MarketplaceOrder>;
  verifyHandoverPin(orderId: number, otp: string): Promise<MarketplaceOrder>;
  getMySettlements(page?: number, size?: number): Promise<PageResponse<VendorSettlementSummary>>;
  validateCoupon(code: string, subtotal: number): Promise<MarketplaceCouponValidation>;
}

interface ApiOrderResponse {
  id: number;
  orderNumber: string;
  buyer?: { id: number; fullName: string };
  buyerId?: number;
  buyerName?: string;
  seller?: { id: number; fullName: string; verified: boolean };
  sellerId?: number;
  sellerName?: string;
  status: string;
  totalAmount: number;
  subtotalAmount?: number | null;
  discountAmount?: number | null;
  deliveryFee?: number | null;
  couponCode?: string | null;
  notes?: string | null;
  deliveryAddress?: string | null;
  deliveryMode?: string;
  deliveryMethod?: string;
  paymentMethod?: string;
  paymentMode?: string;
  paymentStatus?: MarketplaceOrder["paymentStatus"];
  pass?: { otpPin?: string; status?: string } | null;
  pickupOtp?: string;
  handoverStatus?: string;
  items?: Array<{
    id: number;
    listingId: number;
    listingTitle: string;
    quantity: number;
    unitPrice: number;
    imageUrl?: string | null;
  }>;
  createdAt: string;
  updatedAt: string;
}

function normalizeOrder(raw: ApiOrderResponse): MarketplaceOrder {
  const deliveryModes: Record<string, string> = {
    DOORSTEP: "DOORSTEP_DELIVERY",
    CLUBHOUSE_PICKUP: "CLUBHOUSE",
    GATE_HANDOVER: "GATE_SECURITY",
  };
  return {
    id: raw.id,
    orderNumber: raw.orderNumber,
    buyer: raw.buyer ?? { id: raw.buyerId ?? 0, fullName: raw.buyerName ?? "Neighbor" },
    seller: raw.seller ?? { id: raw.sellerId ?? 0, fullName: raw.sellerName ?? "Neighbor", verified: true },
    status: raw.status,
    totalAmount: Number(raw.totalAmount),
    subtotalAmount: raw.subtotalAmount == null ? undefined : Number(raw.subtotalAmount),
    discountAmount: raw.discountAmount == null ? undefined : Number(raw.discountAmount),
    deliveryFee: raw.deliveryFee == null ? undefined : Number(raw.deliveryFee),
    couponCode: raw.couponCode ?? null,
    notes: raw.notes ?? "",
    deliveryAddress: raw.deliveryAddress ?? "",
    deliveryMethod: raw.deliveryMethod ?? deliveryModes[raw.deliveryMode ?? ""] ?? raw.deliveryMode,
    paymentMode: raw.paymentMode ?? raw.paymentMethod,
    paymentStatus: raw.paymentStatus,
    pickupOtp: raw.pickupOtp ?? raw.pass?.otpPin,
    handoverStatus: raw.handoverStatus ?? raw.pass?.status,
    items: (raw.items ?? []).map((item) => ({ ...item, unitPrice: Number(item.unitPrice), imageUrl: item.imageUrl ?? null })),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

/** Typed resident marketplace endpoints; listing and order rules stay on the backend. */
export function createMarketplaceApi(client: ApiClient): MarketplaceApi {
  return {
    getCheckoutOptions: () => client.get<MarketplaceCheckoutOptions>("/payments/checkout-options"),
    getListings: (search = {}) => client.get<PageResponse<MarketplaceListing>>("/marketplace/listings", {
      params: {
        category: search.category,
        search: search.search,
        page: search.page ?? 0,
        size: search.size ?? 12,
        minPrice: search.minPrice,
        maxPrice: search.maxPrice,
        sort: search.sort,
      },
    }),
    getMyListings: () => client.get<MarketplaceListing[]>("/marketplace/listings/mine"),
    createListing: (request) => client.post<MarketplaceListing>("/marketplace/listings", request),
    updateListing: (listingId, request) => client.put<MarketplaceListing>(`/marketplace/listings/${listingId}`, request),
    updateListingStatus: async (listingId, status) => { await client.put<void>(`/marketplace/listings/${listingId}/status`, undefined, { params: { status } }); },
    deleteListing: async (listingId) => { await client.delete<void>(`/marketplace/listings/${listingId}`); },
    getMyStoreProfile: () => client.get<VendorStoreProfile>("/marketplace/sellers/me"),
    setMyStoreOpen: (isOpen) => client.put<VendorStoreProfile>("/marketplace/sellers/status/open", undefined, { params: { isOpen } }),
    getListing: (listingId) => client.get<MarketplaceListing>(`/marketplace/listings/${listingId}`),
    getCategories: () => client.get<MarketplaceCategory[]>("/marketplace/categories"),
    getWishlist: () => client.get<MarketplaceWishlistItem[]>(MARKETPLACE_ENDPOINTS.wishlist),
    addToWishlist: (listingId) => client.post<MarketplaceWishlistItem>(`${MARKETPLACE_ENDPOINTS.wishlist}/${listingId}`, {}),
    removeFromWishlist: async (listingId) => {
      await client.delete<void>(`${MARKETPLACE_ENDPOINTS.wishlist}/${listingId}`);
    },
    createOrder: async (request) => normalizeOrder(await client.post<ApiOrderResponse>("/marketplace/orders", request)),
    getMyPurchases: async (page = 0, size = 10) => {
      const response = await client.get<PageResponse<ApiOrderResponse>>("/marketplace/orders/purchases", { params: { page, size } });
      return { ...response, content: response.content.map(normalizeOrder) };
    },
    getMySales: async (page = 0, size = 10) => {
      const response = await client.get<PageResponse<ApiOrderResponse>>("/marketplace/orders/sales", { params: { page, size } });
      return { ...response, content: response.content.map(normalizeOrder) };
    },
    updateOrderStatus: async (orderId, status) => normalizeOrder(await client.put<ApiOrderResponse>(`/marketplace/orders/${orderId}/status`, undefined, { params: { status } })),
    verifyHandoverPin: async (orderId, otp) => normalizeOrder(await client.post<ApiOrderResponse>(`/marketplace/orders/${orderId}/verify-otp`, undefined, { params: { otp } })),
    getMySettlements: (page = 0, size = 25) => client.get<PageResponse<VendorSettlementSummary>>("/marketplace/settlements/mine", { params: { page, size } }),
    validateCoupon: async (code, subtotal) => {
      try {
        const response = await client.post<{
          code: string;
          description: string;
          discountType: MarketplaceCoupon["discountType"];
          discountValue: number;
          minOrderAmount?: number | null;
          maxDiscountAmount?: number | null;
          validTo: string;
          calculatedDiscount?: number | null;
        }>("/marketplace/coupons/validate", { code, subtotal });
        return {
          valid: true,
          discount: Number(response.calculatedDiscount ?? 0),
          coupon: {
            code: response.code,
            description: response.description,
            discountType: response.discountType,
            discountValue: Number(response.discountValue),
            minOrderAmount: Number(response.minOrderAmount ?? 0),
            maxDiscount: response.maxDiscountAmount == null ? undefined : Number(response.maxDiscountAmount),
            validUntil: response.validTo,
          },
        };
      } catch (error) {
        return { valid: false, discount: 0, message: error instanceof Error ? error.message : undefined };
      }
    },
  };
}
