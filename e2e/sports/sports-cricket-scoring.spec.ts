import { test, expect, type Page } from "@playwright/test";
import { injectAuth, mockAuthRoutes, MOCK_USER_WITH_PROFILE } from "../fixtures/auth";
import { fakeLiveSocket } from "../fixtures/live-socket";

// What the cricket scoring panel sends to the server, against a fake one that keeps score.

const SCORER = {
  ...MOCK_USER_WITH_PROFILE,
  role: "SUPER_ADMIN",
  roles: ["SUPER_ADMIN"],
  enabledModules: ["SPORTS"],
};

const TEAMS = [
  { id: 1, teamName: "Lions", players: [{ id: 10, playerName: "Asha" }, { id: 11, playerName: "Arun" }] },
  { id: 2, teamName: "Sharks", players: [{ id: 20, playerName: "Bela" }, { id: 21, playerName: "Bharat" }] },
];

const emptyInnings = (id: number, name: string) => ({
  battingTeamId: id,
  battingTeamName: name,
  totalRuns: 0,
  totalWickets: 0,
  totalOvers: "0.0",
  runRate: "0.00",
  thisOver: [],
  batters: [],
  bowlers: [],
});

async function openScorer(page: Page, options: { refuseBalls?: string } = {}) {
  const sent: { balls: any[]; pauses: string[]; innings: string[] } = { balls: [], pauses: [], innings: [] };
  const state: any = {
    matchId: 101,
    status: "LIVE",
    currentInnings: 1,
    teamAId: 1,
    teamAName: "Lions",
    teamBId: 2,
    teamBName: "Sharks",
    tossWinnerTeamId: 1,
    tossDecision: "BAT",
    batsmanOnStrikeId: 10,
    batsmanNonStrikeId: 11,
    currentBowlerId: 20,
    oversLimit: 20,
    ballsPerOver: 6,
    maxOversPerBowler: 4,
    matchVersion: 1,
    paused: false,
    recentBalls: [],
    innings1: emptyInnings(1, "Lions"),
    innings2: emptyInnings(2, "Sharks"),
  };

  await fakeLiveSocket(page);
  await page.route("**/api/**", (route) => route.fulfill({ json: [] }));
  await injectAuth(page);
  await mockAuthRoutes(page);
  await page.addInitScript((u) => localStorage.setItem("mana_user", JSON.stringify(u)), SCORER);
  await page.route("**/api/auth/**", (route) => route.fulfill({ json: { token: "mock", user: SCORER } }));
  await page.route("**/api/users/me", (route) => route.fulfill({ json: SCORER }));
  await page.route("**/api/tournament/match/101/detail", (route) => route.fulfill({ json: { configId: 1 } }));
  await page.route("**/api/tournament/1/teams", (route) => route.fulfill({ json: TEAMS }));
  await page.route("**/api/tournament/match/101/live", (route) => route.fulfill({ json: state }));
  await page.route("**/api/tournament/match/101/scorer-lease/**", (route) =>
    route.fulfill({ json: { matchId: 101, scorerUserId: 1, fencingToken: 3, matchVersion: state.matchVersion } }),
  );

  await page.route("**/api/tournament/match/101/ball", async (route) => {
    const ball = route.request().postDataJSON();
    sent.balls.push(ball);
    if (options.refuseBalls) {
      await route.fulfill({ status: 400, json: { message: options.refuseBalls } });
      return;
    }
    // Slow enough that a second tap lands while this one is still being saved.
    await new Promise((resolve) => setTimeout(resolve, 300));
    state.matchVersion += 1;
    state.innings1.totalRuns += ball.runsScored;
    state.innings1.totalOvers = `0.${sent.balls.length}`;
    // Like the server: it says who is on strike next.
    if (ball.runsScored % 2 === 1) {
      [state.batsmanOnStrikeId, state.batsmanNonStrikeId] = [state.batsmanNonStrikeId, state.batsmanOnStrikeId];
    }
    state.recentBalls.push({ ...ball, id: sent.balls.length, inningsNumber: 1, totalRuns: state.innings1.totalRuns });
    await route.fulfill({ json: { id: sent.balls.length, matchVersion: state.matchVersion } });
  });
  await page.route("**/api/tournament/match/101/pause**", (route) => {
    sent.pauses.push(new URL(route.request().url()).search);
    state.paused = new URL(route.request().url()).searchParams.get("paused") === "true";
    state.matchVersion += 1;
    return route.fulfill({ json: state });
  });
  await page.route("**/api/tournament/match/101/start-innings**", (route) => {
    sent.innings.push(new URL(route.request().url()).search);
    state.currentInnings = 2;
    state.batsmanOnStrikeId = null;
    state.batsmanNonStrikeId = null;
    state.currentBowlerId = null;
    state.matchVersion += 1;
    return route.fulfill({ json: state });
  });

  await page.goto("/sports/match/101/score");
  await expect(page.getByLabel("Select Striker")).toHaveValue("10", { timeout: 60_000 });
  return sent;
}

const run = (page: Page, runs: number) =>
  page.getByRole("button", { name: `Record ${runs} run${runs === 1 ? "" : "s"}`, exact: true });

test.describe("cricket scoring panel", () => {
  test.setTimeout(120_000);

  test("sends one ball at a time, each on the version the last one produced", async ({ page }) => {
    const sent = await openScorer(page);

    await run(page, 1).dblclick();
    await expect(run(page, 1)).toBeEnabled();
    expect(sent.balls).toHaveLength(1);
    expect(sent.balls[0]).toMatchObject({ runsScored: 1, expectedVersion: 1, fencingToken: 3 });
    // A single puts the other batter on strike.
    await expect(page.getByLabel("Select Striker")).toHaveValue("11");

    await run(page, 0).click();
    await expect.poll(() => sent.balls.length).toBe(2);
    expect(sent.balls[1]).toMatchObject({ expectedVersion: 2, batsmanId: 11 });
  });

  test("shows why the server refused a ball and drops it from the score", async ({ page }) => {
    await openScorer(page, { refuseBalls: "Arun has already bowled the maximum 4 overs." });

    await run(page, 4).click();

    await expect(page.getByText("already bowled the maximum").first()).toBeVisible();
    await expect(page.locator("body")).toContainText("0/0");
    await expect(page.locator("body")).not.toContainText("4/0");
  });

  test("pauses the match on the server", async ({ page }) => {
    const sent = await openScorer(page);

    await page.getByRole("button", { name: "Pause", exact: true }).click();
    await expect(run(page, 1)).toBeDisabled();
    expect(sent.pauses).toEqual(["?paused=true&fencingToken=3"]);

    await page.getByRole("button", { name: "Resume", exact: true }).first().click();
    await expect(run(page, 1)).toBeEnabled();
  });

  test("tells the server when the second innings starts", async ({ page }) => {
    const sent = await openScorer(page);
    await run(page, 2).click();
    await expect(run(page, 2)).toBeEnabled();

    await page.getByRole("button", { name: "End Inn" }).click();
    await page.getByRole("button", { name: "Confirm", exact: true }).click();
    await page.getByRole("button", { name: /Start 2nd Innings/ }).click();

    await expect.poll(() => sent.innings).toEqual(["?inningsNumber=2&expectedVersion=2&fencingToken=3"]);
  });
});
