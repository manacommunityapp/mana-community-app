import { expect, test, type Page } from "@playwright/test";
import { injectAuth, mockAuthRoutes, MOCK_USER_WITH_PROFILE } from "../fixtures/auth";

const demand = { id: "31", title: "Community rice request", category: "Groceries", description: "Shared rice request", upvotes: 3, hasUpvoted: false, legacyUpvotes: 0, status: "OPEN", vendorOffers: [{ id: "77", vendorId: "VND-4", vendorName: "Local vendor", offeredPrice: 275, minimumQty: 2, vendorRating: null, terms: "Collect at the desk" }] };

async function setup(page: Page) {
  const user = { ...MOCK_USER_WITH_PROFILE, roles: ["MEMBER"], role: "MEMBER", enabledModules: ["GROUP_BUYING"], permissions: ["View Group Buying"] };
  await injectAuth(page);
  await mockAuthRoutes(page);
  await page.routeWebSocket(/\/ws(?:[/?]|$)/, () => {});
  await page.addInitScript((viewer) => localStorage.setItem("mana_user", JSON.stringify(viewer)), user);
  await page.route("**/api/users/me", (route) => route.fulfill({ json: user }));
  await page.route("**/api/community/modules**", (route) => route.fulfill({ json: ["GROUP_BUYING"] }));
  const backend = {
    demands: [structuredClone(demand)], readError: false, createError: "", voteError: "", acceptError: "",
    createGate: undefined as Promise<void> | undefined, voteGate: undefined as Promise<void> | undefined, acceptGate: undefined as Promise<void> | undefined,
    acceptedPath: "", dealReads: 0,
  };
  const deal = { id: "901", title: "Server-created group deal", category: "Groceries", currentPrice: 275, vendorId: "VND-4", vendorName: "Local vendor", targetQty: 2, dealStatus: "OPEN", dealEndsAt: "2027-01-01T00:00:00" };
  await page.route("**/api/group-buying/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (path.endsWith("/demand") && method === "GET") {
      await route.fulfill(backend.readError ? { status: 403, json: { message: "Demand board unavailable" } } : { json: backend.demands });
    } else if (path.endsWith("/demand") && method === "POST") {
      if (backend.createGate) await backend.createGate;
      if (backend.createError) { await route.fulfill({ status: 400, json: { message: backend.createError } }); return; }
      const created = { ...route.request().postDataJSON(), id: "51", upvotes: 1, hasUpvoted: true, status: "OPEN", vendorOffers: [] };
      backend.demands.push(created);
      await route.fulfill({ json: created });
    } else if (path.endsWith("/upvote")) {
      if (backend.voteGate) await backend.voteGate;
      if (backend.voteError) { await route.fulfill({ status: 400, json: { message: backend.voteError } }); return; }
      if (!backend.demands[0].hasUpvoted) backend.demands[0].upvotes += 1;
      backend.demands[0].hasUpvoted = true;
      await route.fulfill({ status: 204 });
    } else if (path.endsWith("/accept")) {
      backend.acceptedPath = path;
      if (backend.acceptGate) await backend.acceptGate;
      if (backend.acceptError) { await route.fulfill({ status: 403, json: { message: backend.acceptError } }); return; }
      backend.demands[0].status = "FULFILLED";
      await route.fulfill({ json: deal });
    } else if (path.endsWith("/deals/901")) {
      backend.dealReads += 1;
      await route.fulfill({ json: deal });
    } else {
      await route.fulfill({ status: 404, json: { message: "Unexpected request" } });
    }
  });
  return backend;
}

