import { expect, test, type Page } from "@playwright/test";
import { injectAuth, mockAuthRoutes, MOCK_USER_WITH_PROFILE } from "../fixtures/auth";

// Local browser contract checks use simulated API responses. These do not certify a live backend.
const order = {
  id: 41, orderNumber: "GB-41", dealId: 8, dealTitle: "Community rice bundle", quantity: 2,
  unitPrice: 400.5, totalAmount: 801, status: "PICKED_UP", paymentMethod: "UPI", createdAt: "2026-06-25T09:00:00",
};
type ReviewPayload = { orderId: string; dealId: string; productRating: number; deliveryRating: number; comment: string };
type DisputePayload = { orderId: string; dealId: string; reason: string; description: string; requestedResolution: string };
type SavedDispute = DisputePayload & { id: string; status: string; vendorResponse?: string; createdAt: string };

async function setup(page: Page) {
  const user = { ...MOCK_USER_WITH_PROFILE, roles: ["MEMBER"], role: "MEMBER", enabledModules: ["GROUP_BUYING"], permissions: ["View Group Buying"] };
  await injectAuth(page);
  await mockAuthRoutes(page);
  await page.routeWebSocket(/\/ws(?:[/?]|$)/, () => {});
  await page.addInitScript((viewer) => {
    localStorage.setItem("mana_user", JSON.stringify(viewer));
    localStorage.setItem("mana_group_orders", JSON.stringify([{ id: "stale-order", dealTitle: "Other account purchase", status: "DELIVERED" }]));
  }, user);
  await page.route("**/api/users/me", (route) => route.fulfill({ json: user }));
  await page.route("**/api/community/modules**", (route) => route.fulfill({ json: ["GROUP_BUYING"] }));
  const backend = {
    orders: [order], disputes: [] as SavedDispute[], reviews: [] as ReviewPayload[],
    orderError: false, reviewError: "", disputeError: "",
    reviewGate: undefined as Promise<void> | undefined,
    disputeGate: undefined as Promise<void> | undefined,
  };
  await page.route("**/api/group-buying/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (path.endsWith("/my-orders")) {
      await route.fulfill(backend.orderError ? { status: 403, json: { message: "Order history unavailable" } } : { json: backend.orders });
    } else if (path.endsWith("/reviews") && method === "POST") {
      if (backend.reviewGate) await backend.reviewGate;
      if (backend.reviewError) {
        await route.fulfill({ status: 409, json: { message: backend.reviewError } });
        return;
      }
      const payload = route.request().postDataJSON() as ReviewPayload;
      backend.reviews.push(payload);
      await route.fulfill({ json: { ...payload, id: "REVIEW-1", createdAt: "2026-06-25T12:00:00" } });
    } else if (path.includes("/reviews/deal/")) {
      const dealId = decodeURIComponent(path.split("/").at(-1)!);
      await route.fulfill({ json: backend.reviews.filter((review) => review.dealId === dealId).map((review, index) => ({ ...review, id: `REVIEW-${index + 1}`, createdAt: "2026-06-25T12:00:00" })) });
    } else if (path.endsWith("/disputes") && method === "POST") {
      if (backend.disputeGate) await backend.disputeGate;
      if (backend.disputeError) {
        await route.fulfill({ status: 400, json: { message: backend.disputeError } });
        return;
      }
      const saved: SavedDispute = { ...route.request().postDataJSON(), id: "DISP-1", status: "SUBMITTED", createdAt: "2026-06-25T12:00:00" };
      backend.disputes.push(saved);
      await route.fulfill({ json: saved });
    } else if (path.endsWith("/disputes")) {
      await route.fulfill({ json: backend.disputes });
    } else {
      await route.fulfill({ status: 404, json: { message: "Unexpected group-buying API request" } });
    }
  });
  return backend;
}

