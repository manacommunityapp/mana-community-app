import { describe, expect, it } from "vitest";
import {
  normalizeJewelleryAppointment,
  normalizeJewelleryEnquiry,
  normalizeJewelleryProduct,
  normalizeJewelleryVendor,
  unwrapPaginatedList,
} from "./jewelleryService";
import {
  buildProductWhatsAppUrl,
  buildWhatsAppUrl,
  computePriceBreakdown,
  formatProductPrice,
  getCategoryLabel,
  getMaterialLabel,
  getStyleLabel,
} from "../../pages/jewellery/components/JewelleryHelpers";

describe("jewelleryService normalizers", () => {
  it("unwrapPaginatedList extracts Spring Page content and raw arrays", () => {
    expect(unwrapPaginatedList([{ id: 1 }])).toEqual([{ id: 1 }]);
    expect(unwrapPaginatedList({ content: [{ id: 2 }], totalElements: 1 })).toEqual([{ id: 2 }]);
    expect(unwrapPaginatedList(null)).toEqual([]);
    expect(unwrapPaginatedList({})).toEqual([]);
  });

  it("normalizeJewelleryVendor splits comma-separated specialties and coerces numeric IDs", () => {
    const v = normalizeJewelleryVendor({
      id: 101,
      shopName: "Kalyan Jewellers",
      ownerName: "Owner",
      rating: "4.8",
      reviewCount: 42,
      specialties: "Temple Jewellery, Antique Kundan, Bridal",
      address: "MG Road",
      isVerified: true,
      bisHallmarkLicense: "HM-KA-88912",
    });

    expect(v.id).toBe("101");
    expect(v.specialties).toEqual(["Temple Jewellery", "Antique Kundan", "Bridal"]);
    expect(v.rating).toBe(4.8);
    expect(v.bisHallmarkLicense).toBe("HM-KA-88912");
  });

  it("normalizeJewelleryProduct normalizes numeric IDs and comma-separated tags", () => {
    const p = normalizeJewelleryProduct({
      id: 201,
      vendorId: 101,
      vendorName: "Kalyan",
      name: "Peacock Jhumkas",
      category: "EARRINGS",
      material: "GOLD",
      tags: "bridal, temple",
      totalPrice: 143242,
      stockQuantity: 4,
      imageUrls: ["https://example.com/a.jpg"],
    });

    expect(p.id).toBe("201");
    expect(p.vendorId).toBe("101");
    expect(p.tags).toEqual(["bridal", "temple"]);
    expect(p.status).toBe("ACTIVE");
  });

  it("normalizeJewelleryAppointment converts IDs to strings", () => {
    const appt = normalizeJewelleryAppointment({
      id: 301,
      vendorId: 101,
      customerId: 12,
      vendorName: "Kalyan",
      shopAddress: "MG Road",
      date: "2026-12-20",
      time: "11:00 AM",
      purpose: "BRIDAL",
      status: "PENDING",
    });

    expect(appt.id).toBe("301");
    expect(appt.vendorId).toBe("101");
    expect(appt.customerId).toBe("12");
  });
});

