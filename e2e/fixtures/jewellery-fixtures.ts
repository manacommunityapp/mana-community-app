import { type Page, type Route } from "@playwright/test";
import { MOCK_USER_WITH_PROFILE } from "./auth";

// ── Mock Data Models ─────────────────────────────────────────────────────────

export interface MockJewelleryProduct {
  id: string;
  vendorId: string;
  vendorName: string;
  name: string;
  category:
    | "EARRINGS"
    | "NECKLACE"
    | "RING"
    | "BANGLE"
    | "BRACELET"
    | "CHAIN"
    | "PENDANT"
    | "LOCKET"
    | "MAANG_TIKKA"
    | "HIP_BELT"
    | "ANKLET"
    | "NOSE_RING"
    | "OTHER";
  material:
    | "GOLD"
    | "SILVER"
    | "DIAMOND"
    | "PLATINUM"
    | "PANCHALOHA"
    | "GOLD_PLATED"
    | "GERMAN_SILVER"
    | "ARTIFICIAL"
    | "GEMSTONE"
    | "IMITATION";
  style?: string;
  madeToOrder?: boolean;
  purity: string;
  netWeightG: number;
  totalPrice: number;
  goldRatePerGram?: number;
  makingCharges?: number;
  stoneCost?: number;
  gstPercent?: number;
  stockQuantity: number;
  status: "ACTIVE" | "OUT_OF_STOCK" | "DRAFT" | "ARCHIVED";
  isWishlisted?: boolean;
  huid?: string;
  imageUrls: string[];
  tryOnAssetUrl?: string;
  description?: string;
}

export interface MockJewelleryVendor {
  id: string;
  shopName: string;
  ownerName: string;
  phoneNumber: string;
  email: string;
  address: string;
  serviceAreas?: string;
  specialties?: string;
  bisHallmarkLicense: string;
  verificationStatus?: string;
  rating: number;
  reviewCount: number;
  openHours: string;
  isVerified: boolean;
  distance?: string;
  imageUrl?: string;
}

export interface MockAppointment {
  id: string;
  vendorId: string;
  vendorName: string;
  shopAddress: string;
  date: string;
  time: string;
  purpose: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  notes?: string;
  cancellationReason?: string;
}

export interface MockFitProfile {
  faceShape: "round" | "oval" | "square" | "heart" | "oblong" | "unknown";
  widthRatio?: number;
  neckRatio?: number | null;
  confidence: number;
}

export interface MockRecommendation {
  productId: number;
  name: string;
  price: number;
  score: number;
  reason: string;
}

// ── Seed Mock Data ───────────────────────────────────────────────────────────

export const MOCK_JEWELLERY_VENDORS: MockJewelleryVendor[] = [
  {
    id: "101",
    shopName: "Kalyan Jewellers Heritage",
    ownerName: "T.S. Kalyanaraman",
    phoneNumber: "+919876543210",
    email: "heritage@kalyanjewellers.test",
    address: "Shop 4, Gold Souk Mall, MG Road, Bengaluru",
    serviceAreas: "Bengaluru, Mysuru",
    specialties: "Temple Jewellery, Antique Kundan, Bridal Chokers",
    bisHallmarkLicense: "HM-KA-88912-2024",
    verificationStatus: "VERIFIED",
    rating: 4.8,
    reviewCount: 342,
    openHours: "10:00 AM - 08:30 PM",
    isVerified: true,
    distance: "1.2 km away",
    imageUrl: "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600",
  },
  {
    id: "102",
    shopName: "Tanishq Flagship Studio",
    ownerName: "Titan Company Ltd",
    phoneNumber: "+919876543211",
    email: "indiranagar@tanishq.test",
    address: "100ft Road, Indiranagar, Bengaluru",
    serviceAreas: "Bengaluru East",
    specialties: "Diamond Solitaires, Polki Sets, Everyday Modern Gold",
    bisHallmarkLicense: "HM-KA-77210-2023",
    verificationStatus: "VERIFIED",
    rating: 4.9,
    reviewCount: 512,
    openHours: "10:30 AM - 09:00 PM",
    isVerified: true,
    distance: "2.8 km away",
    imageUrl: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600",
  },
];

