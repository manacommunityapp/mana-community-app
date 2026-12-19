import { test, expect, type Page } from "@playwright/test";
import { CONFIG_ID, EVENT_ID, FakeAuction, defaultPlayers } from "../fixtures/auction-backend";
import { fakeLiveSocket } from "../fixtures/live-socket";

// What someone watching a live auction sees, and what their page asks the server for. A large
// audience is only affordable if a bid costs the server nothing per viewer.

const TOPIC = `/topic/sports-auction/${CONFIG_ID}`;

async function open(page: Page, options: { viewer: boolean }) {
  const players = defaultPlayers();
  players[0].status = "SELLING";
  const auction = new FakeAuction({ viewer: options.viewer, players, config: { status: "LIVE" } });
  const socket = await fakeLiveSocket(page);
  await auction.install(page);
  const requests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/")) requests.push(`${request.method()} ${url.pathname.slice(4)}`);
  });
  await page.goto("/sports/auction?tab=live");
  // The dev server builds each screen the first time it is opened, which can take a while.
  await expect(page.getByText(players[0].name).first()).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => socket.isSubscribed(TOPIC)).toBe(true);
  return { auction, socket, requests, player: players[0] };
}

/** Waits until the page has stopped asking for things, then returns how many requests it made. */
async function settled(page: Page, requests: string[]) {
  let seen = -1;
  while (seen !== requests.length) {
    seen = requests.length;
    await page.waitForTimeout(1500);
  }
  return seen;
}

test.describe("watching a live auction", () => {
  test.setTimeout(150_000);
  test("a bid appears without the page asking the server for anything", async ({ page }) => {
    const { socket, requests, player } = await open(page, { viewer: true });
    // The page reloads once, spread over eight seconds, when its connection opens.
    await page.waitForTimeout(9000);
    const before = await settled(page, requests);

    socket.push(TOPIC, "BID_PLACED", { playerId: player.id, teamId: 2, teamName: "Beta Blasters", bidAmount: 1500, bidAt: new Date().toISOString() });

    await expect(page.getByText(/₹\s?1,500/).first()).toBeVisible();
    await expect(page.getByText("Beta Blasters").first()).toBeVisible();
    await page.waitForTimeout(3000);
    expect(requests.slice(before)).toEqual([]);
  });

  test("after a sale the teams and figures are reloaded, within the spread", async ({ page }) => {
    const { socket, requests, player } = await open(page, { viewer: true });
    await page.waitForTimeout(9000);
    const before = await settled(page, requests);

    socket.push(TOPIC, "PLAYER_SOLD", { playerId: player.id, playerName: player.name, teamId: 1, teamName: "Alpha Strikers", soldPrice: 1500 });

    const reloads = () => requests.slice(before);
    await expect.poll(reloads, { timeout: 10_000 }).toContain(`GET /auction/teams/${CONFIG_ID}`);
    await expect.poll(reloads, { timeout: 10_000 }).toContain(`GET /auction/config/${CONFIG_ID}/stats`);
  });

  test("a viewer is not sent the members, registrations or event details", async ({ page }) => {
    const { requests } = await open(page, { viewer: true });
    await settled(page, requests);
    expect(requests.filter((r) => /\/users\/community\/|\/sports\/tournaments\/\d+\/registrations|\/sports\/events\//.test(r))).toEqual([]);
  });

  test("an organiser still gets them", async ({ page }) => {
    const { requests } = await open(page, { viewer: false });
    await expect.poll(() => requests).toContain(`GET /sports/tournaments/${EVENT_ID}/registrations`);
    await expect.poll(() => requests).toContain("GET /users/community/1");
  });
});
