import { describe, it, expect, vi } from "vitest";

// A plain function rather than vi.fn(): this vitest version fails a test whenever a spy throws,
// even when the code under test handles it, and the error path is exactly what is checked here.
const calls: unknown[][] = [];
let respond: () => Promise<unknown> = async () => ({});
vi.mock("../common/apiClient", () => ({
  apiClient: { post: (...args: unknown[]) => { calls.push(args); return respond(); } },
}));

import { couponService } from "./listingService";

const percentCoupon = {
  code: "WELCOME10", description: "10% off", discountType: "PERCENTAGE", discountValue: 10,
  minOrderAmount: null, maxDiscountAmount: 50, validTo: "2030-01-01T00:00:00", calculatedDiscount: 35,
};

describe("couponService.validateCoupon", () => {
  it("sends the subtotal under the name the API expects", async () => {
    calls.length = 0;
    respond = async () => percentCoupon;
    await couponService.validateCoupon("WELCOME10", 350);
    expect(calls[0]).toEqual(["/marketplace/coupons/validate", { code: "WELCOME10", subtotal: 350 }]);
  });

  it("maps the API's flat coupon into the cart's coupon shape", async () => {
    respond = async () => percentCoupon;
    const res = await couponService.validateCoupon("WELCOME10", 350);
    expect(res.valid).toBe(true);
    expect(res.discount).toBe(35);
    expect(res.coupon).toEqual({
      code: "WELCOME10", description: "10% off", discountType: "PERCENTAGE", discountValue: 10,
      minOrderAmount: 0, maxDiscount: 50, validUntil: "2030-01-01T00:00:00",
    });
  });

  it("turns an API error into an invalid result carrying its message", async () => {
    respond = async () => { throw new Error("Coupon code not found or expired"); };
    const res = await couponService.validateCoupon("NOPE", 100);
    expect(res).toEqual({ valid: false, discount: 0, message: "Coupon code not found or expired" });
  });
});
