#!/usr/bin/env node
/**
 * Load test: many residents watching one live sports auction.
 *
 * Read-only. It signs in, sends the requests a viewer's auction page sends, holds live
 * (WebSocket) connections and reloads after each sale the way the app does. It never bids,
 * sells or changes anything: run the auction yourself in the app while this is running.
 *
 *   node scripts/load/auction-viewers.mjs --base https://dev.example.com --accounts accounts.csv
 *
 * Accounts: a file of `email-or-phone,password` lines, or LOAD_IDENTIFIER and LOAD_PASSWORD.
 * Use test accounts that belong to the auction's community. Keep the file out of git.
 *
 * The server allows 5 live connections per account, so N live connections need N/4 accounts
 * (one is left spare for your own browser). With fewer accounts, all the viewers' page
 * requests are still sent; they just share the live connections that could be opened.
 *
 * Options
 *   --base URL             site to test (required)
 *   --accounts FILE        accounts file
 *   --config ID            auction id (default: the first live or active one)
 *   --viewers N            viewers to simulate (default 1000)
 *   --ramp SECONDS         time over which they open the page (default 60)
 *   --hold SECONDS         time to keep watching after that (default 300)
 *   --spread SECONDS       window the app spreads reloads over (default 8)
 *   --sockets-per-account  live connections per account, at most 5 (default 4)
 *   --trimmed              skip the event, registration and member lists, to compare
 *   --allow-production     required to point this at manacommunityhub.com
 *
 * Needs Node 22 or newer. No packages to install.
 */
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

const { values: opt } = parseArgs({
  options: {
    base: { type: "string" },
    accounts: { type: "string" },
    config: { type: "string" },
    viewers: { type: "string", default: "1000" },
    ramp: { type: "string", default: "60" },
    hold: { type: "string", default: "300" },
    spread: { type: "string", default: "8" },
    "sockets-per-account": { type: "string", default: "4" },
    trimmed: { type: "boolean", default: false },
    "allow-production": { type: "boolean", default: false },
    help: { type: "boolean", default: false },
  },
});

function stop(message) {
  console.error(message);
  process.exit(2);
}

if (opt.help || !opt.base) stop("Usage: node scripts/load/auction-viewers.mjs --base URL [--accounts FILE]\nThe options are described at the top of the script.");

const base = new URL(opt.base);
if (/^(www\.)?manacommunityhub\.com$/i.test(base.hostname) && !opt["allow-production"]) {
  stop("That is production. Real residents use it: test against dev, or add --allow-production.");
}
const origin = base.origin;
const socketUrl = `${origin.replace(/^http/, "ws")}/ws`;

function count(name, fallback) {
  const value = Number(opt[name] ?? fallback);
  if (!Number.isFinite(value) || value < 0) stop(`--${name} must be a number`);
  return value;
}
const VIEWERS = count("viewers");
const RAMP_MS = count("ramp") * 1000;
const HOLD_MS = count("hold") * 1000;
const SPREAD_MS = count("spread") * 1000;
const PER_ACCOUNT = Math.min(5, Math.max(1, count("sockets-per-account")));

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function readAccounts() {
  if (opt.accounts) {
    return readFileSync(opt.accounts, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => {
        const comma = line.indexOf(",");
        return { identifier: line.slice(0, comma).trim(), password: line.slice(comma + 1) };
      })
      .filter((account) => account.identifier && account.password);
  }
  const { LOAD_IDENTIFIER: identifier, LOAD_PASSWORD: password } = process.env;
  return identifier && password ? [{ identifier, password }] : [];
}

// ── measurements ────────────────────────────────────────────────────────
const requests = new Map();
const sockets = { wanted: 0, connected: 0, failed: new Map(), dropped: 0 };
const events = new Map();
let stopping = false;

function bump(map, key) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

async function get(account, name, path) {
  let stat = requests.get(name);
  if (!stat) requests.set(name, (stat = { times: [], errors: new Map(), bytes: 0 }));
  const started = performance.now();
  try {
    const response = await fetch(`${origin}/api${path}`, {
      headers: { Cookie: account.cookie },
      signal: AbortSignal.timeout(30_000),
    });
    const body = await response.text();
    stat.times.push(performance.now() - started);
    stat.bytes += Buffer.byteLength(body);
    let json = null;
    try {
      json = JSON.parse(body);
    } catch {
      /* not JSON */
    }
    if (!response.ok) {
      bump(stat.errors, `${response.status} ${json?.error ?? ""}`.trim());
      return null;
    }
    return json;
  } catch (error) {
    stat.times.push(performance.now() - started);
    bump(stat.errors, error.name === "TimeoutError" ? "no answer in 30s" : (error.cause?.code ?? error.message));
    return null;
  }
}

