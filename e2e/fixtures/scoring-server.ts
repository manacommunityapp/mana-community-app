import { type Page, type Route } from "@playwright/test";
import { injectAuth, mockAuthRoutes, MOCK_USER_WITH_PROFILE } from "./auth";

/**
 * A stand-in for the match scoring endpoints, at the addresses and in the shapes the app uses.
 * It keeps score, so a test can tap a button and check both what was sent and what is shown.
 *
 * Playwright tries the most recently added route first, so the catch-all is added before the rest.
 */

export const SCORER = {
  ...MOCK_USER_WITH_PROFILE,
  role: "SUPER_ADMIN",
  roles: ["SUPER_ADMIN"],
  enabledModules: ["SPORTS"],
};

export async function signInScorer(page: Page) {
  // No live connection: the panels then save through the normal endpoints.
  await page.routeWebSocket(/\/ws$/, (socket) => socket.close());
  await page.route("**/api/**", (route) => route.fulfill({ json: [] }));
  await injectAuth(page);
  await mockAuthRoutes(page);
  await page.addInitScript((user) => localStorage.setItem("mana_user", JSON.stringify(user)), SCORER);
  await page.route("**/api/auth/**", (route) => route.fulfill({ json: { token: "mock", user: SCORER } }));
  await page.route("**/api/users/me", (route) => route.fulfill({ json: SCORER }));
}

const lease = (route: Route, matchId: number, version: number) =>
  route.fulfill({ json: { matchId, scorerUserId: 1, fencingToken: 3, matchVersion: version } });

/** Everything after the path, e.g. `?expectedVersion=2&fencingToken=3`. */
const query = (route: Route) => new URL(route.request().url()).search;

// ── Cricket ──────────────────────────────────────────────────────────────────

export const CRICKET_MATCH = 101;

const batter = (playerId: number, playerName: string, runs: number, balls: number) => ({
  playerId, playerName, runs, balls, fours: 3, sixes: 1, strikeRate: ((runs / balls) * 100).toFixed(2), isOut: false,
});

export function cricketState(overrides: Record<string, unknown> = {}) {
  return {
    matchId: CRICKET_MATCH,
    status: "LIVE",
    currentInnings: 1,
    teamAId: 1,
    teamAName: "Lions",
    teamAColor: "#2563EB",
    teamBId: 2,
    teamBName: "Sharks",
    teamBColor: "#EA580C",
    tossWinnerTeamId: 1,
    tossDecision: "BAT",
    batsmanOnStrikeId: 10,
    batsmanOnStrikeName: "Asha",
    batsmanNonStrikeId: 11,
    batsmanNonStrikeName: "Arun",
    currentBowlerId: 20,
    currentBowlerName: "Bela",
    oversLimit: 20,
    ballsPerOver: 6,
    maxOversPerBowler: 4,
    matchVersion: 1,
    paused: false,
    recentBalls: [] as unknown[],
    innings1: {
      battingTeamId: 1, battingTeamName: "Lions", totalRuns: 87, totalWickets: 2, totalOvers: "9.3", runRate: "9.16",
      thisOver: ["1", "4", "W"],
      batters: [batter(10, "Asha", 42, 30), batter(11, "Arun", 28, 22)],
      bowlers: [{ playerId: 20, playerName: "Bela", overs: "1.3", runs: 14, wickets: 1, maidens: 0, economy: "9.33", dots: 3 }],
    },
    innings2: {
      battingTeamId: 2, battingTeamName: "Sharks", totalRuns: 0, totalWickets: 0, totalOvers: "0.0", runRate: "0.00",
      thisOver: [], batters: [], bowlers: [],
    },
    ...overrides,
  };
}

const CRICKET_TEAMS = [
  { id: 1, teamName: "Lions", players: [{ id: 10, playerName: "Asha" }, { id: 11, playerName: "Arun" }, { id: 12, playerName: "Anil" }] },
  { id: 2, teamName: "Sharks", players: [{ id: 20, playerName: "Bela" }, { id: 21, playerName: "Bharat" }] },
];

export async function fakeCricketMatch(page: Page, overrides: Record<string, unknown> = {}) {
  const state = cricketState(overrides);
  const sent = { balls: [] as any[], undos: [] as string[] };
  const base = `**/api/tournament/match/${CRICKET_MATCH}`;

  await page.route(`${base}/detail`, (route) =>
    route.fulfill({ json: { matchId: CRICKET_MATCH, configId: 1, status: state.status } }),
  );
  await page.route("**/api/tournament/1/teams", (route) => route.fulfill({ json: CRICKET_TEAMS }));
  await page.route(`${base}/live`, (route) => route.fulfill({ json: state }));
  await page.route(`${base}/scorer-lease/**`, (route) => lease(route, CRICKET_MATCH, state.matchVersion));
  await page.route(`${base}/ball`, (route) => {
    const ball = route.request().postDataJSON();
    sent.balls.push(ball);
    state.matchVersion += 1;
    state.innings1.totalRuns += (ball.runsScored ?? 0) + (ball.extrasRuns ?? 0);
    if (ball.isWicket) state.innings1.totalWickets += 1;
    return route.fulfill({
      json: { ...ball, id: sent.balls.length, matchVersion: state.matchVersion, scorerFencingToken: 3 },
    });
  });
  await page.route(`${base}/undo**`, (route) => {
    sent.undos.push(query(route));
    state.matchVersion += 1;
    return route.fulfill({ json: { id: 1, matchId: CRICKET_MATCH, matchVersion: state.matchVersion, scorerFencingToken: 3 } });
  });

  return { state, sent };
}