export const MOCK_JEWELLERY_PRODUCTS: MockJewelleryProduct[] = [
  {
    id: "201",
    vendorId: "101",
    vendorName: "Kalyan Jewellers Heritage",
    name: "Royal Peacock Jhumkas with Ruby Accents",
    category: "EARRINGS",
    material: "GOLD",
    style: "TEMPLE",
    purity: "22K (916)",
    netWeightG: 18.45,
    goldRatePerGram: 6850,
    makingCharges: 8500,
    stoneCost: 4200,
    gstPercent: 3.0,
    totalPrice: 143242,
    stockQuantity: 4,
    status: "ACTIVE",
    isWishlisted: false,
    huid: "K22M9981A",
    imageUrls: [
      "https://images.unsplash.com/photo-1635767798638-3e25273a8236?w=600",
      "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600",
    ],
    tryOnAssetUrl: "https://cdn.manacommunity.test/tryon/assets/earrings-201-ar.png",
    description: "Handcrafted 22K temple jhumkas featuring filigree peacock motifs and natural Burmese rubies.",
  },
  {
    id: "202",
    vendorId: "101",
    vendorName: "Kalyan Jewellers Heritage",
    name: "Maharani Polki & Emerald Bridal Choker",
    category: "NECKLACE",
    material: "GOLD",
    style: "KUNDAN_POLKI",
    purity: "22K (916)",
    netWeightG: 62.8,
    goldRatePerGram: 6850,
    makingCharges: 32000,
    stoneCost: 48000,
    gstPercent: 3.0,
    totalPrice: 525484,
    stockQuantity: 2,
    status: "ACTIVE",
    isWishlisted: true,
    huid: "K22N4419B",
    imageUrls: [
      "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600",
    ],
    tryOnAssetUrl: "https://cdn.manacommunity.test/tryon/assets/necklace-202-ar.png",
    description: "Grand bridal necklace handcrafted in pure gold with uncut diamonds (polki) and Zambian emerald beads.",
  },
  {
    id: "203",
    vendorId: "102",
    vendorName: "Tanishq Flagship Studio",
    name: "Celestial Solitaire Diamond Ring",
    category: "RING",
    material: "DIAMOND",
    style: "MINIMALIST",
    purity: "18K Gold + VVS1 Diamond",
    netWeightG: 4.2,
    goldRatePerGram: 5600,
    makingCharges: 6000,
    stoneCost: 85000,
    gstPercent: 3.0,
    totalPrice: 118018,
    stockQuantity: 7,
    status: "ACTIVE",
    isWishlisted: false,
    huid: "T18R1122C",
    imageUrls: [
      "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=600",
    ],
    tryOnAssetUrl: "https://cdn.manacommunity.test/tryon/assets/ring-203-ar.png",
    description: "0.75 carat round brilliant-cut solitaire set on an 18K white-and-rose gold cathedral band.",
  },
  {
    id: "204",
    vendorId: "101",
    vendorName: "Kalyan Jewellers Heritage",
    name: "Classic Nakshi Antique Gold Bangles (Pair)",
    category: "BANGLE",
    material: "GOLD",
    purity: "22K (916)",
    netWeightG: 48.0,
    goldRatePerGram: 6850,
    makingCharges: 21000,
    totalPrice: 360294,
    stockQuantity: 0,
    status: "OUT_OF_STOCK",
    isWishlisted: false,
    huid: "K22B7711D",
    imageUrls: [
      "https://images.unsplash.com/photo-1611591475870-8b43171f11a8?w=600",
    ],
    description: "Intricately carved Nakshi bangles with screw clasps. Out of stock - pre-orders available.",
  },
];

export const MOCK_TIME_SLOTS = [
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
];

export const MOCK_APPOINTMENTS: MockAppointment[] = [
  {
    id: "301",
    vendorId: "101",
    vendorName: "Kalyan Jewellers Heritage",
    shopAddress: "Shop 4, Gold Souk Mall, MG Road, Bengaluru",
    date: "2026-12-28",
    time: "03:00 PM",
    purpose: "BRIDAL",
    status: "CONFIRMED",
    notes: "Reviewing bridal choker and matching earrings.",
  },
  {
    id: "302",
    vendorId: "102",
    vendorName: "Tanishq Flagship Studio",
    shopAddress: "100ft Road, Indiranagar, Bengaluru",
    date: "2026-10-15",
    time: "11:00 AM",
    purpose: "VALUATION",
    status: "COMPLETED",
    notes: "Old family gold exchange assessment.",
  },
];

