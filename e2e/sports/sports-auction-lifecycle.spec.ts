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
const backButton = (page: Page) => page.getByRole("button", { name: "Back", exact: true });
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

  test("clicking a player photo in the players tab opens the zoom modal and closes on Escape", async ({ page }) => {
    await servePhotos(page);
    await openAuction(page, { players: playersWithPhoto() }, "players");

    const avatar = page.locator('[data-testid="player-avatar"]').filter({ has: page.locator('img[alt="Rohit Verma"]') });
    await photoLoaded(photoOf(page, "Rohit Verma"));
    await avatar.click();

    const dialog = page.getByRole("dialog", { name: "Rohit Verma" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('img[alt="Rohit Verma"]')).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("shows family member photos from registrations in the players tab and allows click-to-zoom", async ({ page }) => {
    await servePhotos(page);
    const players = defaultPlayers();
    // Simulate self registration with user photo and family member registration with familyMember.photoUrl
    // (while auction pool record itself has no profilePicUrl, exercising registration photo fallback too).
    players[0].profilePicUrl = undefined;
    players[0].user = { id: 1, fullName: "Rohit Verma", profilePicUrl: "https://photos.test/rohit-self.png" };
    players[1].profilePicUrl = undefined;
    players[1].familyMember = { id: 501, name: "Imran Sheikh", relation: "Son", photoUrl: "https://photos.test/imran-family.png" };
    players[1].user = { id: 2, fullName: "Parent User", profilePicUrl: "https://photos.test/parent.png" };

    await openAuction(page, { players }, "players");

    const regFamilyImg = page.locator('[data-testid="registration-player-avatar"] img[alt="Imran Sheikh"]');
    await expect(regFamilyImg).toHaveAttribute("src", "https://photos.test/imran-family.png");
    await photoLoaded(regFamilyImg);

    const poolFamilyImg = photoOf(page, "Imran Sheikh");
    await expect(poolFamilyImg).toHaveAttribute("src", "https://photos.test/imran-family.png");
    await photoLoaded(poolFamilyImg);

    await expect(photoOf(page, "Rohit Verma")).toHaveAttribute("src", "https://photos.test/rohit-self.png");

    // Clicking the registration avatar opens the zoom modal for the family member photo.
    await page.locator('[data-testid="registration-player-avatar"]').filter({ has: page.locator('img[alt="Imran Sheikh"]') }).click();
    const dialog = page.getByRole("dialog", { name: "Imran Sheikh" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('img[alt="Imran Sheikh"]')).toHaveAttribute("src", "https://photos.test/imran-family.png");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("does not request current-player when a live auction has no selling player", async ({ page }) => {
    const players = defaultPlayers().map((p) => ({ ...p, status: "SOLD" as const, soldPrice: 500, assignedTeamId: 1 }));
    const auction = await openAuction(page, { config: { status: "LIVE" }, players }, "live");

    await expect(page.getByText("Auction Queue Empty")).toBeVisible();
    expect(auction.sent("GET /auction/live/1/current-player")).toHaveLength(0);
  });
});

// ── The player on the block ───────────────────────────────────────────────────

test.describe("Player on the block", () => {
  test("shows who is on the block on a portrait card with the name and role", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);

    const card = page.locator(".player-portrait");
    await expect(card.getByTestId("on-the-block")).toHaveText("On the block");
    await expect(card.locator(".player-name-big")).toHaveText("Rohit Verma");
    await expect(card.locator(".player-role")).toHaveText("Batter");
  });

  test("puts the bid beside the picture with the buttons straight under it", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");

    const picture = (await page.locator(".player-portrait").boundingBox())!;
    const box = (await page.locator(".bid-box").boundingBox())!;
    // Beside the picture, starting level with its top, and shorter than it.
    expect(box.x).toBeGreaterThan(picture.x + picture.width - 1);
    expect(Math.abs(box.y - picture.y)).toBeLessThan(2);
    expect(box.height).toBeLessThan(picture.height); // shorter than the picture, so the buttons fit under it
    await expect(page.locator(".bid-box .bid-amount")).toBeVisible();
    await expect(page.locator(".bid-box .bid-timer")).toBeVisible();
    await expect(page.locator(".bid-next__amt")).toHaveText("₹1,000");
    await expect(page.locator(".bid-next__inc")).toHaveText("+₹500");

    // SOLD!, PASS and NEXT sit right under the bid box, in the same column and at its width.
    const main = (await page.locator(".bid-controls .bid-actions").boundingBox())!;
    const secondary = (await page.locator(".bid-actions-secondary").boundingBox())!;
    expect(main.y).toBeGreaterThan(box.y + box.height - 1);
    expect(main.y - (box.y + box.height)).toBeLessThan(24);
    expect(Math.abs(main.x - box.x)).toBeLessThan(2);
    expect(Math.abs(main.width - box.width)).toBeLessThan(2);
    expect(Math.abs(secondary.width - box.width)).toBeLessThan(2);
    expect(secondary.y).toBeGreaterThan(main.y + main.height - 1);
    await expect(backButton(page)).toBeVisible();
    await expect(button(page, "Assign to team")).toBeVisible();
  });

  test("on a phone the buttons run the full width under the picture and the bid", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");

    const picture = (await page.locator(".player-portrait").boundingBox())!;
    const box = (await page.locator(".bid-box").boundingBox())!;
    const hero = (await page.locator(".player-hero").boundingBox())!;
    const main = (await page.locator(".bid-controls .bid-actions").boundingBox())!;
    expect(box.x).toBeGreaterThan(picture.x + picture.width - 1); // still beside the picture
    expect(main.y).toBeGreaterThan(Math.max(box.y + box.height, picture.y + picture.height) - 1);
    expect(Math.abs(main.width - hero.width)).toBeLessThan(2);
    await expect(soldButton(page)).toBeVisible();
  });

  test("a six-figure amount still fits inside the bid box", async ({ page }) => {
    const players = defaultPlayers();
    players[0].basePrice = 100000;
    await openAuction(page, { players });
    await startAuction(page);

    await expect(price(page)).toHaveText("₹1,00,000");
    const fits = await page.evaluate(() => {
      const amount = document.querySelector(".bid-amount") as HTMLElement;
      const box = document.querySelector(".bid-box") as HTMLElement;
      return amount.scrollWidth <= box.clientWidth;
    });
    expect(fits).toBe(true);
  });

  test("the flat is shown large and bold on the picture", async ({ page }) => {
    const players = defaultPlayers();
    players[0].flatNumber = "Block B, Flat 1009";
    await openAuction(page, { players });
    await startAuction(page);

    const flat = page.getByTestId("player-flat");
    await expect(flat).toContainText("Block B, Flat 1009");
    const look = await flat.evaluate((el) => ({ size: parseFloat(getComputedStyle(el).fontSize), weight: Number(getComputedStyle(el).fontWeight) }));
    expect(look.size).toBeGreaterThanOrEqual(16);
    expect(look.weight).toBeGreaterThanOrEqual(700);
  });

  test("the team cards are set in large, bold type", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);

    const look = (selector: string) =>
      page.locator(`.team-bid-card ${selector}`).first().evaluate((el) => ({ size: parseFloat(getComputedStyle(el).fontSize), weight: Number(getComputedStyle(el).fontWeight) }));
    const name = await look(".team-label");
    const available = await look(".team-avail");
    const spent = await look(".team-players");
    expect(name.size).toBeGreaterThanOrEqual(16);
    expect(name.weight).toBeGreaterThanOrEqual(700);
    expect(available.size).toBeGreaterThanOrEqual(18);
    expect(available.weight).toBeGreaterThanOrEqual(700);
    expect(spent.size).toBeGreaterThanOrEqual(13);
    expect(spent.weight).toBeGreaterThanOrEqual(700);
  });

  test("a player in the placeholder General category shows no General tag", async ({ page }) => {
    const players = defaultPlayers().map((p) => ({ ...p, category: "General" }));
    players[0].role = "";
    await openAuction(page, { players });
    await startAuction(page);

    await expect(page.locator(".player-spotlight").getByText("General", { exact: true })).toHaveCount(0);
    await expect(page.locator(".auction-stage .tag-gold")).toHaveCount(0);
    await expect(page.locator(".player-portrait__caption .player-role")).toHaveCount(0);
  });

  test("a real category is still shown", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await expect(page.locator(".auction-stage .tag-gold")).toHaveText("Batsmen");
  });

  test("Close Auction sits beside Pause once the queue is empty, not before", async ({ page }) => {
    const players = defaultPlayers().slice(0, 1);
    await openAuction(page, { players });
    await startAuction(page);

    // The player on the block is the last one, so the queue is empty: Close Auction is offered, in the
    // same button group as Pause (the group wraps on a narrow screen, so compare parents, not rows).
    const close = page.getByRole("button", { name: "Close Auction", exact: true });
    await expect(close).toHaveCount(1);
    const sameGroup = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll("button")];
      const pause = buttons.find((b) => b.textContent?.includes("Pause"));
      const closeBtn = buttons.find((b) => b.textContent?.trim() === "Close Auction");
      return !!pause && !!closeBtn && pause.parentElement === closeBtn.parentElement;
    });
    expect(sameGroup).toBe(true);
    // The stage no longer has one, and NEXT stays in its place but cannot be used.
    await expect(page.locator(".bid-controls").getByRole("button", { name: "Close Auction" })).toHaveCount(0);
    await expect(page.locator(".bid-controls").getByRole("button", { name: /NEXT/ })).toBeDisabled();
  });

  test("Close Auction is not offered while players are still queued", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await expect(page.getByRole("button", { name: "Close Auction", exact: true })).toHaveCount(0);
  });

  test("shows the player's flat, and nothing when there is none", async ({ page }) => {
    const players = defaultPlayers();
    players[0].flatNumber = "Block B, Flat 1008";
    await openAuction(page, { players });
    await startAuction(page);

    await expect(page.getByTestId("player-flat")).toHaveText("🏠 Block B, Flat 1008");

    await passButton(page).click();
    await expect(onTheBlock(page)).toHaveText("Imran Sheikh");
    await expect(page.getByTestId("player-flat")).toHaveCount(0);
  });

  test("offers the CricHeroes profile link for cricket", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);

    await expect(button(page, /Link CricHeroes Profile/)).toBeVisible();
  });

  test("does not offer the CricHeroes profile link for other sports", async ({ page }) => {
    await openAuction(page, { config: { sportName: "Volleyball" }, players: volleyballPlayers() });
    await button(page, /Start Auction/).click();
    await expect(onTheBlock(page)).toHaveText("Meera Nair");

    await expect(page.getByText(/CricHeroes/)).toHaveCount(0);
  });

  /** The stage animates in, so wait for the frame to reach its full size. */
  const settledFrame = async (page: Page) => {
    let last = "";
    await expect.poll(async () => {
      const box = (await page.locator(".player-ring").boundingBox())!;
      const now = `${Math.round(box.width)}x${Math.round(box.height)}`;
      const settled = now === last;
      last = now;
      return settled;
    }).toBe(true);
    return (await page.locator(".player-ring").boundingBox())!;
  };

  test("shows the player's picture as a large portrait", async ({ page }) => {
    await servePhotos(page);
    await openAuction(page, { players: playersWithPhoto() });
    await startAuction(page);

    const frame = await settledFrame(page);
    expect(frame.width).toBeGreaterThanOrEqual(200);
    expect(frame.height).toBeGreaterThanOrEqual(260);
    expect(frame.height).toBeGreaterThan(frame.width * 1.2); // taller than wide
    // The picture fills the whole frame.
    const picture = (await page.locator(".player-ring img").boundingBox())!;
    expect(Math.abs(picture.width - frame.width)).toBeLessThan(2);
    expect(Math.abs(picture.height - frame.height)).toBeLessThan(2);
  });

  test("the portrait is still large on a phone held upright", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await servePhotos(page);
    await openAuction(page, { players: playersWithPhoto() });
    await startAuction(page);

    const frame = await settledFrame(page);
    expect(frame.width).toBeGreaterThanOrEqual(170);
    expect(frame.height).toBeGreaterThanOrEqual(230);
    expect(frame.height).toBeGreaterThan(frame.width);
  });

  test("a player without a picture gets the same portrait frame with initials", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);

    const frame = await settledFrame(page);
    expect(frame.height).toBeGreaterThan(frame.width * 1.2); // same portrait frame, so the layout does not jump
    await expect(page.locator(".player-ring")).toContainText("RV");
    await expect(page.locator(".player-ring img")).toHaveCount(0);
  });

  test("a picture that cannot be loaded leaves the initials in the same frame", async ({ page }) => {
    await servePhotos(page, 404);
    await openAuction(page, { players: playersWithPhoto() });
    await startAuction(page);

    await expect(page.locator(".player-ring")).toContainText("RV");
    await expect(page.locator(".player-ring img")).toHaveCount(0);
    const frame = await settledFrame(page);
    expect(frame.height).toBeGreaterThan(frame.width * 1.2);
  });
});

