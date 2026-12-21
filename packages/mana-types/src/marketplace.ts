/** Resident-facing marketplace wishlist contract returned by the shared API. */
export interface MarketplaceWishlistItem {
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

export interface MarketplaceListing {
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
  availableQuantity?: number;
  seller: { id: number; fullName: string; verified: boolean };
  communityId: number;
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceCategory {
  id: number;
  name: string;
  slug: string;
  icon: string;
  parentId: number | null;
  parentName: string | null;
  sortOrder: number;
  active: boolean;
}

export interface MarketplaceListingSearch {
  category?: string;
  search?: string;
  page?: number;
  size?: number;
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price_asc" | "price_desc";
}

export interface MarketplaceListingRequest {
  title: string;
  description?: string;
  price: number;
  priceUnit?: string;
  category: string;
  condition?: "NEW" | "LIKE_NEW" | "GOOD" | "FAIR";
  warranty?: string;
  transactionMode?: "CHAT_ONLY" | "CHAT_CALL" | "IN_APP_PAYMENT" | "BARTER" | "FREE";
  visibility?: "COMMUNITY" | "NEARBY";
  location?: string;
  imageUrls?: string[];
}

export type MarketplacePaymentMethod = "UPI" | "CARD" | "NET_BANKING" | "CASH_ON_HANDOVER" | "WALLET";
export type MarketplaceDeliveryMode = "DOORSTEP" | "CLUBHOUSE_PICKUP" | "GATE_HANDOVER";

export interface MarketplaceOrderRequest {
  sellerId: number;
  items: { listingId: number; quantity: number; unitPrice: number }[];
  /** Required by the existing API; the backend re-prices from current listings. */
  totalAmount: number;
  deliveryFee?: number;
  couponCode?: string;
  paymentMethod?: MarketplacePaymentMethod;
  deliveryMode?: MarketplaceDeliveryMode;
  deliveryAddress?: string;
  notes?: string;
}

export interface MarketplaceOrderItem {
  id: number;
  listingId: number;
  listingTitle: string;
  quantity: number;
  unitPrice: number;
  imageUrl: string | null;
}

export interface MarketplaceOrder {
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
  pickupOtp?: string;
  subtotalAmount?: number;
  discountAmount?: number;
  deliveryFee?: number;
  couponCode?: string | null;
  handoverStatus?: string;
  items: MarketplaceOrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceCoupon {
  code: string;
  discountType: "PERCENTAGE" | "FIXED" | "FREE_DELIVERY";
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number;
  validUntil: string;
  description: string;
}

export interface MarketplaceCouponValidation {
  valid: boolean;
  coupon?: MarketplaceCoupon;
  discount: number;
  message?: string;
}

export interface MarketplaceCheckoutOptions {
  gatewayOptions: string[];
  manualPaymentEnabled: boolean;
  manualPaymentModes: string[];
  defaultGateway: string;
  paymentInstructions: string | null;
  convenienceFeePercent: number;
  maxTransactionAmount: number | null;
}

/** Sanitized view of the authenticated seller's own store profile. */
export interface VendorStoreProfile {
  id: number;
  sellerName: string;
  businessName?: string | null;
  sellerType?: string | null;
  storeDescription?: string | null;
  kycStatus?: string | null;
  isActive?: boolean | null;
  isOpen?: boolean | null;
  rating?: number | null;
  totalReviews?: number | null;
  totalOrdersCompleted?: number | null;
}
