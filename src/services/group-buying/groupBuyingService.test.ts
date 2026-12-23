import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../common/apiClient", () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }));

import { apiClient } from "../common/apiClient";
import { groupBuyingService } from "./groupBuyingService";

describe("backend demand board contracts", () => {
  beforeEach(() => vi.resetAllMocks());

  it("maps offer IDs and prices without fabricating identity, ratings, dates or scores", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([{ id: "31", title: "Rice", category: "Groceries", upvotes: 3, status: "OPEN", vendorOffers: [{ id: "77", vendorId: "VND-4", vendorName: "Local vendor", offeredPrice: "275", minimumQty: 2, vendorRating: null, terms: "Collect at the desk" }] }]);
    const [demand] = await groupBuyingService.fetchDemandBoard();
    expect(demand.vendorOffers).toEqual([{ id: "77", vendorId: "VND-4", vendorName: "Local vendor", price: 275, moq: 2, rating: undefined, deliveryDate: undefined, terms: "Collect at the desk" }]);
    expect(demand.createdAt).toBeUndefined();
    expect(demand.requestedBy).toBeUndefined();
  });

  it("propagates list, creation, vote and acceptance failures without synthetic results", async () => {
    vi.mocked(apiClient.get).mockRejectedValue(new Error("Read rejected"));
    vi.mocked(apiClient.post).mockRejectedValue(new Error("Write rejected"));
    await expect(groupBuyingService.fetchDemandBoard()).rejects.toThrow("Read rejected");
    await expect(groupBuyingService.createDemand({ title: "Rice", category: "Groceries" })).rejects.toThrow("Write rejected");
    await expect(groupBuyingService.upvoteDemand("31")).rejects.toThrow("Write rejected");
    await expect(groupBuyingService.acceptVendorOffer("31", "77")).rejects.toThrow("Write rejected");
  });

  it("accepts the offer reference rather than its vendor reference and uses the returned deal ID", async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({ id: "901", title: "Server-created rice deal", currentPrice: 275, vendorId: "VND-4", dealStatus: "OPEN" });
    await expect(groupBuyingService.acceptVendorOffer("31", "77")).resolves.toMatchObject({ id: "901", title: "Server-created rice deal" });
    expect(apiClient.post).toHaveBeenCalledWith("/group-buying/demand/31/offers/77/accept");
  });

  it("rejects unconfirmed create and accept responses and respects an empty board", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([]);
    await expect(groupBuyingService.fetchDemandBoard()).resolves.toEqual([]);
    vi.mocked(apiClient.post).mockResolvedValue({ success: true });
    await expect(groupBuyingService.createDemand({ title: "Rice", category: "Groceries" })).rejects.toThrow("did not confirm");
    await expect(groupBuyingService.acceptVendorOffer("31", "77")).rejects.toThrow("did not confirm");
  });
});

