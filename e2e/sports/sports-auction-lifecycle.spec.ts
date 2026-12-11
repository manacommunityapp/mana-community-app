import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { FakeAuction, defaultPlayers, defaultTeams, type FakeAuctionOptions } from "../fixtures/auction-backend";

// ═══════════════════════════════════════════════════════════════════════════════
// Sports Auction — full lifecycle against a stateful fake API
// setup → start → bid → sold / pass / undo / RTM → pause / stop / reset → results
// ═══════════════════════════════════════════════════════════════════════════════

async function openAuction(page: Page, options: FakeAuctionOptions = {}, tab = "live") {
  const auction = new FakeAuction(options);
  await auction.install(page);
  await page.goto(`/sports/auction?configId=1&tab=${tab}`);
  return auction;
}

const onTheBlock = (page: Page) => page.locator(".player-spotlight .player-name-big");
const price = (page: Page) => page.locator(".bid-amount");
const leader = (page: Page) => page.locator(".bid-team");
const teamCard = (page: Page, name: string) => page.locator(".team-bid-card").filter({ hasText: name });
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const soldButton = (page: Page) => page.getByRole("button", { name: "SOLD!", exact: true });
const passButton = (page: Page) => page.getByRole("button", { name: "PASS", exact: true });
const message = (page: Page, text: string | RegExp) => page.getByText(text).first();

async function startAuction(page: Page) {
  await button(page, /Start Auction/).click();
  await expect(onTheBlock(page)).toHaveText("Rohit Verma");
}

async function bid(page: Page, team: string) {
  await teamCard(page, team).click();
  await expect(teamCard(page, team)).toContainText("Holding Bid");
}

const soldBanner = (page: Page) => page.getByText("HAMMER DOWN • SOLD!");

/** Sells to the leading team and dismisses the celebration banner. */
async function sell(page: Page) {
  await soldButton(page).click();
  await expect(soldBanner(page)).toBeVisible();
  await page.mouse.click(10, 10); // the backdrop, outside the card
  await expect(soldBanner(page)).toBeHidden();
}

const acceptNextDialog = (page: Page) => page.once("dialog", (d) => d.accept());
const dismissNextDialog = (page: Page) => page.once("dialog", (d) => d.dismiss());

// ── Player photos ─────────────────────────────────────────────────────────────

const ONE_PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

async function servePhotos(page: Page, status = 200) {
  await page.route("https://photos.test/**", (route) =>
    status === 200
      ? route.fulfill({ status, contentType: "image/png", body: ONE_PIXEL_PNG })
      : route.fulfill({ status })
  );
}

function playersWithPhoto() {
  const players = defaultPlayers();
  players[0].profilePicUrl = "https://photos.test/rohit.png";
  return players;
}

const photoOf = (page: Page, name: string) => page.locator(`[data-testid="player-avatar"] img[alt="${name}"]`);
const photoLoaded = (img: ReturnType<typeof photoOf>) =>
  expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);

test.describe("Player photos", () => {
  test("the player pool shows a picture where there is one and initials otherwise", async ({ page }) => {
    await servePhotos(page);
    await openAuction(page, { players: playersWithPhoto() }, "players");

    await expect(photoOf(page, "Rohit Verma")).toHaveCount(1);
    await photoLoaded(photoOf(page, "Rohit Verma"));
    await expect(page.locator('[data-testid="player-avatar"] img')).toHaveCount(1);
    await expect(page.locator('[data-testid="player-avatar"]').filter({ hasText: "IS" })).toBeVisible(); // Imran Sheikh
  });

  test("the live auction shows the player on the block with their picture", async ({ page }) => {
    await servePhotos(page);
    await openAuction(page, { players: playersWithPhoto() });
    await startAuction(page);

    await expect(page.locator(".player-ring img")).toHaveAttribute("alt", "Rohit Verma");
    await photoLoaded(page.locator(".player-ring img"));

    // The next player has no picture: the ring goes back to initials.
    await passButton(page).click();
    await expect(onTheBlock(page)).toHaveText("Imran Sheikh");
    await expect(page.locator(".player-ring img")).toHaveCount(0);
    await expect(page.locator(".player-ring")).toContainText("IS");
  });

  test("a picture that fails to load falls back to initials", async ({ page }) => {
    await servePhotos(page, 404);
    await openAuction(page, { players: playersWithPhoto() });
    await startAuction(page);

    await expect(page.locator(".player-ring")).toContainText("RV");
    await expect(page.locator(".player-ring img")).toHaveCount(0);
  });
});

