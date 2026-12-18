import { describe, it, expect, vi } from "vitest";

vi.mock("../common/apiClient", () => ({ apiClient: {} }));

import { normalizeOrder, isAwaitingOnlinePayment } from "./listingService";

const apiOrder = {
  id: 7, orderNumber: "ORD-260101-ABC123", buyerId: 10, buyerName: "Asha", sellerId: 20, sellerName: "Ravi",
  status: "PENDING", subtotalAmount: "5000.00", discountAmount: "125.00", deliveryFee: "30.00", totalAmount: "4905.00",
  couponCode: "SAVE50", paymentMethod: "WALLET", paymentStatus: "PENDING", deliveryMode: "GATE_HANDOVER",
  deliveryAddress: "GATE SECURITY | Tower A", notes: null,
  items: [{ id: 1, listingId: 100, listingTitle: "Bicycle", quantity: 2, unitPrice: "2500.00", imageUrl: null }],
  pass: { status: "ACTIVE", otpPin: "4821" },
  createdAt: "2026-01-01T10:00:00", updatedAt: "2026-01-01T10:00:00",
};

describe("normalizeOrder", () => {
  it("turns the API's flat order into the shape the screens use", () => {
    const o = normalizeOrder(apiOrder);
    expect(o.buyer).toEqual({ id: 10, fullName: "Asha" });
    expect(o.seller).toMatchObject({ id: 20, fullName: "Ravi" });
    expect(o.paymentMode).toBe("WALLET");
    expect(o.deliveryMethod).toBe("GATE_SECURITY");
    expect(o.totalAmount).toBe(4905);
    expect(o.discountAmount).toBe(125);
    expect(o.items[0]).toMatchObject({ listingTitle: "Bicycle", quantity: 2, unitPrice: 2500 });
  });

  it("carries the handover PIN only when the API sent one", () => {
    expect(normalizeOrder(apiOrder).pickupOtp).toBe("4821");
    expect(normalizeOrder({ ...apiOrder, pass: { status: "ACTIVE" } }).pickupOtp).toBeUndefined();
    expect(normalizeOrder({ ...apiOrder, pass: null }).handoverStatus).toBeUndefined();
  });

  it("leaves an order already in the screens' shape untouched", () => {
    const sample = { id: 1, buyer: { id: 1, fullName: "A" }, seller: { id: 2, fullName: "B", verified: true } };
    expect(normalizeOrder(sample)).toBe(sample);
  });
});

describe("isAwaitingOnlinePayment", () => {
  it("is true for an unpaid online order that is still open", () => {
    expect(isAwaitingOnlinePayment({ paymentMode: "WALLET", paymentStatus: "PENDING", status: "PENDING" })).toBe(true);
    expect(isAwaitingOnlinePayment({ paymentMode: "WALLET", paymentStatus: "FAILED", status: "PENDING" })).toBe(true);
  });

  it("is false for cash, paid, refunded and closed orders", () => {
    expect(isAwaitingOnlinePayment({ paymentMode: "CASH_ON_HANDOVER", paymentStatus: "PENDING", status: "CONFIRMED" })).toBe(false);
    expect(isAwaitingOnlinePayment({ paymentMode: "WALLET", paymentStatus: "PAID", status: "CONFIRMED" })).toBe(false);
    expect(isAwaitingOnlinePayment({ paymentMode: "WALLET", paymentStatus: "PENDING", status: "CANCELLED" })).toBe(false);
  });
});
