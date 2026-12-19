import { apiClient } from "../common/apiClient";
import type { PaginatedResponse } from "../../types/api";

/**
 * Mapped to Database Table: `marketplace_listings`
 * Java Entity: `com.mana.community.marketplace.entity.MarketListing`
 */
export interface ListingResponse {
  id: number;
  title: string;
  description: string;
  price: number;
  priceUnit: string;
  category: string;
  condition?: "NEW" | "LIKE_NEW" | "GOOD" | "FAIR";
  warranty?: string;
  status: string;
  transactionMode: string;
  visibility: string;
  location: string;
  imageUrls: string[];
  /** Units left; absent on sample data. */
  availableQuantity?: number;
  seller: { id: number; fullName: string; verified: boolean };
  communityId: number;
  createdAt: string;
  updatedAt: string;
}
export type MarketListingResponse = ListingResponse;

/**
 * Mapped to Java DTO: `com.mana.community.marketplace.dto.request.MarketListingRequest`
 */
export interface ListingRequest {
  title: string;
  description?: string;
  price: number;
  priceUnit?: string;
  category: string;
  condition?: "NEW" | "LIKE_NEW" | "GOOD" | "FAIR";
  warranty?: string;
  transactionMode?: string;
  visibility?: string;
  location?: string;
  imageUrls?: string[];
}
export type MarketListingRequest = ListingRequest;

/**
 * Mapped to Database Table: `marketplace_listing_categories`
 * Java Entity: `com.mana.community.marketplace.entity.MarketListingCategory`
 */
export interface CategoryResponse {
  id: number;
  name: string;
  slug: string;
  icon: string;
  parentId: number | null;
  parentName: string | null;
  sortOrder: number;
  active: boolean;
}
export type MarketCategoryResponse = CategoryResponse;

export interface WishlistResponse {
  id: number;
  listingId: number;
  listingTitle: string;
  listingPrice: number;
  listingCategory: string;
  listingStatus: string;
  listingImageUrl: string | null;
  sellerName: string;
  sellerId?: number;
  addedAt: string;
}

export interface ReviewRequest {
  listingId: number;
  rating: number;
  comment?: string;
}

export interface ReviewResponse {
  id: number;
  listingId: number;
  listingTitle: string;
  reviewer: { id: number; fullName: string; verified: boolean };
  rating: number;
  comment: string;
  sellerReply: string | null;
  createdAt: string;
}

export interface ReviewStats {
  averageRating: number;
  totalReviews: number;
}

/**
 * Mirrors Java `MarketOrderRequest`. One request is one order from ONE seller; a cart with several
 * sellers is split into one request per seller by the caller.
 */
export interface OrderRequest {
  sellerId: number;
  items: { listingId: number; quantity: number; unitPrice: number }[];
  /** Required by the API, but the server re-prices the order from the listings. */
  totalAmount: number;
  deliveryFee?: number;
  couponCode?: string;
  paymentMethod?: "UPI" | "CARD" | "NET_BANKING" | "CASH_ON_HANDOVER" | "WALLET";
  deliveryMode?: "DOORSTEP" | "CLUBHOUSE_PICKUP" | "GATE_HANDOVER";
  deliveryAddress?: string;
  notes?: string;
}

export interface OrderResponse {
  id: number;
  orderNumber: string;
  buyer: { id: number; fullName: string };
  seller: { id: number; fullName: string; verified: boolean };
  status: string;
  totalAmount: number;
  notes: string;
  deliveryAddress: string;
  deliveryMethod?: string;
  paymentMode?: string;
  paymentStatus?: "PAID" | "PENDING" | "REFUNDED" | "FAILED";
  /** Only present in the response that placed the order; later it can be re-issued with `issueHandoverPin`. */
  pickupOtp?: string;
  subtotalAmount?: number;
  discountAmount?: number;
  deliveryFee?: number;
  couponCode?: string | null;
  /** Handover pass state (ACTIVE until the seller enters the buyer's PIN). */
  handoverStatus?: string;
  items: OrderItemResponse[];
  createdAt: string;
  updatedAt: string;
}

/** True when the buyer still has to pay this order online (not cash, not paid, not closed). */
export function isAwaitingOnlinePayment(order: Pick<OrderResponse, "paymentMode" | "paymentStatus" | "status">): boolean {
  return order.paymentMode !== "CASH_ON_HANDOVER"
    && order.paymentStatus !== "PAID" && order.paymentStatus !== "REFUNDED"
    && !["CANCELLED", "COMPLETED", "REFUNDED"].includes(order.status);
}