describe("server-backed order history, reviews and disputes", () => {
  const review = { orderId: "GB-41", dealId: "8", productRating: 4, deliveryRating: 3, comment: "Fresh rice" };
  const dispute = { orderId: "GB-41", dealId: "8", reason: "Quantity Mismatch", description: "One bag was missing", requestedResolution: "REPLACEMENT" as const };
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("localStorage", { getItem: vi.fn(() => JSON.stringify([{ id: "other-account-order" }])), setItem: vi.fn() });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("uses an empty server order list instead of another account's stale browser data", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([]);
    await expect(groupBuyingService.fetchMyOrders()).resolves.toEqual([]);
    expect(localStorage.getItem).not.toHaveBeenCalled();
    expect(apiClient.get).toHaveBeenCalledWith("/group-buying/my-orders", { bypassCache: true });
  });

  it("preserves server order fields needed by reviews and pickup without generating a token", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([{ id: 41, orderNumber: "GB-41", dealId: 8, dealTitle: "Rice bundle", unitPrice: "400.50", totalAmount: "801.00", quantity: 2, status: "PICKED_UP", paymentMethod: "CARD" }]);
    await expect(groupBuyingService.fetchMyOrder("GB-41")).resolves.toMatchObject({ id: "GB-41", orderNumber: "GB-41", dealId: "8", pricePerUnit: 400.5, totalAmount: 801, status: "PICKED_UP", paymentMethod: "CARD", qrCode: "" });
  });

  it("propagates order and dispute read failures instead of showing an empty or cached history", async () => {
    vi.mocked(apiClient.get).mockRejectedValue(new Error("History unavailable"));
    await expect(groupBuyingService.fetchMyOrders()).rejects.toThrow("History unavailable");
    await expect(groupBuyingService.fetchMyDisputes()).rejects.toThrow("History unavailable");
    expect(localStorage.getItem).not.toHaveBeenCalled();
  });

  it("sends order and deal references and waits for confirmed review and dispute responses", async () => {
    vi.mocked(apiClient.post)
      .mockResolvedValueOnce({ ...review, id: "review-1", createdAt: "2026-06-25" })
      .mockResolvedValueOnce({ ...dispute, id: "DISP-1", status: "SUBMITTED", createdAt: "2026-06-25" });
    await expect(groupBuyingService.submitReview(review)).resolves.toMatchObject({ id: "review-1" });
    await expect(groupBuyingService.raiseDispute(dispute)).resolves.toMatchObject({ id: "DISP-1", status: "SUBMITTED" });
    expect(apiClient.post).toHaveBeenNthCalledWith(1, "/group-buying/reviews", review);
    expect(apiClient.post).toHaveBeenNthCalledWith(2, "/group-buying/disputes", dispute);
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });

  it("does not report rejected or unconfirmed submissions as saved", async () => {
    vi.mocked(apiClient.post).mockRejectedValueOnce(new Error("This order already has a review."));
    await expect(groupBuyingService.submitReview(review)).rejects.toThrow("already has a review");
    vi.mocked(apiClient.post).mockRejectedValueOnce(new Error("Order belongs to a different account."));
    await expect(groupBuyingService.raiseDispute(dispute)).rejects.toThrow("different account");
    vi.mocked(apiClient.post).mockResolvedValue({ success: true });
    await expect(groupBuyingService.submitReview(review)).rejects.toThrow("did not confirm");
    await expect(groupBuyingService.raiseDispute(dispute)).rejects.toThrow("did not confirm");
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });

  it("reads persisted dispute status and vendor replies from the backend", async () => {
    const saved = { ...dispute, id: "DISP-1", status: "UNDER_REVIEW", vendorResponse: "We will replace the missing bag.", createdAt: "2026-06-25" };
    vi.mocked(apiClient.get).mockResolvedValueOnce([saved]);
    await expect(groupBuyingService.fetchMyDisputes()).resolves.toEqual([saved]);
    expect(apiClient.get).toHaveBeenCalledWith("/group-buying/disputes", { bypassCache: true });
  });
});

