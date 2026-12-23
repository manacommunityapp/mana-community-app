import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto("/login");
  await page.getByPlaceholder("name@example.com or 9876543210").fill(identifier);
  await page.getByPlaceholder("Enter your password").fill(password);
  await page.locator('button[type="submit"]').first().click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 60_000 });
  await page.getByRole("button", { name: /reject|essential only|decline/i }).first().click({ timeout: 3000 }).catch(() => {});
}

const unwrap = (body: unknown) => body && typeof body === "object" && "data" in body ? body.data : body;

test("isolated resident request, vote, vendor offer and acceptance persist through reload", async ({ page, browser }) => {
  const email = process.env.E2E_DEMAND_IDENTIFIER;
  const vendorEmail = process.env.E2E_DEMAND_VENDOR;
  const password = process.env.E2E_DEMAND_PASSWORD;
  test.skip(!email || !vendorEmail || !password, "Provide the isolated demand fixture accounts.");
  expect(new URL(process.env.E2E_LIVE_URL!).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/);
  expect(email).toMatch(/^aftercare-.*@portal\.test$/);
  expect(vendorEmail).toBe(`vendor-${email}`);
  await signIn(page, email!, password!);
  const title = `LOCAL QA demand ${Date.now()}`;
  await page.goto("/group-buying/demand-board");
  await expect(page.getByRole("heading", { name: "Demand Board", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Propose Product" }).click();
  await page.getByLabel("Product name", { exact: true }).fill(title);
  await page.getByLabel("Request description").fill("Synthetic local request for the demand workflow.");
  const createPromise = page.waitForResponse((response) => response.url().endsWith("/api/group-buying/demand") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Post Request", exact: true }).click();
  const createdResponse = await createPromise;
  expect(createdResponse.status()).toBe(200);
  const created = unwrap(await createdResponse.json()) as { id: string; upvotes: number };
  expect(created.id).toBeTruthy();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
  const vote = page.getByRole("button", { name: `Upvote ${title}`, exact: true });
  const previousTotal = Number(await vote.textContent());
  await vote.click();
  await expect(vote).toHaveText(String(previousTotal + 1));
  await page.reload();
  await expect(vote).toHaveText(String(previousTotal + 1));

  const vendorContext = await browser.newContext({ baseURL: process.env.E2E_LIVE_URL });
  try {
    const vendorPage = await vendorContext.newPage();
    await signIn(vendorPage, vendorEmail!, password!);
    const csrf = (await vendorContext.cookies()).find((cookie) => cookie.name === "XSRF-TOKEN");
    const headers = { "X-Platform": "web", ...(csrf ? { "X-XSRF-TOKEN": decodeURIComponent(csrf.value) } : {}) };
    const offerResponse = await vendorPage.request.post(`/api/group-buying/demand/${created.id}/offers`, { headers, data: { offeredPrice: 275, minimumQty: 2, terms: "LOCAL QA collection only; no payment." } });
    expect(offerResponse.status()).toBe(200);
    const offer = unwrap(await offerResponse.json()) as { id: string; vendorId: string };
    expect(String(offer.id)).toMatch(/^[1-9]\d*$/);
    expect(offer.id).not.toBe(offer.vendorId);

    await page.goto(`/group-buying/demand/${created.id}`);
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    const acceptPromise = page.waitForResponse((response) => response.url().endsWith(`/demand/${created.id}/offers/${offer.id}/accept`) && response.request().method() === "POST");
    await page.getByRole("button", { name: `Accept offer ${offer.id} from Local QA Demand Vendor`, exact: true }).click();
    const acceptedResponse = await acceptPromise;
    expect(acceptedResponse.status()).toBe(200);
    const deal = unwrap(await acceptedResponse.json()) as { id: string };
    await expect(page).toHaveURL(new RegExp(`/group-buying/deal/${deal.id}$`));
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await page.goto(`/group-buying/demand/${created.id}`);
    await expect(page.getByText("Groceries · FULFILLED", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: `Accept offer ${offer.id} from Local QA Demand Vendor`, exact: true })).toBeDisabled();
    console.log(`Real isolated demand workflow: request ${created.id}, offer ${offer.id}, deal ${deal.id}; create/vote/accept and reload checks passed.`);
  } finally {
    await vendorContext.close();
  }
});
