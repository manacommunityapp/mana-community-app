import { test, expect, type Page } from "@playwright/test";
import { MOCK_TOKEN, MOCK_USER_WITH_PROFILE, injectAuth, mockAuthRoutes } from "../fixtures/auth";

const USER = {
  ...MOCK_USER_WITH_PROFILE,
  enabledModules: [...MOCK_USER_WITH_PROFILE.enabledModules, "VENDOR_MANAGEMENT", "FOOD_OS"],
};

const item = (id: number, productName: string, batchNumber?: string) => ({
  id, productName, batchNumber, fulfilmentGroupId: 1, orderItemId: id, requestedQuantity: 1, unitOfMeasure: "KG",
  unitPrice: 100, billedPrice: 100, isWeightAdjusted: false, status: "PENDING", createdAt: "2026-12-24T00:00:00Z",
});

const group = (id: number, status: string, items: object[]) => ({
  id, status, items, groupReference: `GRP-${id}`, orderId: 500, fulfilmentOwnerType: "DIRECT_VENDOR",
  deliveryMode: "VENDOR_DELIVERY", subtotalAmount: 100, requiresColdChain: false,
});

const recall = {
  id: 7, recallReference: "RCL-7", productName: "Tomato", batchNumber: "R1", severity: "MAJOR", status: "INITIATED", reason: "glass",
  affectedOrdersCount: 2, affectedCustomersCount: 2, totalRefundAmount: 200, refundsPending: 2, alertsQueued: 5, alertsSent: 3, affectedOrders: [],
};

async function openDesk(page: Page) {
  await injectAuth(page);
  await mockAuthRoutes(page);
  await page.addInitScript((user) => localStorage.setItem("mana_user", JSON.stringify(user)), USER);
  const sessionReply = { status: 200, json: { token: MOCK_TOKEN, user: USER } };
  await page.route("**/api/auth/**", (route) => route.fulfill(sessionReply));
  await page.route(/\/api\/users\/(me|profile)/, (route) => route.fulfill({ status: 200, json: USER }));
  await page.route("**/api/community/modules**", (route) => route.fulfill({ status: 200, json: USER.enabledModules }));
  await page.route("**/v1/fresh/fulfilment/orders/500/groups", (route) =>
    route.fulfill({ status: 200, json: [group(1, "PICKED", [item(11, "Tomato")]), group(2, "DELIVERED", [item(12, "Spinach", "OLD-1")])] }));
  await page.goto("/vendor-admin/fresh/fulfilment");
}

test("records a batch, and explains why one is refused", async ({ page }) => {
  await openDesk(page);
  await page.route("**/v1/fresh/fulfilment/items/11/batch", async (route) => {
    const { batchNumber } = route.request().postDataJSON();
    if (batchNumber === "R1") return route.fulfill({ status: 200, json: item(11, "Tomato", "R1") });
    if (batchNumber === "BAD") return route.fulfill({ status: 409, json: { status: 409, message: "Batch BAD is QUARANTINED and cannot be packed" } });
    return route.fulfill({ status: 404, json: { status: 404, message: "FoodProductionBatch not found" } });
  });
  await expect(page.getByText("No batch recorded")).toBeVisible();
  await expect(page.getByText("OLD-1")).toBeVisible();
  await expect(page.getByRole("button", { name: "Change batch for Spinach" })).toHaveCount(0);

  await page.getByRole("button", { name: "Record batch for Tomato" }).click();
  const input = page.getByLabel("Batch number for Tomato");
  const save = page.getByRole("button", { name: "Save", exact: true });
  await input.fill("NOPE");
  await save.click();
  await expect(page.getByRole("alert").filter({ hasText: "No batch with the number NOPE was found." })).toBeVisible();
  await input.fill("BAD");
  await save.click();
  await expect(page.getByRole("alert").filter({ hasText: "QUARANTINED" })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("batch-refused.png"), fullPage: true });
  await input.fill(" R1 ");
  await save.click();
  await expect(input).toHaveCount(0);
  await expect(page.getByText("R1", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Change batch for Tomato" })).toBeVisible();
});

test("shows alert and refund progress on a recall", async ({ page }) => {
  let current = recall;
  await openDesk(page);
  await page.route("**/v1/fresh/recalls", (route) => route.fulfill({ status: 200, json: [current] }));
  await page.route("**/v1/fresh/recalls/7/process-refunds", (route) => {
    current = current.refundsPending === 2
      ? { ...current, refundsPending: 1 }
      : { ...current, refundsPending: 0, status: "COMPLETED", alertsSent: 5 };
    return route.fulfill({ status: 200, json: current });
  });
  const dialogs: string[] = [];
  page.on("dialog", (dialog) => { dialogs.push(dialog.message()); void dialog.accept(); });

  await page.getByRole("button", { name: "Emergency Recall", exact: true }).click();
  await expect(page.getByText("everyone who ordered this product recently is warned, but nobody is refunded")).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("recall-dialog.png") });
  let sent: Record<string, unknown> = {};
  await page.route("**/v1/fresh/recalls/initiate", (route) => {
    sent = route.request().postDataJSON();
    return sent.batchNumber === "R1"
      ? route.fulfill({ status: 200, json: current })
      : route.fulfill({ status: 404, json: { status: 404, message: "No batch with the number TYPO was found" } });
  });
  const batch = page.getByLabel("Batch Number (Optional)");
  await page.getByPlaceholder("e.g. 1001").fill("9");
  await page.getByPlaceholder(/Chiller compressor/).fill("glass");
  await batch.fill("TYPO");
  await page.getByRole("button", { name: "Execute Emergency Recall" }).click();
  await expect.poll(() => dialogs.splice(0)).toEqual(["No batch with the number TYPO was found"]);
  await batch.fill(" R1 ");
  await page.getByRole("button", { name: "Execute Emergency Recall" }).click();
  await expect(batch).toHaveCount(0);
  expect(sent).toMatchObject({ vendorProductId: 9, batchNumber: "R1" });
  expect(sent).not.toHaveProperty("batchId");
  await page.getByRole("button", { name: /Product Recalls & Food Safety/ }).click();
  await expect(page.getByText("Alerts sent: 3 of 5")).toBeVisible();
  await expect(page.getByText("Refunds still owed: 2")).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("recall.png"), fullPage: true });

  const refund = page.getByRole("button", { name: "Execute Customer Refunds" });
  await refund.click();
  await expect(page.getByText("Refunds still owed: 1")).toBeVisible();
  await refund.click();
  await expect(page.getByText("Alerts sent: 5 of 5")).toBeVisible();
  await expect(refund).toHaveCount(0);
  await expect.poll(() => dialogs).toEqual(["1 refund is still owed. Process refunds again to retry.", "All refunds for this recall have been paid."]);
});