// ── Squad limit ───────────────────────────────────────────────────────────────

test.describe("Squad limit", () => {
  const limitField = (page: Page) => page.getByLabel("Players Limit Per Team");

  test("is saved from the auction rules", async ({ page }) => {
    const auction = await openAuction(page, { config: { status: "ACTIVE" } });

    await button(page, /Edit Rules/).click();
    await limitField(page).fill("2");
    await expect(message(page, /A team that reaches 2 players stops bidding until every team has 2/)).toBeVisible();
    await button(page, /Save Changes/).click();

    await expect(message(page, /updated successfully/)).toBeVisible();
    expect(auction.sent("PUT /auction/config/1")[0].body).toMatchObject({ squadLimit: 2 });
  });

  test("shows the saved limit when the rules are opened again", async ({ page }) => {
    await openAuction(page, { config: { status: "ACTIVE", squadLimit: 3 } });

    await button(page, /Edit Rules/).click();

    await expect(limitField(page)).toHaveValue("3");
  });

  test("emptying the field turns the limit off", async ({ page }) => {
    const auction = await openAuction(page, { config: { status: "ACTIVE", squadLimit: 3 } });

    await button(page, /Edit Rules/).click();
    await limitField(page).fill("");
    await expect(message(page, /Leave empty to let any team keep bidding/)).toBeVisible();
    await button(page, /Save Changes/).click();

    await expect(message(page, /updated successfully/)).toBeVisible();
    expect(auction.sent("PUT /auction/config/1")[0].body).toMatchObject({ squadLimit: 0 });
  });

  test("is sent when a new auction is created", async ({ page }) => {
    const auction = await openAuction(page, {}, "config");

    await button(page, /New Auction Configuration/).first().click();
    await page.getByPlaceholder("e.g. LEPL Season 2 (2026)").fill("Season 2027");
    await page.locator('input[type="number"][max="500"]').fill("40"); // players in the pool; 8 teams, so up to 5 each
    await limitField(page).fill("4");
    await button(page, /Create Configuration/).click();

    await expect(message(page, /created successfully/)).toBeVisible();
    expect(auction.sent("POST /auction/config")[0].body).toMatchObject({ seasonName: "Season 2027", squadLimit: 4 });
  });

  test("a new auction defaults to no limit", async ({ page }) => {
    const auction = await openAuction(page, {}, "config");

    await button(page, /New Auction Configuration/).first().click();
    await page.getByPlaceholder("e.g. LEPL Season 2 (2026)").fill("Season 2027");
    await expect(limitField(page)).toHaveValue("");
    await button(page, /Create Configuration/).click();

    await expect(message(page, /created successfully/)).toBeVisible();
    expect(auction.sent("POST /auction/config")[0].body).toMatchObject({ squadLimit: 0 });
  });

  test("shows no banner and no waiting teams when there is no limit", async ({ page }) => {
    await openAuction(page);
    await expect(message(page, "Squad Limit: None")).toBeVisible();
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await sell(page);

    await expect(page.getByTestId("squad-limit-banner")).toHaveCount(0);
    await expect(page.getByText("Waiting for other teams")).toHaveCount(0);
  });

  test("undoing a sale lets the team bid again", async ({ page }) => {
    await openAuction(page, { config: { squadLimit: 1 } });
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await sell(page);
    await expect(teamCard(page, "Alpha Strikers")).toContainText("Waiting for other teams");

    acceptNextDialog(page);
    await button(page, "Undo last action").click();

    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
    await expect(page.getByTestId("squad-limit-banner")).toContainText("0 of 2 teams are full");
    await expect(teamCard(page, "Alpha Strikers")).not.toContainText("Waiting for other teams");
  });

  test("only a team still below the limit can bid", async ({ page }) => {
    // Beta still has nobody, so only Beta may bid until it has the limit.
    const auction = await openAuction(page, { config: { squadLimit: 1 } });
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await sell(page);
    await expect(onTheBlock(page)).toHaveText("Imran Sheikh");

    await bid(page, "Beta Blasters");
    await expect(teamCard(page, "Alpha Strikers")).toContainText("Waiting for other teams");
    expect(auction.sent("POST /auction/live/bid").map((c) => c.body.teamId)).toEqual([1, 2]);
  });

  test("a resident watching sees the limit but cannot act", async ({ page }) => {
    const auction = new FakeAuction({ viewer: true, config: { status: "LIVE", squadLimit: 2 } });
    auction.player(101).status = "SELLING";
    await auction.install(page);
    await page.goto("/sports/auction?configId=1&tab=live");

    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
    await expect(page.getByTestId("squad-limit-banner")).toContainText("0 of 2 teams are full");
    await expect(soldButton(page)).toHaveCount(0);
    expect(auction.calls).toHaveLength(0);
  });

  test("cannot be more than a team can hold", async ({ page }) => {
    const auction = await openAuction(page, { config: { status: "ACTIVE" } }); // 20 players / 4 teams = 5

    await button(page, /Edit Rules/).click();
    await limitField(page).fill("6");
    await button(page, /Save Changes/).click();

    await expect(message(page, /cannot be more than a team can hold \(5 for 4 teams and 20 players\)/)).toBeVisible();
    expect(auction.sent("PUT /auction/config/1")).toHaveLength(0);
  });

  test("a full team waits for the others, then extras open to everyone", async ({ page }) => {
    const auction = await openAuction(page, { config: { squadLimit: 1 } });
    await expect(message(page, "Squad Limit: 1 each, then extras")).toBeVisible();
    await startAuction(page);
    const banner = page.getByTestId("squad-limit-banner");
    await expect(banner).toContainText("0 of 2 teams are full");

    // Alpha takes Rohit and reaches the limit.
    await bid(page, "Alpha Strikers");
    await sell(page);
    await expect(onTheBlock(page)).toHaveText("Imran Sheikh");
    await expect(banner).toContainText("1 of 2 teams are full");
    await expect(teamCard(page, "Alpha Strikers")).toContainText("Waiting for other teams");

    // Alpha cannot bid while Beta has nobody.
    await teamCard(page, "Alpha Strikers").click();
    expect(auction.sent("POST /auction/live/bid")).toHaveLength(1);
    await expect(leader(page)).toContainText("No bids yet");

    // Beta takes Imran: every team now has the limit.
    await bid(page, "Beta Blasters");
    await sell(page);
    await expect(onTheBlock(page)).toHaveText("Kiran Rao");
    await expect(banner).toContainText("Extra players are open");
    await expect(teamCard(page, "Alpha Strikers")).not.toContainText("Waiting for other teams");

    // Extras can go to any team, including one already at the limit.
    await bid(page, "Alpha Strikers");
    await sell(page);
    expect(auction.player(103)).toMatchObject({ status: "SOLD", assignedTeamId: 1 });
  });

  test("the server's refusal is shown if a bid still gets through", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);
    auction.failNext(
      "POST /auction/live/bid",
      "Squad limit reached: every team must have 5 players before extra players can be auctioned (1 team is still below 5)."
    );

    await teamCard(page, "Alpha Strikers").click();

    await expect(message(page, /Squad limit reached: every team must have 5 players/)).toBeVisible();
    await expect(price(page)).toHaveText("₹500");
  });
});

