import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../common/apiClient", () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }));

import { apiClient } from "../common/apiClient";
import { groupBuyingService } from "./groupBuyingService";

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