// ── signing in, the way the app does ────────────────────────────────────
async function encryptPassword(password, pem) {
  const der = Buffer.from(pem.replace(/-----[^-]+-----/g, "").replace(/\s/g, ""), "base64");
  const key = await crypto.subtle.importKey("spki", der, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
  const payload = new TextEncoder().encode(JSON.stringify({ p: password, t: Date.now() }));
  return Buffer.from(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, key, payload)).toString("base64");
}

async function signIn(account, publicKey) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: account.identifier, encryptedPassword: await encryptPassword(account.password, publicKey) }),
      signal: AbortSignal.timeout(30_000),
    });
    if (response.status === 429) {
      console.log("  sign-in limit reached, waiting a minute");
      await sleep(61_000);
      continue;
    }
    const cookies = response.headers.getSetCookie().map((c) => c.split(";")[0]);
    const token = cookies.find((c) => c.startsWith("access_token="))?.slice("access_token=".length);
    await response.arrayBuffer();
    if (!response.ok || !token) return `sign-in answered ${response.status}${token ? "" : " without a session cookie"}`;
    account.cookie = cookies.join("; ");
    account.token = token;
    return null;
  }
  return "still limited after several waits";
}

// ── what a viewer's page loads ──────────────────────────────────────────
async function openPage(viewer, auction) {
  const { account } = viewer;
  const c = auction.id;
  const me = await get(account, "who am I", "/users/me");
  const community = me?.communityId ?? auction.communityId;
  await Promise.all([
    get(account, "auction exists", "/auction/config/check"),
    get(account, "auction list", "/auction/config/all"),
  ]);
  await Promise.all([
    get(account, "auction", `/auction/config/${c}`),
    get(account, "players", `/auction/live/${c}/players`),
    get(account, "teams", `/auction/teams/${c}`),
    get(account, "statistics", `/auction/config/${c}/stats`),
    get(account, "registration count", `/auction/config/${c}/registration-count`),
    get(account, "cricheroes profiles", `/cricheroes/profiles/${c}`),
    get(account, "action history", `/auction/live/${c}/history`),
    ...(opt.trimmed || !community
      ? []
      : [
          get(account, "community events", `/sports/events/community?communityId=${community}`),
          get(account, "event names", `/sports/tournament-list-map?communityId=${community}`),
        ]),
  ]);
  const extra = [];
  if (["LIVE", "ACTIVE"].includes(auction.status)) {
    extra.push(
      get(account, "current player", `/auction/live/${c}/current-player`).then((player) =>
        player?.status === "SELLING" && player.playerId ? get(account, "bid history", `/auction/live/bids/${player.playerId}`) : null,
      ),
    );
  }
  if (!opt.trimmed && auction.eventId) {
    extra.push(
      get(account, "event", `/sports/events/${auction.eventId}`),
      get(account, "confirmed count", `/sports/tournaments/${auction.eventId}/confirmed-count`),
      get(account, "event registrations", `/sports/tournaments/${auction.eventId}/registrations`),
    );
    if (community) extra.push(get(account, "community members", `/users/community/${community}`));
  }
  await Promise.all(extra);
}

/** Viewers reload at a random moment; a newer reload of the same kind replaces a waiting one. */
function reloadLater(viewer, auction, kind) {
  if (viewer.waiting.has(kind)) return;
  const path = {
    teams: `/auction/teams/${auction.id}`,
    statistics: `/auction/config/${auction.id}/stats`,
    players: `/auction/live/${auction.id}/players`,
    "current player": `/auction/live/${auction.id}/current-player`,
  }[kind];
  viewer.waiting.set(
    kind,
    setTimeout(() => {
      viewer.waiting.delete(kind);
      if (!stopping) void get(viewer.account, `reload: ${kind}`, path);
    }, Math.random() * SPREAD_MS),
  );
}

const RELOADS = {
  PLAYER_SOLD: ["teams", "statistics"],
  PLAYER_PASSED: ["teams", "statistics"],
  PLAYER_WITHDRAWN: ["teams", "statistics"],
  PLAYER_UNDONE: ["players", "teams", "statistics", "current player"],
  AUCTION_RESET: ["players", "teams", "statistics"],
};