describe("JewelleryHelpers", () => {
  it("computePriceBreakdown uses only actual product pricing fields without fabricated fallbacks", () => {
    const p = normalizeJewelleryProduct({
      id: 1,
      vendorId: 1,
      name: "Ring",
      category: "RING",
      material: "GOLD",
      netWeightG: 4,
      goldRatePerGram: 6000,
      makingCharges: 2000,
      stoneCost: 10000,
      gstPercent: 3,
      totalPrice: 37080,
      stockQuantity: 1,
    });

    const rows = computePriceBreakdown(p);
    expect(rows).toHaveLength(4);
    expect(rows[0].value).toBe(24000);
    expect(rows[1].value).toBe(2000);
    expect(rows[2].value).toBe(10000);
    expect(rows[3].value).toBe(1080);

    const minimal = normalizeJewelleryProduct({
      id: 2,
      vendorId: 1,
      name: "Chain",
      category: "NECKLACE",
      material: "SILVER",
      totalPrice: 2500,
      stockQuantity: 3,
    });
    expect(computePriceBreakdown(minimal)).toEqual([]);
  });

  it("buildWhatsAppUrl formats 10-digit Indian phone numbers cleanly", () => {
    expect(buildWhatsAppUrl("9876543210", "Kalyan")).toContain("https://wa.me/919876543210?text=");
    expect(buildWhatsAppUrl(undefined, "Kalyan")).toBeNull();
  });

  it("formatProductPrice handles FIXED, ESTIMATED, and ENQUIRY pricing modes", () => {
    const fixed = normalizeJewelleryProduct({
      id: 1, vendorId: 1, name: "Necklace", category: "NECKLACE", material: "GOLD",
      totalPrice: 50000, priceType: "FIXED", stockQuantity: 1,
    });
    expect(formatProductPrice(fixed).primary).toBe("₹50,000");
    expect(formatProductPrice(fixed).disclaimer).toBeUndefined();

    const estimated = normalizeJewelleryProduct({
      id: 2, vendorId: 1, name: "Choker", category: "NECKLACE", material: "GOLD",
      totalPrice: 120000, priceType: "ESTIMATED", stockQuantity: 1,
    });
    expect(formatProductPrice(estimated).primary).toBe("Est. ₹1,20,000");
    expect(formatProductPrice(estimated).disclaimer).toContain("Indicative estimate");

    const enquiry = normalizeJewelleryProduct({
      id: 3, vendorId: 1, name: "Bridal Set", category: "NECKLACE", material: "GOLD",
      totalPrice: 0, priceType: "ENQUIRY", stockQuantity: 1,
    });
    expect(formatProductPrice(enquiry).primary).toBe("Price on Enquiry");
  });

  it("buildProductWhatsAppUrl includes SKU and enquiry reference and normalizes enquiry", () => {
    const url = buildProductWhatsAppUrl(
      "9876543210",
      { id: "201", name: "Peacock Jhumkas", sku: "JWL-101-201", vendorName: "Kalyan" },
      "JWL-ENQ-ABC12",
      "Need 22K availability"
    );
    expect(url).toContain("https://wa.me/919876543210?text=");
    const decoded = decodeURIComponent(url!.split("?text=")[1]);
    expect(decoded).toContain("Peacock Jhumkas");
    expect(decoded).toContain("JWL-101-201");
    expect(decoded).toContain("JWL-ENQ-ABC12");

    const enq = normalizeJewelleryEnquiry({
      id: 11, enquiryRef: "JWL-ENQ-ABC12", productId: 201, vendorId: 101,
      productName: "Peacock Jhumkas", vendorName: "Kalyan", customerName: "Priya", status: "OPEN",
    });
    expect(enq.id).toBe("11");
    expect(enq.productId).toBe("201");
    expect(enq.status).toBe("OPEN");
  });

  it("normalizes style, madeToOrder, and standardized taxonomy labels", () => {
    const p = normalizeJewelleryProduct({
      id: 401,
      vendorId: 101,
      vendorName: "Paanchajanya Heritage",
      name: "Panchaloha Temple Oddiyanam",
      category: "HIP_BELT",
      material: "PANCHALOHA",
      style: "TEMPLE",
      madeToOrder: true,
      totalPrice: 6800,
      stockQuantity: 0,
      status: "ACTIVE",
    });

    expect(p.category).toBe("HIP_BELT");
    expect(p.material).toBe("PANCHALOHA");
    expect(p.style).toBe("TEMPLE");
    expect(p.madeToOrder).toBe(true);
    expect(getCategoryLabel(p.category)).toBe("Hip Belts");
    expect(getMaterialLabel(p.material)).toBe("Panchaloha");
    expect(getStyleLabel(p.style)).toBe("Temple");
    expect(getMaterialLabel("GOLD_PLATED")).toBe("Gold Plated");
    expect(getMaterialLabel("GERMAN_SILVER")).toBe("German Silver");
  });
});