describe("groupBuyingService festival campaigns", () => {
  beforeEach(() => vi.resetAllMocks());

  it("loads festival deals and groups them by campaign without including regular deals", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([
      {
        id: 1,
        title: "Festival basket",
        category: "Groceries",
        currentPrice: 500,
        dealEndsAt: "2027-01-15T00:00:00.000Z",
        isFestivalDeal: true,
        festivalName: "Harvest Festival",
        festivalStartDate: "2027-01-01T00:00:00.000Z",
        festivalEndDate: "2027-01-15T00:00:00.000Z",
      },
      {
        id: 2,
        title: "Festival sweets",
        category: "Food",
        currentPrice: 250,
        dealEndsAt: "2027-01-12T00:00:00.000Z",
        isFestivalDeal: true,
        festivalName: "Harvest Festival",
      },
      { id: 3, title: "Regular deal", category: "Household", currentPrice: 100 },
    ] as never);

    await groupBuyingService.fetchDeals();

    expect(groupBuyingService.getFestivalCampaigns()).toMatchObject([
      {
        festivalName: "Harvest Festival",
        startDate: "2027-01-01T00:00:00.000Z",
        endDate: "2027-01-15T00:00:00.000Z",
        deals: [{ title: "Festival basket" }, { title: "Festival sweets" }],
      },
    ]);
  });

  it("returns no campaigns when backend deals contain no festival offers", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([
      { id: 4, title: "Regular deal", category: "Household", currentPrice: 100 },
    ] as never);

    await groupBuyingService.fetchDeals();

    expect(groupBuyingService.getFestivalCampaigns()).toEqual([]);
  });

  it("suggests only the most recently ordered active deal at its current tier price", () => {
    const orders = [
      { id: "older", dealId: "d1", dealTitle: "Old title", quantity: 1, pricePerUnit: 120, totalAmount: 120, status: "DELIVERED", orderedAt: "2026-01-01", qrCode: "q1", fulfillment: "PICKUP", paymentMethod: "UPI" },
      { id: "newer", dealId: "d1", dealTitle: "Deal title", quantity: 2, pricePerUnit: 100, totalAmount: 200, status: "DELIVERED", orderedAt: "2026-02-01", qrCode: "q2", fulfillment: "PICKUP", paymentMethod: "UPI" },
      { id: "cancelled", dealId: "d2", dealTitle: "Cancelled", quantity: 1, pricePerUnit: 50, totalAmount: 50, status: "CANCELLED", orderedAt: "2026-02-02", qrCode: "q3", fulfillment: "PICKUP", paymentMethod: "UPI" },
      { id: "ended", dealId: "d3", dealTitle: "Ended", quantity: 1, pricePerUnit: 70, totalAmount: 70, status: "DELIVERED", orderedAt: "2026-02-03", qrCode: "q4", fulfillment: "PICKUP", paymentMethod: "UPI" },
    ] as never;
    const deals = [
      { id: "d1", title: "Current title", category: "Groceries", vendor: "Market", status: "ACTIVE", currentParticipants: 2, tiers: [{ minQty: 1, maxQty: null, pricePerUnit: 90, label: "Group" }] },
      { id: "d2", title: "Cancelled deal", category: "Groceries", vendor: "Market", status: "ACTIVE", currentParticipants: 1, tiers: [{ minQty: 1, maxQty: null, pricePerUnit: 40, label: "Group" }] },
      { id: "d3", title: "Ended deal", category: "Groceries", vendor: "Market", status: "FULFILLED", currentParticipants: 1, tiers: [{ minQty: 1, maxQty: null, pricePerUnit: 60, label: "Group" }] },
    ] as never;

    expect(groupBuyingService.getBuyAgainSuggestions(orders, deals)).toEqual([
      expect.objectContaining({ dealId: "d1", title: "Current title", lastPrice: 100, currentPrice: 90, lastOrderDate: "2026-02-01" }),
    ]);
  });
});

describe("groupBuyingService monthly baskets", () => {
  beforeEach(() => vi.resetAllMocks());

  it("loads the selected community baskets and maps backend subscription fields", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([
      {
        id: "21",
        name: "Monthly Pantry",
        description: "Staple groceries for the month",
        items: [{ name: "Rice", quantity: "5 kg", price: 400 }, "Oil"],
        mrpTotal: 1200,
        groupPrice: 950,
        committedFamilies: 7,
        targetFamilies: 20,
        deliveryDate: "2026-06-25",
        isSubscribed: true,
      },
    ] as never);

    await expect(groupBuyingService.getMonthlyBaskets()).resolves.toEqual([
      expect.objectContaining({
        id: "21",
        name: "Monthly Pantry",
        items: [{ name: "Rice", qty: "5 kg", price: 400 }, "Oil"],
        regularPrice: 1200,
        totalPrice: 950,
        subscribers: 7,
        nextDelivery: "2026-06-25",
        isSubscribed: true,
      }),
    ]);
    expect(apiClient.get).toHaveBeenCalledWith("/group-buying/baskets");
  });

  it("joins a basket through the community-scoped backend endpoint", async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 21, name: "Monthly Pantry", groupPrice: 950, isSubscribed: true } as never);

    await expect(groupBuyingService.joinMonthlyBasket("21")).resolves.toMatchObject({
      id: "21",
      name: "Monthly Pantry",
      totalPrice: 950,
      isSubscribed: true,
    });
    expect(apiClient.post).toHaveBeenCalledWith("/group-buying/baskets/21/join");
  });
});