// ── live connections ────────────────────────────────────────────────────
function openSocket(account, auction, listeners) {
  sockets.wanted++;
  let connected = false;
  let buffer = "";
  let heartbeat;
  const ws = new WebSocket(socketUrl, { headers: { Cookie: account.cookie, Origin: origin } });
  const fail = (reason) => {
    if (connected || ws.failed || stopping) return;
    ws.failed = true;
    bump(sockets.failed, reason);
    ws.close();
  };
  const giveUp = setTimeout(() => fail("no reply to CONNECT in 20s"), 20_000);

  ws.addEventListener("open", () => {
    ws.send(`CONNECT\naccept-version:1.2\nheart-beat:10000,10000\nAuthorization:Bearer ${account.token}\n\n\0`);
  });
  ws.addEventListener("message", ({ data }) => {
    buffer += data;
    let end;
    while ((end = buffer.indexOf("\0")) >= 0) {
      const frame = buffer.slice(0, end).replace(/^[\r\n]+/, "");
      buffer = buffer.slice(end + 1);
      const split = frame.indexOf("\n\n");
      const command = frame.slice(0, frame.indexOf("\n"));
      const body = frame.slice(split + 2);
      if (command === "CONNECTED") {
        connected = true;
        clearTimeout(giveUp);
        sockets.connected++;
        ws.send(`SUBSCRIBE\nid:sub-0\ndestination:/topic/sports-auction/${auction.id}\n\n\0`);
        heartbeat = setInterval(() => ws.readyState === WebSocket.OPEN && ws.send("\n"), 10_000);
      } else if (command === "MESSAGE") {
        onEvent(body, auction, listeners);
      } else if (command === "ERROR") {
        fail("server refused the connection");
      }
    }
    if (!buffer.trim()) buffer = "";
  });
  ws.addEventListener("close", () => {
    clearTimeout(giveUp);
    clearInterval(heartbeat);
    if (connected && !stopping) sockets.dropped++;
    else fail("closed before connecting");
  });
  ws.addEventListener("error", () => fail("could not open the connection"));
  return ws;
}

function onEvent(body, auction, listeners) {
  const now = performance.now();
  let seen = events.get(body);
  if (!seen) {
    let type = "unknown";
    try {
      type = JSON.parse(body).type ?? type;
    } catch {
      /* not JSON */
    }
    events.set(body, (seen = { type, first: now, last: now, received: 0, open: sockets.connected - sockets.dropped }));
  }
  seen.received++;
  seen.last = now;
  for (const viewer of listeners) {
    for (const kind of RELOADS[seen.type] ?? []) reloadLater(viewer, auction, kind);
  }
}

// ── report ──────────────────────────────────────────────────────────────
function percentile(sorted, p) {
  return sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] : 0;
}

function report(viewersStarted) {
  const problems = [];
  console.log(`\nViewers started: ${viewersStarted} of ${VIEWERS}`);
  console.log("\nRequest                    sent  failed   typical     95%    worst      MB");
  let sent = 0;
  let failed = 0;
  for (const [name, stat] of requests) {
    const times = [...stat.times].sort((a, b) => a - b);
    const errors = [...stat.errors.values()].reduce((a, b) => a + b, 0);
    sent += times.length;
    failed += errors;
    const seconds = (ms) => `${(ms / 1000).toFixed(2)}s`.padStart(8);
    console.log(
      `${name.padEnd(24)}${String(times.length).padStart(6)}${String(errors).padStart(8)}  ${seconds(percentile(times, 50))}${seconds(percentile(times, 95))}${seconds(times.at(-1) ?? 0)}${(stat.bytes / 1e6).toFixed(1).padStart(8)}`,
    );
    for (const [reason, n] of stat.errors) console.log(`    ${n} x ${reason}`);
    if (percentile(times, 95) > 3000) problems.push(`${name}: 1 in 20 took over ${(percentile(times, 95) / 1000).toFixed(1)}s`);
  }
  if (failed) problems.push(`${failed} of ${sent} requests failed`);

  console.log(`\nLive connections: ${sockets.connected} of ${sockets.wanted} connected, ${sockets.dropped} dropped`);
  for (const [reason, n] of sockets.failed) console.log(`    ${n} x ${reason}`);
  if (sockets.connected < sockets.wanted) problems.push(`${sockets.wanted - sockets.connected} live connections did not connect`);
  if (sockets.dropped) problems.push(`${sockets.dropped} live connections dropped`);

  if (!events.size) {
    console.log("No auction events arrived. Run bids and a sale during the test, with accounts from the auction's community.");
    problems.push("live delivery was not measured (no events)");
  } else {
    const byType = new Map();
    for (const e of events.values()) {
      const t = byType.get(e.type) ?? { n: 0, missed: 0, slowest: 0 };
      t.n++;
      t.missed += Math.max(0, e.open - e.received);
      t.slowest = Math.max(t.slowest, e.last - e.first);
      byType.set(e.type, t);
    }
    console.log("\nEvent               count  missed deliveries  first to last viewer (worst)");
    for (const [type, t] of byType) {
      console.log(`${type.padEnd(20)}${String(t.n).padStart(5)}${String(t.missed).padStart(19)}${`${(t.slowest / 1000).toFixed(2)}s`.padStart(30)}`);
      if (t.missed) problems.push(`${t.missed} ${type} deliveries were missed`);
      if (t.slowest > 2000) problems.push(`${type} took ${(t.slowest / 1000).toFixed(1)}s to reach everyone`);
    }
  }

  console.log(problems.length ? `\nNOT OK\n  - ${problems.join("\n  - ")}` : "\nOK: nothing failed or was slow.");
  if (sockets.wanted < VIEWERS) {
    console.log(`Note: ${sockets.wanted} live connections stood in for ${VIEWERS} viewers, so ${VIEWERS} connections at once are NOT proven.`);
  }
  return problems.length ? 1 : 0;
}

