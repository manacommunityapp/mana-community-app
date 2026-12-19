import { type Page, type Route } from "@playwright/test";
import { injectAuth, mockAuthRoutes, MOCK_USER_WITH_PROFILE } from "./auth";

// A stateful in-memory stand-in for the auction API, so a test can bid, sell,
// pass, undo and finish an auction and see each step reflected on screen.

const ADMIN = {
  ...MOCK_USER_WITH_PROFILE,
  role: "ADMIN",
  roles: ["ADMIN"],
  enabledModules: ["SPORTS"],
  permissions: [
    ...MOCK_USER_WITH_PROFILE.permissions,
    "Create/Edit Live Auction",
    "Create/Edit Teams Dashboard",
  ],
};

export const CONFIG_ID = 1;
export const EVENT_ID = 10;

const BASE_CONFIG = {
  id: CONFIG_ID,
  sportId: 1,
  communityId: 1,
  eventId: EVENT_ID,
  eventName: "Cricket Premier League",
  sportName: "Cricket",
  seasonName: "Season 2026",
  auctionFormat: "OPEN_AUCTION",
  totalTeams: 4,
  totalPlayers: 20,
  budgetPerTeam: 10000,
  basePrice: 500,
  bidIncrementDefault: 500,
  bidIncrementThreshold: 2000,
  bidIncrementAbove: 1000,
  bidTimerSeconds: 30,
  squadLimit: 0,
  rtmEnabled: false,
  unsoldRule: "RESERVE_POOL",
  status: "DRAFT",
  categories: ["Batsmen", "Bowlers", "All-rounders"],
  committeeMembers: [] as string[],
};

export interface FakeTeam {
  id: number;
  teamName: string;
  ownerName: string;
  totalBudget: number;
  spent: number;
  playerCount?: number;
  rtmCardsRemaining: number;
  captainNomination: boolean;
  captainConfirmation: boolean;
  eventId: number;
  /** False for a team whose captain is nominated but not confirmed; the auction screens do not list it. */
  confirmed?: boolean;
}

export interface FakePlayer {
  id: number;
  name: string;
  role: string;
  category: string;
  age: number;
  basePrice: number;
  status: "QUEUED" | "SELLING" | "SOLD" | "PASSED" | "WITHDRAWN";
  soldPrice?: number;
  assignedTeamId?: number;
  previousTeamId?: number;
  profilePicUrl?: string;
  registrationProfilePicUrl?: string;
  familyMember?: { id: number; name: string; relation?: string; photoUrl?: string; avatar?: string };
  user?: { id: number; fullName: string; profilePicUrl?: string };
  flatNumber?: string;
}

interface Bid {
  playerId: number;
  teamId: number;
  amount: number;
}

const team = (id: number, teamName: string, ownerName: string, extra: Partial<FakeTeam> = {}): FakeTeam => ({
  id,
  teamName,
  ownerName,
  totalBudget: 10000,
  spent: 0,
  rtmCardsRemaining: 2,
  captainNomination: false,
  captainConfirmation: false,
  eventId: EVENT_ID,
  ...extra,
});

const player = (id: number, name: string, role: string, category: string, extra: Partial<FakePlayer> = {}): FakePlayer => ({
  id,
  name,
  role,
  category,
  age: 28,
  basePrice: 500,
  status: "QUEUED",
  ...extra,
});

export const defaultTeams = () => [team(1, "Alpha Strikers", "Ravi Kumar"), team(2, "Beta Blasters", "Suresh Patel")];

export const defaultPlayers = () => [
  player(101, "Rohit Verma", "Batter", "Batsmen"),
  player(102, "Imran Sheikh", "Bowler", "Bowlers"),
  player(103, "Kiran Rao", "All-rounder", "All-rounders"),
];

/** An admin by role who has not been given the explicit live-auction permission. */
const ADMIN_WITHOUT_LIVE_PERMISSION = {
  ...MOCK_USER_WITH_PROFILE,
  role: "ADMIN",
  roles: ["ADMIN"],
  enabledModules: ["SPORTS"],
};

/** A resident who may watch the live auction but not run it. */
const VIEWER = {
  ...MOCK_USER_WITH_PROFILE,
  role: "RESIDENT",
  roles: ["RESIDENT"],
  enabledModules: ["SPORTS"],
  permissions: ["View Sports Menu", "View Live Auction"],
};

