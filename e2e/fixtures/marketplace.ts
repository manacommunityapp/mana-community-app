import { type Page, type Route } from "@playwright/test";

/**
 * Marketplace e2e harness: signs the browser in as a given role and answers every /api call from an
 * in-memory backend, so the whole shopping flow runs without a server. Every request the page makes
 * is recorded in `calls`, so a test can assert on what the UI actually sent.
 */

export const VIEW_MARKETPLACE = "View Marketplace";
export const CREATE_LISTING = "Create Listing";
export const MANAGE_MARKETPLACE = "Manage Marketplace";
export const VIEW_ADMIN = "View Admin";

export type Role = "buyer" | "seller" | "admin" | "noAccess";

const ROLE_SETUP: Record<Role, { roles: string[]; permissions: string[] }> = {
  buyer: { roles: ["RESIDENT"], permissions: [VIEW_MARKETPLACE] },
  seller: { roles: ["RESIDENT"], permissions: [VIEW_MARKETPLACE, CREATE_LISTING] },
  admin: { roles: ["ADMIN"], permissions: [VIEW_MARKETPLACE, CREATE_LISTING, MANAGE_MARKETPLACE, VIEW_ADMIN] },
  noAccess: { roles: ["RESIDENT"], permissions: ["View Feed"] },
};

export const ME_ID = 10;

export function meFor(role: Role, enabledModules: string[] = ["MARKETPLACE", "COMMUNITY_FEED"]) {
  return {
    id: ME_ID,
    userId: String(ME_ID),
    name: "Asha Buyer",
    fullName: "Asha Buyer",
    email: "asha@manacommunity.test",
    phone: "9999999999",
    communityId: 1,
    communityName: "Le Community",
    role: ROLE_SETUP[role].roles.join(","),
    roles: ROLE_SETUP[role].roles,
    permissions: ROLE_SETUP[role].permissions,
    enabledModules,
    menuPermissions: [],
    flatNo: "302",
    block: "A",
  };
}

export interface Listing {
  id: number;
  title: string;
  description: string;
  price: number;
  priceUnit: string;
  category: string;
  condition: string;
  status: string;
  transactionMode: string;
  visibility: string;
  location: string;
  imageUrls: string[];
  availableQuantity?: number;
  seller: { id: number; fullName: string; verified: boolean };
  communityId: number;
  createdAt: string;
  updatedAt: string;
}

let nextListingId = 100;

export function listing(over: Partial<Listing> & { title: string; price: number }): Listing {
  const id = over.id ?? nextListingId++;
  return {
    id,
    description: `${over.title} in good condition`,
    priceUnit: "INR",
    category: "Furniture",
    condition: "GOOD",
    status: "ACTIVE",
    transactionMode: "FIXED",
    visibility: "COMMUNITY_ONLY",
    location: "Tower A",
    imageUrls: [],
    availableQuantity: 5,
    seller: { id: 20, fullName: "Ravi Seller", verified: true },
    communityId: 1,
    createdAt: "2026-01-01T10:00:00",
    updatedAt: "2026-01-01T10:00:00",
    ...over,
  };
}

export interface MockOrder {
  id: number;
  orderNumber: string;
  buyerId: number;
  buyerName: string;
  sellerId: number;
  sellerName: string;
  status: string;
  subtotalAmount: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  couponCode: string | null;
  paymentMethod: string;
  paymentStatus: string;
  deliveryMode: string;
  deliveryAddress: string;
  notes: string | null;
  items: { id: number; listingId: number; listingTitle: string; quantity: number; unitPrice: number; imageUrl: string | null }[];
  pass: { status: string; otpPin?: string } | null;
  createdAt: string;
  updatedAt: string;
}

export function order(over: Partial<MockOrder> = {}): MockOrder {
  return {
    id: 900,
    orderNumber: "ORD-T-900",
    buyerId: ME_ID,
    buyerName: "Asha Buyer",
    sellerId: 20,
    sellerName: "Ravi Seller",
    status: "CONFIRMED",
    subtotalAmount: 1000,
    discountAmount: 0,
    deliveryFee: 0,
    totalAmount: 1000,
    couponCode: null,
    paymentMethod: "CASH_ON_HANDOVER",
    paymentStatus: "PENDING",
    deliveryMode: "CLUBHOUSE_PICKUP",
    deliveryAddress: "CLUBHOUSE | Tower A",
    notes: null,
    items: [{ id: 1, listingId: 100, listingTitle: "Wooden Chair", quantity: 1, unitPrice: 1000, imageUrl: null }],
    pass: { status: "ACTIVE" },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...over,
  };
}

