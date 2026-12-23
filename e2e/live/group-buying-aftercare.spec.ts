import { expect, test } from "@playwright/test";

// Uses the existing live configuration: no traces/video or saved credentials.
// It reads the signed-in test account and checks missing-order rejection without changing existing orders.
test("group-buying order history and aftercare on the local backend", async ({ page, context }) => {
  const identifier = process.env.E2E_ADMIN_IDENTIFIER;
  const password = process.env.E2E_ADMIN_PASSWORD;
  test.skip(!identifier || !password, "Provide the local seeded test account through the E2E environment.");
  await page.goto("/login");
  await page.getByPlaceholder("name@example.com or 9876543210").fill(identifier!);
  await page.getByPlaceholder("Enter your password").fill(password!);
  await page.locator('button[type="submit"]').first().click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 60_000 });
  await page.getByRole("button", { name: /reject|essential only|decline/i }).first().click({ timeout: 3000 }).catch(() => {});

  const ordersResponse = await page.request.get("/api/group-buying/my-orders", { headers: { "X-Platform": "web" } });
  const disputesResponse = await page.request.get("/api/group-buying/disputes", { headers: { "X-Platform": "web" } });
  expect(ordersResponse.status()).toBe(200);
  expect(disputesResponse.status()).toBe(200);
  const unwrap = (body: unknown) => body && typeof body === "object" && "data" in body ? body.data : body;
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