// ── Setup ─────────────────────────────────────────────────────────────────────

test.describe("Auction setup", () => {
  test("says what is missing when there are fewer than two teams", async ({ page }) => {
    const auction = await openAuction(page, { teams: [defaultTeams()[0]] });

    await expect(message(page, "Setup Incomplete")).toBeVisible();
    await expect(message(page, /minimum 2 required/)).toBeVisible();

    await button(page, "▶ Start").click();
    await expect(message(page, "At least 2 teams must be configured")).toBeVisible();
    expect(auction.calls).toHaveLength(0);
  });

  test("will not start with an empty player pool", async ({ page }) => {
    const auction = await openAuction(page, { players: [] });

    await button(page, "▶ Start").click();

    await expect(message(page, "Player pool is empty")).toBeVisible();
    expect(auction.calls).toHaveLength(0);
  });

  test("creates a team with a captain and budget", async ({ page }) => {
    const auction = await openAuction(page, {}, "teams");

    await button(page, "+ Create Team").click();
    await page.getByPlaceholder("e.g. Royal Challengers").fill("Gamma Giants");
    await page.locator("select").filter({ hasText: "Select Captain..." }).selectOption({ label: "Sana Iyer" });
    await page.locator(".create-team-grid input[type=number]").fill("12000");
    await button(page, "Confirm Team").click();

    await expect(message(page, "Team created successfully!")).toBeVisible();
    await expect(message(page, "Gamma Giants")).toBeVisible();
    expect(auction.sent("POST /auction/teams")[0].body).toMatchObject({
      configId: 1,
      teamName: "Gamma Giants",
      ownerName: "Sana Iyer",
      ownerUserId: 7,
      totalBudget: 12000,
    });
  });

  test("adds a player to the pool", async ({ page }) => {
    const auction = await openAuction(page, {}, "cricket");

    await page.getByPlaceholder("e.g. Virat K.").fill("Dev Nair");
    await button(page, "Add Player ↗").click();

    await expect(message(page, "Player added to pool!")).toBeVisible();
    expect(auction.sent("POST /auction/config/1/players")[0].body).toMatchObject({ playerName: "Dev Nair" });
  });

  test("uploads players from a CSV file", async ({ page }) => {
    const auction = await openAuction(page, {}, "players");
    await expect(message(page, "Auction Player Pool (3)")).toBeVisible();

    await page.locator('input[type="file"][accept=".csv"]').setInputFiles({
      name: "players.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("playerName,category\nUploaded Player,Batsmen\n"),
    });

    await expect(message(page, "Players uploaded from players.csv")).toBeVisible();
    await expect(message(page, "Auction Player Pool (4)")).toBeVisible();
    expect(auction.sent("POST /auction/config/1/players/upload")).toHaveLength(1);
  });

  for (const [action, buttonName, confirm] of [
    ["confirms", "✓ Confirm", "true"],
    ["rejects", "✕ Reject", "false"],
  ] as const) {
    test(`${action} a captain nomination`, async ({ page }) => {
      const teams = defaultTeams();
      teams[0].captainNomination = true;
      const auction = await openAuction(page, { teams }, "teams");

      await button(page, buttonName).click();

      await expect(button(page, buttonName)).toBeHidden();
      expect(auction.sent("PUT /auction/teams/1/confirm-captain")).toHaveLength(1);
      expect(auction.team(1).captainConfirmation).toBe(confirm === "true");
    });
  }

  test("edits the rules while the auction is paused", async ({ page }) => {
    const auction = await openAuction(page, { config: { status: "ACTIVE" } });

    await button(page, /Edit Rules/).click();
    await page.getByPlaceholder("e.g. LEPL Season 2 (2026)").fill("Season 2027");
    await button(page, /Save Changes/).click();

    await expect(message(page, /updated successfully/)).toBeVisible();
    expect(auction.sent("PUT /auction/config/1")[0].body).toMatchObject({ seasonName: "Season 2027" });
  });
});