export interface Call {
  method: string;
  path: string;
  query: URLSearchParams;
  body: any;
}

export interface MockState {
  listings: Listing[];
  orders: MockOrder[];
  wishlist: number[];
  flashSales: unknown[];
  /** Gateways the community has switched on; MANA_PAY makes the wallet option selectable. */
  gateways: string[];
  /** Codes the coupon endpoint accepts: code -> discount for any subtotal. */
  coupons: Record<string, { discountType: "FIXED" | "PERCENTAGE"; discountValue: number }>;
  /** Seller ids whose order POST should fail with a 400. */
  failOrdersForSellers: number[];
  /** When set, GET /marketplace/listings fails with this status. */
  listingsStatus?: number;
  /** Listing reports waiting for a moderator. */
  reports: { id: number; listingId: number; listingTitle: string; reporterName: string; reason: string; details?: string; status: string; createdAt: string }[];
  /** When set, the admin endpoints answer with this status (403 = the user lacks the backend authority). */
  adminStatus?: number;
}

export interface Api {
  state: MockState;
  calls: Call[];
  /** Calls to a path (and optional method), oldest first. */
  to(pathPart: string, method?: string): Call[];
}

const PAGE_DEFAULT = 12;

function paged<T>(all: T[], query: URLSearchParams, defaultSize = PAGE_DEFAULT) {
  const page = Number(query.get("page") ?? 0);
  const size = Number(query.get("size") ?? defaultSize);
  return {
    content: all.slice(page * size, (page + 1) * size),
    totalElements: all.length,
    totalPages: Math.max(1, Math.ceil(all.length / size)),
    number: page,
    size,
    first: page === 0,
    last: (page + 1) * size >= all.length,
  };
}

function flatOrderFromRequest(state: MockState, body: any, id: number): MockOrder {
  const lines = (body.items as { listingId: number; quantity: number }[]).map((i, n) => {
    const l = state.listings.find((x) => x.id === i.listingId);
    return {
      id: n + 1,
      listingId: i.listingId,
      listingTitle: l?.title ?? "Unknown",
      quantity: i.quantity,
      unitPrice: l?.price ?? 0,
      imageUrl: null,
    };
  });
  const subtotal = lines.reduce((a, l) => a + l.unitPrice * l.quantity, 0);
  const coupon = body.couponCode ? state.coupons[String(body.couponCode).toUpperCase()] : undefined;
  const discount = !coupon ? 0
    : coupon.discountType === "PERCENTAGE" ? Math.round((subtotal * coupon.discountValue) / 100) : Math.min(subtotal, coupon.discountValue);
  const cod = body.paymentMethod === "CASH_ON_HANDOVER";
  const seller = state.listings.find((l) => l.seller.id === body.sellerId)?.seller;
  return order({
    id,
    orderNumber: `ORD-T-${id}`,
    sellerId: body.sellerId,
    sellerName: seller?.fullName ?? "Seller",
    status: cod ? "CONFIRMED" : "PENDING",
    subtotalAmount: subtotal,
    discountAmount: discount,
    deliveryFee: Number(body.deliveryFee ?? 0),
    totalAmount: subtotal - discount + Number(body.deliveryFee ?? 0),
    couponCode: coupon ? String(body.couponCode).toUpperCase() : null,
    paymentMethod: body.paymentMethod ?? "UPI",
    paymentStatus: "PENDING",
    deliveryMode: body.deliveryMode ?? "DOORSTEP",
    deliveryAddress: body.deliveryAddress ?? "",
    items: lines,
    pass: { status: "ACTIVE", otpPin: "4821" },
  });
}

/**
 * Signs in as `role`, installs the in-memory backend and returns it. Call before `page.goto`.
 * `enabledModules` lets a test switch the Marketplace module off for the community.
 */
