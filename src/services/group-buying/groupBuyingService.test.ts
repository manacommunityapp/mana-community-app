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
});
