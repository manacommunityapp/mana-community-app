#!/usr/bin/env node
/**
 * Makes resident accounts on a test server for the load test, and writes the accounts file.
 *
 *   node scripts/load/make-accounts.mjs --base https://dev.example.com --count 25
 *
 * It asks for a community admin's sign-in and uses the app's own "add member" function, so the
 * accounts belong to that admin's community. The emails end in @example.test, which receives no
 * mail. All accounts share one random password, saved only in the accounts file.
 *
 * Options
 *   --base URL     test site (required; localhost or a host starting with dev. or staging.)
 *   --count N      how many accounts should exist (default 25)
 *   --out FILE     accounts file (default: load-accounts.csv in your user folder)
 *   --community ID only needed when signing in as a platform admin
 *   --suspend      switch the load test accounts off again instead of creating them
 *
 * 4 live connections are used per account: 25 accounts give 100, 250 give 1000.
 * Run it again with a larger --count to add more. Needs Node 22 or newer.
 */
import { randomInt } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { fetchPublicKey, signIn } from "./sign-in.mjs";

const { values: opt } = parseArgs({
  options: {
    base: { type: "string" },
    count: { type: "string", default: "25" },
    out: { type: "string", default: join(homedir(), "load-accounts.csv") },
    community: { type: "string" },
    suspend: { type: "boolean", default: false },
    help: { type: "boolean", default: false },
  },
});

// Ending with process.exit() right after network calls can crash Node on Windows, so stopping
// early is an error that is caught here and the script then ends by itself.
class Stop extends Error {}
process.on("uncaughtException", (error) => {
  console.error(error instanceof Stop ? error.message : error);
  process.exitCode = 2;
});

function stop(message) {
  throw new Stop(message);
}

if (opt.help || !opt.base) stop("Usage: node scripts/load/make-accounts.mjs --base URL [--count N]\nThe options are described at the top of the script.");

const base = new URL(opt.base);
// This creates accounts, so only places that are clearly for testing are accepted.
if (!/^(localhost|127\.0\.0\.1|\[::1\]|(dev|staging)\..+)$/i.test(base.hostname)) {
  stop(`${base.hostname} does not look like a test server. This only runs on localhost, dev.* or staging.*`);
}
const origin = base.origin;
const count = Number(opt.count);
if (!Number.isInteger(count) || count < 1 || count > 1000) stop("--count must be between 1 and 1000");

const address = (n) => `loadtest${String(n).padStart(4, "0")}@example.test`;
const OURS = /^loadtest\d{4}@example\.test$/i;

function readPassword(question) {
  if (!process.stdin.isTTY) stop("Run this in a terminal, or set LOAD_ADMIN_IDENTIFIER and LOAD_ADMIN_PASSWORD.");
  process.stdout.write(question);
  return new Promise((done) => {
    let typed = "";
    const onData = (chunk) => {
      for (const ch of chunk.toString("utf8")) {
        if (ch === "\r" || ch === "\n") {
          process.stdin.off("data", onData);
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write("\n");
          return done(typed);
        }
        if (ch === "\u0003") process.exit(130);
        typed = ch === "\b" || ch === "\u007f" ? typed.slice(0, -1) : typed + ch;
      }
    };
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on("data", onData);
  });
}

async function adminSignIn() {
  let identifier = process.env.LOAD_ADMIN_IDENTIFIER;
  let password = process.env.LOAD_ADMIN_PASSWORD;
  if (!identifier) {
    const prompt = createInterface({ input: process.stdin, output: process.stdout });
    identifier = (await prompt.question(`Admin email or phone on ${base.hostname}: `)).trim();
    prompt.close();
  }
  if (!password) password = await readPassword("Password (not shown): ");
  const admin = { identifier, password };
  const problem = await signIn(origin, admin, await fetchPublicKey(origin));
  if (problem) stop(`Admin ${problem}`);
  return admin;
}