// ── Counts at the top of the live page ───────────────────────────────────────

test.describe("Live page counts", () => {
  const stat = (page: Page, label: string) => page.locator(".stat-card").filter({ hasText: label });

  test("Confirmed Players and In Queue leave out the captains", async ({ page }) => {
    const players = [
      ...defaultPlayers(), // three regular players
      { ...defaultPlayers()[0], id: 901, name: "Sana Iyer", role: "Captain" },
      { ...defaultPlayers()[0], id: 902, name: "Dev Nair", role: "Captain" },
    ];
    // 29 registrations in the style of a real event: the captains are among them.
    await openAuction(page, { players, registrationCount: 29 });

    await expect(stat(page, "Confirmed Players").locator(".stat-val")).toHaveText("3");
    await expect(stat(page, "In Queue").locator(".stat-val")).toHaveText("3");
    await expect(stat(page, "Confirmed Players")).not.toContainText("29");
  });

  test("Teams and the budget count only teams with a confirmed captain", async ({ page }) => {
    const teams = [...defaultTeams(), { ...defaultTeams()[0], id: 3, teamName: "Waiting Team", ownerName: "Pending Nominee", confirmed: false }];
    await openAuction(page, { teams });

    await expect(stat(page, "Teams").locator(".stat-val")).toHaveText("2");
    await expect(stat(page, "Teams")).toContainText("₹20,000 budget");
    await expect(page.getByText("Waiting Team")).toHaveCount(0);
  });

  test("Players Sold and the amount spent follow each sale", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await bid(page, "Beta Blasters");
    await sell(page);

    await expect(stat(page, "Players Sold").locator(".stat-val")).toHaveText("1");
    await expect(stat(page, "Players Sold")).toContainText("₹1,000 spent");
    await expect(stat(page, "Confirmed Players").locator(".stat-val")).toHaveText("3");
    await expect(stat(page, "In Queue").locator(".stat-val")).toHaveText("1");
  });
});