describe("groupBuyingService pickup pass", () => {
  beforeEach(() => vi.resetAllMocks());

  it("loads a pickup token and collector authorization from the signed-in user's backend orders", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([
      {
        id: 41,
        orderNumber: "GB-41",
        dealId: 8,
        dealTitle: "Rice bundle",
        quantity: 2,
        unitPrice: 400,
        totalAmount: 800,
        status: "READY_FOR_PICKUP",
        qrToken: "secure-token-41",
        pickupPoint: "Clubhouse desk",
        pickupDate: "2026-06-25T10:00:00",
        collectorName: "Asha",
        collectorRelation: "Sister",
        collectorPin: "4821",
      },
    ] as never);

    await expect(groupBuyingService.fetchPickupPass("GB-41")).resolves.toEqual({
      orderId: "GB-41",
      qrCode: "secure-token-41",
      dealTitle: "Rice bundle",
      quantity: 2,
      pickupPoint: "Clubhouse desk",
      pickupDate: "2026-06-25T10:00:00",
      authorizedCollectors: [{ name: "Asha", relation: "Sister", pin: "4821" }],
      status: "PENDING",
    });
    expect(apiClient.get).toHaveBeenCalledWith("/group-buying/my-orders");
  });

  it("authorizes a collector and verifies pickup through backend endpoints", async () => {
    vi.mocked(apiClient.post)
      .mockResolvedValueOnce({ orderNumber: "GB-41", collectorName: "Asha", collectorRelation: "Sister", collectorPin: "4821" } as never)
      .mockResolvedValueOnce({ valid: true, message: "Pickup verified", order: { id: 41, orderNumber: "GB-41", status: "PICKED_UP", qrToken: "secure-token-41" } } as never);

    await expect(groupBuyingService.authorizePickupCollector("GB-41", "Asha", "Sister")).resolves.toEqual({ name: "Asha", relation: "Sister", pin: "4821" });
    await expect(groupBuyingService.verifyPickupToken("secure-token-41", "4821")).resolves.toMatchObject({
      valid: true,
      message: "Pickup verified",
      orderDetails: { id: "GB-41", status: "PICKED_UP" },
    });
    expect(apiClient.post).toHaveBeenNthCalledWith(1, "/group-buying/orders/GB-41/authorize-collector", { name: "Asha", relation: "Sister" });
    expect(apiClient.post).toHaveBeenNthCalledWith(2, "/group-buying/orders/verify-pickup", { qrToken: "secure-token-41", collectorPin: "4821" });
  });
});

describe("groupBuyingService vendor deal profile", () => {
  beforeEach(() => vi.resetAllMocks());

  it("builds a vendor listing from active community deals and does not invent trust metrics", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([
      { id: 81, title: "Rice bundle", category: "Groceries", vendor: "Community Market", vendorId: "vendor-7", currentPrice: 420, dealStatus: "ACTIVE" },
      { id: 82, title: "Oil bundle", category: "Groceries", vendor: "Community Market", vendorId: "vendor-7", currentPrice: 280, dealStatus: "ACTIVE" },
      { id: 83, title: "Closed deal", category: "Groceries", vendor: "Community Market", vendorId: "vendor-7", currentPrice: 100, dealStatus: "FULFILLED" },
    ] as never);

    await groupBuyingService.fetchDeals();

    expect(groupBuyingService.getVendorProfile("vendor-7")).toEqual({
      id: "vendor-7",
      name: "Community Market",
      category: "Groceries",
      rating: undefined,
      products: [
        { dealId: "81", name: "Rice bundle", price: 420 },
        { dealId: "82", name: "Oil bundle", price: 280 },
      ],
    });
    expect(groupBuyingService.getVendorProfile("unknown")).toBeUndefined();
  });
});