export interface FakeAuctionOptions {
  config?: Partial<typeof BASE_CONFIG>;
  teams?: FakeTeam[];
  players?: FakePlayer[];
  viewer?: boolean;
  adminWithoutLivePermission?: boolean;
  /** Confirmed event registrations, which include captains; defaults to the pool size. */
  registrationCount?: number;
}

export class FakeAuction {
  config: typeof BASE_CONFIG;
  teams: FakeTeam[];
  players: FakePlayer[];
  bids: Bid[] = [];
  history: any[] = [];
  /** Every write the UI sent, e.g. "POST /auction/live/bid". */
  calls: { key: string; body: any }[] = [];
  private undoStack: { snapshot: string; action: string; playerId: number }[] = [];
  private failures = new Map<string, string>();
  private nextId = 1000;
  private user: typeof ADMIN;
  private registrationCount?: number;

  constructor(options: FakeAuctionOptions = {}) {
    this.registrationCount = options.registrationCount;
    this.user = options.viewer ? VIEWER : options.adminWithoutLivePermission ? ADMIN_WITHOUT_LIVE_PERMISSION : ADMIN;
    this.config = { ...BASE_CONFIG, ...options.config };
    this.teams = options.teams ?? defaultTeams();
    this.players = options.players ?? defaultPlayers();
  }

  /** Make the next request matching `key` fail with a 400 and this message. */
  failNext(key: string, message: string) {
    this.failures.set(key, message);
  }

  sent(key: string) {
    return this.calls.filter((c) => c.key === key);
  }

  player(id: number) {
    return this.players.find((p) => p.id === id)!;
  }

  team(id: number) {
    return this.teams.find((t) => t.id === id)!;
  }

  private leadingBid(playerId: number) {
    return [...this.bids].reverse().find((b) => b.playerId === playerId);
  }

  private teamView(t: FakeTeam) {
    const selling = this.players.find((p) => p.status === "SELLING");
    const lead = selling && this.leadingBid(selling.id);
    const reserved = lead && lead.teamId === t.id ? lead.amount : 0;
    const squad = this.players.filter((p) => p.status === "SOLD" && p.assignedTeamId === t.id);
    return {
      ...t,
      remainingBudget: t.totalBudget - t.spent,
      reservedBudget: reserved,
      availableBudget: t.totalBudget - t.spent - reserved,
      playerCount: t.playerCount ?? squad.length,
      players: squad.map((p) => ({ id: p.id, name: p.name, soldPrice: p.soldPrice, category: p.category })),
    };
  }

  private playerView(p: FakePlayer) {
    const owner = p.assignedTeamId ? this.team(p.assignedTeamId) : undefined;
    return {
      ...p,
      assignedTeam: owner ? { id: owner.id, name: owner.teamName, teamName: owner.teamName } : undefined,
    };
  }

  private liveView(p: FakePlayer) {
    const lead = this.leadingBid(p.id);
    const current = lead?.amount ?? 0;
    const increment =
      current >= this.config.bidIncrementThreshold ? this.config.bidIncrementAbove : this.config.bidIncrementDefault;
    return {
      playerId: p.id,
      playerName: p.name,
      category: p.category,
      playerRole: p.role,
      age: p.age,
      basePrice: p.basePrice,
      statsJson: "",
      currentBid: current,
      nextBid: current > 0 ? current + increment : p.basePrice,
      nextIncrement: increment,
      currentBidTeamName: lead ? this.team(lead.teamId).teamName : "",
      queueOrder: 1,
      status: p.status,
      previousTeamId: p.previousTeamId,
      profilePicUrl: p.profilePicUrl ?? null,
      flatNumber: p.flatNumber ?? null,
    };
  }

  /** Like the server: captains are not auctioned, and only teams with a confirmed captain take part. */
  private stats() {
    const auctionable = this.players.filter((p) => p.status !== "WITHDRAWN" && p.role.toLowerCase() !== "captain");
    const playing = this.teams.filter((t) => t.confirmed !== false);
    return {
      totalPlayers: auctionable.length,
      soldPlayers: this.players.filter((p) => p.status === "SOLD").length,
      queuedPlayers: auctionable.filter((p) => p.status === "QUEUED").length,
      totalTeams: playing.length,
      totalBudget: playing.reduce((s, t) => s + t.totalBudget, 0),
      totalSpent: playing.reduce((s, t) => s + t.spent, 0),
    };
  }