// ── Nobody on the block ───────────────────────────────────────────────────────

test.describe("Nobody on the block", () => {
  test("the next queued player is previewed by the server but not shown as live", async ({ page }) => {
    // E.g. after a draw failed: the auction is live, every player is still queued.
    const auction = await openAuction(page, { config: { status: "LIVE" } });

    await expect(message(page, "Ready for the Next Player")).toBeVisible();
    await expect(soldButton(page)).toHaveCount(0);
    await expect(passButton(page)).toHaveCount(0);
    await expect(onTheBlock(page)).toHaveCount(0);
    expect(auction.player(101).status).toBe("QUEUED");
  });

  test("Pick Next Player puts them on the block, and Pass then works", async ({ page }) => {
    const auction = await openAuction(page, { config: { status: "LIVE" } });

    await button(page, /Pick Next Player \(3\)/).click();
    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
    await passButton(page).click();

    await expect(onTheBlock(page)).toHaveText("Imran Sheikh");
    expect(auction.sent("POST /auction/live/101/pass")).toHaveLength(1);
  });

  test("a player who is on the block is still restored after a reload", async ({ page }) => {
    const auction = await openAuction(page, { config: { status: "LIVE" } });
    auction.player(101).status = "SELLING";
    await page.reload();

    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
    await expect(passButton(page)).toBeVisible();
  });
});