test("order history loads server orders and persisted disputes, ignoring stale browser orders", async ({ page }) => {
  const backend = await setup(page);
  backend.disputes.push({ id: "DISP-EXISTING", orderId: "GB-41", dealId: "8", reason: "Quantity Mismatch", description: "One missing bag", requestedResolution: "REPLACEMENT", status: "UNDER_REVIEW", vendorResponse: "Replacement arranged", createdAt: "2026-06-25" });
  await page.goto("/group-buying/my-orders");
  await expect(page.getByText("Community rice bundle", { exact: true })).toBeVisible();
  await expect(page.getByText("₹400.5/unit", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Review", exact: true })).toBeVisible();
  await expect(page.getByText("DISP-EXISTING · UNDER_REVIEW")).toBeVisible();
  await expect(page.getByText("Vendor response: Replacement arranged")).toBeVisible();
  await expect(page.getByText("Other account purchase")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("DISP-EXISTING · UNDER_REVIEW")).toBeVisible();
});

test("an empty server history does not revive browser orders", async ({ page }) => {
  const backend = await setup(page);
  backend.orders = [];
  await page.goto("/group-buying/my-orders");
  await expect(page.getByText("No orders yet", { exact: true })).toBeVisible();
  await expect(page.getByText("Other account purchase")).toHaveCount(0);
});

test("order history failure is visible and retry reloads from the server", async ({ page }) => {
  const backend = await setup(page);
  backend.orderError = true;
  await page.goto("/group-buying/my-orders");
  await expect(page.getByRole("alert").filter({ hasText: "Order history unavailable" })).toBeVisible();
  await expect(page.getByText("No orders yet", { exact: true })).toHaveCount(0);
  backend.orderError = false;
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByText("Community rice bundle", { exact: true })).toBeVisible();
});

test("review requires both ratings and waits for a server acknowledgement", async ({ page }) => {
  const backend = await setup(page);
  let release!: () => void;
  backend.reviewGate = new Promise<void>((resolve) => { release = resolve; });
  await page.goto("/group-buying/review/GB-41");
  await expect(page.getByText("Community rice bundle", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Product rating: 4 stars", exact: true }).click();
  await expect(page.getByRole("button", { name: "Submit Review", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Delivery rating: 3 stars", exact: true }).click();
  await page.getByLabel("Review comment").fill("Fresh rice");
  await page.getByRole("button", { name: "Submit Review", exact: true }).click();
  await expect(page.getByRole("button", { name: "Submitting…", exact: true })).toBeDisabled();
  await expect(page.getByRole("heading", { name: "Review Submitted!" })).toHaveCount(0);
  release();
  await expect(page.getByRole("heading", { name: "Review Submitted!" })).toBeVisible();
  expect(backend.reviews).toEqual([{ orderId: "GB-41", dealId: "8", productRating: 4, deliveryRating: 3, comment: "Fresh rice" }]);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Review already submitted" })).toBeVisible();
  await expect(page.getByText("Product: 4/5 · Delivery: 3/5")).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit Review", exact: true })).toHaveCount(0);
});

test("a rejected review preserves input and never reports success", async ({ page }) => {
  const backend = await setup(page);
  backend.reviewError = "This order already has a review.";
  await page.goto("/group-buying/review/GB-41");
  await page.getByRole("button", { name: "Product rating: 5 stars", exact: true }).click();
  await page.getByRole("button", { name: "Delivery rating: 4 stars", exact: true }).click();
  await page.getByLabel("Review comment").fill("Keep my feedback");
  await page.getByRole("button", { name: "Submit Review", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "already has a review" })).toBeVisible();
  await expect(page.getByLabel("Review comment")).toHaveValue("Keep my feedback");
  await expect(page.getByRole("heading", { name: "Review Submitted!" })).toHaveCount(0);
  expect(backend.reviews).toEqual([]);
});

test("disputes handle rejection and save the requested resolution and returned reference", async ({ page }) => {
  const backend = await setup(page);
  backend.disputeError = "Dispute could not be accepted.";
  await page.goto("/group-buying/dispute/GB-41");
  await page.getByRole("button", { name: /Quantity Mismatch/ }).click();
  await page.getByLabel("Issue description").fill("One bag was missing");
  await page.getByLabel("Requested resolution").selectOption("REPLACEMENT");
  await page.getByRole("button", { name: "Raise Dispute", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "could not be accepted" })).toBeVisible();
  await expect(page.getByLabel("Issue description")).toHaveValue("One bag was missing");
  await expect(page.getByRole("heading", { name: "Dispute Raised" })).toHaveCount(0);
  backend.disputeError = "";
  let release!: () => void;
  backend.disputeGate = new Promise<void>((resolve) => { release = resolve; });
  await page.getByRole("button", { name: "Raise Dispute", exact: true }).click();
  await expect(page.getByRole("button", { name: "Submitting…", exact: true })).toBeDisabled();
  await expect(page.getByRole("heading", { name: "Dispute Raised" })).toHaveCount(0);
  release();
  await expect(page.getByRole("heading", { name: "Dispute Raised" })).toBeVisible();
  await expect(page.getByText("Reference: DISP-1 · Status: SUBMITTED")).toBeVisible();
  expect(backend.disputes[0]).toMatchObject({ orderId: "GB-41", dealId: "8", reason: "Quantity Mismatch", description: "One bag was missing", requestedResolution: "REPLACEMENT" });
  await page.getByRole("button", { name: "Back to orders", exact: true }).click();
  await expect(page.getByText("DISP-1 · SUBMITTED")).toBeVisible();
  await page.reload();
  await expect(page.getByText("DISP-1 · SUBMITTED")).toBeVisible();
  await expect(page.getByText("Escrow Protected", { exact: true })).toHaveCount(0);
});

test("a missing order cannot be reviewed or disputed", async ({ page }) => {
  const backend = await setup(page);
  backend.orders = [];
  await page.goto("/group-buying/review/unknown");
  await expect(page.getByRole("alert").filter({ hasText: "not found in your account" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit Review", exact: true })).toBeDisabled();
  await page.goto("/group-buying/dispute/unknown");
  await expect(page.getByRole("alert").filter({ hasText: "not found in your account" })).toBeVisible();
  await page.getByRole("button", { name: /Quality Issue/ }).click();
  await page.getByLabel("Issue description").fill("Cannot attach to a different account");
  await expect(page.getByRole("button", { name: "Raise Dispute", exact: true })).toBeDisabled();
  expect(backend.reviews).toEqual([]);
  expect(backend.disputes).toEqual([]);
});

test("a pending-payment order cannot be reviewed", async ({ page }) => {
  const backend = await setup(page);
  backend.orders = [{ ...order, status: "PENDING_PAYMENT" }];
  await page.goto("/group-buying/review/GB-41");
  await expect(page.getByRole("alert").filter({ hasText: "Only delivered or collected orders" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Product rating: 5 stars", exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Submit Review", exact: true })).toBeDisabled();
  expect(backend.reviews).toEqual([]);
});
