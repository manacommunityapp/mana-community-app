---
name: pre-pr
description: Run the same checks as CI (type-check, lint, unit tests, build, bundle budget) on this branch before pushing or opening a pull request. Use when the user asks to check a branch, get it ready for a PR, or find out why CI would fail.
---

# Pre-PR checks

Run CI's required checks locally and report what would fail. Do not push, open a PR or commit from this skill.

## 1. Look at the branch

```bash
git fetch origin develop --quiet
git status --short
git log --oneline HEAD..origin/develop | wc -l
git diff --stat origin/develop...HEAD
```

- PRs target `develop`. If the branch is behind it, say so: CI tests the merged result, so a local pass can still fail there. Do not merge or rebase without being asked.
- If there are uncommitted changes, say that the checks include them but a push would not.
- If only docs or `.claude/` files changed, say so and stop here unless the user wants the full run.

## 2. Run the checks one at a time

Run them in this order. Never run two at once: several sessions often share this machine and it runs out of memory. Run each in the background if it may take more than two minutes, and wait for it before starting the next.

| Check | Command |
| --- | --- |
| Types | `npm run type-check` |
| Package types | `npm run type-check:packages --if-present` |
| Lint (errors only) | `NODE_OPTIONS=--max-old-space-size=4096 npm run lint -- --quiet` |
| Unit and contract tests | `npx vitest run` |
| Build | `npm run build` |
| Bundle budget | `npm run perf:budget` |

Keep going after a failure so the user gets the whole list, with one exception: skip the bundle budget if the build failed, because it would measure an old `dist`.

If a check times out or is killed, report it as **not run**, never as passed. Check the machine's free memory before blaming the code.

## 3. When the bundle budget fails

This is the most common CI failure in this repo.

- Limits are in `scripts/check-bundle-budget.mjs`. The initial CSS limit has the least headroom.
- Look for new global CSS, and for a page or heavy library that is imported directly instead of through `lazyRoute`.
- Fix the cause. Do not raise a limit unless the user agrees to it.

## 4. Report

Give one line per check: passed, failed or not run. For failures, quote the first real error with its `file:line`, and say whether this branch caused it or it is already on `develop`.

Then say what was not covered:

- CI's Playwright journeys and Lighthouse audit. Offer `npm run test:e2e:ci` if the change affects those flows.
- CI's portal deployment test. Offer `bash deploy/portals/test/run.sh` if `deploy/portals/` changed.
- The backend half of the API contract test, if `../mana-community-service` does not exist next to this checkout. It is skipped without a message, and in a worktree it is always skipped. Mention this whenever `src/services/` or `contracts/` changed.