// ── Age is not shown ──────────────────────────────────────────────────────────

test.describe("Player age", () => {
  test("is not shown on the live player", async ({ page }) => {
    const players = defaultPlayers(); // every player is 28
    await openAuction(page, { players });
    await startAuction(page);

    await expect(page.locator(".player-spotlight")).not.toContainText("Age");
    await expect(page.locator(".player-spotlight")).not.toContainText("28");
    await expect(page.locator(".player-portrait__caption")).toContainText("Batter"); // the role is still there
  });

  test("is not shown in the player pool", async ({ page }) => {
    await openAuction(page, {}, "players");
    await expect(page.getByText("Rohit Verma").first()).toBeVisible();

    await expect(page.getByText(/\bAge\b/)).toHaveCount(0);
  });

  test("is not shown on the registrations tab", async ({ page }) => {
    await openAuction(page, {}, "registrations");
    await expect(page.locator("tbody tr")).toHaveCount(3);

    await expect(page.locator("tbody")).not.toContainText("Age");
    await expect(page.locator("tbody tr").first()).toContainText("Flat 101"); // the flat is
  });
});

// ── Team squads on the live page ──────────────────────────────────────────────

const squadOf = (page: Page, team: string) => page.locator(`[data-testid="team-squad"][data-team="${team}"]`);

const volleyballPlayers = () => [
  { ...defaultPlayers()[0], name: "Meera Nair", role: "Setter", category: "Open" },
  { ...defaultPlayers()[1], name: "Arjun Das", role: "Spiker", category: "Open" },
  { ...defaultPlayers()[2], name: "Isha Rao", role: "Libero", category: "Open" },
];