  /** Like the server: a team at the squad limit waits until every other team has reached it. */
  private squadLimitMessage(teamId: number): string | null {
    const limit = this.config.squadLimit;
    if (!limit) return null;
    const count = (id: number) => this.players.filter((p) => p.status === "SOLD" && p.assignedTeamId === id).length;
    const below = this.teams.filter((t) => t.id !== teamId && count(t.id) < limit).length;
    return count(teamId) >= limit && below > 0
      ? `Squad limit reached: every team must have ${limit} players before extra players can be auctioned (${below} still below ${limit}).`
      : null;
  }

  private remember(action: string, playerId: number) {
    this.undoStack.push({
      action,
      playerId,
      snapshot: JSON.stringify({ teams: this.teams, players: this.players, bids: this.bids }),
    });
  }

  private log(action: string, playerId?: number, teamId?: number, amount?: number) {
    this.history.unshift({
      id: this.nextId++,
      action,
      playerId,
      playerName: playerId ? this.player(playerId).name : null,
      teamId,
      teamName: teamId ? this.team(teamId).teamName : null,
      amount,
      loggedAt: new Date().toISOString(),
    });
  }

  /** Returns [status, body] for an API call, or null to leave it to the generic mocks. */
  private handle(method: string, path: string, query: URLSearchParams, body: any): [number, unknown] | null {
    const c = `/auction/config/${CONFIG_ID}`;
    const live = `/auction/live/${CONFIG_ID}`;
    const ok = (data: unknown): [number, unknown] => [200, data];
    const fail = (message: string, status = 400): [number, unknown] => [status, { message }];
    let m: RegExpMatchArray | null;

    if (method === "GET") {
      if (path === "/users/me" || path === "/users/profile") return ok(this.user);
      if (path === "/auction/config/check") return ok({ configExists: true, configCount: 1, communityId: 1 });
      if (path === "/auction/config/all" || path === "/auction/config") return ok([this.config]);
      if (path === c) return ok(this.config);
      if (path === `${c}/stats`) return ok(this.stats());
      if (path === `${c}/registration-count`) return ok(this.registrationCount ?? this.players.length);
      if (path === `${live}/players`) return ok(this.players.map((p) => this.playerView(p)));
      if (path === `${live}/history`) return ok(this.history);
      if (path === `${live}/current-player`) {
        // Like the server: with nobody on the block, the next queued player is only previewed.
        const selling = this.players.find((p) => p.status === "SELLING");
        const preview = selling ?? this.players.find((p) => p.status === "QUEUED");
        return preview ? ok(this.liveView(preview)) : fail("No more players in queue", 404);
      }
      if (path === `${live}/random-player`) {
        // Like the server, a player already on the block is returned again.
        // Unlike the server, the pick is not random: first queued player wins.
        const selling = this.players.find((p) => p.status === "SELLING");
        if (selling) return ok(this.liveView(selling));
        const next = this.players.find((p) => p.status === "QUEUED");
        if (!next) return fail("No more players in queue. Auction pool is empty.");
        next.status = "SELLING";
        return ok(this.liveView(next));
      }
      if ((m = path.match(/^\/auction\/live\/bids\/(\d+)$/))) {
        return ok(
          this.bids
            .filter((b) => b.playerId === Number(m![1]))
            .reverse()
            .map((b) => ({ teamName: this.team(b.teamId).teamName, bidAmount: b.amount, bidAt: new Date().toISOString() }))
        );
      }
      if (path === `/auction/teams/${CONFIG_ID}`) {
        return ok(this.teams.filter((t) => t.confirmed !== false).map((t) => this.teamView(t)));
      }
      if (path === "/cricheroes/profiles" || path.startsWith("/cricheroes/config/")) return ok({});
      if (path.startsWith("/cricheroes/profile/")) return fail("Not linked", 404);
      const event = {
        id: EVENT_ID,
        name: this.config.eventName,
        community: { id: 1 },
        sport: { id: 1, name: "Cricket" },
        auctionEnabled: true,
      };
      if (path === `/sports/events/${EVENT_ID}`) return ok(event);
      if (path === "/sports/events/community") return ok([event]);
      if (path === `/sports/tournaments/${EVENT_ID}/confirmed-count`) return ok(this.registrationCount ?? this.players.length);
      if (path === `/sports/tournaments/${EVENT_ID}/registrations`) {
        return ok(
          this.players.map((p) => ({
            id: p.id,
            playerName: p.name,
            role: p.role,
            age: p.age,
            flatNumber: p.flatNumber ?? "A-101",
            status: "CONFIRMED",
            profilePicUrl: p.registrationProfilePicUrl ?? p.profilePicUrl ?? null,
            familyMember: p.familyMember ?? null,
            user: p.user ?? null,
          }))
        );
      }
      if (path === "/users/community/1") return ok([{ id: 7, fullName: "Sana Iyer", communityId: 1 }]);
      // The results screen reads both lists, so an empty array is not a stand-in for this one.
      if (path === "/sports/fan-picks/squad-appearances") return ok({ matches: [], players: [] });
      return null;
    }

    const key = `${method} ${path}`;
    const isAuctionWrite = path.startsWith("/auction/");
    if (!isAuctionWrite) return null;
    this.calls.push({ key, body });
    const failure = this.failures.get(key);
    if (failure) {
      this.failures.delete(key);
      return fail(failure);
    }

    if (key === `PUT ${c}/status`) {
      this.config.status = query.get("status")!;
      this.log(`STATUS_${this.config.status}`);
      return ok(this.config);
    }
    if (key === "POST /auction/config") {
      // A new configuration; the fake keeps serving the existing one.
      return ok({ ...this.config, ...body, id: CONFIG_ID + 1, status: "DRAFT" });
    }
    if (key === `PUT ${c}`) {
      Object.assign(this.config, body);
      return ok(this.config);
    }
    if (key === "POST /auction/live/bid") {
      const blocked = this.squadLimitMessage(body.teamId);
      if (blocked) return fail(blocked, 409);
      this.remember("BID_PLACED", body.playerId);
      this.bids.push({ playerId: body.playerId, teamId: body.teamId, amount: body.bidAmount });
      this.log("BID_PLACED", body.playerId, body.teamId, body.bidAmount);
      return ok({ id: this.nextId++, ...body });
    }
    if (key === "POST /auction/live/sold") {
      const lead = this.leadingBid(body.playerId);
      if (!lead) return fail("No bid has been placed");
      const blocked = this.squadLimitMessage(body.teamId);
      if (blocked) return fail(blocked, 409);
      this.remember("PLAYER_SOLD", body.playerId);
      const sold = this.player(body.playerId);
      Object.assign(sold, { status: "SOLD", soldPrice: lead.amount, assignedTeamId: body.teamId });
      this.team(body.teamId).spent += lead.amount;
      if (body.rtmUsed) this.team(body.teamId).rtmCardsRemaining -= 1;
      this.log("PLAYER_SOLD", body.playerId, body.teamId, lead.amount);
      return ok(this.playerView(sold));
    }
    if (key === "POST /auction/live/assign") {
      // Like the server: any team with room and budget, at an amount the organiser enters.
      if (this.config.status !== "LIVE") return fail("Auction is not LIVE", 409);
      const target = this.player(body.playerId);
      if (!["SELLING", "QUEUED", "PASSED"].includes(target.status)) {
        return fail(`Player ${target.name} cannot be assigned in status ${target.status}`, 409);
      }
      if (body.amount < target.basePrice) return fail(`The amount must be at least the base price of ₹${target.basePrice}`, 409);
      const buyer = this.team(body.teamId);
      const largestSquad = Math.ceil(this.config.totalPlayers / this.config.totalTeams);
      const squad = this.players.filter((p) => p.status === "SOLD" && p.assignedTeamId === buyer.id).length;
      if (squad >= largestSquad) return fail(`Team squad is full (maximum ${largestSquad} players)`, 409);
      const waiting = this.squadLimitMessage(buyer.id);
      if (waiting) return fail(waiting, 409);
      // The budget a leading bid was holding is released.
      if (body.amount > buyer.totalBudget - buyer.spent) {
        return fail(`Team budget insufficient. Available: ₹${buyer.totalBudget - buyer.spent}`, 409);
      }
      this.remember("PLAYER_SOLD", target.id);
      Object.assign(target, { status: "SOLD", soldPrice: body.amount, assignedTeamId: buyer.id });
      buyer.spent += body.amount;
      this.log("PLAYER_SOLD", target.id, buyer.id, body.amount);
      return ok(this.playerView(target));
    }
    if ((m = key.match(/^POST \/auction\/live\/(\d+)\/pass$/))) {
      const id = Number(m[1]);
      this.remember("PLAYER_PASSED", id);
      this.player(id).status = "PASSED";
      this.bids = this.bids.filter((b) => b.playerId !== id);
      this.log("PLAYER_PASSED", id);
      return ok(this.playerView(this.player(id)));
    }
    if (key === `POST ${live}/undo`) {
      const last = this.undoStack.pop();
      if (!last) return fail("There is nothing to undo");
      Object.assign(this, JSON.parse(last.snapshot));
      // A player drawn after the undone action goes back into the queue.
      this.players.forEach((p) => {
        if (p.status === "SELLING" && p.id !== last.playerId) p.status = "QUEUED";
      });
      const restored = this.player(last.playerId);
      restored.status = "SELLING";
      return ok({
        undoLogId: this.nextId++,
        undoneLogId: this.nextId++,
        undoneAction: last.action,
        playerId: restored.id,
        playerName: restored.name,
        rtmCardRestored: false,
        currentPlayer: this.liveView(restored),
      });
    }
    if (key === `POST ${live}/requeue-unsold`) {
      const unsold = this.players.filter((p) => p.status === "PASSED");
      unsold.forEach((p) => (p.status = "QUEUED"));
      return ok({ requeuedCount: unsold.length });
    }
    if (key === `POST ${live}/reset`) {
      const bidsCleared = this.bids.length;
      this.bids = [];
      this.history = [];
      this.undoStack = [];
      this.players.forEach((p) => Object.assign(p, { status: "QUEUED", soldPrice: undefined, assignedTeamId: undefined }));
      this.teams.forEach((t) => (t.spent = 0));
      this.config.status = "DRAFT";
      return ok({
        configId: CONFIG_ID,
        status: "DRAFT",
        playersReset: this.players.length,
        bidsCleared,
        teamsReset: this.teams.length,
      });
    }
    if ((m = key.match(/^POST \/auction\/live\/(\d+)\/withdraw$/))) {
      const gone = this.player(Number(m[1]));
      if (gone.status === "SOLD") this.team(gone.assignedTeamId!).spent -= gone.soldPrice!;
      Object.assign(gone, { status: "WITHDRAWN", soldPrice: undefined, assignedTeamId: undefined });
      return ok({});
    }
    if (key === "POST /auction/teams") {
      const created = team(this.nextId++, body.teamName, body.ownerName, { totalBudget: body.totalBudget });
      this.teams.push(created);
      return ok(this.teamView(created));
    }
    if ((m = key.match(/^PUT \/auction\/teams\/(\d+)\/confirm-captain$/))) {
      const t = this.team(Number(m[1]));
      const confirmed = query.get("confirm") === "true";
      Object.assign(t, { captainConfirmation: confirmed, captainNomination: confirmed });
      return ok(this.teamView(t));
    }
    if (key === `POST ${c}/players`) {
      const created = player(this.nextId++, body.playerName, body.playerRole, body.category, {
        basePrice: body.basePrice,
        age: body.age,
      });
      this.players.push(created);
      return ok(this.playerView(created));
    }
    if (key === `POST ${c}/players/upload`) {
      this.players.push(player(this.nextId++, "Uploaded Player", "Batter", "Batsmen"));
      return ok("1 player uploaded");
    }
    return fail(`Fake auction has no handler for ${key}`, 404);
  }

  async install(page: Page) {
    await injectAuth(page);
    await mockAuthRoutes(page);
    // The shared fixture stores an older notice version, so the cookie banner
    // reappears and covers buttons. Must match PRIVACY_NOTICE_VERSION.
    await page.addInitScript(() =>
      localStorage.setItem(
        "mana_consent_banner_v1",
        JSON.stringify({ analytics: false, marketing: false, version: "2026-10-27-v1" })
      )
    );
    await page.addInitScript((user) => localStorage.setItem("mana_user", JSON.stringify(user)), this.user);
    // The generic auth mock also answers /api/auth/** with the admin user.
    await page.route("**/api/auth/**", (route: Route) =>
      route.fulfill({ status: 200, json: { token: "mock", user: this.user } })
    );
    await page.route("**/api/**", async (route: Route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname.replace(/^.*?\/api(?=\/)/, "");
      let body: any = null;
      try {
        body = request.postDataJSON();
      } catch {
        body = null; // multipart upload
      }
      const result = this.handle(request.method(), path, url.searchParams, body);
      if (!result) return route.fallback();
      await route.fulfill({ status: result[0], json: result[1] as any });
    });
  }
}
