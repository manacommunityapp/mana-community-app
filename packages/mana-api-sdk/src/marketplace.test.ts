import { describe, expect, it, vi } from "vitest";
import { createMarketplaceApi, MARKETPLACE_ENDPOINTS } from "./marketplace";
import type { ApiClient } from "./http";

describe("@manacommunityapp/api-sdk marketplace API", () => {
  it("uses the shared wishlist routes for reads and mutations", async () => {
    const item = { id: 1, listingId: 21, listingTitle: "Lamp", listingPrice: 1200 };
    const client = {
      get: vi.fn().mockResolvedValue([item]),
      post: vi.fn().mockResolvedValue(item),
      delete: vi.fn().mockResolvedValue(undefined),
    } as unknown as ApiClient;
    const marketplace = createMarketplaceApi(client);

    expect(await marketplace.getWishlist()).toEqual([item]);
    expect(await marketplace.addToWishlist(21)).toEqual(item);
    await marketplace.removeFromWishlist(21);

    expect(client.get).toHaveBeenCalledWith(MARKETPLACE_ENDPOINTS.wishlist);
    expect(client.post).toHaveBeenCalledWith(`${MARKETPLACE_ENDPOINTS.wishlist}/21`, {});
    expect(client.delete).toHaveBeenCalledWith(`${MARKETPLACE_ENDPOINTS.wishlist}/21`);
  });

  it("loads server-configured checkout options before enabling wallet payment", async () => {
    const options = {
      gatewayOptions: ["MANA_PAY"],
      manualPaymentEnabled: true,
      manualPaymentModes: ["CASH_ON_HANDOVER"],
      defaultGateway: "MANA_PAY",
      paymentInstructions: null,
      convenienceFeePercent: 0,
      maxTransactionAmount: null,
    };
    const client = { get: vi.fn().mockResolvedValue(options) } as unknown as ApiClient;

    expect(await createMarketplaceApi(client).getCheckoutOptions()).toEqual(options);
    expect(client.get).toHaveBeenCalledWith("/payments/checkout-options");
  });

  it("uses the shared listing and category endpoints with typed filters", async () => {
    const response = { content: [], totalElements: 0, totalPages: 0, number: 0, size: 12, first: true, last: true, empty: true };
    const client = { get: vi.fn().mockResolvedValue(response) } as unknown as ApiClient;
    const marketplace = createMarketplaceApi(client);

    expect(await marketplace.getListings({ category: "Jewellery", search: "ring", page: 2, size: 6, sort: "price_asc" })).toEqual(response);
    await marketplace.getListing(71);
    await marketplace.getCategories();

    expect(client.get).toHaveBeenNthCalledWith(1, "/marketplace/listings", {
      params: { category: "Jewellery", search: "ring", page: 2, size: 6, minPrice: undefined, maxPrice: undefined, sort: "price_asc" },
    });
    expect(client.get).toHaveBeenNthCalledWith(2, "/marketplace/listings/71");
    expect(client.get).toHaveBeenNthCalledWith(3, "/marketplace/categories");
  });

  it("creates a single-seller order and normalizes the backend response", async () => {
    const request = {
      sellerId: 8,
      items: [{ listingId: 21, quantity: 2, unitPrice: 600 }],
      totalAmount: 1200,
      paymentMethod: "CASH_ON_HANDOVER" as const,
      deliveryMode: "GATE_HANDOVER" as const,
    };
    const rawOrder = {
      id: 31,
      orderNumber: "ORD-31",
      buyerId: 4,
      buyerName: "Resident",
      sellerId: 8,
      sellerName: "Shop",
      status: "PENDING",
      totalAmount: 1200,
      deliveryMode: "GATE_HANDOVER",
      paymentMethod: "CASH_ON_HANDOVER",
      pass: { otpPin: "5821", status: "ACTIVE" },
      items: [{ id: 41, listingId: 21, listingTitle: "Lamp", quantity: 2, unitPrice: "600", imageUrl: null }],
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };
    const client = { post: vi.fn().mockResolvedValue(rawOrder) } as unknown as ApiClient;

    const order = await createMarketplaceApi(client).createOrder(request);

    expect(client.post).toHaveBeenCalledWith("/marketplace/orders", request);
    expect(order).toMatchObject({
      orderNumber: "ORD-31",
      buyer: { id: 4, fullName: "Resident" },
      seller: { id: 8, fullName: "Shop", verified: true },
      deliveryMethod: "GATE_SECURITY",
      paymentMode: "CASH_ON_HANDOVER",
      pickupOtp: "5821",
      handoverStatus: "ACTIVE",
      items: [{ listingId: 21, unitPrice: 600, imageUrl: null }],
    });
  });

  it("normalizes coupon validation and returns backend errors as invalid results", async () => {
    const client = {
      post: vi.fn()
        .mockResolvedValueOnce({
          code: "SAVE10",
          description: "Ten percent off",
          discountType: "PERCENTAGE",
          discountValue: "10",
          minOrderAmount: null,
          maxDiscountAmount: "100",
          validTo: "2026-12-31",
          calculatedDiscount: "50",
        })
        .mockRejectedValueOnce(new Error("Coupon expired")),
    } as unknown as ApiClient;
    const marketplace = createMarketplaceApi(client);

    expect(await marketplace.validateCoupon("SAVE10", 500)).toMatchObject({
      valid: true,
      discount: 50,
      coupon: { code: "SAVE10", discountValue: 10, minOrderAmount: 0, maxDiscount: 100 },
    });
    expect(await marketplace.validateCoupon("OLD", 500)).toEqual({ valid: false, discount: 0, message: "Coupon expired" });
  });
});