test("demand creation preserves rejected input and waits for backend persistence", async ({ page }) => {
  const backend = await setup(page);
  backend.createError = "Request was rejected";
  await page.goto("/group-buying/demand-board");
  await expect(page.getByText("Community rice request", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Propose Product" }).click();
  await page.getByLabel("Product name", { exact: true }).fill("New pantry request");
  await page.getByLabel("Request description").fill("Rice and pulses");
  await page.getByRole("button", { name: "Post Request", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Request was rejected" })).toBeVisible();
  await expect(page.getByLabel("Product name", { exact: true })).toHaveValue("New pantry request");
  expect(backend.demands).toHaveLength(1);
  backend.createError = "";
  let release!: () => void;
  backend.createGate = new Promise<void>((resolve) => { release = resolve; });
  await page.getByRole("button", { name: "Post Request", exact: true }).click();
  await expect(page.getByRole("button", { name: "Saving…", exact: true })).toBeDisabled();
  await expect(page.getByText("Your request was saved.", { exact: true })).toHaveCount(0);
  release();
  await expect(page.getByText("New pantry request", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("New pantry request", { exact: true })).toBeVisible();
});

test("demand load errors have a retry rather than a false empty state", async ({ page }) => {
  const backend = await setup(page);
  backend.readError = true;
  await page.goto("/group-buying/demand-board");
  await expect(page.getByRole("alert").filter({ hasText: "Demand board unavailable" })).toBeVisible();
  await expect(page.getByText("No community requests yet.", { exact: false })).toHaveCount(0);
  backend.readError = false;
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByText("Community rice request", { exact: true })).toBeVisible();
});

test("vote rejection keeps the total and successful votes refresh the server count", async ({ page }) => {
  const backend = await setup(page);
  backend.voteError = "Vote was rejected";
  await page.goto("/group-buying/demand-board");
  const vote = page.getByRole("button", { name: "Upvote Community rice request", exact: true });
  await expect(vote).toHaveText("3");
  await vote.click();
  await expect(page.getByRole("alert").filter({ hasText: "Vote was rejected" })).toBeVisible();
  await expect(vote).toHaveText("3");
  backend.voteError = "";
  let release!: () => void;
  backend.voteGate = new Promise<void>((resolve) => { release = resolve; });
  await vote.click();
  await expect(vote).toBeDisabled();
  await expect(vote).toHaveText("3");
  release();
  await expect(vote).toHaveText("4");
  await expect(vote).toHaveAttribute("aria-pressed", "true");
  await expect(vote).toBeDisabled();
  await page.reload();
  await expect(vote).toHaveText("4");
  await expect(vote).toHaveAttribute("aria-pressed", "true");
  await expect(vote).toBeDisabled();
});

test("direct offer links use the offer ID and navigate only after backend acceptance", async ({ page }) => {
  const backend = await setup(page);
  backend.acceptError = "Only the requester can accept an offer";
  await page.goto("/group-buying/demand/31");
  await expect(page.getByRole("heading", { name: "Community rice request", exact: true })).toBeVisible();
  await expect(page.getByText("₹275", { exact: true })).toBeVisible();
  await expect(page.getByText("BEST MATCH", { exact: true })).toHaveCount(0);
  const accept = page.getByRole("button", { name: "Accept offer 77 from Local vendor", exact: true });
  await accept.click();
  await expect(page.getByRole("alert").filter({ hasText: "Only the requester" })).toBeVisible();
  expect(backend.acceptedPath).toBe("/api/group-buying/demand/31/offers/77/accept");
  await expect(page).toHaveURL(/\/demand\/31$/);
  backend.acceptError = "";
  let release!: () => void;
  backend.acceptGate = new Promise<void>((resolve) => { release = resolve; });
  await accept.click();
  await expect(accept).toBeDisabled();
  await expect(page).toHaveURL(/\/demand\/31$/);
  release();
  await expect(page).toHaveURL(/\/deal\/901$/);
  await expect(page.getByRole("heading", { name: "Server-created group deal", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Server-created group deal", exact: true })).toBeVisible();
  expect(backend.dealReads).toBeGreaterThanOrEqual(2);
});

test("closed demands disable voting and offer acceptance", async ({ page }) => {
  const backend = await setup(page);
  backend.demands[0].status = "FULFILLED";
  await page.goto("/group-buying/demand-board");
  await expect(page.getByRole("button", { name: "Upvote Community rice request", exact: true })).toBeDisabled();
  await page.goto("/group-buying/demand/31");
  await expect(page.getByRole("button", { name: "Accept offer 77 from Local vendor", exact: true })).toBeDisabled();
});

test("saved votes and historical totals remain visible after loading a new page", async ({ page }) => {
  const backend = await setup(page);
  backend.demands[0].hasUpvoted = true;
  backend.demands[0].legacyUpvotes = 2;
  await page.goto("/group-buying/demand-board");
  const vote = page.getByRole("button", { name: "Upvote Community rice request", exact: true });
  await expect(vote).toBeDisabled();
  await expect(vote).toHaveAttribute("aria-pressed", "true");
  await expect(vote).toHaveText("3");
  await expect(page.getByText("Voted", { exact: true })).toBeVisible();
  await expect(page.getByText("Includes 2 historical interests", { exact: true })).toBeVisible();
  await page.reload();
  await expect(vote).toBeDisabled();
  await expect(vote).toHaveText("3");
});