// ── Live bidding ──────────────────────────────────────────────────────────────

test.describe("Live bidding", () => {
  test("starting goes live and puts the first player up at base price", async ({ page }) => {
    const auction = await openAuction(page);

    await startAuction(page);

    await expect(price(page)).toHaveText("₹500");
    await expect(leader(page)).toContainText("No bids yet");
    await expect(message(page, "● Auction Live")).toBeVisible();
    expect(auction.config.status).toBe("LIVE");
  });

  test("the bid timer uses the configured number of seconds", async ({ page }) => {
    await openAuction(page, { config: { bidTimerSeconds: 15 } });

    await startAuction(page);

    const timer = page.getByText(/^\d+s$/);
    await expect(timer).toBeVisible();
    expect(parseInt(await timer.innerText(), 10)).toBeLessThanOrEqual(15);
  });

  test("teams outbid each other using the configured increments", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);

    // +500 below ₹2,000, then +1,000.
    for (const [team, amount] of [
      ["Alpha Strikers", "₹500"],
      ["Beta Blasters", "₹1,000"],
      ["Alpha Strikers", "₹1,500"],
      ["Beta Blasters", "₹2,000"],
      ["Alpha Strikers", "₹3,000"],
    ]) {
      await bid(page, team);
      await expect(price(page)).toHaveText(amount);
      await expect(leader(page)).toHaveText(team);
    }

    expect(auction.sent("POST /auction/live/bid").map((c) => c.body.bidAmount)).toEqual([500, 1000, 1500, 2000, 3000]);
    await expect(page.locator(".bid-entry").first()).toContainText("₹3,000");
  });

  test("the leading team cannot outbid itself", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");

    await teamCard(page, "Alpha Strikers").click();

    await expect(price(page)).toHaveText("₹500");
    expect(auction.sent("POST /auction/live/bid")).toHaveLength(1);
  });

  test("a team without enough budget cannot bid", async ({ page }) => {
    const teams = defaultTeams();
    teams[1].totalBudget = 400;
    const auction = await openAuction(page, { teams });
    await startAuction(page);

    await expect(teamCard(page, "Beta Blasters")).toContainText("No Budget");
    await teamCard(page, "Beta Blasters").click();

    expect(auction.sent("POST /auction/live/bid")).toHaveLength(0);
  });

  test("a team with a full squad cannot bid", async ({ page }) => {
    const teams = defaultTeams();
    teams[1].playerCount = 5; // 20 players / 4 teams
    const auction = await openAuction(page, { teams });
    await startAuction(page);

    await expect(teamCard(page, "Beta Blasters")).toContainText("Squad Full");
    await teamCard(page, "Beta Blasters").click();

    expect(auction.sent("POST /auction/live/bid")).toHaveLength(0);
  });

  test("a rejected bid shows the server's reason and changes nothing", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);
    auction.failNext("POST /auction/live/bid", "Bidding window has closed");

    await teamCard(page, "Alpha Strikers").click();

    await expect(message(page, "Bidding window has closed")).toBeVisible();
    await expect(price(page)).toHaveText("₹500");
    await expect(leader(page)).toContainText("No bids yet");
  });

  test("a reload mid-auction restores the player, price and leading team", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await bid(page, "Beta Blasters");

    await page.reload();

    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
    await expect(price(page)).toHaveText("₹1,000");
    await expect(leader(page)).toHaveText("Beta Blasters");
    await expect(teamCard(page, "Beta Blasters")).toContainText("Holding Bid");
  });

  test("a resident can watch but not run the auction", async ({ page }) => {
    const auction = new FakeAuction({ viewer: true, config: { status: "LIVE" } });
    auction.player(101).status = "SELLING";
    await auction.install(page);
    await page.goto("/sports/auction?configId=1&tab=live");

    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
    await expect(message(page, "VIEW ONLY MODE")).toBeVisible();
    await expect(soldButton(page)).toHaveCount(0);
    await expect(button(page, /Pause/)).toHaveCount(0);
    await expect(button(page, /Stop/)).toHaveCount(0);
    await teamCard(page, "Alpha Strikers").click();
    expect(auction.calls).toHaveLength(0);
  });
});