test.describe("Team squads on the live page", () => {
  test("a bought player appears in the team's squad with role and price", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await expect(squadOf(page, "Alpha Strikers")).toContainText("No players bought yet");
    await expect(squadOf(page, "Alpha Strikers")).toContainText("0 players");

    await bid(page, "Alpha Strikers");
    await bid(page, "Beta Blasters");
    await bid(page, "Alpha Strikers");
    await sell(page);

    const alpha = squadOf(page, "Alpha Strikers");
    await expect(alpha.getByTestId("squad-player")).toHaveCount(1);
    await expect(alpha.getByTestId("squad-player")).toContainText("Rohit Verma");
    await expect(alpha.getByTestId("squad-player")).toContainText("Batter");
    await expect(alpha.getByTestId("squad-player")).toContainText("₹1,500");
    await expect(alpha).toContainText("1 player");
    await expect(alpha).not.toContainText("1 players");
    await expect(squadOf(page, "Beta Blasters")).toContainText("No players bought yet");
  });

  test("the squads are set in large, bold type that the room can read", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await sell(page);

    const alpha = squadOf(page, "Alpha Strikers");
    const style = (selector: string) =>
      alpha.locator(selector).first().evaluate((el) => {
        const cs = getComputedStyle(el);
        return { size: parseFloat(cs.fontSize), weight: Number(cs.fontWeight) };
      });
    const team = await style(".squad__name");
    const player = await style(".squad__pname");
    const price = await style(".squad__price");
    expect(team.size).toBeGreaterThanOrEqual(18);
    expect(team.weight).toBeGreaterThanOrEqual(700);
    expect(player.size).toBeGreaterThanOrEqual(16);
    expect(player.weight).toBeGreaterThanOrEqual(700);
    expect(price.size).toBeGreaterThanOrEqual(16);
    expect((await page.locator(".squads-title").evaluate((el) => parseFloat(getComputedStyle(el.children[1]).fontSize)))).toBeGreaterThanOrEqual(20);
  });

  test("each squad shows how many players it has and what it spent", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await bid(page, "Beta Blasters");
    await bid(page, "Alpha Strikers");
    await sell(page);

    const alpha = squadOf(page, "Alpha Strikers");
    await expect(alpha.locator(".squad__count")).toHaveText("1 player");
    await expect(alpha.locator(".squad__spent")).toContainText("₹1,500");
    await expect(alpha.getByTestId("squad-player")).toContainText("Rohit Verma");
    await expect(squadOf(page, "Beta Blasters").locator(".squad__spent")).toHaveCount(0);
  });

  test("with a squad limit, each squad shows how full it is", async ({ page }) => {
    await openAuction(page, { config: { squadLimit: 2 } });
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await sell(page);

    const alpha = squadOf(page, "Alpha Strikers");
    await expect(alpha.locator(".squad__count")).toHaveText("1 / 2 players");
    await expect(alpha.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
    await expect(alpha.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "2");
    await expect(squadOf(page, "Beta Blasters").locator(".squad__count")).toHaveText("0 / 2 players");
  });

  test("the squads sit side by side, two to a row", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);

    const alpha = (await squadOf(page, "Alpha Strikers").boundingBox())!;
    const beta = (await squadOf(page, "Beta Blasters").boundingBox())!;
    expect(Math.abs(alpha.y - beta.y)).toBeLessThan(2);
    expect(beta.x).toBeGreaterThan(alpha.x + alpha.width - 1);
  });

  test("Expand opens the squads with each team's budget, spent and remaining", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await bid(page, "Beta Blasters");
    await bid(page, "Alpha Strikers");
    await sell(page);

    await page.getByRole("button", { name: "Expand team squads" }).click();
    const dialog = page.getByRole("dialog", { name: "Team squads" });
    await expect(dialog).toBeVisible();

    const alpha = dialog.locator('[data-testid="team-squad"][data-team="Alpha Strikers"]');
    await expect(alpha.getByTestId("squad-budget")).toContainText("Budget");
    await expect(alpha.getByTestId("squad-budget")).toContainText("₹10,000");
    await expect(alpha.getByTestId("squad-budget")).toContainText("Spent");
    await expect(alpha.getByTestId("squad-budget")).toContainText("₹1,500");
    await expect(alpha.getByTestId("squad-budget")).toContainText("Remaining");
    await expect(alpha.getByTestId("squad-budget")).toContainText("₹8,500");
    await expect(alpha.getByTestId("squad-player")).toContainText("Rohit Verma");

    const beta = dialog.locator('[data-testid="team-squad"][data-team="Beta Blasters"]');
    await expect(beta.getByTestId("squad-budget")).toContainText("₹10,000"); // nothing spent: the whole budget is left
    await expect(dialog.getByTestId("squads-total")).toContainText("₹20,000");
    await expect(dialog.getByTestId("squads-total")).toContainText("₹1,500");
    await expect(dialog.getByTestId("squads-total")).toContainText("₹18,500");
  });

  test("the expanded squads close with the button, Escape or a click outside", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    const dialog = page.getByRole("dialog", { name: "Team squads" });
    const open = () => page.getByRole("button", { name: "Expand team squads" }).click();

    await open();
    await expect(dialog).toBeVisible();
    await page.getByRole("button", { name: "Close team squads" }).click();
    await expect(dialog).toBeHidden();

    await open();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await open();
    await page.mouse.click(5, 5); // the backdrop
    await expect(dialog).toBeHidden();
  });

  test("cricket keeps the role counts", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await sell(page);

    const alpha = squadOf(page, "Alpha Strikers");
    await expect(page.getByText("Squad Role Quotas")).toBeVisible();
    await expect(alpha).toContainText("1 Batter");
    await expect(alpha).toContainText("0 Bowlers");
    await expect(alpha).toContainText("0 All-Rounders");
    await expect(alpha).toContainText("0 W. Keepers");
  });

  test("volleyball does not show cricket roles", async ({ page }) => {
    await openAuction(page, { config: { sportName: "Volleyball" }, players: volleyballPlayers() });
    await button(page, /Start Auction/).click();
    await expect(onTheBlock(page)).toHaveText("Meera Nair");

    await bid(page, "Alpha Strikers");
    await sell(page);

    await expect(page.getByText("Team Squads")).toBeVisible();
    await expect(page.getByText("Squad Role Quotas")).toHaveCount(0);
    for (const cricketRole of [/Batters?\b/, /Bowlers?\b/, /All-Rounders?\b/, /W\. Keepers?\b/]) {
      await expect(page.getByTestId("team-squad").filter({ hasText: cricketRole })).toHaveCount(0);
    }
    const alpha = squadOf(page, "Alpha Strikers");
    await expect(alpha.getByTestId("squad-player")).toContainText("Meera Nair");
    await expect(alpha.getByTestId("squad-player")).toContainText("Setter");
    await expect(alpha.getByTestId("squad-player")).toContainText("₹500");
    await expect(alpha).toContainText("1 player");
  });

  test("a player moves out of the squad when the sale is undone", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await sell(page);
    await expect(squadOf(page, "Alpha Strikers").getByTestId("squad-player")).toHaveCount(1);

    acceptNextDialog(page);
    await button(page, "Undo last action").click();

    await expect(squadOf(page, "Alpha Strikers").getByTestId("squad-player")).toHaveCount(0);
    await expect(squadOf(page, "Alpha Strikers")).toContainText("No players bought yet");
  });

  test("a player stays in the squad after a reload", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Beta Blasters");
    await sell(page);

    await page.reload();

    await expect(squadOf(page, "Beta Blasters").getByTestId("squad-player")).toContainText("Rohit Verma");
  });
});

