import type {
  ListingResponse,
  WishlistResponse,
  OrderResponse,
  DonationResponse,
  LostAndFoundResponse,
  ReviewResponse,
  ReviewStats,
} from "../../../services/marketplace/listingService";
import type { PaginatedResponse } from "../../../types/api";

const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

export const MOCK_LISTINGS: ListingResponse[] = [];

export const MOCK_WISHLIST: WishlistResponse[] = [];

export const MOCK_ORDERS: OrderResponse[] = [];

export const MOCK_OFFERS: any[] = [];

export const MOCK_REPORTS: any[] = [];

export const MOCK_DONATIONS: DonationResponse[] = [];

export const MOCK_LOST_AND_FOUND: LostAndFoundResponse[] = [];

export const MOCK_REVIEWS: ReviewResponse[] = [];

export const MOCK_REVIEW_STATS: ReviewStats = {
  averageRating: 0,
  totalReviews: 0,
};

export const MOCK_MY_LISTINGS: ListingResponse[] = [];

export const MOCK_REQUESTS: any[] = [];

export const MOCK_GROUP_ORDERS: any[] = [];

export const MOCK_COUPONS: any[] = [];

export const MOCK_DISPUTES: any[] = [];

export const MOCK_AUDIT_LOGS: any[] = [];

export const MOCK_FESTIVAL_ITEMS: any[] = [];

export const MOCK_SELLER_ANALYTICS = {
  activeListings: 0,
  offersReceived: 0,
  ordersCount: 0,
  completedTransactions: 0,
  totalRevenue: 0,
  viewsCount: 0,
  wishlistSaves: 0,
  averageRating: 0,
  responseRatePercent: 0,
};

export function paginate<T>(items: T[], page: number, size: number): PaginatedResponse<T> {
  const start = page * size;
  const content = items.slice(start, start + size);
  const totalPages = Math.ceil(items.length / size);
  return {
    content,
    totalElements: items.length,
    totalPages,
    number: page,
    size,
    first: page === 0,
    last: page >= totalPages - 1,
  };
}

export const USE_MOCK_DATA = false;

