import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page) {
  const identifier = process.env.E2E_ADMIN_IDENTIFIER;
  const password = process.env.E2E_ADMIN_PASSWORD;
  test.skip(!identifier || !password, "Provide the local seeded test account through the E2E environment.");
  await page.goto("/login");
  await page.getByPlaceholder("name@example.com or 9876543210").fill(identifier!);
  await page.getByPlaceholder("Enter your password").fill(password!);
  await page.locator('button[type="submit"]').first().click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 60_000 });
  await page.getByRole("button", { name: /reject|essential only|decline/i }).first().click({ timeout: 3000 }).catch(() => {});
}

const unwrap = (body: unknown) => body && typeof body === "object" && "data" in body ? body.data : body;

// Uses the existing live configuration: no traces/video or saved credentials.
// It reads the signed-in test account and checks missing-order rejection without changing existing orders.
test("group-buying order history and aftercare on the local backend", async ({ page, context }) => {
  await signIn(page);

  const ordersResponse = await page.request.get("/api/group-buying/my-orders", { headers: { "X-Platform": "web" } });
  const disputesResponse = await page.request.get("/api/group-buying/disputes", { headers: { "X-Platform": "web" } });
  expect(ordersResponse.status()).toBe(200);
  expect(disputesResponse.status()).toBe(200);
  const orders = unwrap(await ordersResponse.json());
  const disputes = unwrap(await disputesResponse.json());
  expect(Array.isArray(orders)).toBe(true);
  expect(Array.isArray(disputes)).toBe(true);
  if (!Array.isArray(orders) || !Array.isArray(disputes)) throw new Error("The backend did not return order and dispute lists.");
  console.log(`Real local backend: ${orders.length} orders and ${disputes.length} disputes returned for the seeded account.`);

  await page.goto("/group-buying/my-orders");
  await expect(page.getByRole("heading", { name: "My Orders", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "My disputes" })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);

  const missingOrder = "__mana_local_qa_missing_order__";
  await page.goto(`/group-buying/review/${missingOrder}`);
  await expect(page.getByRole("alert").filter({ hasText: "not found in your account" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit Review", exact: true })).toBeDisabled();
  await page.goto(`/group-buying/dispute/${missingOrder}`);
  await expect(page.getByRole("alert").filter({ hasText: "not found in your account" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Raise Dispute", exact: true })).toBeDisabled();

  // Validate the real API independently of the disabled form. Neither invalid order can be saved.
  const csrf = (await context.cookies()).find((cookie) => cookie.name === "XSRF-TOKEN");
  const headers = { "X-Platform": "web", ...(csrf ? { "X-XSRF-TOKEN": decodeURIComponent(csrf.value) } : {}) };
  const reviewRejection = await page.request.post("/api/group-buying/reviews", {
    headers, data: { orderId: missingOrder, dealId: "0", productRating: 4, deliveryRating: 4, comment: "Local missing-order validation" },
  });
  const disputeRejection = await page.request.post("/api/group-buying/disputes", {
    headers, data: { orderId: missingOrder, dealId: "0", reason: "Local missing-order validation", description: "This order does not exist.", requestedResolution: "OTHER" },
  });
  expect([400, 403, 404, 409, 422]).toContain(reviewRejection.status());
  expect([400, 403, 404, 409, 422]).toContain(disputeRejection.status());
  console.log(`Real local backend: missing-order review ${reviewRejection.status()}, dispute ${disputeRejection.status()}.`);
});

test("a synthetic completed local order saves a review and dispute that survive reload", async ({ page, context }) => {
  const orderNumber = process.env.E2E_AFTERCARE_ORDER;
  test.skip(!orderNumber, "Provide a freshly seeded QA-AFTERCARE order to enable local mutation checks.");
  const base = new URL(process.env.E2E_LIVE_URL!);
  expect(["localhost", "127.0.0.1"]).toContain(base.hostname);
  expect(orderNumber).toMatch(/^QA-AFTERCARE-[A-Za-z0-9]+$/);
  expect(process.env.E2E_ADMIN_IDENTIFIER).toMatch(/^aftercare-.*@portal\.test$/);
  await signIn(page);
  const ordersResponse = await page.request.get("/api/group-buying/my-orders", { headers: { "X-Platform": "web" } });
  expect(ordersResponse.status()).toBe(200);
  const orders = unwrap(await ordersResponse.json());
  if (!Array.isArray(orders)) throw new Error("The server did not return order history.");
  const order = orders.find((candidate) => candidate.orderNumber === orderNumber);
  expect(order).toMatchObject({ status: "PICKED_UP" });
  expect(order.dealTitle).toMatch(/^LOCAL QA aftercare /);

  await page.goto(`/group-buying/review/${orderNumber}`);
  await page.getByRole("button", { name: "Product rating: 5 stars", exact: true }).click();
  await page.getByRole("button", { name: "Delivery rating: 4 stars", exact: true }).click();
  await page.getByLabel("Review comment").fill(`Local QA saved review ${orderNumber}`);
  const reviewResponsePromise = page.waitForResponse((response) => response.url().endsWith("/api/group-buying/reviews") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Submit Review", exact: true }).click();
  const reviewResponse = await reviewResponsePromise;
  expect(reviewResponse.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Review Submitted!" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Review already submitted" })).toBeVisible();
  await expect(page.getByText("Product: 5/5 · Delivery: 4/5")).toBeVisible();

  const csrf = (await context.cookies()).find((cookie) => cookie.name === "XSRF-TOKEN");
  const headers = { "X-Platform": "web", ...(csrf ? { "X-XSRF-TOKEN": decodeURIComponent(csrf.value) } : {}) };
  const duplicate = await page.request.post("/api/group-buying/reviews", {
    headers, data: { orderId: orderNumber, dealId: String(order.dealId), productRating: 5, deliveryRating: 4, comment: "Duplicate local QA review" },
  });
  expect([400, 409, 422]).toContain(duplicate.status());

  await page.goto(`/group-buying/dispute/${orderNumber}`);
  await page.getByRole("button", { name: /Quantity Mismatch/ }).click();
  await page.getByLabel("Issue description").fill(`Local QA saved dispute ${orderNumber}`);
  await page.getByLabel("Requested resolution").selectOption("REPLACEMENT");
  const disputeResponsePromise = page.waitForResponse((response) => response.url().endsWith("/api/group-buying/disputes") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Raise Dispute", exact: true }).click();
  const disputeResponse = await disputeResponsePromise;
  expect(disputeResponse.status()).toBe(200);
  const saved = unwrap(await disputeResponse.json()) as { id: string; status: string };
  expect(saved.id).toBeTruthy();
  expect(saved.status).toBe("SUBMITTED");
  await expect(page.getByRole("heading", { name: "Dispute Raised" })).toBeVisible();
  await page.getByRole("button", { name: "Back to orders", exact: true }).click();
  await expect(page.getByText(`${saved.id} · ${saved.status}`, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(`${saved.id} · ${saved.status}`, { exact: true })).toBeVisible();
  const persistedResponse = await page.request.get("/api/group-buying/disputes", { headers: { "X-Platform": "web" } });
  expect(persistedResponse.status()).toBe(200);
  const persisted = unwrap(await persistedResponse.json());
  expect(persisted).toEqual(expect.arrayContaining([expect.objectContaining({ id: saved.id, orderId: orderNumber, requestedResolution: "REPLACEMENT", description: `Local QA saved dispute ${orderNumber}` })]));
  console.log(`Real isolated backend: completed order review saved/reloaded, duplicate rejected (${duplicate.status()}), dispute saved/reloaded.`);
});