// ── Back (undo), assign to team, reset code ───────────────────────────────────

test.describe("Back", () => {
  test("is next to SOLD and PASS and takes back the last bid", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await bid(page, "Beta Blasters");

    acceptNextDialog(page);
    await backButton(page).click();

    await expect(leader(page)).toHaveText("Alpha Strikers");
    await expect(price(page)).toHaveText("₹500");
    expect(auction.sent("POST /auction/live/1/undo")).toHaveLength(1);
  });

  test("steps back through a sale and then the bid before it", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await sell(page);
    await expect(onTheBlock(page)).toHaveText("Imran Sheikh");

    acceptNextDialog(page);
    await backButton(page).click();
    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
    await expect(leader(page)).toHaveText("Alpha Strikers"); // bidding resumes where the sale left it
    await expect(soldButton(page)).toBeEnabled();

    acceptNextDialog(page);
    await backButton(page).click();
    await expect(leader(page)).toContainText("No bids yet");
    await expect(price(page)).toHaveText("₹500");
  });

  test("brings back a player who was passed", async ({ page }) => {
    await openAuction(page);
    await startAuction(page);
    await passButton(page).click();
    await expect(onTheBlock(page)).toHaveText("Imran Sheikh");

    acceptNextDialog(page);
    await backButton(page).click();

    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
  });

  test("is also there when the queue is empty", async ({ page }) => {
    await openAuction(page, { players: defaultPlayers().slice(0, 1) });
    await startAuction(page);
    await bid(page, "Alpha Strikers");
    await sell(page);
    await expect(message(page, "Auction Queue Empty")).toBeVisible();

    acceptNextDialog(page);
    await backButton(page).click();

    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
    await expect(teamCard(page, "Alpha Strikers")).toContainText("Spent: ₹0");
  });

  test("an admin without the explicit live-auction permission still has Back and Undo", async ({ page }) => {
    await openAuction(page, { adminWithoutLivePermission: true });
    await startAuction(page);

    await expect(backButton(page)).toBeVisible();
    await expect(button(page, "Undo last action")).toBeVisible();
  });

  test("is not offered to a resident who is only watching", async ({ page }) => {
    const auction = new FakeAuction({ viewer: true, config: { status: "LIVE" } });
    auction.player(101).status = "SELLING";
    await auction.install(page);
    await page.goto("/sports/auction?configId=1&tab=live");
    await expect(onTheBlock(page)).toHaveText("Rohit Verma");

    await expect(backButton(page)).toHaveCount(0);
    await expect(button(page, "Assign to team")).toHaveCount(0);
  });
});