export const MOCK_RECOMMENDATIONS: MockRecommendation[] = [
  {
    productId: 201,
    name: "Royal Peacock Jhumkas with Ruby Accents",
    price: 143242,
    score: 2.0,
    reason: "Suits your proportions (elongates round face shape)",
  },
  {
    productId: 202,
    name: "Maharani Polki & Emerald Bridal Choker",
    price: 525484,
    score: 1.5,
    reason: "Balances neckline and collar proportions",
  },
];

function toSpringPage<T>(items: T[]) {
  return {
    content: items,
    totalElements: items.length,
    totalPages: 1,
    number: 0,
    size: 20,
  };
}

// ── Mock Route Handlers ──────────────────────────────────────────────────────

export async function injectJewelleryAuth(page: Page): Promise<void> {
  const userWithJewellery = {
    ...MOCK_USER_WITH_PROFILE,
    enabledModules: [...(MOCK_USER_WITH_PROFILE.enabledModules || []), "JEWELLERY"],
  };
  await page.addInitScript(
    ({ user }) => {
      localStorage.setItem("mana_user", JSON.stringify(user));
    },
    { user: userWithJewellery }
  );
}

export async function mockJewelleryCatalogueRoutes(page: Page): Promise<void> {
  const products = [...MOCK_JEWELLERY_PRODUCTS];
  const MATERIAL_NAMES: Record<string, string> = {
    GOLD: "Gold",
    SILVER: "Silver",
    DIAMOND: "Diamond",
    PLATINUM: "Platinum",
    PANCHALOHA: "Panchaloha",
    GOLD_PLATED: "Gold Plated",
    GERMAN_SILVER: "German Silver",
    GEMSTONE: "Gemstone",
    IMITATION: "Imitation Jewellery",
    ARTIFICIAL: "Fashion / Artificial",
  };
  const CATEGORY_NAMES: Record<string, string> = {
    NECKLACE: "Necklaces",
    EARRINGS: "Earrings",
    BANGLE: "Bangles",
    RING: "Rings",
    BRACELET: "Bracelets",
    CHAIN: "Chains",
    PENDANT: "Pendants",
    LOCKET: "Lockets",
    MAANG_TIKKA: "Maang Tikas",
    HIP_BELT: "Hip Belts",
    ANKLET: "Anklets",
    NOSE_RING: "Nose Rings",
    OTHER: "Other",
  };
  const STYLE_NAMES: Record<string, string> = {
    ANTIQUE: "Antique",
    NAKSHI: "Nakshi",
    TEMPLE: "Temple",
    VICTORIAN: "Victorian",
    FULL_STONE: "Full Stone",
    KUNDAN_POLKI: "Kundan & Polki",
    BRIDAL: "Bridal",
    DAILY_WEAR: "Daily Wear",
    MINIMALIST: "Minimalist",
  };

  await page.route("**/api/jewellery/filters**", async (route: Route) => {
    const active = products.filter((p) => p.status === "ACTIVE");
    const matMap = new Map<string, number>();
    const catMap = new Map<string, number>();
    const styleMap = new Map<string, number>();
    for (const p of active) {
      matMap.set(p.material, (matMap.get(p.material) ?? 0) + 1);
      catMap.set(p.category, (catMap.get(p.category) ?? 0) + 1);
      if (p.style) styleMap.set(p.style, (styleMap.get(p.style) ?? 0) + 1);
    }
    await route.fulfill({
      status: 200,
      json: {
        totalProducts: active.length,
        materials: Array.from(matMap.entries()).map(([id, count]) => ({
          id,
          name: MATERIAL_NAMES[id] ?? id,
          count,
        })),
        categories: Array.from(catMap.entries()).map(([id, count]) => ({
          id,
          name: CATEGORY_NAMES[id] ?? id,
          count,
        })),
        styles: Array.from(styleMap.entries()).map(([id, count]) => ({
          id,
          name: STYLE_NAMES[id] ?? id,
          count,
        })),
      },
    });
  });

  await page.route("**/api/jewellery/products/featured", async (route: Route) => {
    await route.fulfill({ status: 200, json: products.filter((p) => p.status === "ACTIVE").slice(0, 3) });
  });

  await page.route(/\/api\/jewellery\/products\/\d+\/status$/, async (route: Route) => {
    const body = route.request().postDataJSON();
    const id = route.request().url().split("/").slice(-2, -1)[0];
    const target = products.find((p) => p.id === id);
    if (target) {
      target.status = body.status;
      await route.fulfill({ status: 200, json: target });
    } else {
      await route.fulfill({ status: 404, json: { message: "Product not found" } });
    }
  });

  await page.route(/\/api\/jewellery\/products\/\d+$/, async (route: Route) => {
    const id = route.request().url().split("/").pop();
    const product = products.find((p) => p.id === id);
    if (!product) {
      await route.fulfill({ status: 404, json: { message: "Product not found" } });
      return;
    }
    if (route.request().method() === "DELETE") {
      product.status = "ARCHIVED";
      await route.fulfill({ status: 204 });
      return;
    }
    if (route.request().method() === "PUT") {
      const body = route.request().postDataJSON() || {};
      Object.assign(product, {
        ...body,
        totalPrice: Number(body.totalPrice ?? product.totalPrice),
        stockQuantity: Number(body.stockQuantity ?? product.stockQuantity),
      });
    }
    await route.fulfill({ status: 200, json: product });
  });

  await page.route(/\/api\/jewellery\/products(\?.*)?$/, async (route: Route) => {
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON();
      const created: MockJewelleryProduct = {
        id: String(Date.now()),
        vendorId: "101",
        vendorName: "Kalyan Jewellers Heritage",
        name: body.name,
        category: body.category,
        material: body.material,
        style: body.style,
        madeToOrder: Boolean(body.madeToOrder),
        purity: body.purity || "22K",
        netWeightG: body.netWeightG || 10,
        totalPrice: Number(body.totalPrice),
        stockQuantity: Number(body.stockQuantity || 1),
        status: body.status || "ACTIVE",
        imageUrls: body.imageUrls || [],
        tryOnAssetUrl: body.tryOnAssetUrl,
      };
      products.unshift(created);
      await route.fulfill({ status: 200, json: created });
      return;
    }

    const url = new URL(route.request().url());
    const category = url.searchParams.get("category");
    const material = url.searchParams.get("material");
    const style = url.searchParams.get("style");
    const purity = url.searchParams.get("purity")?.toLowerCase();
    const maxPrice = Number(url.searchParams.get("maxPrice") || "0");
    const sort = url.searchParams.get("sort");
    const search = (url.searchParams.get("search") || url.searchParams.get("q"))?.toLowerCase();
    const vendorId = url.searchParams.get("vendorId");

    let filtered = [...products];
    if (vendorId) {
      filtered = filtered.filter((p) => p.vendorId === vendorId);
    } else {
      filtered = filtered.filter((p) => p.status === "ACTIVE");
    }
    if (category && category !== "ALL") filtered = filtered.filter((p) => p.category === category);
    if (material && material !== "ALL") filtered = filtered.filter((p) => p.material === material);
    if (style && style !== "ALL") filtered = filtered.filter((p) => p.style === style);
    if (purity && purity !== "all") {
      filtered = filtered.filter((p) => p.purity.toLowerCase().includes(purity));
    }
    if (maxPrice > 0) {
      filtered = filtered.filter((p) => p.totalPrice <= maxPrice);
    }
    if (search) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.description?.toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search) ||
          p.vendorName.toLowerCase().includes(search)
      );
    }
    if (sort === "price_asc") {
      filtered.sort((a, b) => a.totalPrice - b.totalPrice);
    } else if (sort === "price_desc") {
      filtered.sort((a, b) => b.totalPrice - a.totalPrice);
    }
    await route.fulfill({ status: 200, json: toSpringPage(filtered) });
  });
}