// ── Sold, unsold, undo ────────────────────────────────────────────────────────

test.describe("Sold, unsold and undo", () => {
  test("SOLD is disabled until a team bids", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);

    await expect(soldButton(page)).toBeDisabled();
    await bid(page, "Alpha Strikers");
    await expect(soldButton(page)).toBeEnabled();
  });

  test("SOLD charges the winning team and brings up the next player", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");

    await sell(page);

    await expect(onTheBlock(page)).toHaveText("Imran Sheikh");
    await expect(teamCard(page, "Alpha Strikers")).toContainText("Spent: ₹500");
    await expect(teamCard(page, "Alpha Strikers")).toContainText("Available: ₹9,500");
    expect(auction.sent("POST /auction/live/sold")[0].body).toEqual({ playerId: 101, teamId: 1, rtmUsed: false });
  });

  for (const control of ["PASS", "NEXT ↻"]) {
    test(`${control} marks the player unsold and moves on`, async ({ page }) => {
      const auction = await openAuction(page);
      await startAuction(page);

      await page.getByRole("button", { name: control, exact: true }).click();

      await expect(onTheBlock(page)).toHaveText("Imran Sheikh");
      expect(auction.player(101).status).toBe("PASSED");
      expect(auction.sent("POST /auction/live/101/pass")).toHaveLength(1);
    });
  }

  test("undo reverses the last bid", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await bid(page, "Beta Blasters");

    acceptNextDialog(page);
    await button(page, "Undo last action").click();

    await expect(message(page, /Undid Rohit Verma's last auction bid/)).toBeVisible();
    await expect(price(page)).toHaveText("₹500");
    await expect(leader(page)).toHaveText("Alpha Strikers");
  });

  test("undo reverses a sale and refunds the team", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await sell(page);
    await expect(onTheBlock(page)).toHaveText("Imran Sheikh");

    acceptNextDialog(page);
    await button(page, "Undo last action").click();

    await expect(message(page, /Undid Rohit Verma's last auction sale/)).toBeVisible();
    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
    await expect(teamCard(page, "Alpha Strikers")).toContainText("Spent: ₹0");
    expect(auction.player(101).status).toBe("SELLING");
  });

  test("cancelling the undo prompt changes nothing", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");

    dismissNextDialog(page);
    await button(page, "Undo last action").click();

    await expect(price(page)).toHaveText("₹500");
    expect(auction.sent("POST /auction/live/1/undo")).toHaveLength(0);
  });

  test("the SOLD banner closes by itself", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");

    await soldButton(page).click();

    await expect(soldBanner(page)).toBeVisible();
    await expect(soldBanner(page)).toBeHidden({ timeout: 8_000 });
  });

  test("the action history lists bids and sales", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await sell(page);

    const history = page.getByRole("region", { name: "Recent auction actions" });
    await expect(history).toContainText("BID PLACED · Rohit Verma · Alpha Strikers · ₹500");
    await expect(history).toContainText("PLAYER SOLD · Rohit Verma · Alpha Strikers · ₹500");
  });
});

