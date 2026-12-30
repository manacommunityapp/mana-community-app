import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../common/apiClient", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import { apiClient } from "../common/apiClient";
import { billerService } from "./billerService";
import { fdService } from "./fdService";
import { loanService } from "./loanService";
import { rechargeService as financeRechargeService } from "./rechargeService";
import { rechargeService as telecomRechargeService } from "../recharge/rechargeService";
import { movieService } from "../entertainment/movieService";
import { goldService } from "./goldService";
import { mutualFundService } from "./mutualFundService";

describe("Financial & booking services never fabricate success or hardcoded VPAs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects BBPS fetch/pay when server rejects instead of inventing a bill or receipt", async () => {
    vi.mocked(apiClient.post).mockRejectedValue(new Error("501 Not Implemented"));
    await expect(billerService.fetchBill("BESCOM", "123456")).rejects.toThrow();
    await expect(
      billerService.payBill({ billerId: "BESCOM", consumerId: "123456", amount: 1200, billNumber: "B1" })
    ).rejects.toThrow();
  });

  it("rejects FD & loan actions when server rejects instead of returning FD-MOCK or APP-MOCK", async () => {
    vi.mocked(apiClient.get).mockRejectedValue(new Error("404"));
    vi.mocked(apiClient.post).mockRejectedValue(new Error("404"));
    await expect(fdService.getProducts()).rejects.toThrow();
    await expect(fdService.getMyFDs()).rejects.toThrow();
    await expect(fdService.book({ product_id: "SBI_FD", principal: 10000, tenure_months: 12, rate: 6.8 })).rejects.toThrow();
    await expect(loanService.getOffers()).rejects.toThrow();
    await expect(loanService.apply({ offer_id: "HDFC_PERSONAL", amount: 50000, tenure_months: 12, rate: 10.5 })).rejects.toThrow();
  });

  it("rejects recharge & movie booking when server rejects instead of constructing @manapay/@icici/@setu VPAs", async () => {
    vi.mocked(apiClient.post).mockRejectedValue(new Error("503 Unavailable"));
    await expect(
      financeRechargeService.initiateRecharge("9876543210", "JIO", {
        id: "JIO-239",
        operatorId: "JIO",
        category: "POPULAR",
        price: 239,
        validity: "28 days",
        data: "1.5 GB/day",
        calls: "Unlimited",
        sms: "100/day",
        description: "Test",
      })
    ).rejects.toThrow();

    await expect(
      telecomRechargeService.initiateRecharge({
        mobileNumber: "9876543210",
        operatorId: "JIO",
        circle: "Karnataka",
        planId: "JIO-239",
        amount: 239,
        rechargeType: "PREPAID",
      })
    ).rejects.toThrow();

    await expect(
      movieService.bookTickets({
        showtime_id: "st-1",
        movie_id: "m1",
        seats: ["A1"],
        seat_type: "CLASSIC",
        amount: 180,
      })
    ).rejects.toThrow();
  });

  it("allows Dev sandbox gold & MF orders with null UPI intent when server returns transaction_ref", async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      upi_intent_url: null,
      phone_pe_url: null,
      transaction_ref: "MANA-GOLD-SANDBOX-1",
      grams: 1.0,
      amount: 7450,
    });
    const goldRes = await goldService.buy(7450, "24K");
    expect(goldRes.transaction_ref).toBe("MANA-GOLD-SANDBOX-1");
    expect(goldRes.upi_intent_url).toBeNull();

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      upi_intent_url: null,
      phone_pe_url: null,
      transaction_ref: "MANA-MF-SANDBOX-1",
      units: 10.0,
      amount: 1000,
    });
    const mfRes = await mutualFundService.invest("AXIS_BLUECHIP", 1000, "LUMPSUM");
    expect(mfRes.transaction_ref).toBe("MANA-MF-SANDBOX-1");
    expect(mfRes.upi_intent_url).toBeNull();
  });
});