// ── run ─────────────────────────────────────────────────────────────────
const accounts = readAccounts();
if (!accounts.length) stop("No accounts. Pass --accounts FILE, or set LOAD_IDENTIFIER and LOAD_PASSWORD.");

const keyResponse = await fetch(`${origin}/api/auth/public-key`, { signal: AbortSignal.timeout(30_000) });
if (!keyResponse.ok) stop(`Could not reach ${origin}: public key answered ${keyResponse.status}`);
const { publicKey } = await keyResponse.json();

const wantedAccounts = Math.min(accounts.length, Math.ceil(VIEWERS / PER_ACCOUNT));
console.log(`Signing in ${wantedAccounts} account(s) to ${origin}`);
const signedIn = [];
for (const [index, account] of accounts.slice(0, wantedAccounts).entries()) {
  const problem = await signIn(account, publicKey);
  if (problem) console.log(`  account ${index + 1}: ${problem}`);
  else signedIn.push(account);
}
if (!signedIn.length) stop("No account could sign in.");

const configs = (await get(signedIn[0], "auction list", "/auction/config/all")) ?? [];
const auction = opt.config
  ? configs.find((c) => String(c.id) === opt.config)
  : (configs.find((c) => ["LIVE", "ACTIVE"].includes(c.status)) ?? configs[0]);
if (!auction) stop(opt.config ? `Auction ${opt.config} is not visible to this account.` : "These accounts see no auction.");
requests.clear();

const socketCount = Math.min(VIEWERS, signedIn.length * PER_ACCOUNT);
const viewers = Array.from({ length: VIEWERS }, (_, i) => ({ account: signedIn[i % signedIn.length], waiting: new Map() }));
const listeners = Array.from({ length: socketCount }, () => []);
viewers.forEach((viewer, i) => listeners[i % socketCount].push(viewer));

console.log(`Auction ${auction.id} (${auction.status}). ${VIEWERS} viewers over ${RAMP_MS / 1000}s, ${socketCount} live connections, then watching for ${HOLD_MS / 1000}s.`);
console.log("Now run the auction in the app: place bids, sell and pass a few players. Ctrl+C ends early and reports.");

const open = [];
const loads = [];
let started = 0;
let finish;
const finished = new Promise((done) => (finish = done));
process.once("SIGINT", () => finish());

const progress = setInterval(() => {
  const all = [...requests.values()];
  const sent = all.reduce((n, s) => n + s.times.length, 0);
  const failed = all.reduce((n, s) => n + [...s.errors.values()].reduce((a, b) => a + b, 0), 0);
  console.log(`  viewers ${started}, requests ${sent} (${failed} failed), connected ${sockets.connected - sockets.dropped}, events ${events.size}`);
}, 10_000);

const run = (async () => {
  const begin = performance.now();
  for (let i = 0; i < VIEWERS && !stopping; i++) {
    const due = (RAMP_MS * i) / VIEWERS - (performance.now() - begin);
    if (due > 0) await sleep(due);
    if (i < socketCount) open.push(openSocket(viewers[i].account, auction, listeners[i]));
    loads.push(openPage(viewers[i], auction));
    started++;
  }
  await Promise.all(loads);
  if (!stopping) await sleep(HOLD_MS);
})();

await Promise.race([run, finished]);
stopping = true;
clearInterval(progress);
for (const viewer of viewers) viewer.waiting.forEach(clearTimeout);
const code = report(started);
open.forEach((ws) => ws.close());
setTimeout(() => process.exit(code), 500);