test.describe("Assign to team", () => {
  const dialog = (page: Page) => page.getByRole("dialog", { name: "Assign player to a team" });

  async function openDialog(page: Page, options: FakeAuctionOptions = {}) {
    const auction = await openAuction(page, options);
    await startAuction(page);
    await button(page, "Assign to team").click();
    await expect(dialog(page)).toBeVisible();
    return auction;
  }

  const pickTeam = async (page: Page, name: string) => {
    const option = dialog(page).locator("option").filter({ hasText: name });
    await dialog(page).getByLabel("Team").selectOption(await option.getAttribute("value"));
  };

  test("gives the player to the chosen team at the entered amount", async ({ page }) => {
    const auction = await openDialog(page);
    await expect(dialog(page).getByLabel(/Amount/)).toHaveValue("500"); // base price

    await pickTeam(page, "Alpha Strikers");
    await dialog(page).getByLabel(/Amount/).fill("1250");
    await dialog(page).getByRole("button", { name: "Assign player" }).click();

    await expect(soldBanner(page)).toBeVisible();
    await page.mouse.click(10, 10);
    await expect(onTheBlock(page)).toHaveText("Imran Sheikh");
    expect(auction.sent("POST /auction/live/assign")[0].body).toEqual({ playerId: 101, teamId: 1, amount: 1250 });
    const alpha = squadOf(page, "Alpha Strikers");
    await expect(alpha.getByTestId("squad-player")).toContainText("Rohit Verma");
    await expect(alpha.getByTestId("squad-player")).toContainText("₹1,250");
    await expect(teamCard(page, "Alpha Strikers")).toContainText("Spent: ₹1,250");
  });

  test("starts from the leading bid and its team", async ({ page }) => {
    const auction = await openAuction(page);
    await startAuction(page);
    await bid(page, "Beta Blasters");
    await bid(page, "Alpha Strikers");
    await button(page, "Assign to team").click();

    await expect(dialog(page).getByLabel("Team")).toHaveValue("1");
    await expect(dialog(page).getByLabel(/Amount/)).toHaveValue("1000");
    await dialog(page).getByRole("button", { name: "Assign player" }).click();
    await expect(soldBanner(page)).toBeVisible();
    expect(auction.sent("POST /auction/live/assign")[0].body).toEqual({ playerId: 101, teamId: 1, amount: 1000 });
  });

  test("the budget held by the leading bid counts for that team", async ({ page }) => {
    const teams = defaultTeams();
    teams[0].totalBudget = 1000;
    await openAuction(page, { teams });
    await startAuction(page);
    await bid(page, "Alpha Strikers"); // holds ₹500 of its ₹1,000
    await button(page, "Assign to team").click();

    await dialog(page).getByLabel(/Amount/).fill("1000");
    await dialog(page).getByRole("button", { name: "Assign player" }).click();

    await expect(soldBanner(page)).toBeVisible();
  });

  test("asks for a team and for an amount that fits", async ({ page }) => {
    const auction = await openDialog(page);

    await dialog(page).getByRole("button", { name: "Assign player" }).click();
    await expect(dialog(page).getByRole("alert")).toHaveText("Choose a team.");

    await pickTeam(page, "Alpha Strikers");
    await dialog(page).getByLabel(/Amount/).fill("499");
    await dialog(page).getByRole("button", { name: "Assign player" }).click();
    await expect(dialog(page).getByRole("alert")).toContainText("at least the base price of ₹500");

    await dialog(page).getByLabel(/Amount/).fill("10001");
    await dialog(page).getByRole("button", { name: "Assign player" }).click();
    await expect(dialog(page).getByRole("alert")).toContainText("Alpha Strikers has only ₹10,000 available");

    await dialog(page).getByLabel(/Amount/).fill("");
    await dialog(page).getByRole("button", { name: "Assign player" }).click();
    await expect(dialog(page).getByRole("alert")).toContainText("whole number");
    expect(auction.sent("POST /auction/live/assign")).toHaveLength(0);
  });

  test("teams that cannot take the player are listed but cannot be chosen", async ({ page }) => {
    const teams = defaultTeams();
    teams[0].playerCount = 5; // 20 players / 4 teams
    await openDialog(page, { teams, config: { squadLimit: 0 } });

    await expect(dialog(page).locator("option").filter({ hasText: "Alpha Strikers" })).toBeDisabled();
    await expect(dialog(page).locator("option").filter({ hasText: "Alpha Strikers" })).toContainText("squad full");
    await expect(dialog(page).locator("option").filter({ hasText: "Beta Blasters" })).toBeEnabled();
  });

  test("a team waiting for the squad limit cannot be chosen", async ({ page }) => {
    const players = defaultPlayers();
    Object.assign(players[1], { status: "SOLD", soldPrice: 500, assignedTeamId: 1 });
    await openDialog(page, { players, config: { squadLimit: 1 } });

    await expect(dialog(page).locator("option").filter({ hasText: "Alpha Strikers" })).toBeDisabled();
    await expect(dialog(page).locator("option").filter({ hasText: "Alpha Strikers" })).toContainText("waiting for other teams");
  });

  test("the server's refusal is shown and the dialog stays open", async ({ page }) => {
    const auction = await openDialog(page);
    auction.failNext("POST /auction/live/assign", "Team budget insufficient. Available: ₹100");

    await pickTeam(page, "Alpha Strikers");
    await dialog(page).getByRole("button", { name: "Assign player" }).click();

    await expect(message(page, "Team budget insufficient. Available: ₹100")).toBeVisible();
    await expect(dialog(page)).toBeVisible();
    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
  });

  test("cancel closes the dialog without assigning", async ({ page }) => {
    const auction = await openDialog(page);

    await dialog(page).getByRole("button", { name: "Cancel" }).click();

    await expect(dialog(page)).toHaveCount(0);
    expect(auction.sent("POST /auction/live/assign")).toHaveLength(0);
  });

  test("an assignment can be taken back", async ({ page }) => {
    await openDialog(page);
    await pickTeam(page, "Beta Blasters");
    await dialog(page).getByLabel(/Amount/).fill("900");
    await dialog(page).getByRole("button", { name: "Assign player" }).click();
    await expect(soldBanner(page)).toBeVisible();
    await page.mouse.click(10, 10);

    acceptNextDialog(page);
    await backButton(page).click();

    await expect(onTheBlock(page)).toHaveText("Rohit Verma");
    await expect(teamCard(page, "Beta Blasters")).toContainText("Spent: ₹0");
  });
});

