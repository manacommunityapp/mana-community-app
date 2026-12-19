import { test, expect, type Page } from "@playwright/test";
import { openAs, listing, order, ME_ID, type Api } from "../fixtures/marketplace";

/** The shopping journey, end to end, against the in-memory backend. */

const chair = listing({ id: 101, title: "Wooden Chair", price: 1000, category: "Furniture", seller: { id: 20, fullName: "Ravi Seller", verified: true }, availableQuantity: 5 });
const lamp = listing({ id: 102, title: "Desk Lamp", price: 500, category: "Electronics", seller: { id: 30, fullName: "Meena Seller", verified: false }, availableQuantity: 2 });
const rare = listing({ id: 103, title: "Rare Vase", price: 2500, category: "Furniture", seller: { id: 20, fullName: "Ravi Seller", verified: true }, availableQuantity: 1 });
const gone = listing({ id: 104, title: "Sold Out Sofa", price: 9000, category: "Furniture", seller: { id: 30, fullName: "Meena Seller", verified: false }, availableQuantity: 0 });
const catalogue = [chair, lamp, rare, gone];

function card(page: Page, title: string) {
  return page.getByRole("heading", { name: title, level: 3 }).locator("xpath=ancestor::div[contains(@class,'group')][1]");
}

async function addToCart(page: Page, title: string) {
  await card(page, title).getByTitle("Add to Cart").click();
}

async function openCart(page: Page) {
  await page.getByRole("button", { name: /^Cart/ }).first().click();
  await expect(page.getByRole("heading", { name: /Shopping Cart/ })).toBeVisible();
}

function noPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test.describe("browsing", () => {
  test("shows real listings, not the invented sample content", async ({ page }) => {
    const errors = noPageErrors(page);
    await openAs(page, "buyer", { listings: catalogue });
    await page.goto("/marketplace");

    await expect(page.getByRole("heading", { name: "Wooden Chair", level: 3 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Desk Lamp", level: 3 })).toBeVisible();
    // The hero used to claim 2,847 listings, 156 vendors, 89 services and 43 rentals.
    for (const invented of ["2847", "2,847", "156", "89", "43"]) {
      await expect(page.getByText(new RegExp(`^${invented}$`))).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });

  test("category, price range and sort are sent to the server, not applied in the browser", async ({ page }) => {
    const api = await openAs(page, "buyer", { listings: catalogue });
    await page.goto("/marketplace");
    await expect(page.getByRole("heading", { name: "Wooden Chair", level: 3 })).toBeVisible();

    await page.getByRole("button", { name: "Furniture", exact: true }).click();
    await expect.poll(() => api.to("/marketplace/listings", "GET").at(-1)?.query.get("category")).toBe("Furniture");
    await expect(page.getByRole("heading", { name: "Desk Lamp", level: 3 })).toHaveCount(0);

    await page.getByRole("button", { name: "Filters" }).click();
    await page.getByPlaceholder("Min").fill("900");
    await page.getByPlaceholder("Max").fill("3000");
    await page.getByRole("combobox").selectOption("price_desc");
    await expect.poll(() => {
      const q = api.to("/marketplace/listings", "GET").at(-1)?.query;
      return `${q?.get("minPrice")}|${q?.get("maxPrice")}|${q?.get("sort")}`;
    }).toBe("900|3000|price_desc");

    const titles = await page.getByRole("heading", { level: 3 }).allInnerTexts();
    expect(titles.filter((t) => ["Rare Vase", "Wooden Chair"].includes(t))).toEqual(["Rare Vase", "Wooden Chair"]);
  });

  test("the top search box searches the listings", async ({ page }) => {
    const api = await openAs(page, "buyer", { listings: catalogue });
    await page.goto("/marketplace");
    await page.getByPlaceholder("Search products and stores…").fill("lamp");
    await page.getByPlaceholder("Search products and stores…").press("Enter");

    await expect(page).toHaveURL(/q=lamp/);
    await expect.poll(() => api.to("/marketplace/listings", "GET").at(-1)?.query.get("search")).toBe("lamp");
    await expect(page.getByRole("heading", { name: "Desk Lamp", level: 3 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Wooden Chair", level: 3 })).toHaveCount(0);
  });

  test("a failing listings API shows the empty state instead of crashing", async ({ page }) => {
    const errors = noPageErrors(page);
    await openAs(page, "buyer", { listings: catalogue, listingsStatus: 500 });
    await page.goto("/marketplace");
    await expect(page.getByText("No listings found")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("stock is shown on the cards", async ({ page }) => {
    await openAs(page, "buyer", { listings: catalogue });
    await page.goto("/marketplace");
    await expect(card(page, "Desk Lamp").getByText("Only 2 left")).toBeVisible();
    await expect(card(page, "Sold Out Sofa").getByText("Out of stock")).toBeVisible();
    await expect(card(page, "Sold Out Sofa").getByTitle("Add to Cart")).toBeDisabled();
  });
});

test.describe("stores", () => {
  test("Stores lists sellers from the real listings and a store page shows only that seller's items", async ({ page }) => {
    const api = await openAs(page, "buyer", { listings: catalogue });
    await page.goto("/marketplace?tab=vendors");

    await expect(page.getByRole("heading", { name: "Ravi Seller" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Meena Seller" })).toBeVisible();
    // The old tab showed four invented vendors.
    await expect(page.getByText("Fresh Farm Organics")).toHaveCount(0);

    await page.getByRole("heading", { name: "Ravi Seller" }).locator("xpath=ancestor::div[contains(@class,'rounded-3xl')][1]").getByRole("button", { name: "View Store" }).click();
    await expect(page).toHaveURL(/\/marketplace\/store\/20$/);
    await expect.poll(() => api.to("/marketplace/listings", "GET").at(-1)?.query.get("sellerId")).toBe("20");
    await expect(page.getByRole("heading", { name: "Wooden Chair", level: 3 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Rare Vase", level: 3 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Desk Lamp", level: 3 })).toHaveCount(0);
  });

  test("Deals shows live flash sales and says so when there are none", async ({ page }) => {
    await openAs(page, "buyer", { listings: catalogue });
    await page.goto("/marketplace?tab=deals");
    await expect(page.getByText("No flash sales running right now")).toBeVisible();
    // The old tab hard-coded COMMUNITY20 / COOL100 / FARMFRESH15.
    await expect(page.getByText("COMMUNITY20")).toHaveCount(0);

    const sale = { id: 1, title: "Weekend Sale", description: "Big discounts", startsAt: "2020-01-01T00:00:00Z",
      endsAt: new Date(Date.now() + 3 * 3600_000).toISOString(), discountType: "PERCENT", discountValue: 20, status: "ACTIVE", active: true,
      items: [{ id: 1, productId: 1, productTitle: "Brass Lamp", productSku: "BL", originalPrice: 1000, flashPrice: 800, quantitySold: 0 }] };
    const page2 = page;
    await openAs(page2, "buyer", { listings: catalogue, flashSales: [sale] });
    await page2.goto("/marketplace?tab=deals");
    await expect(page2.getByText("Weekend Sale")).toBeVisible();
    await expect(page2.getByText("Brass Lamp")).toBeVisible();
    await expect(page2.getByText(/\d+h \d+m left|\d+m left/)).toBeVisible();
  });
});

test.describe("wishlist", () => {
  test("hearting a listing saves it, the wishlist shows it, and it can go straight to the cart", async ({ page }) => {
    const api = await openAs(page, "buyer", { listings: catalogue });
    await page.goto("/marketplace");
    await card(page, "Wooden Chair").getByRole("button", { name: "Add to wishlist" }).click();
    await expect.poll(() => api.to("/marketplace/wishlist/101", "POST").length).toBe(1);
    await expect(card(page, "Wooden Chair").getByRole("button", { name: "Remove from wishlist" })).toBeVisible();

    await page.getByRole("button", { name: "Wishlist", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Wooden Chair" })).toBeVisible();
    await page.getByRole("button", { name: /Add to Cart/i }).first().click();
    // The wishlist carries the seller, so the item is accepted (it must not be refused as sample content).
    await expect(page.getByText(/Added Wooden Chair to cart/)).toBeVisible();
    await expect(page.getByText(/can't be ordered yet/)).toHaveCount(0);
  });
});

test.describe("cart", () => {
  test("quantities stop at the seller's stock", async ({ page }) => {
    await openAs(page, "buyer", { listings: catalogue });
    await page.goto("/marketplace");
    await addToCart(page, "Desk Lamp");
    await addToCart(page, "Desk Lamp");
    await addToCart(page, "Desk Lamp");
    await expect(page.getByText("Only 2 of Desk Lamp available.").first()).toBeVisible();

    await openCart(page);
    const line = page.getByRole("heading", { name: "Desk Lamp", level: 4 }).locator("xpath=ancestor::div[contains(@class,'rounded-2xl')][1]");
    await expect(line.getByText("2", { exact: true })).toBeVisible();
    await line.getByRole("button", { name: "+" }).click();
    await expect(line.getByText("2", { exact: true })).toBeVisible();
  });

  test("items from two sellers charge the delivery fee once per seller", async ({ page }) => {
    await openAs(page, "buyer", { listings: catalogue });
    await page.goto("/marketplace");
    await addToCart(page, "Wooden Chair");
    await addToCart(page, "Desk Lamp");
    await openCart(page);
    await page.getByText("Doorstep Runner (+₹30)").click();
    await expect(page.getByText("Delivery Fee:").locator("xpath=following-sibling::span")).toHaveText("₹60");
  });

  test("an empty cart says so", async ({ page }) => {
    await openAs(page, "buyer", { listings: catalogue });
    await page.goto("/marketplace?tab=cart");
    await expect(page.getByText("Your Cart is Empty")).toBeVisible();
  });
});

test.describe("checkout", () => {
  async function fillAddress(page: Page) {
    await page.getByPlaceholder("Tower A - Flat 302").fill("Tower A - Flat 302");
  }

  test("cash order: one order per seller with the exact payload the API expects", async ({ page }) => {
    const api = await openAs(page, "buyer", { listings: catalogue });
    await page.goto("/marketplace");
    await addToCart(page, "Wooden Chair");
    await addToCart(page, "Desk Lamp");
    await openCart(page);
    await fillAddress(page);
    await page.getByRole("button", { name: /Place Order/ }).click();

    await expect(page).toHaveURL(/\/marketplace\/orders/);
    const posts = api.to("/marketplace/orders", "POST");
    expect(posts).toHaveLength(2);
    const bySeller = Object.fromEntries(posts.map((p) => [p.body.sellerId, p.body]));
    expect(bySeller[20]).toMatchObject({ sellerId: 20, paymentMethod: "CASH_ON_HANDOVER", items: [{ listingId: 101, quantity: 1, unitPrice: 1000 }] });
    expect(bySeller[30]).toMatchObject({ sellerId: 30, paymentMethod: "CASH_ON_HANDOVER", items: [{ listingId: 102, quantity: 1, unitPrice: 500 }] });
    for (const p of posts) {
      expect(typeof p.body.totalAmount).toBe("number");
      expect(p.body.deliveryAddress).toContain("Tower A - Flat 302");
    }
  });

  test("a valid coupon is checked on the server and shows its discount; a bad one shows the reason", async ({ page }) => {
    const api = await openAs(page, "buyer", { listings: catalogue, coupons: { SAVE100: { discountType: "FIXED", discountValue: 100 } } });
    await page.goto("/marketplace");
    await addToCart(page, "Wooden Chair");
    await openCart(page);

    await page.getByPlaceholder("e.g. COMMUNITY10").fill("nope");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("Coupon code not found or expired")).toBeVisible();

    await page.getByPlaceholder("e.g. COMMUNITY10").fill("save100");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("Coupon Discount:")).toBeVisible();
    await expect(page.getByText("Total Payable:").locator("xpath=following-sibling::span")).toHaveText("₹900");

    const validations = api.to("/marketplace/coupons/validate", "POST");
    expect(validations.at(-1)?.body).toEqual({ code: "SAVE100", subtotal: 1000 });

    await fillAddress(page);
    await page.getByRole("button", { name: /Place Order/ }).click();
    await expect(page).toHaveURL(/\/marketplace\/orders/);
    expect(api.to("/marketplace/orders", "POST")[0].body.couponCode).toBe("SAVE100");
    // The server's discount is what the order page shows.
    await expect(page.getByText(/Saved .*100.* with SAVE100/)).toBeVisible();
  });

  test("when one seller's order fails the other still goes through and the failed item stays in the cart", async ({ page }) => {
    const api = await openAs(page, "buyer", { listings: catalogue, failOrdersForSellers: [30] });
    await page.goto("/marketplace");
    await addToCart(page, "Wooden Chair");
    await addToCart(page, "Desk Lamp");
    await openCart(page);
    await fillAddress(page);
    await page.getByRole("button", { name: /Place Order/ }).click();

    await expect(page.getByText(/Couldn't place the order for Meena Seller/)).toBeVisible();
    expect(api.state.orders).toHaveLength(1);
    // Still on the cart, now holding only the lamp.
    await expect(page.getByRole("heading", { name: /Shopping Cart \(1 items\)/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Desk Lamp", level: 4 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Wooden Chair", level: 4 })).toHaveCount(0);

    // Retrying must not order the chair a second time.
    api.state.failOrdersForSellers = [];
    await page.getByRole("button", { name: /Place Order/ }).click();
    await expect(page).toHaveURL(/\/marketplace\/orders/);
    const chairOrders = api.to("/marketplace/orders", "POST").filter((p) => p.body.sellerId === 20);
    expect(chairOrders).toHaveLength(1);
  });

  test("UPI and cards are not selectable; the wallet is only offered when the community has Mana Pay", async ({ page }) => {
    await openAs(page, "buyer", { listings: catalogue });
    await page.goto("/marketplace");
    await addToCart(page, "Wooden Chair");
    await openCart(page);
    await expect(page.getByRole("button", { name: /^UPI/ })).toBeDisabled();
    await expect(page.getByRole("button", { name: /Cards \/ NetBank/ })).toBeDisabled();
    await expect(page.getByRole("button", { name: /Mana Wallet/ })).toBeDisabled();
    await expect(page.getByRole("button", { name: /Cash on Pickup/ })).toBeEnabled();
    // No fake QR flow any more.
    await expect(page.getByText("manacommunity@upi")).toHaveCount(0);
    await expect(page.getByText("I Have Completed Payment")).toHaveCount(0);
  });

  test("wallet order is placed unpaid, then its payment opens on Orders against the right record", async ({ page }) => {
    const api = await openAs(page, "buyer", { listings: catalogue, gateways: ["MANA_PAY"] });
    await page.goto("/marketplace");
    await addToCart(page, "Wooden Chair");
    await openCart(page);
    await expect(page.getByRole("button", { name: /Mana Wallet/ })).toBeEnabled();
    await page.getByRole("button", { name: /Mana Wallet/ }).click();
    await fillAddress(page);
    await page.getByRole("button", { name: /Place Order/ }).click();

    await expect(page).toHaveURL(/\/marketplace\/orders/);
    expect(api.to("/marketplace/orders", "POST")[0].body.paymentMethod).toBe("WALLET");
    await expect.poll(() => api.to("/payments/orders", "POST").length).toBe(1);
    const payment = api.to("/payments/orders", "POST")[0].body;
    expect(payment).toMatchObject({ gateway: "MANA_PAY", referenceType: "MARKET_LISTING_ORDER", referenceId: api.state.orders[0].id, amount: 1000 });
  });
});

test.describe("orders", () => {
  test("the buyer can reveal a handover PIN, and asking again is a real request", async ({ page }) => {
    const api = await openAs(page, "buyer", { listings: catalogue, orders: [order({ id: 900, status: "CONFIRMED" })] });
    await page.goto("/marketplace/orders");
    await expect(page.getByText("Order #ORD-T-900")).toBeVisible();
    await page.getByRole("button", { name: "Show my PIN" }).click();
    await expect(page.getByText("7391")).toBeVisible();
    expect(api.to("/handover-pin", "POST")).toHaveLength(1);
  });

  test("the buyer can cancel an unpaid order but not one that is already paid online", async ({ page }) => {
    const api = await openAs(page, "buyer", {
      listings: catalogue,
      orders: [
        order({ id: 901, orderNumber: "ORD-T-901", status: "CONFIRMED" }),
        order({ id: 902, orderNumber: "ORD-T-902", status: "CONFIRMED", paymentMethod: "WALLET", paymentStatus: "PAID" }),
      ],
    });
    await page.goto("/marketplace/orders");
    const paid = page.getByText("Order #ORD-T-902").locator("xpath=ancestor::div[contains(@class,'rounded-3xl')][1]");
    const unpaid = page.getByText("Order #ORD-T-901").locator("xpath=ancestor::div[contains(@class,'rounded-3xl')][1]");
    await expect(paid.getByRole("button", { name: "Cancel" })).toHaveCount(0);

    page.once("dialog", (d) => d.accept());
    await unpaid.getByRole("button", { name: "Cancel" }).click();
    await expect.poll(() => api.to("/marketplace/orders/901/status", "PUT").at(-1)?.query.get("status")).toBe("CANCELLED");
  });

  test("an unpaid wallet order offers Pay now and tells the seller to wait", async ({ page }) => {
    await openAs(page, "buyer", { listings: catalogue, gateways: ["MANA_PAY"], orders: [order({ id: 903, orderNumber: "ORD-T-903", status: "PENDING", paymentMethod: "WALLET", paymentStatus: "PENDING" })] });
    await page.goto("/marketplace/orders");
    await expect(page.getByRole("button", { name: "Pay now" })).toBeVisible();
    // No handover PIN until it is paid.
    await expect(page.getByRole("button", { name: "Show my PIN" })).toHaveCount(0);
  });

  test("the seller hands over with the buyer's PIN; a wrong PIN is refused, then Complete Order appears", async ({ page }) => {
    const api = await openAs(page, "seller", { listings: catalogue, orders: [order({ id: 910, orderNumber: "ORD-T-910", buyerId: 77, buyerName: "Neighbour", sellerId: ME_ID, sellerName: "Asha Buyer", status: "SHIPPED" })] });
    await page.goto("/marketplace/orders");
    await page.getByRole("button", { name: "Sales Orders" }).click();
    await expect(page.getByText("Order #ORD-T-910")).toBeVisible();
    // The seller can no longer mark an order delivered by themselves.
    await expect(page.getByRole("button", { name: /Mark.*Delivered/i })).toHaveCount(0);

    await page.getByRole("button", { name: "Enter buyer's PIN" }).click();
    await page.getByPlaceholder("4-digit PIN").fill("0000");
    await page.getByRole("button", { name: "Confirm Handover" }).click();
    await expect(page.getByText(/Invalid 4-digit security PIN/)).toBeVisible();
    expect(api.state.orders[0].status).toBe("SHIPPED");

    await page.getByPlaceholder("4-digit PIN").fill("4821");
    await page.getByRole("button", { name: "Confirm Handover" }).click();
    await expect(page.getByRole("button", { name: "Complete Order" })).toBeVisible();
    expect(api.to("/verify-otp", "POST").map((c) => c.query.get("otp"))).toEqual(["0000", "4821"]);

    await page.getByRole("button", { name: "Complete Order" }).click();
    await expect.poll(() => api.to("/marketplace/orders/910/status", "PUT").at(-1)?.query.get("status")).toBe("COMPLETED");
  });

  test("a seller cannot start work on an unpaid online order", async ({ page }) => {
    await openAs(page, "seller", { listings: catalogue, orders: [order({ id: 911, orderNumber: "ORD-T-911", buyerId: 77, buyerName: "Neighbour", sellerId: ME_ID, status: "PENDING", paymentMethod: "WALLET", paymentStatus: "PENDING" })] });
    await page.goto("/marketplace/orders");
    await page.getByRole("button", { name: "Sales Orders" }).click();
    await expect(page.getByText(/Waiting for the buyer to pay/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Confirm Order" })).toHaveCount(0);
  });
});

test.describe("selling", () => {
  test("a seller can post a listing from the sell form", async ({ page }) => {
    const api = await openAs(page, "seller", { listings: catalogue });
    await page.goto("/marketplace/sell");
    await page.getByPlaceholder(/Solid Wood Coffee Table/).fill("Study Table");
    await page.getByPlaceholder("e.g. 2500").fill("3200");
    await page.getByRole("button", { name: /Publish Listing/ }).click();

    await expect.poll(() => api.to("/marketplace/listings", "POST").length).toBe(1);
    expect(api.to("/marketplace/listings", "POST")[0].body).toMatchObject({ title: "Study Table", price: 3200 });
  });

  test("the sell form will not submit without a title", async ({ page }) => {
    const api = await openAs(page, "seller", { listings: catalogue });
    await page.goto("/marketplace/sell");
    await page.getByRole("button", { name: /Publish Listing/ }).click();
    await expect(page.getByPlaceholder(/Solid Wood Coffee Table/)).toHaveJSProperty("validity.valueMissing", true);
    expect(api.to("/marketplace/listings", "POST")).toHaveLength(0);
  });
});

test.describe("tabs that used to show invented content", () => {
  for (const [tab, invented] of [["food", "Hyderabadi Chicken Dum Biryani"], ["rentals", "DSLR Camera Canon EOS"], ["services", "AC Repair & Deep Servicing"]] as const) {
    test(`${tab} no longer shows "${invented}"`, async ({ page }) => {
      const errors = noPageErrors(page);
      await openAs(page, "buyer", { listings: catalogue });
      await page.goto(`/marketplace?tab=${tab}`);
      await page.waitForLoadState("networkidle");
      await expect(page.getByText(invented)).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }
});