export async function mockJewelleryVendorRoutes(page: Page): Promise<void> {
  const vendors = [...MOCK_JEWELLERY_VENDORS];

  await page.route("**/api/jewellery/vendors/nearby**", async (route: Route) => {
    await route.fulfill({ status: 200, json: vendors.filter((v) => v.isVerified) });
  });

  await page.route("**/api/jewellery/vendors/me", async (route: Route) => {
    if (route.request().method() === "PUT") {
      const body = route.request().postDataJSON() || {};
      Object.assign(vendors[0], {
        shopName: body.shopName ?? vendors[0].shopName,
        ownerName: body.ownerName ?? vendors[0].ownerName,
        phoneNumber: body.phoneNumber ?? vendors[0].phoneNumber,
        address: body.address ?? vendors[0].address,
        openHours: body.openHours ?? vendors[0].openHours,
        bisHallmarkLicense: body.bisHallmarkLicense ?? vendors[0].bisHallmarkLicense,
      });
    }
    await route.fulfill({ status: 200, json: vendors[0] });
  });

  await page.route("**/api/jewellery/vendors/register", async (route: Route) => {
    const body = route.request().postDataJSON();
    const created: MockJewelleryVendor = {
      id: "103",
      shopName: body.shopName,
      ownerName: body.ownerName,
      phoneNumber: body.phoneNumber,
      email: body.email || "",
      address: body.address,
      specialties: body.specialties || "",
      bisHallmarkLicense: body.bisHallmarkLicense || "",
      verificationStatus: "PENDING",
      rating: 0,
      reviewCount: 0,
      openHours: "10:00 AM - 08:00 PM",
      isVerified: false,
    };
    vendors.unshift(created);
    await route.fulfill({ status: 200, json: created });
  });

  await page.route(/\/api\/jewellery\/vendors\/\d+\/available-slots/, async (route: Route) => {
    await route.fulfill({ status: 200, json: MOCK_TIME_SLOTS.slice(1, 6) });
  });

  await page.route(/\/api\/jewellery\/vendors\/\d+\/products/, async (route: Route) => {
    const segments = route.request().url().split("/");
    const vendorId = segments[segments.length - 2];
    const filtered = MOCK_JEWELLERY_PRODUCTS.filter((p) => p.vendorId === vendorId);
    await route.fulfill({ status: 200, json: toSpringPage(filtered) });
  });

  await page.route(/\/api\/jewellery\/vendors\/\d+\/verify$/, async (route: Route) => {
    const id = route.request().url().split("/").slice(-2, -1)[0];
    const body = route.request().postDataJSON() || {};
    const verified = body.verified !== false;
    const vendor = vendors.find((v) => v.id === id);
    if (vendor) {
      vendor.isVerified = verified;
      vendor.verificationStatus = verified ? "VERIFIED" : "REJECTED";
      await route.fulfill({ status: 200, json: vendor });
    } else {
      await route.fulfill({ status: 404, json: { message: "Vendor not found" } });
    }
  });

  await page.route(/\/api\/jewellery\/vendors\/\d+$/, async (route: Route) => {
    const id = route.request().url().split("/").pop();
    const vendor = vendors.find((v) => v.id === id);
    if (vendor) {
      await route.fulfill({ status: 200, json: vendor });
    } else {
      await route.fulfill({ status: 404, json: { message: "Vendor not found" } });
    }
  });

  await page.route(/\/api\/jewellery\/vendors(\?.*)?$/, async (route: Route) => {
    await route.fulfill({ status: 200, json: vendors });
  });
}