export async function openAs(
  page: Page,
  role: Role,
  init: Partial<MockState> & { enabledModules?: string[] } = {},
): Promise<Api> {
  const me = meFor(role, init.enabledModules);
  const state: MockState = {
    listings: [],
    orders: [],
    wishlist: [],
    flashSales: [],
    gateways: ["MANUAL"],
    coupons: {},
    failOrdersForSellers: [],
    reports: [],
    ...init,
  };
  const calls: Call[] = [];
  let nextOrderId = 5000;

  await page.addInitScript(({ user }) => {
    localStorage.setItem("mana_token", "mock-token");
    localStorage.setItem("mana_refresh_token", "mock-token_refresh");
    localStorage.setItem("mana_user", JSON.stringify(user));
    localStorage.setItem("mana_cookie_consent", JSON.stringify({ analytics: false, essential: true }));
    localStorage.setItem("mana_privacy_preferences_fallback", JSON.stringify({ analytics: false, essential: true }));
    localStorage.setItem("mana_consent_banner_v1", JSON.stringify({ analytics: true, marketing: true, version: "2026-10-13-v1", timestamp: new Date().toISOString() }));
  }, { user: me });

  await page.route("**/api/**", async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api(\/v1)?/, "");
    const method = req.method();
    let body: any = undefined;
    try { body = req.postDataJSON(); } catch { /* no body */ }
    calls.push({ method, path, query: url.searchParams, body });

    const json = (data: unknown, status = 200) => route.fulfill({ status, json: data });
    const fail = (status: number, message: string) => route.fulfill({ status, json: { message, error: message } });

    // ── session ──
    if (path === "/users/me") return json(me);
    if (path.startsWith("/auth/")) return json({ token: "mock-token", user: me, csrfToken: "csrf" });
    if (path.startsWith("/community/modules")) return json(me.enabledModules);
    if (path.startsWith("/menu-permissions")) return json(me.permissions);

    // ── payments ──
    if (path === "/payments/checkout-options") {
      return json({
        gatewayOptions: state.gateways, manualPaymentEnabled: false, manualPaymentModes: [],
        defaultGateway: state.gateways[0] ?? "", paymentInstructions: null, convenienceFeePercent: 0, maxTransactionAmount: null,
      });
    }
    if (path === "/payments/orders" && method === "POST") {
      return json({ id: 777, idempotencyKey: "k", gateway: body.gateway, gatewayOrderId: "g", referenceType: body.referenceType,
        referenceId: body.referenceId, amount: body.amount, currency: "INR", status: "INITIATED", refundedAmount: 0,
        convenienceFeeAmount: 0, grossAmount: body.amount, createdAt: "", updatedAt: "" });
    }

    // ── commerce deals ──
    if (path === "/commerce/flash-sales/active") return json(state.flashSales);

    // ── marketplace ──
    if (path === "/marketplace/listings" && method === "GET") {
      if (state.listingsStatus) return fail(state.listingsStatus, "Server error");
      const q = url.searchParams;
      let rows = state.listings.filter((l) => l.status === "ACTIVE");
      if (q.get("category")) rows = rows.filter((l) => l.category === q.get("category"));
      if (q.get("search")) rows = rows.filter((l) => (l.title + l.description).toLowerCase().includes(q.get("search")!.toLowerCase()));
      if (q.get("minPrice")) rows = rows.filter((l) => l.price >= Number(q.get("minPrice")));
      if (q.get("maxPrice")) rows = rows.filter((l) => l.price <= Number(q.get("maxPrice")));
      if (q.get("sellerId")) rows = rows.filter((l) => l.seller.id === Number(q.get("sellerId")));
      if (q.get("sort") === "price_asc") rows = [...rows].sort((a, b) => a.price - b.price);
      if (q.get("sort") === "price_desc") rows = [...rows].sort((a, b) => b.price - a.price);
      return json(paged(rows, q));
    }
    if (path === "/marketplace/listings" && method === "POST") {
      const created = listing({ ...body, id: 9000, seller: { id: ME_ID, fullName: me.fullName, verified: true }, title: body.title, price: body.price });
      state.listings.unshift(created);
      return json(created, 201);
    }
    if (path === "/marketplace/listings/mine") return json(state.listings.filter((l) => l.seller.id === ME_ID));
    const listingMatch = path.match(/^\/marketplace\/listings\/(\d+)$/);
    if (listingMatch && method === "GET") {
      const found = state.listings.find((l) => l.id === Number(listingMatch[1]));
      return found ? json(found) : fail(404, "Listing not found");
    }
    if (path.startsWith("/marketplace/reviews/listing/")) return json([]);
    if (path.match(/^\/marketplace\/reviews\/.*stats/) || path.includes("/reviews/stats")) return json({ averageRating: 0, totalReviews: 0 });
    if (path === "/marketplace/categories") return json([]);

    if (path === "/marketplace/wishlist" && method === "GET") {
      return json(state.wishlist.map((id) => {
        const l = state.listings.find((x) => x.id === id)!;
        return { id, listingId: id, listingTitle: l.title, listingPrice: l.price, listingCategory: l.category, listingStatus: "ACTIVE",
          listingImageUrl: null, sellerName: l.seller.fullName, sellerId: l.seller.id, addedAt: "2026-01-01T10:00:00" };
      }));
    }
    const wish = path.match(/^\/marketplace\/wishlist\/(check\/)?(\d+)$/);
    if (wish) {
      const id = Number(wish[2]);
      if (wish[1]) return json({ wishlisted: state.wishlist.includes(id) });
      if (method === "POST") { state.wishlist.push(id); return json({ id }); }
      if (method === "DELETE") { state.wishlist = state.wishlist.filter((x) => x !== id); return route.fulfill({ status: 204 }); }
    }

    if (path === "/marketplace/coupons/validate" && method === "POST") {
      const c = state.coupons[String(body.code).toUpperCase()];
      if (!c) return fail(404, "Coupon code not found or expired");
      const calculated = c.discountType === "PERCENTAGE" ? Math.round((body.subtotal * c.discountValue) / 100) : Math.min(body.subtotal, c.discountValue);
      return json({ id: 1, code: String(body.code).toUpperCase(), description: "Test coupon", discountType: c.discountType,
        discountValue: c.discountValue, minOrderAmount: null, maxDiscountAmount: null, validFrom: "2020-01-01T00:00:00",
        validTo: "2099-01-01T00:00:00", usageLimit: null, timesUsed: 0, active: true, calculatedDiscount: calculated });
    }

    if (path === "/marketplace/orders" && method === "POST") {
      if (state.failOrdersForSellers.includes(body.sellerId)) return fail(400, "Order could not be placed");
      const created = flatOrderFromRequest(state, body, nextOrderId++);
      state.orders.unshift(created);
      return json(created, 201);
    }
    if (path === "/marketplace/orders/purchases") return json(paged(state.orders.filter((o) => o.buyerId === ME_ID), url.searchParams, 10));
    if (path === "/marketplace/orders/sales") return json(paged(state.orders.filter((o) => o.sellerId === ME_ID), url.searchParams, 10));
    const orderMatch = path.match(/^\/marketplace\/orders\/(\d+)(\/[a-z-]+)?$/);
    if (orderMatch) {
      const found = state.orders.find((o) => o.id === Number(orderMatch[1]));
      if (!found) return fail(404, "Order not found");
      const action = orderMatch[2];
      if (!action && method === "GET") return json(found);
      if (action === "/status") { found.status = url.searchParams.get("status")!; return json(found); }
      if (action === "/handover-pin") return json({ otpPin: "7391", expiresAt: "2099-01-01T00:00:00" });
      if (action === "/verify-otp") {
        if (url.searchParams.get("otp") !== "4821") return fail(400, "Invalid 4-digit security PIN");
        found.status = "DELIVERED";
        return json(found);
      }
    }

    // ── admin ──
    if (path.startsWith("/marketplace/admin/") && state.adminStatus) return fail(state.adminStatus, "Access Denied");
    if (path === "/marketplace/admin/metrics") {
      return json({ totalGmv: 48250, totalOrders: 17, activeListings: state.listings.length, openDisputes: 3, pendingReports: state.reports.length, activeGroupOrders: 2 });
    }
    if (path === "/marketplace/admin/audit-logs") {
      return json(paged([{ id: 1, action: "LISTING_REMOVED", targetEntity: "LISTING", targetId: 101, actorId: 1, actorName: "Admin Priya", communityId: 1, details: "Removed after report", createdAt: "2026-01-02T10:00:00" }], url.searchParams, 20));
    }
    if (path === "/marketplace/admin/moderation/reports" && method === "GET") return json(paged(state.reports, url.searchParams, 20));
    const moderate = path.match(/^\/marketplace\/admin\/moderation\/reports\/(\d+)$/);
    if (moderate && method === "PUT") {
      const r = state.reports.find((x) => x.id === Number(moderate[1]));
      if (!r) return fail(404, "Report not found");
      r.status = body.status;
      state.reports = state.reports.filter((x) => x.id !== r.id);
      if (body.status === "ACTION_TAKEN") state.listings = state.listings.filter((l) => l.id !== r.listingId);
      return json(r);
    }

    if (path.startsWith("/marketplace/")) return json(method === "GET" ? [] : { success: true });

    // anything else the shell asks for
    return json(method === "GET" ? [] : { success: true });
  });

  return {
    state,
    calls,
    to: (part, method) => calls.filter((c) => c.path.includes(part) && (!method || c.method === method)),
  };
}
