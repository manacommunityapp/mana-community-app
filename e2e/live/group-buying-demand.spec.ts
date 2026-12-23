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
  const created = unwrap(await createdResponse.json()) as { id: string; upvotes: number; hasUpvoted: boolean };
  expect(created.id).toBeTruthy();
  expect(created.upvotes).toBe(1);
  expect(created.hasUpvoted).toBe(true);
  await expect(page.getByText(title, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
  const vote = page.getByRole("button", { name: `Upvote ${title}`, exact: true });
  await expect(vote).toHaveText("1");
  await expect(vote).toBeDisabled();
  await expect(vote).toHaveAttribute("aria-pressed", "true");
  const ownerCsrf = (await page.context().cookies()).find(cookie => cookie.name === "XSRF-TOKEN");
  const ownerHeaders = { "X-Platform": "web", ...(ownerCsrf ? { "X-XSRF-TOKEN": decodeURIComponent(ownerCsrf.value) } : {}) };
  for (let attempt = 0; attempt < 3; attempt++) {
    expect((await page.request.post(`/api/group-buying/demand/${created.id}/upvote`, { headers: ownerHeaders })).status()).toBe(200);
  }
  await page.reload();
  await expect(vote).toHaveText("1");

  const vendorContext = await browser.newContext({ baseURL: process.env.E2E_LIVE_URL });
  try {
    const vendorPage = await vendorContext.newPage();
    await signIn(vendorPage, vendorEmail!, password!);
    const csrf = (await vendorContext.cookies()).find((cookie) => cookie.name === "XSRF-TOKEN");
    const headers = { "X-Platform": "web", ...(csrf ? { "X-XSRF-TOKEN": decodeURIComponent(csrf.value) } : {}) };
    await vendorPage.goto("/group-buying/demand-board");
    const vendorVote = vendorPage.getByRole("button", { name: `Upvote ${title}`, exact: true });
    await expect(vendorVote).toBeEnabled();
    await expect(vendorVote).toHaveAttribute("aria-pressed", "false");
    const concurrent = await Promise.all(Array.from({ length: 8 }, () => vendorPage.request.post(`/api/group-buying/demand/${created.id}/upvote`, { headers })));
    expect(concurrent.map(response => response.status())).toEqual(Array(8).fill(200));
    await vendorPage.reload();
    await expect(vendorVote).toHaveText("2");
    await expect(vendorVote).toBeDisabled();
    await expect(vendorVote).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await expect(vote).toHaveText("2");
    await expect(vote).toBeDisabled();

    const otherContext = await browser.newContext({ baseURL: process.env.E2E_LIVE_URL });
    try {
      const otherPage = await otherContext.newPage();
      await signIn(otherPage, `other-${email}`, password!);
      const otherCsrf = (await otherContext.cookies()).find(cookie => cookie.name === "XSRF-TOKEN");
      const otherHeaders = { "X-Platform": "web", ...(otherCsrf ? { "X-XSRF-TOKEN": decodeURIComponent(otherCsrf.value) } : {}) };
      expect((await otherPage.request.post(`/api/group-buying/demand/${created.id}/upvote`, { headers: otherHeaders })).status()).toBe(403);
      const otherBoard = unwrap(await (await otherPage.request.get("/api/group-buying/demand")).json()) as { id: string }[];
      expect(otherBoard.some(item => item.id === created.id)).toBe(false);
    } finally { await otherContext.close(); }

    const independent = await vendorPage.request.post("/api/group-buying/demand", { headers, data: { title: `${title} independent`, category: "Groceries" } });
    expect(independent.status()).toBe(200);
    const independentDemand = unwrap(await independent.json()) as { id: string; upvotes: number; hasUpvoted: boolean };
    expect(independentDemand.upvotes).toBe(1);
    expect(independentDemand.hasUpvoted).toBe(true);
    const ownerBoard = unwrap(await (await page.request.get("/api/group-buying/demand")).json()) as { id: string; hasUpvoted: boolean }[];
    expect(ownerBoard.find(item => item.id === independentDemand.id)?.hasUpvoted).toBe(false);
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
    expect((await vendorPage.request.post(`/api/group-buying/demand/${created.id}/upvote`, { headers })).status()).toBeGreaterThanOrEqual(400);
    const closedBoard = unwrap(await (await page.request.get("/api/group-buying/demand")).json()) as { id: string; upvotes: number }[];
    expect(closedBoard.find(item => item.id === created.id)?.upvotes).toBe(2);
    console.log(`Real isolated demand workflow: request ${created.id}, offer ${offer.id}, deal ${deal.id}; create/vote/accept and reload checks passed.`);
  } finally {
    await vendorContext.close();
  }
});
