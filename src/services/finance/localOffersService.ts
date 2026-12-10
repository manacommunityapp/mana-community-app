import { apiClient } from "../common/apiClient";

export interface OfferCategory {
  code: string;
  name: string;
}

export interface LocalBusiness {
  id: string;
  name: string;
  categoryName: string;
  phone: string | null;
  address: string | null;
  activeDealsCount: number;
}

export interface LocalOffer {
  id: string;
  businessName: string;
  title: string;
  validUntil: string;
  claimedCount: number;
  maxClaims: number | null;
}

export interface LocalCoupon {
  id: string;
  code: string;
  title: string;
  discountType: "PERCENTAGE" | "FLAT_AMOUNT";
  discountValue: number;
  validUntil: string;
}

export const localOffersService = {
  categories: () => apiClient.get<OfferCategory[]>("/offers/categories"),
  businesses: () => apiClient.get<LocalBusiness[]>("/offers/businesses"),
  offers: () => apiClient.get<LocalOffer[]>("/offers"),
  coupons: () => apiClient.get<LocalCoupon[]>("/offers/coupons"),

  addBusiness: (input: { name: string; categoryCode: string; phone?: string; address?: string }) =>
    apiClient.post<LocalBusiness>("/offers/manage/businesses", input),
  addOffer: (input: {
    businessId: number;
    title: string;
    description?: string;
    dealType: string;
    discountPercentage?: number;
    communityPrice?: number;
    originalPrice?: number;
    validUntil: string;
    maxClaims?: number;
  }) => apiClient.post<LocalOffer>("/offers/manage/offers", input),
  addCoupon: (input: { code: string; title: string; discountType: string; discountValue: number; validUntil: string }) =>
    apiClient.post<LocalCoupon>("/offers/manage/coupons", input),

  remove: (kind: "businesses" | "offers" | "coupons", id: string) => apiClient.delete(`/offers/manage/${kind}/${id}`),

  checkVoucher: (redemptionCode: string) =>
    apiClient.post<{ valid: boolean; message: string; offerTitle: string | null; residentName: string | null; claimId: string | null }>(
      "/offers/deals/qr/verify",
      { redemptionCode },
    ),
  redeem: (claimId: string) => apiClient.post(`/offers/claims/${claimId}/redeem`, {}),
};