const DELIVERY_MODE_TO_METHOD: Record<string, string> = {
  DOORSTEP: "DOORSTEP_DELIVERY",
  CLUBHOUSE_PICKUP: "CLUBHOUSE",
  GATE_HANDOVER: "GATE_SECURITY",
};

/**
 * The API describes an order flat (`buyerName`, `sellerId`, `paymentMethod`, `deliveryMode`, `pass`);
 * the screens use nested buyer/seller objects and `paymentMode`/`deliveryMethod`. Anything already in
 * the screens' shape (sample data) passes through untouched.
 */
export function normalizeOrder(raw: any): OrderResponse {
  if (raw && raw.buyer && raw.seller) return raw as OrderResponse;
  return {
    id: raw.id,
    orderNumber: raw.orderNumber,
    buyer: { id: raw.buyerId, fullName: raw.buyerName ?? "Neighbor" },
    seller: { id: raw.sellerId, fullName: raw.sellerName ?? "Neighbor", verified: true },
    status: raw.status,
    totalAmount: Number(raw.totalAmount),
    subtotalAmount: raw.subtotalAmount != null ? Number(raw.subtotalAmount) : undefined,
    discountAmount: raw.discountAmount != null ? Number(raw.discountAmount) : undefined,
    deliveryFee: raw.deliveryFee != null ? Number(raw.deliveryFee) : undefined,
    couponCode: raw.couponCode ?? null,
    notes: raw.notes ?? "",
    deliveryAddress: raw.deliveryAddress ?? "",
    deliveryMethod: DELIVERY_MODE_TO_METHOD[raw.deliveryMode] ?? raw.deliveryMode,
    paymentMode: raw.paymentMethod,
    paymentStatus: raw.paymentStatus,
    pickupOtp: raw.pass?.otpPin ?? undefined,
    handoverStatus: raw.pass?.status ?? undefined,
    items: (raw.items ?? []).map((i: any) => ({
      id: i.id,
      listingId: i.listingId,
      listingTitle: i.listingTitle,
      quantity: i.quantity,
      unitPrice: Number(i.unitPrice),
      imageUrl: i.imageUrl ?? null,
    })),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export interface OrderItemResponse {
  id: number;
  listingId: number;
  listingTitle: string;
  quantity: number;
  unitPrice: number;
  imageUrl: string | null;
}

export interface OfferRequest {
  listingId: number;
  offerPrice: number;
  note?: string;
}

export interface OfferResponse {
  id: number;
  listingId: number;
  listingTitle: string;
  originalPrice: number;
  offerPrice: number;
  buyer: { id: number; fullName: string; verified?: boolean };
  sellerId: number;
  status: "PENDING" | "ACCEPTED" | "DECLINED" | "COUNTERED";
  counterPrice?: number;
  note?: string;
  createdAt: string;
}

export interface ReportedListingResponse {
  id: number;
  listingId: number;
  listingTitle: string;
  sellerName: string;
  category: string;
  price: number;
  reason: string;
  details?: string;
  reportedBy: string;
  createdAt: string;
  status: "PENDING_REVIEW" | "DISMISSED" | "ACTION_TAKEN";
}

export interface DonationRequest {
  title: string;
  description?: string;
  category: string;
  condition?: string;
  imageUrl?: string;
}

export interface DonationResponse {
  id: number;
  title: string;
  description: string;
  category: string;
  condition: string;
  status: string;
  imageUrl: string | null;
  donor: { id: number; fullName: string };
  communityId: number;
  claimedByName: string | null;
  createdAt: string;
}

export interface LostAndFoundRequest {
  title: string;
  description?: string;
  type: "LOST" | "FOUND";
  category?: string;
  imageUrl?: string;
  location?: string;
  dateOccurred?: string;
}

export interface LostAndFoundResponse {
  id: number;
  title: string;
  description: string;
  type: string;
  category: string;
  imageUrl: string | null;
  location: string;
  dateOccurred: string | null;
  status: string;
  reporter: { id: number; fullName: string };
  communityId: number;
  createdAt: string;
}

export const listingService = {
  async getListings(
    category?: string, search?: string, page = 0, size = 12,
    opts: { minPrice?: number; maxPrice?: number; sellerId?: number; sort?: "newest" | "price_asc" | "price_desc" } = {},
  ): Promise<PaginatedResponse<ListingResponse>> {
    const params = new URLSearchParams();
    if (category && category !== "All") params.set("category", category);
    if (search) params.set("search", search);
    if (opts.minPrice !== undefined) params.set("minPrice", String(opts.minPrice));
    if (opts.maxPrice !== undefined) params.set("maxPrice", String(opts.maxPrice));
    if (opts.sellerId !== undefined) params.set("sellerId", String(opts.sellerId));
    if (opts.sort && opts.sort !== "newest") params.set("sort", opts.sort);
    params.set("page", String(page));
    params.set("size", String(size));
    return apiClient.get<PaginatedResponse<ListingResponse>>(`/marketplace/listings?${params.toString()}`);
  },

  async getMyListings(): Promise<ListingResponse[]> {
    return apiClient.get<ListingResponse[]>("/marketplace/listings/mine");
  },

  async getById(id: number): Promise<ListingResponse> {
    return apiClient.get<ListingResponse>(`/marketplace/listings/${id}`);
  },

  async create(data: ListingRequest): Promise<ListingResponse> {
    return apiClient.post<ListingResponse>("/marketplace/listings", data);
  },

  async update(id: number, data: ListingRequest): Promise<ListingResponse> {
    return apiClient.put<ListingResponse>(`/marketplace/listings/${id}`, data);
  },

  async updateStatus(id: number, status: string): Promise<void> {
    await apiClient.put<void>(`/marketplace/listings/${id}/status?status=${status}`, {});
  },

  async deleteListing(id: number): Promise<void> {
    await apiClient.delete<void>(`/marketplace/listings/${id}`);
  },
};

export const offerService = {
  async submitOffer(data: OfferRequest): Promise<OfferResponse> {
    return apiClient.post<OfferResponse>(`/marketplace/offers/listing/${data.listingId}`, {
      offeredPrice: data.offerPrice,
      message: data.note,
    });
  },
  async getOffersForMyListings(): Promise<OfferResponse[]> {
    return apiClient.get<OfferResponse[]>("/marketplace/offers/received");
  },
  async getMySentOffers(): Promise<OfferResponse[]> {
    return apiClient.get<OfferResponse[]>("/marketplace/offers/sent");
  },
  async respondToOffer(offerId: number, status: "ACCEPTED" | "DECLINED", counterPrice?: number): Promise<OfferResponse> {
    const params = new URLSearchParams({
      action: counterPrice ? "COUNTER" : status === "ACCEPTED" ? "ACCEPT" : "DECLINE",
    });
    if (counterPrice) params.set("counterPrice", String(counterPrice));
    return apiClient.put<OfferResponse>(`/marketplace/offers/${offerId}/respond?${params.toString()}`, {});
  },
};

export interface ModerationReport {
  id: number;
  listingId: number;
  listingTitle: string;
  reporterName: string;
  reason: string;
  details?: string;
  status: "PENDING" | "REVIEWED" | "DISMISSED" | "ACTION_TAKEN";
  createdAt: string;
}

export const moderationService = {
  async reportListing(listingId: number, reason: string, details?: string): Promise<void> {
    await apiClient.post<void>("/marketplace/admin/moderation/report", { listingId, reason, details });
  },
  /** Reports waiting for a moderator (admin only). */
  async getPendingReports(page = 0, size = 20): Promise<PaginatedResponse<ModerationReport>> {
    return apiClient.get<PaginatedResponse<ModerationReport>>(`/marketplace/admin/moderation/reports?page=${page}&size=${size}`);
  },
  /** DISMISSED closes the report; ACTION_TAKEN also takes the listing down on the server. */
  async moderate(reportId: number, status: "DISMISSED" | "ACTION_TAKEN", actionTaken?: string): Promise<ModerationReport> {
    return apiClient.put<ModerationReport>(`/marketplace/admin/moderation/reports/${reportId}`, { status, actionTaken });
  },
};

export const categoryService = {
  async getCategories(): Promise<CategoryResponse[]> {
    return apiClient.get<CategoryResponse[]>("/marketplace/categories");
  },
  async create(data: { name: string; icon?: string; parentId?: number; sortOrder?: number }): Promise<CategoryResponse> {
    return apiClient.post<CategoryResponse>("/marketplace/categories", data);
  },
};

export const wishlistService = {
  async getMyWishlist(): Promise<WishlistResponse[]> {
    return apiClient.get<WishlistResponse[]>("/marketplace/wishlist");
  },
  async add(listingId: number): Promise<WishlistResponse> {
    return apiClient.post<WishlistResponse>(`/marketplace/wishlist/${listingId}`, {});
  },
  async remove(listingId: number): Promise<void> {
    await apiClient.delete<void>(`/marketplace/wishlist/${listingId}`);
  },
  async check(listingId: number): Promise<{ wishlisted: boolean }> {
    return apiClient.get<{ wishlisted: boolean }>(`/marketplace/wishlist/check/${listingId}`);
  },
};

export const reviewService = {
  async getListingReviews(listingId: number, page = 0, size = 10): Promise<PaginatedResponse<ReviewResponse>> {
    const all = await apiClient.get<ReviewResponse[]>(`/marketplace/reviews/listing/${listingId}`);
    return {
      content: all.slice(page * size, (page + 1) * size),
      totalElements: all.length,
      totalPages: Math.ceil(all.length / size),
      number: page,
      size,
    } as PaginatedResponse<ReviewResponse>;
  },
  async create(data: ReviewRequest): Promise<ReviewResponse> {
    return apiClient.post<ReviewResponse>("/marketplace/reviews", data);
  },
  async addSellerReply(reviewId: number, reply: string): Promise<ReviewResponse> {
    return apiClient.post<ReviewResponse>(`/marketplace/reviews/${reviewId}/reply`, { reply });
  },
  async getListingStats(listingId: number): Promise<ReviewStats> {
    const all = await apiClient.get<ReviewResponse[]>(`/marketplace/reviews/listing/${listingId}`);
    const total = all.reduce((sum, review) => sum + review.rating, 0);
    return { averageRating: all.length ? total / all.length : 0, totalReviews: all.length };
  },
};

export const orderService = {
  async getMyOrders(page = 0, size = 10): Promise<PaginatedResponse<OrderResponse>> {
    const res = await apiClient.get<PaginatedResponse<any>>(`/marketplace/orders/purchases?page=${page}&size=${size}`);
    return { ...res, content: res.content.map(normalizeOrder) };
  },
  async getSellerOrders(page = 0, size = 10): Promise<PaginatedResponse<OrderResponse>> {
    const res = await apiClient.get<PaginatedResponse<any>>(`/marketplace/orders/sales?page=${page}&size=${size}`);
    return { ...res, content: res.content.map(normalizeOrder) };
  },
  async getById(id: number): Promise<OrderResponse> {
    return normalizeOrder(await apiClient.get<any>(`/marketplace/orders/${id}`));
  },
  async create(data: OrderRequest): Promise<OrderResponse> {
    return normalizeOrder(await apiClient.post<any>("/marketplace/orders", data));
  },
  async updateStatus(id: number, status: string): Promise<OrderResponse> {
    return normalizeOrder(await apiClient.put<any>(`/marketplace/orders/${id}/status?status=${status}`, {}));
  },
  /** The seller confirms handover with the PIN the buyer reads out; the server marks the order DELIVERED. */
  async verifyOtp(orderId: number, otp: string): Promise<OrderResponse> {
    return normalizeOrder(await apiClient.post<any>(`/marketplace/orders/${orderId}/verify-otp?otp=${encodeURIComponent(otp)}`, {}));
  },
  /** The buyer asks for a handover PIN. It replaces any earlier one, which stops working. */
  async issueHandoverPin(orderId: number): Promise<{ otpPin: string; expiresAt: string }> {
    return apiClient.post<{ otpPin: string; expiresAt: string }>(`/marketplace/orders/${orderId}/handover-pin`, {});
  },
  async cancel(id: number): Promise<void> {
    await apiClient.put<void>(`/marketplace/orders/${id}/status?status=CANCELLED`, {});
  },
};

export const donationService = {
  async getCommunityDonations(page = 0, size = 12): Promise<PaginatedResponse<DonationResponse>> {
    return apiClient.get<PaginatedResponse<DonationResponse>>(`/marketplace/donations?page=${page}&size=${size}`);
  },
  async getMyDonations(): Promise<DonationResponse[]> {
    return apiClient.get<DonationResponse[]>("/marketplace/donations/mine");
  },
  async create(data: DonationRequest): Promise<DonationResponse> {
    return apiClient.post<DonationResponse>("/marketplace/donations", data);
  },
  async claim(id: number): Promise<DonationResponse> {
    return apiClient.post<DonationResponse>(`/marketplace/donations/${id}/claim`, {});
  },
  async deleteDonation(id: number): Promise<void> {
    await apiClient.delete<void>(`/marketplace/donations/${id}`);
  },
};

export const lostAndFoundService = {
  async getPosts(type?: string, page = 0, size = 12): Promise<PaginatedResponse<LostAndFoundResponse>> {
    const params = new URLSearchParams();
    if (type) params.set("type", type);
    params.set("page", String(page));
    params.set("size", String(size));
    return apiClient.get<PaginatedResponse<LostAndFoundResponse>>(`/marketplace/lost-and-found?${params.toString()}`);
  },
  async create(data: LostAndFoundRequest): Promise<LostAndFoundResponse> {
    return apiClient.post<LostAndFoundResponse>("/marketplace/lost-and-found", data);
  },
  async resolve(id: number): Promise<LostAndFoundResponse> {
    return apiClient.put<LostAndFoundResponse>(`/marketplace/lost-and-found/${id}/resolve`, {});
  },
};

export interface ProductRequestItem {
  id: number;
  title: string;
  category: string;
  description: string;
  budget: number;
  neededBy: string;
  requester: { id: number; fullName: string; tower: string; verified: boolean };
  status: "OPEN" | "RESPONDED" | "NEGOTIATING" | "FULFILLED" | "EXPIRED" | "CANCELLED";
  responsesCount: number;
  responses?: {
    id: number;
    seller: { id: number; fullName: string; verified: boolean };
    offeredPrice: number;
    message: string;
    createdAt: string;
  }[];
  createdAt: string;
}

export interface GroupOrderTier {
  minQuantity: number;
  discountedPrice: number;
}

export interface GroupOrderItem {
  id: number;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
  regularPrice: number;
  tiers: GroupOrderTier[];
  currentQuantity: number;
  targetQuantity: number;
  closesAt: string;
  supplierName: string;
  status: "OPEN" | "MINIMUM_REACHED" | "CLOSED" | "ORDERED" | "FULFILLED" | "CANCELLED";
  participantsCount: number;
}

export interface CouponItem {
  code: string;
  discountType: "PERCENTAGE" | "FIXED" | "FREE_DELIVERY";
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number;
  validUntil: string;
  description: string;
}

export interface DisputeItem {
  id: number;
  orderNumber: string;
  orderId: number;
  complainant: { id: number; fullName: string; tower: string };
  respondent: { id: number; fullName: string };
  reason: "ITEM_NOT_RECEIVED" | "WRONG_ITEM" | "DAMAGED_ITEM" | "PAYMENT_ISSUE" | "SELLER_NO_SHOW" | "BUYER_NO_SHOW" | "SERVICE_NOT_COMPLETED" | "RENTAL_DAMAGE" | "DEPOSIT_DISPUTE" | "OTHER";
  description: string;
  evidenceUrls?: string[];
  claimAmount: number;
  refundAmount?: number;
  status: "OPEN" | "UNDER_REVIEW" | "RESOLVED_REFUNDED" | "RESOLVED_DISMISSED" | "CLOSED";
  adminNotes?: string;
  createdAt: string;
}

export interface MarketplaceAuditLog {
  id: number;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string | number;
  details: string;
  timestamp: string;
}

export interface SellerAnalytics {
  activeListings: number;
  offersReceived: number;
  ordersCount: number;
  completedTransactions: number;
  totalRevenue: number;
  viewsCount: number;
  wishlistSaves: number;
  averageRating: number;
  responseRatePercent: number;
}

export const requestService = {
  async getRequests(): Promise<ProductRequestItem[]> {
    return apiClient.get<ProductRequestItem[]>("/marketplace/requests");
  },
  async createRequest(data: { title: string; category: string; description: string; budget: number; neededBy: string }): Promise<ProductRequestItem> {
    return apiClient.post<ProductRequestItem>("/marketplace/requests", data);
  },
  async submitOffer(requestId: number, data: { offeredPrice: number; message: string }): Promise<void> {
    await apiClient.post<void>(`/marketplace/requests/${requestId}/offers`, data);
  },
};

export const groupOrderService = {
  async getGroupOrders(): Promise<GroupOrderItem[]> {
    return apiClient.get<GroupOrderItem[]>("/marketplace/group-orders");
  },
  async joinGroupOrder(groupOrderId: number, quantity: number): Promise<{ success: boolean; message: string }> {
    return apiClient.post<{ success: boolean; message: string }>(`/marketplace/group-orders/${groupOrderId}/join`, { quantity });
  },
};

export const couponService = {
  /**
   * The API answers with the coupon on success and an error status (404 unknown/expired, 400 minimum
   * not met or limit reached) otherwise, so errors are turned into `valid: false` with their message.
   */
  async validateCoupon(code: string, orderSubtotal: number): Promise<{ valid: boolean; coupon?: CouponItem; discount: number; message?: string }> {
    try {
      const res = await apiClient.post<{
        code: string; description: string; discountType: CouponItem["discountType"];
        discountValue: number; minOrderAmount?: number | null; maxDiscountAmount?: number | null;
        validTo: string; calculatedDiscount?: number | null;
      }>("/marketplace/coupons/validate", { code, subtotal: orderSubtotal });
      return {
        valid: true,
        discount: Number(res.calculatedDiscount ?? 0),
        coupon: {
          code: res.code,
          description: res.description,
          discountType: res.discountType,
          discountValue: Number(res.discountValue),
          minOrderAmount: Number(res.minOrderAmount ?? 0),
          maxDiscount: res.maxDiscountAmount != null ? Number(res.maxDiscountAmount) : undefined,
          validUntil: res.validTo,
        },
      };
    } catch (e) {
      return { valid: false, discount: 0, message: e instanceof Error ? e.message : undefined };
    }
  },
};

export const disputeService = {
  async getDisputes(): Promise<DisputeItem[]> {
    return apiClient.get<DisputeItem[]>("/marketplace/disputes");
  },
  async createDispute(data: { orderId: number; orderNumber: string; reason: string; description: string; claimAmount: number; evidenceUrls?: string[] }): Promise<DisputeItem> {
    return apiClient.post<DisputeItem>("/marketplace/disputes", data);
  },
  async resolveDispute(disputeId: number, status: string, refundAmount?: number, adminNotes?: string): Promise<void> {
    await apiClient.put<void>(`/marketplace/disputes/${disputeId}/resolve`, { status, refundAmount, adminNotes });
  },
};

export interface MarketplaceMetrics {
  totalGmv: number;
  totalOrders: number;
  activeListings: number;
  openDisputes: number;
  pendingReports: number;
  activeGroupOrders: number;
}

export const adminMarketplaceService = {
  /** The server answers with a page of `{ targetEntity, targetId, createdAt, … }`; the screen wants `MarketplaceAuditLog`. */
  async getAuditLogs(page = 0, size = 20): Promise<MarketplaceAuditLog[]> {
    const res = await apiClient.get<PaginatedResponse<any>>(`/marketplace/admin/audit-logs?page=${page}&size=${size}`);
    return (res.content ?? []).map((l: any) => ({
      id: l.id,
      actorName: l.actorName ?? "System",
      actorRole: l.actorRole ?? "",
      action: l.action,
      entityType: l.targetEntity ?? "",
      entityId: l.targetId ?? "",
      details: l.details ?? "",
      timestamp: l.createdAt ? new Date(l.createdAt).toLocaleString() : "",
    }));
  },
  async getMetrics(): Promise<MarketplaceMetrics> {
    return apiClient.get<MarketplaceMetrics>("/marketplace/admin/metrics");
  },
};

export const privacyService = {
  async requestDataDeletion(reason: string): Promise<{ success: boolean; requestId: number; message: string }> {
    return apiClient.post<{ success: boolean; requestId: number; message: string }>("/marketplace/privacy/deletion-request", { reason });
  },
};

// ── Market* Prefixed Service Aliases (matching Backend Java Service Naming) ──
export const MarketListingService = listingService;
export const MarketOfferService = offerService;
export const MarketModerationService = moderationService;
export const MarketCategoryService = categoryService;
export const MarketWishlistService = wishlistService;
export const MarketReviewService = reviewService;
export const MarketOrderService = orderService;
export const MarketDonationService = donationService;
export const MarketLostAndFoundService = lostAndFoundService;
export const MarketRequestService = requestService;
export const MarketGroupOrderService = groupOrderService;
export const MarketCouponService = couponService;
export const MarketDisputeService = disputeService;
export const MarketAdminService = adminMarketplaceService;
export const MarketPrivacyService = privacyService;