/** Changes need the anti-forgery token the server put in a cookie, sent back as a header. */
async function csrfToken(admin) {
  const read = () => /(?:^|;\s*)XSRF-TOKEN=([^;]+)/.exec(admin.cookie)?.[1];
  if (!read()) {
    const response = await fetch(`${origin}/api/auth/csrf`, { headers: { Cookie: admin.cookie }, signal: AbortSignal.timeout(30_000) });
    for (const cookie of response.headers.getSetCookie()) admin.cookie += `; ${cookie.split(";")[0]}`;
  }
  return read() ?? stop("The server gave no CSRF token.");
}

async function call(admin, method, path, body) {
  const headers = body ? { "Content-Type": "application/json" } : {};
  if (method !== "GET") headers["X-XSRF-TOKEN"] = await csrfToken(admin);
  const response = await fetch(`${origin}/api${path}`, {
    method,
    headers: { ...headers, Cookie: admin.cookie },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* empty or not JSON */
  }
  return { status: response.status, ok: response.ok, json };
}

async function suspendAll(admin) {
  const found = [];
  for (let page = 0; ; page++) {
    const result = await call(admin, "GET", `/admin/members?status=ALL&search=loadtest&page=${page}&size=100`);
    if (!result.ok) stop(`Could not list members: ${result.status}`);
    found.push(...result.json.content.filter((m) => OURS.test(m.email ?? "")));
    if (page + 1 >= result.json.totalPages) break;
  }
  let done = 0;
  for (const member of found) {
    const result = await call(admin, "PUT", `/admin/members/${member.id}/suspend`, { reason: "Load test finished" });
    if (result.ok) done++;
    else console.log(`  ${member.email}: ${result.status}`);
  }
  console.log(`Suspended ${done} of ${found.length} load test accounts.`);
}

/** Meets the server's rule: 6 to 20 characters with letters and numbers. */
function newPassword() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz";
  const all = `${letters}23456789`;
  const pick = (from) => from[randomInt(from.length)];
  return `${pick(letters)}${pick("23456789")}${Array.from({ length: 14 }, () => pick(all)).join("")}`;
}

function readExisting() {
  if (!existsSync(opt.out)) return new Map();
  const rows = readFileSync(opt.out, "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#"));
  return new Map(rows.map((l) => [l.slice(0, l.indexOf(",")), l.slice(l.indexOf(",") + 1)]));
}

const admin = await adminSignIn();

async function addAll(admin) {
  const me = await call(admin, "GET", "/users/me");
  const communityId = Number(opt.community ?? me.json?.communityId);
  if (!communityId) stop("This admin has no community. Pass --community ID.");

  const accounts = readExisting();
  const password = [...accounts.values()][0] ?? newPassword();
  const save = () =>
    writeFileSync(opt.out, `# Load test accounts on ${base.hostname}. Do not share or commit.\n${[...accounts].map((row) => row.join(",")).join("\n")}\n`, { mode: 0o600 });

  console.log(`Adding accounts to community ${communityId} on ${base.hostname}`);
  let added = 0;
  let failures = 0;
  for (let n = 1; n <= count; n++) {
    const email = address(n);
    if (accounts.has(email)) continue;
    const result = await call(admin, "POST", "/users", {
      firstName: "Load",
      lastName: `Test ${n}`,
      email,
      // Not a real number, so nothing can be texted to anyone.
      phone: `0000${String(n).padStart(6, "0")}`,
      password,
      role: "resident",
      communityId,
    });
    if (result.ok) {
      accounts.set(email, password);
      added++;
      failures = 0;
      save();
    } else {
      console.log(`  ${email}: ${result.status} ${result.json?.message ?? result.json?.error ?? ""}`);
      if (++failures >= 3) {
        console.log("  Three in a row failed, stopping.");
        break;
      }
    }
    if (n % 25 === 0) console.log(`  ${n} of ${count}`);
  }

  console.log(`${added} added. ${accounts.size} accounts in ${opt.out}`);
  if (accounts.size < count) process.exitCode = 1;
}

await (opt.suspend ? suspendAll(admin) : addAll(admin));