export async function mockJewelleryTryOnRoutes(page: Page): Promise<void> {
  let pollStep = 0;

  await page.route("**/api/jewellery/try-on/uploads", async (route: Route) => {
    await route.fulfill({
      status: 200,
      json: {
        sessionId: "sess-uuid-4412-9988",
        presignedUploadUrl: "https://s3.ap-south-1.amazonaws.com/mana-media/mock-upload",
        httpMethod: "PUT",
        s3Key: "marketplace/jewellery-tryon/test-user-photo-1001.jpg",
        contentType: "image/jpeg",
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      },
    });
  });

  await page.route("https://s3.ap-south-1.amazonaws.com/mana-media/mock-upload**", async (route: Route) => {
    await route.fulfill({ status: 200, body: "" });
  });

  await page.route("**/api/jewellery/try-on/sessions", async (route: Route) => {
    await route.fulfill({
      status: 200,
      json: {
        id: "8899",
        productId: "201",
        mode: "PHOTO",
        platform: "web",
        status: "ACTIVE",
        startedAt: new Date().toISOString(),
      },
    });
  });

  await page.route(/\/api\/jewellery\/try-on\/sessions\/.*\/photo-jobs/, async (route: Route) => {
    pollStep = 0;
    await route.fulfill({
      status: 200,
      json: {
        id: "7711",
        status: "QUEUED",
        createdAt: new Date().toISOString(),
      },
    });
  });

  await page.route(/\/api\/jewellery\/try-on\/photo-jobs\/\w+/, async (route: Route) => {
    if (route.request().method() === "DELETE") {
      await route.fulfill({ status: 204 });
      return;
    }
    pollStep += 1;
    if (pollStep === 1) {
      await route.fulfill({
        status: 200,
        json: { id: "7711", status: "PROCESSING", createdAt: new Date().toISOString() },
      });
    } else {
      await route.fulfill({
        status: 200,
        json: {
          id: "7711",
          status: "COMPLETED",
          outputUrl: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600",
          createdAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
        },
      });
    }
  });
}

