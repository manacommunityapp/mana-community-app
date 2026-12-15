import { readFile } from "node:fs/promises";
import { test, expect, type Page } from "@playwright/test";
import { FakeAuction, defaultPlayers } from "../fixtures/auction-backend";

// The files an organiser takes away from an auction, and withdrawing a captain.

async function finishedAuction(page: Page, tab: "results" | "teams") {
  const players = defaultPlayers();
  Object.assign(players[0], { status: "SOLD", soldPrice: 1500, assignedTeamId: 1 });
  const auction = new FakeAuction({ players, config: { status: "COMPLETED" } });
  await auction.install(page);
  await page.route("**/api/auction/teams/1/contacts", (route) =>
    route.fulfill({
      json: [
        { playerId: null, name: "Ravi Kumar", flatNumber: "A-101", phone: "9000000001", captain: true },
        { playerId: 101, name: "=Rohit Verma", flatNumber: "B-202", phone: "9000000002", captain: false },
      ],
    }),
  );
  await page.goto(`/sports/auction?tab=${tab}`);
  return auction;
}

async function downloaded(page: Page, click: () => Promise<void>) {
  const [download] = await Promise.all([page.waitForEvent("download"), click()]);
  const path = await download.path();
  return { name: download.suggestedFilename(), bytes: await readFile(path) };
}

test.describe("auction exports", () => {
  test.setTimeout(150_000);
  test("the results download as a PNG and as a PDF", async ({ page }) => {
    await finishedAuction(page, "results");
    await expect(page.getByText("Alpha Strikers").first()).toBeVisible({ timeout: 30_000 });

    const image = await downloaded(page, () => page.getByRole("button", { name: "Image", exact: true }).click());
    expect(image.name).toMatch(/\.png$/);
    expect(image.bytes.subarray(1, 4).toString()).toBe("PNG");

    const pdf = await downloaded(page, () => page.getByRole("button", { name: "PDF", exact: true }).click());
    expect(pdf.name).toMatch(/\.pdf$/);
    expect(pdf.bytes.subarray(0, 5).toString()).toBe("%PDF-");
  });

  test("a team's contacts download with flats and numbers", async ({ page }) => {
    await finishedAuction(page, "teams");

    const csv = await downloaded(page, () => page.getByRole("button", { name: "Export Alpha Strikers contacts as CSV" }).first().click());
    const text = csv.bytes.toString("utf8");
    expect(csv.name).toMatch(/\.csv$/);
    expect(text).toContain('"Ravi Kumar","A-101","9000000001","Captain"');
    // A name a spreadsheet would run as a formula is made harmless.
    expect(text).toContain("\"'=Rohit Verma\"");
  });

  test("a captain can be withdrawn after confirming", async ({ page }) => {
    const players = defaultPlayers();
    const auction = new FakeAuction({ players });
    auction.teams.forEach((t) => Object.assign(t, { captainConfirmation: true, captainNomination: true }));
    await auction.install(page);
    let withdrawn = 0;
    await page.route("**/api/auction/teams/1/captain", (route) => {
      withdrawn++;
      return route.fulfill({ json: {} });
    });
    await page.route("**/api/auction/teams/1/all", (route) => route.fulfill({ json: auction.teams }));
    await page.goto("/sports/auction?tab=teams");
    const button = page.getByRole("button", { name: "Withdraw captain" }).first();

    page.once("dialog", (dialog) => void dialog.dismiss());
    await button.click();
    expect(withdrawn).toBe(0);

    page.once("dialog", (dialog) => void dialog.accept());
    await button.click();
    await expect.poll(() => withdrawn).toBe(1);
  });
});