// ── Right To Match ────────────────────────────────────────────────────────────

test.describe("Right To Match", () => {
  async function reachRtmPrompt(page: Page) {
    const players = defaultPlayers();
    players[0].previousTeamId = 2;
    const auction = await openAuction(page, { players, config: { rtmEnabled: true } });
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await soldButton(page).click();
    await expect(message(page, "Exercise RTM for Rohit Verma?")).toBeVisible();
    return auction;
  }

  test("matching sells the player to the previous team", async ({ page }) => {
    const auction = await reachRtmPrompt(page);

    await button(page, /Exercise RTM \(Match/).click();

    await expect(soldBanner(page)).toBeVisible();
    expect(auction.sent("POST /auction/live/sold")[0].body).toEqual({ playerId: 101, teamId: 2, rtmUsed: true });
  });

  test("declining sells the player to the highest bidder", async ({ page }) => {
    const auction = await reachRtmPrompt(page);

    await button(page, /Decline RTM/).click();

    await expect(soldBanner(page)).toBeVisible();
    expect(auction.sent("POST /auction/live/sold")[0].body).toEqual({ playerId: 101, teamId: 1, rtmUsed: false });
  });
});

// ── Pause, stop, reset, withdraw ──────────────────────────────────────────────

test.describe("Organiser controls", () => {
  test("pause and resume keeps the same player on the block", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");

    await button(page, /Pause/).click();
    await expect(message(page, "⏸ Paused")).toBeVisible();
    expect(auction.config.status).toBe("ACTIVE");

    await button(page, "▶ Start").click();
    await expect(message(page, "● Auction Live")).toBeVisible();
    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
    await expect(price(page)).toHaveText("₹500");
  });

  test("stop completes the auction after confirmation", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);

    acceptNextDialog(page);
    await button(page, /Stop/).click();

    await expect(message(page, "Auction Complete!")).toBeVisible();
    expect(auction.config.status).toBe("COMPLETED");
  });

  test("cancelling the stop prompt leaves the auction live", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);

    dismissNextDialog(page);
    await button(page, /Stop/).click();

    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
    expect(auction.config.status).toBe("LIVE");
  });

  test("reset returns every player to the queue and restores budgets", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await sell(page);
    await button(page, /Pause/).click();

    acceptNextDialog(page);
    await button(page, /Reset for testing/).click();

    await expect(message(page, /Reset complete: 3 players/)).toBeVisible();
    await expect(message(page, "Ready to Start?")).toBeVisible();
    expect(auction.team(1).spent).toBe(0);
    expect(auction.players.map((p) => p.status)).toEqual(["QUEUED", "QUEUED", "QUEUED"]);
  });

  test("withdrawing a sold player refunds the team", async ({ page }) => {
    const players = defaultPlayers();
    Object.assign(players[0], { status: "SOLD", soldPrice: 1500, assignedTeamId: 1 });
    const teams = defaultTeams();
    teams[0].spent = 1500;
    const auction = await openAuction(page, { players, teams }, "players");

    acceptNextDialog(page);
    await button(page, "Withdraw & refund ₹1,500").click();

    await expect(message(page, /Rohit Verma withdrawn; ₹1,500 refunded to Alpha Strikers/)).toBeVisible();
    expect(auction.team(1).spent).toBe(0);
  });
});

// ── Finishing and reporting ───────────────────────────────────────────────────