export async function mockJewelleryAppointmentsRoutes(page: Page): Promise<void> {
  const appointments = [...MOCK_APPOINTMENTS];

  await page.route("**/api/jewellery/appointments", async (route: Route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, json: appointments });
    } else if (route.request().method() === "POST") {
      const body = route.request().postDataJSON();
      const newAppt: MockAppointment = {
        id: String(Date.now()),
        vendorId: String(body.vendorId),
        vendorName: "Kalyan Jewellers Heritage",
        shopAddress: "Shop 4, Gold Souk Mall, MG Road, Bengaluru",
        date: body.date,
        time: body.time,
        purpose: body.purpose,
        status: "PENDING",
        notes: body.notes,
      };
      appointments.unshift(newAppt);
      await route.fulfill({ status: 200, json: newAppt });
    }
  });

  await page.route(/\/api\/jewellery\/appointments\/\d+\/cancel/, async (route: Route) => {
    const id = route.request().url().split("/").slice(-2, -1)[0];
    const target = appointments.find((a) => a.id === id);
    if (target) target.status = "CANCELLED";
    await route.fulfill({ status: 204 });
  });

  await page.route("**/api/jewellery/vendor/appointments", async (route: Route) => {
    await route.fulfill({ status: 200, json: appointments });
  });

  await page.route(/\/api\/jewellery\/vendor\/appointments\/\d+\/status/, async (route: Route) => {
    const id = route.request().url().split("/").slice(-2, -1)[0];
    const body = route.request().postDataJSON() || {};
    const target = appointments.find((a) => a.id === id);
    if (target && body.status) target.status = body.status;
    await route.fulfill({ status: 204 });
  });
}

export async function mockJewelleryWishlistRoutes(page: Page): Promise<void> {
  let wishlist = [
    {
      id: "w-1",
      productId: "202",
      product: MOCK_JEWELLERY_PRODUCTS[1],
      savedAt: new Date().toISOString(),
    },
  ];

  await page.route("**/api/jewellery/wishlist", async (route: Route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, json: wishlist });
    } else if (route.request().method() === "POST") {
      const body = route.request().postDataJSON();
      const prod = MOCK_JEWELLERY_PRODUCTS.find((p) => p.id === String(body?.productId));
      if (prod && !wishlist.some((w) => w.productId === prod.id)) {
        wishlist.push({ id: `w-${Date.now()}`, productId: prod.id, product: prod, savedAt: new Date().toISOString() });
      }
      await route.fulfill({ status: 200, json: { success: true } });
    }
  });

  await page.route(/\/api\/jewellery\/wishlist\/\d+$/, async (route: Route) => {
    const productId = route.request().url().split("/").pop()!;
    if (route.request().method() === "POST") {
      const prod = MOCK_JEWELLERY_PRODUCTS.find((p) => p.id === productId);
      if (prod && !wishlist.some((w) => w.productId === productId)) {
        wishlist.push({ id: `w-${Date.now()}`, productId, product: prod, savedAt: new Date().toISOString() });
      }
      await route.fulfill({ status: 200, json: { success: true } });
    } else if (route.request().method() === "DELETE") {
      wishlist = wishlist.filter((w) => w.productId !== productId);
      await route.fulfill({ status: 204 });
    }
  });
}