// ── Every other sport scored point by point ──────────────────────────────────

export const GENERIC_MATCH = 7;

type Period = { periodNumber: number; scoreTeamA: number; scoreTeamB: number; status?: string };

export const period = (periodNumber: number, scoreTeamA = 0, scoreTeamB = 0): Period => ({
  periodNumber, scoreTeamA, scoreTeamB,
});

export function genericState(sportType: string, overrides: Record<string, unknown> = {}) {
  return {
    matchId: GENERIC_MATCH,
    status: "LIVE",
    sportType,
    teamAId: 1,
    teamAName: "Falcons",
    teamAColor: "#2563EB",
    teamBId: 2,
    teamBName: "Otters",
    teamBColor: "#EA580C",
    currentPeriod: 1,
    scoreTeamA: 0,
    scoreTeamB: 0,
    periodsWonA: 0,
    periodsWonB: 0,
    matchVersion: 1,
    periods: [period(1)] as Period[],
    recentEvents: [] as any[],
    ...overrides,
  };
}

export async function fakeGenericMatch(
  page: Page,
  sportType: string,
  overrides: Record<string, unknown> = {},
  options: { refuseLease?: string } = {},
) {
  const state = genericState(sportType, overrides);
  const sent = {
    scores: [] as any[],
    boards: [] as any[],
    undos: [] as string[],
    completedPeriods: [] as string[],
    results: [] as any[],
  };
  const base = `**/api/tournament/match/generic/${GENERIC_MATCH}`;
  const current = () => state.periods.find((p) => p.periodNumber === state.currentPeriod)!;

  await page.route(`${base}/state`, (route) => route.fulfill({ json: state }));
  await page.route(`${base}/player-stats`, (route) => route.fulfill({ json: [] }));
  await page.route(`**/api/tournament/match/${GENERIC_MATCH}/scorer-lease/**`, (route) =>
    options.refuseLease
      ? route.fulfill({ status: 409, json: { message: options.refuseLease } })
      : lease(route, GENERIC_MATCH, state.matchVersion),
  );
  await page.route("**/api/tournament/match/generic/score", (route) => {
    const event = route.request().postDataJSON();
    sent.scores.push(event);
    state.matchVersion += 1;
    const side = event.teamId === state.teamAId ? "scoreTeamA" : "scoreTeamB";
    state[side] += event.pointsAwarded;
    current()[side] += event.pointsAwarded;
    state.recentEvents.push({ id: sent.scores.length, ...event });
    return route.fulfill({ json: { id: sent.scores.length, ...event } });
  });
  await page.route(`${base}/undo**`, (route) => {
    sent.undos.push(query(route));
    state.matchVersion += 1;
    return route.fulfill({ json: {} });
  });
  await page.route(`${base}/period/*/score**`, (route) => {
    const board = route.request().postDataJSON();
    sent.boards.push(board);
    state.matchVersion += 1;
    return route.fulfill({ json: {} });
  });
  await page.route(`${base}/period/*/complete**`, (route) => {
    const url = new URL(route.request().url());
    sent.completedPeriods.push(url.pathname.match(/period\/\d+/)![0] + url.search);
    state.matchVersion += 1;
    const done = current();
    if (done.scoreTeamA > done.scoreTeamB) state.periodsWonA += 1;
    if (done.scoreTeamB > done.scoreTeamA) state.periodsWonB += 1;
    state.currentPeriod += 1;
    state.periods.push(period(state.currentPeriod));
    return route.fulfill({ json: {} });
  });
  await page.route("**/api/tournament/match/result/detail", (route) => {
    sent.results.push(route.request().postDataJSON());
    state.status = "COMPLETED";
    return route.fulfill({ json: {} });
  });

  return { state, sent };
}

// ── Races ────────────────────────────────────────────────────────────────────

export const RACE_MATCH = 9;

export async function fakeRace(page: Page) {
  const results = [
    { id: 1, matchId: RACE_MATCH, playerId: 31, playerName: "Divya", teamName: "Falcons", heatNumber: 1, laneNumber: 4,
      formattedTime: "12.480", finishTimeMillis: 12480, raceStatus: "FINISHED", overallRank: 1 },
    { id: 2, matchId: RACE_MATCH, playerId: 32, playerName: "Farid", teamName: "Otters", heatNumber: 1, laneNumber: 5,
      raceStatus: "DNF" },
  ];
  // Divya has a player record; Otters is an entrant known only as a team.
  const athletes = [
    { playerId: 31, teamId: 1, name: "Divya", teamName: "Falcons" },
    { playerId: null, teamId: 2, name: "Otters", teamName: "Otters" },
  ];
  const sent = { recalculations: 0, results: [] as any[] };

  await page.route(`**/api/tournament/match/race/${RACE_MATCH}/athletes`, (route) => route.fulfill({ json: athletes }));
  await page.route("**/api/tournament/match/race/result", (route) => {
    const result = route.request().postDataJSON();
    sent.results.push(result);
    results.push({ id: 100 + sent.results.length, ...result, playerName: "Recorded", raceStatus: result.raceStatus });
    return route.fulfill({ json: results[results.length - 1] });
  });
  await page.route(`**/api/tournament/match/race/${RACE_MATCH}/results`, (route) => route.fulfill({ json: results }));
  await page.route(`**/api/tournament/match/race/${RACE_MATCH}/recalculate-ranks`, (route) => {
    sent.recalculations += 1;
    return route.fulfill({ json: results });
  });

  return { results, sent };
}
