import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { test, expect, type Browser, type Page } from "@playwright/test";

/**
 * The sports section on a real test server, with real sign-ins.
 *
 * E2E_ADMIN_IDENTIFIER / E2E_ADMIN_PASSWORD  an organiser (asked for by scripts/e2e/live.mjs)
 * E2E_AUCTION_ID   a test auction that is live; the auction journey is skipped without it
 * E2E_ACCOUNTS     resident accounts for the viewer (default: load-accounts.csv in your user folder)
 */

const admin = { identifier: process.env.E2E_ADMIN_IDENTIFIER ?? "", password: process.env.E2E_ADMIN_PASSWORD ?? "" };
const auctionId = process.env.E2E_AUCTION_ID;

function resident() {
  try {
    const rows = readFileSync(process.env.E2E_ACCOUNTS ?? join(homedir(), "load-accounts.csv"), "utf8").split(/\r?\n/);
    const row = rows.find((line) => line && !line.startsWith("#"));
    return row ? { identifier: row.slice(0, row.indexOf(",")), password: row.slice(row.indexOf(",") + 1) } : null;
  } catch {
    return null;
  }
}

async function signIn(browser: Browser, account: { identifier: string; password: string }) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/login");
  await page.getByPlaceholder("name@example.com or 9876543210").fill(account.identifier);
  await page.getByPlaceholder("Enter your password").fill(account.password);
  await page.locator('button[type="submit"]').first().click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 60_000 });
  // The consent banner would cover buttons further down.
  await page.getByRole("button", { name: /reject|essential only|decline/i }).first().click({ timeout: 5_000 }).catch(() => {});
  return page;
}

const SCREENS = [
  "", "my-sports", "tournaments", "my-teams", "my-auctions", "register", "schedule", "venues",
  "auction", "admin", "analytics", "leaderboard", "challenges", "rankings",
];

test.describe.serial("sports on a real server", () => {
  let organiser: Page;

  test.beforeAll(async ({ browser }) => {
    if (!admin.identifier || !admin.password) throw new Error("Run this with: npm run test:e2e:live");
    organiser = await signIn(browser, admin);
  });

  for (const screen of SCREENS) {
    test(`/sports/${screen} opens without errors`, async () => {
      const problems: string[] = [];
      const onError = (error: Error) => problems.push(`script error: ${error.message}`);
      const onResponse = (response: { status(): number; url(): string }) => {
        if (response.status() >= 500) problems.push(`${response.status()} ${new URL(response.url()).pathname}`);
      };
      organiser.on("pageerror", onError);
      organiser.on("response", onResponse);
      try {
        await organiser.goto(`/sports/${screen}`);
        await organiser.waitForLoadState("networkidle", { timeout: 60_000 }).catch(() => problems.push("still loading after 60s"));
        await expect(organiser.getByText(/something went wrong|module not available/i)).toHaveCount(0);
        expect(problems).toEqual([]);
      } finally {
        organiser.off("pageerror", onError);
        organiser.off("response", onResponse);
      }
    });
  }

  test("a viewer follows the organiser through a bid, a sale and its undo", async ({ browser }) => {
    const account = resident();
    test.skip(!auctionId, "Set E2E_AUCTION_ID to a live test auction to run the auction journey.");
    test.skip(!account, "No resident account: run scripts/load/make-accounts.mjs first.");

    const viewer = await signIn(browser, account!);
    const address = `/sports/auction?configId=${auctionId}&tab=live`;
    await organiser.goto(address);
    await viewer.goto(address);

    const onBlock = (page: Page) => page.locator(".player-spotlight .player-name-big");
    const price = (page: Page) => page.locator(".bid-amount");

    const next = organiser.getByRole("button", { name: /Pick Next Player/ });
    await expect(next.or(onBlock(organiser))).toBeVisible({ timeout: 60_000 });
    if (await next.isVisible()) await next.click();
    await expect(onBlock(organiser)).toBeVisible();
    const player = (await onBlock(organiser).innerText()).trim();
    await expect(onBlock(viewer)).toHaveText(player);
    // The viewer can watch but cannot sell.
    await expect(viewer.getByRole("button", { name: "SOLD!", exact: true })).toHaveCount(0);

    const team = organiser.locator(".team-bid-card").first();
    await team.click();
    await expect(team).toContainText("Holding Bid");
    await expect(price(viewer)).toHaveText(await price(organiser).innerText());
    await expect(viewer.locator(".bid-team")).toHaveText(await organiser.locator(".bid-team").innerText());

    await organiser.getByRole("button", { name: "SOLD!", exact: true }).click();
    await expect(organiser.getByText("HAMMER DOWN • SOLD!")).toBeVisible();
    await organiser.mouse.click(10, 10);

    // Put things back: the sale is undone and the same player returns to the block for both.
    organiser.once("dialog", (dialog) => void dialog.accept());
    await organiser.getByRole("button", { name: "Undo last action" }).click();
    await expect(onBlock(organiser)).toHaveText(player);
    await expect(onBlock(viewer)).toHaveText(player);
  });
});