export async function mockJewelleryFitProfileRoutes(page: Page): Promise<void> {
  let profile: MockFitProfile | null = {
    faceShape: "round",
    widthRatio: 0.88,
    neckRatio: 0.62,
    confidence: 0.95,
  };

  await page.route("**/api/jewellery/fit-profile", async (route: Route) => {
    if (route.request().method() === "PUT") {
      profile = route.request().postDataJSON();
      await route.fulfill({ status: 204 });
    } else if (route.request().method() === "GET") {
      if (profile) {
        await route.fulfill({ status: 200, json: profile });
      } else {
        await route.fulfill({ status: 204 });
      }
    } else if (route.request().method() === "DELETE") {
      profile = null;
      await route.fulfill({ status: 204 });
    }
  });

  await page.route("**/api/jewellery/recommendations**", async (route: Route) => {
    if (profile) {
      await route.fulfill({ status: 200, json: MOCK_RECOMMENDATIONS });
    } else {
      await route.fulfill({ status: 204 });
    }
  });
}

export async function mockJewelleryEnquiryRoutes(page: Page): Promise<void> {
  const enquiries: any[] = [
    {
      id: "601",
      enquiryRef: "JWL-ENQ-SEED01",
      productId: MOCK_JEWELLERY_PRODUCTS[0].id,
      productName: MOCK_JEWELLERY_PRODUCTS[0].name,
      productSku: "JWL-201",
      vendorId: "101",
      vendorName: "Kalyan Jewellers Heritage",
      vendorPhone: "+919876543210",
      customerName: "Priya Nair",
      customerPhone: "9876543219",
      message: "Please confirm making charges for 22K pair.",
      preferredChannel: "WHATSAPP",
      status: "OPEN",
      createdAt: new Date().toISOString(),
    },
  ];

  await page.route("**/api/jewellery/enquiries", async (route: Route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, json: enquiries });
    } else if (route.request().method() === "POST") {
      const body = route.request().postDataJSON() || {};
      const prod =
        MOCK_JEWELLERY_PRODUCTS.find((p) => p.id === String(body.productId)) ||
        MOCK_JEWELLERY_PRODUCTS[0];
      const vend =
        MOCK_JEWELLERY_VENDORS.find((v) => v.id === prod.vendorId) || MOCK_JEWELLERY_VENDORS[0];
      const created = {
        id: String(Date.now()),
        enquiryRef: "JWL-ENQ-TEST01",
        productId: prod.id,
        productName: prod.name,
        productSku: `JWL-${prod.id}`,
        vendorId: vend.id,
        vendorName: vend.shopName,
        vendorPhone: vend.phoneNumber,
        customerName: body.customerName || "Arjun Sharma",
        customerPhone: body.customerPhone || "9999999999",
        message: body.message || "",
        preferredChannel: body.preferredChannel || "WHATSAPP",
        status: "OPEN",
        createdAt: new Date().toISOString(),
      };
      enquiries.unshift(created);
      await route.fulfill({ status: 200, json: created });
    }
  });

  await page.route("**/api/jewellery/vendor/enquiries", async (route: Route) => {
    await route.fulfill({ status: 200, json: enquiries });
  });

  await page.route(/\/api\/jewellery\/vendor\/enquiries\/\d+\/status/, async (route: Route) => {
    await route.fulfill({ status: 204 });
  });
}

export async function mockAllJewelleryRoutes(page: Page): Promise<void> {
  const userWithJewellery = {
    ...MOCK_USER_WITH_PROFILE,
    enabledModules: [...(MOCK_USER_WITH_PROFILE.enabledModules || []), "JEWELLERY"],
  };
  await page.route("**/api/users/me", async (route: Route) => {
    await route.fulfill({ status: 200, json: userWithJewellery });
  });
  await page.route("**/api/community/modules**", async (route: Route) => {
    await route.fulfill({
      status: 200,
      json: ["SPORTS", "EVENTS", "COMMUNITY_FEED", "ADMIN_HUB", "JEWELLERY"],
    });
  });

  await mockJewelleryCatalogueRoutes(page);
  await mockJewelleryVendorRoutes(page);
  await mockJewelleryTryOnRoutes(page);
  await mockJewelleryAppointmentsRoutes(page);
  await mockJewelleryWishlistRoutes(page);
  await mockJewelleryFitProfileRoutes(page);
  await mockJewelleryEnquiryRoutes(page);
}
