import { beforeEach, describe, expect, it, vi } from "vitest";
import { interiorsService } from "./interiorsService";
import { apiClient } from "../common/apiClient";

vi.mock("../common/apiClient", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("interiorsService API contracts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls site visit endpoints with expected paths and payloads", async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 10, status: "REQUESTED" });
    vi.mocked(apiClient.patch).mockResolvedValueOnce({ id: 10, status: "CONFIRMED" });
    vi.mocked(apiClient.get).mockResolvedValueOnce([{ id: 10 }]);

    await interiorsService.requestSiteVisit(42, {
      providerId: 7,
      scheduledDate: "2026-12-20",
      timeSlot: "10:00 AM - 12:00 PM",
      visitNotes: "Tower A",
    });
    expect(apiClient.post).toHaveBeenCalledWith("/service-platform/interiors/projects/42/site-visits", {
      providerId: 7,
      scheduledDate: "2026-12-20",
      timeSlot: "10:00 AM - 12:00 PM",
      visitNotes: "Tower A",
    });

    await interiorsService.updateSiteVisit(42, 10, { status: "CONFIRMED" });
    expect(apiClient.patch).toHaveBeenCalledWith("/service-platform/interiors/projects/42/site-visits/10", {
      status: "CONFIRMED",
    });

    await interiorsService.listProviderSiteVisits();
    expect(apiClient.get).toHaveBeenCalledWith("/service-platform/interiors/providers/me/site-visits");
  });

  it("calls quote revision, change request, and milestone payment endpoints", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({});
    vi.mocked(apiClient.put).mockResolvedValue({});

    await interiorsService.requestQuoteRevision(42, 5, "Reduce laminate thickness");
    expect(apiClient.post).toHaveBeenCalledWith(
      "/service-platform/interiors/projects/42/quotes/5/request-revision",
      { note: "Reduce laminate thickness" },
    );

    await interiorsService.createChangeRequest(42, { description: "Add loft storage", priceDelta: 15000 });
    expect(apiClient.post).toHaveBeenCalledWith(
      "/service-platform/interiors/projects/42/change-requests",
      { description: "Add loft storage", priceDelta: 15000 },
    );

    await interiorsService.decideChangeRequest(42, 9, "APPROVED", "Looks good");
    expect(apiClient.post).toHaveBeenCalledWith(
      "/service-platform/interiors/projects/42/change-requests/9/decision",
      { decision: "APPROVED", note: "Looks good" },
    );

    await interiorsService.checkoutMilestone(42, 12);
    expect(apiClient.post).toHaveBeenCalledWith(
      "/service-platform/interiors/projects/42/payment-schedule/12/checkout",
      {},
    );

    await interiorsService.authorizeMilestone(42, 12, {
      gateway: "RAZORPAY",
      orderId: "order_1",
      paymentId: "pay_1",
      signature: "sig_1",
    });
    expect(apiClient.post).toHaveBeenCalledWith(
      "/service-platform/interiors/projects/42/payment-schedule/12/authorize",
      { gateway: "RAZORPAY", orderId: "order_1", paymentId: "pay_1", signature: "sig_1" },
    );

    await interiorsService.releaseMilestone(42, 12, "PAYOUT-123");
    expect(apiClient.post).toHaveBeenCalledWith(
      "/service-platform/interiors/projects/42/payment-schedule/12/release",
      { payoutReference: "PAYOUT-123" },
    );

    await interiorsService.linkMilestoneInvoice(42, 12, "INV-100");
    expect(apiClient.put).toHaveBeenCalledWith(
      "/service-platform/interiors/projects/42/payment-schedule/12/invoice",
      { invoiceReference: "INV-100", invoiceUrl: undefined },
    );
  });
});