test.describe("Reset for testing", () => {
  const resetDialog = (page: Page) => page.getByRole("dialog", { name: "Reset for testing" });

  async function pausedAuction(page: Page) {
    const auction = await openAuction(page, { config: { status: "ACTIVE" } });
    await button(page, /Reset for testing/).click();
    await expect(resetDialog(page)).toBeVisible();
    return auction;
  }

  test("asks for a code and resets when it is right", async ({ page }) => {
    const auction = await pausedAuction(page);

    await resetDialog(page).getByLabel("Enter the code to continue").fill("1234");
    await button(page, "Reset auction").click();

    await expect(message(page, /Reset complete/)).toBeVisible();
    expect(auction.sent("POST /auction/live/1/reset")).toHaveLength(1);
  });

  test("a wrong code does not reset", async ({ page }) => {
    const auction = await pausedAuction(page);

    await resetDialog(page).getByLabel("Enter the code to continue").fill("1111");
    await button(page, "Reset auction").click();

    await expect(resetDialog(page).getByRole("alert")).toHaveText("Incorrect code. The auction was not reset.");
    expect(auction.sent("POST /auction/live/1/reset")).toHaveLength(0);

    // Correcting the code works from the same dialog.
    await resetDialog(page).getByLabel("Enter the code to continue").fill("1234");
    await expect(resetDialog(page).getByRole("alert")).toHaveCount(0);
    await button(page, "Reset auction").click();
    await expect(message(page, /Reset complete/)).toBeVisible();
  });

  test("an empty code does not reset", async ({ page }) => {
    const auction = await pausedAuction(page);

    await button(page, "Reset auction").click();

    await expect(resetDialog(page).getByRole("alert")).toBeVisible();
    expect(auction.sent("POST /auction/live/1/reset")).toHaveLength(0);
  });

  test("pressing Enter submits the code", async ({ page }) => {
    const auction = await pausedAuction(page);

    await resetDialog(page).getByLabel("Enter the code to continue").fill("1234");
    await resetDialog(page).getByLabel("Enter the code to continue").press("Enter");

    await expect(message(page, /Reset complete/)).toBeVisible();
    expect(auction.sent("POST /auction/live/1/reset")).toHaveLength(1);
  });

  test("cancel leaves the auction alone", async ({ page }) => {
    const auction = await pausedAuction(page);

    await resetDialog(page).getByRole("button", { name: "Cancel" }).click();

    await expect(resetDialog(page)).toHaveCount(0);
    expect(auction.sent("POST /auction/live/1/reset")).toHaveLength(0);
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

    await button(page, /Reset for testing/).click();
    await page.getByLabel("Enter the code to continue").fill("1234");
    await button(page, "Reset auction").click();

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
    await page.getByRole("button", { name: "Close Auction", exact: true }).first().click(); // the one beside Pause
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