test.describe("Finishing and results", () => {
  test("runs a whole auction from start to exported results", async ({ page }) => {
    test.setTimeout(120_000);
    const auction = await openAuction(page);
    await startAuction(page);

    // 1. Rohit → Alpha for ₹500
    await bid(page, "Alpha Strikers");
    await sell(page);

    // 2. Imran → Beta for ₹1,000 after a bidding war
    await expect(onTheBlock(page)).toHaveText("Imran Sheikh");
    await bid(page, "Alpha Strikers");
    await bid(page, "Beta Blasters");
    await sell(page);

    // 3. Kiran goes unsold, then comes back and sells
    await expect(onTheBlock(page)).toHaveText("Kiran Rao");
    await passButton(page).click();
    await expect(message(page, "Auction Queue Empty")).toBeVisible();
    await button(page, /Bring Unsold Players Back \(1\)/).click();
    await expect(onTheBlock(page)).toHaveText("Kiran Rao");
    await bid(page, "Beta Blasters");
    await sell(page);

    // 4. Close and report
    await expect(message(page, "Auction Queue Empty")).toBeVisible();
    await page.getByRole("button", { name: "Close Auction", exact: true }).click();
    await expect(message(page, "Auction Complete!")).toBeVisible();
    await button(page, /View Full Results/).click();
    await expect(message(page, "Final Team Rosters & Budgets")).toBeVisible();

    const [download] = await Promise.all([page.waitForEvent("download"), button(page, "Export CSV").click()]);
    const csv = readFileSync(await download.path(), "utf-8");
    expect(csv).toContain('"Alpha Strikers","Rohit Verma","Batter","500","Batsmen"');
    expect(csv).toContain('"Beta Blasters","Imran Sheikh","Bowler","1000","Bowlers"');
    expect(csv).toContain('"Beta Blasters","Kiran Rao","All-rounder","500","All-rounders"');
    expect(auction.team(1).spent).toBe(500);
    expect(auction.team(2).spent).toBe(1500);
  });

  test("results stay hidden until the auction is completed", async ({ page }) => {
    await openAuction(page, {}, "results");

    await expect(message(page, "Auction In Progress")).toBeVisible();
    await expect(button(page, "Export CSV")).toHaveCount(0);
  });

  test("exports the team budgets as CSV", async ({ page }) => {
    await openAuction(page, {}, "teams");
    await expect(message(page, "Alpha Strikers")).toBeVisible();

    const [download] = await Promise.all([page.waitForEvent("download"), button(page, "Export CSV ↗").click()]);
    const csv = readFileSync(await download.path(), "utf-8");

    expect(csv).toContain('"1","Alpha Strikers","Ravi Kumar","10000","0","10000"');
    expect(csv).toContain('"2","Beta Blasters","Suresh Patel","10000","0","10000"');
  });

  test("filters the player pool by status and name", async ({ page }) => {
    const players = defaultPlayers();
    Object.assign(players[0], { status: "SOLD", soldPrice: 500, assignedTeamId: 1 });
    await openAuction(page, { players }, "players");
    const withdraw = page.getByRole("button", { name: /^Withdraw/ });
    await expect(withdraw).toHaveCount(3);

    await page.getByRole("button", { name: "SOLD", exact: true }).click();
    await expect(withdraw).toHaveCount(1);

    await page.getByRole("button", { name: "ALL", exact: true }).click();
    await page.getByPlaceholder("Search registered players...").fill("imran");
    await expect(withdraw).toHaveCount(1);
  });

  test("lists and searches event registrations", async ({ page }) => {
    await openAuction(page, {}, "registrations");
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(3);
    await expect(rows.first()).toContainText("Rohit Verma");
    await expect(rows.first()).toContainText("CONFIRMED");

    await page.getByPlaceholder("Search by name, role, flat...").fill("kiran");

    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText("Kiran Rao");

    // Re-picking the event reloads the list without breaking the player pool.
    const eventPicker = page.locator("select").filter({ hasText: "Select Sports Event..." });
    await eventPicker.selectOption("");
    await expect(rows).toHaveCount(0);
    await eventPicker.selectOption({ label: "Cricket Premier League" });
    await page.getByPlaceholder("Search by name, role, flat...").fill("");
    await expect(rows).toHaveCount(3);
    await button(page, "Player Pool").click();
    await expect(message(page, "3 Confirmed Participants from Registration")).toBeVisible();
    await expect(message(page, "Role: Bowler")).toBeVisible();
  });
});
