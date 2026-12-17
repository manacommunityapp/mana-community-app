import { test, expect, type Page } from "@playwright/test";
import { injectAuth, mockAuthRoutes, MOCK_USER_WITH_PROFILE } from "../fixtures/auth";
import { fakeLiveSocket } from "../fixtures/live-socket";

// The feed's live strip must follow a cricket match ball by ball, from the messages the server sends.

const VIEWER = {
  ...MOCK_USER_WITH_PROFILE,
  role: "SUPER_ADMIN",
  roles: ["SUPER_ADMIN"],
  enabledModules: ["SPORTS", "COMMUNITY_FEED"],
};

const MATCH = {
  matchId: 7,
  sportName: "Cricket",
  tournamentName: "Society Cup",
  teamAName: "Tigers",
  teamBName: "Lions",
  status: "LIVE",
  scoreTeamA: "",
  scoreTeamB: "",
};

const TOPIC = "/topic/match/7/state";

/** What one scoring action publishes. Team B bats first here. */
const update = (eventType: string, teamBScore: string, matchStatus = "LIVE") => ({
  matchId: 7,
  eventType,
  matchStatus,
  currentInnings: 1,
  score: { teamAScore: "", teamBScore },
});

async function openFeed(page: Page) {
  const socket = await fakeLiveSocket(page);
  await page.route("**/api/**", (route) => route.fulfill({ json: [] }));
  await injectAuth(page);
  await mockAuthRoutes(page);
  await page.addInitScript((u) => localStorage.setItem("mana_user", JSON.stringify(u)), VIEWER);
  await page.route("**/api/auth/**", (route) => route.fulfill({ json: { token: "mock", user: VIEWER } }));
  await page.route("**/api/users/me", (route) => route.fulfill({ json: VIEWER }));
  await page.route("**/api/sports/live-feed**", (route) => route.fulfill({ json: [MATCH] }));
  // The feed around the strip reads its posts as a page, not a list.
  await page.route("**/api/posts/stream**", (route) =>
    route.fulfill({ json: { content: [], totalPages: 0, totalElements: 0, last: true } }),
  );

  await page.goto("/");
  const strip = page.getByRole("region", { name: "Live sports matches" });
  await expect(strip).toContainText("Lions", { timeout: 60_000 });
  await expect.poll(() => socket.isSubscribed(TOPIC)).toBe(true);
  return { socket, strip };
}

test.describe.configure({ timeout: 120_000 });

test("live strip follows scores and pauses without a refresh", async ({ page }) => {
  const { socket, strip } = await openFeed(page);

  socket.pushRaw(TOPIC, update("BALL_SCORED", "4/0 (0.1 ov)"));
  await expect(strip).toContainText("4/0 (0.1 ov)");

  // The bare ball record also arrives on this topic and must not undo the update.
  socket.pushRaw(TOPIC, { id: 1, matchId: 7, inningsNumber: 1, totalRuns: 4, isWicket: false });
  socket.pushRaw(TOPIC, update("BALL_SCORED", "5/0 (0.2 ov)"));
  await expect(strip).toContainText("5/0 (0.2 ov)");

  socket.pushRaw(TOPIC, update("MATCH_PAUSED", "5/0 (0.2 ov)"));
  await expect(strip).toContainText("Scoring paused");
  socket.pushRaw(TOPIC, update("MATCH_RESUMED", "5/0 (0.2 ov)"));
  await expect(strip).not.toContainText("Scoring paused");
});

test("a finished match shows its result in the match view", async ({ page }) => {
  const innings = (id: number, name: string, runs: number) => ({
    battingTeamId: id, battingTeamName: name, totalRuns: runs, totalWickets: 5, totalOvers: "10.0",
    runRate: "0.00", thisOver: [], batters: [], bowlers: [],
  });
  await openFeed(page);
  await page.route("**/api/tournament/match/7/live", (route) =>
    route.fulfill({ json: {
      matchId: 7, status: "COMPLETED", currentInnings: 2, teamAId: 1, teamAName: "Tigers", teamBId: 2,
      teamBName: "Lions", recentBalls: [], innings1: innings(2, "Lions", 60), innings2: innings(1, "Tigers", 61),
    } }),
  );
  await page.route("**/api/tournament/match/7/detail", (route) =>
    route.fulfill({ json: { winnerName: "Tigers", winMargin: "Tigers won by 5 wickets" } }),
  );

  await page.getByRole("region", { name: "Live sports matches" }).getByText("Lions").first().click();

  await expect(page.getByText("Tigers won by 5 wickets").first()).toBeVisible();
});
