#!/usr/bin/env node
/**
 * Runs the sports journeys against a real test server, asking for the organiser's sign-in.
 *
 *   npm run test:e2e:live -- --base https://dev.example.com --auction 2
 *
 * --base     test site (localhost, dev.* or staging.*)
 * --auction  id of a live TEST auction; without it only the screens are opened. The journey picks a
 *            player, bids, sells and undoes the sale, so it leaves that bid on the player.
 */
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

const { values: opt } = parseArgs({ options: { base: { type: "string" }, auction: { type: "string" } } });

function stop(message) {
  console.error(message);
  process.exit(2);
}

if (!opt.base) stop("Usage: npm run test:e2e:live -- --base https://dev.example.com [--auction ID]");
if (!process.stdin.isTTY && !process.env.E2E_ADMIN_PASSWORD) stop("Run this in a terminal, so it can ask for the password.");

function readPassword(question) {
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

let identifier = process.env.E2E_ADMIN_IDENTIFIER;
if (!identifier) {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  identifier = (await prompt.question("Admin email or phone: ")).trim();
  prompt.close();
}
const password = process.env.E2E_ADMIN_PASSWORD || (await readPassword("Password (not shown): "));

const result = spawnSync("npx playwright test -c playwright.live.config.ts", {
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    E2E_LIVE_URL: opt.base,
    E2E_AUCTION_ID: opt.auction ?? "",
    E2E_ADMIN_IDENTIFIER: identifier,
    E2E_ADMIN_PASSWORD: password,
  },
});
process.exitCode = result.status ?? 1;
