# Mana Community web app

React 19, TypeScript, Vite and Tailwind 4. The backend is a separate Spring Boot repo, `mana-community-service`, normally checked out next to this one.

## Commands

| Task | Command |
| --- | --- |
| Dev server (port 5173) | `npm run dev` |
| Types | `npm run type-check` |
| Lint, errors only as in CI | `npm run lint -- --quiet` |
| One unit test file | `npx vitest run src/path/to/file.test.ts` |
| All unit tests | `npm test` |
| Build, then bundle budget | `npm run build`, then `npm run perf:budget` |
| End-to-end tests that CI runs | `npm run test:e2e:ci` |
| Install packages | `npm install --legacy-peer-deps` |

Run `/pre-pr` before opening a pull request. Run heavy checks one at a time, because several sessions often share the machine.

## Branches and deploys

- Branch from `develop` and open pull requests against `develop`.
- A push to `develop` deploys the development site. A push to `main` deploys production once CI passes. Do not push to either directly unless the user asks for it.

## This repository is public

- Never commit secrets, real user data, `.env` files or sign-ins from `scripts/load/`. Only the `.env.example` files are tracked.
- Keep details of unfixed security problems out of code comments, commits, branch names and pull requests. Tell the user instead.

## Worktrees

- Many sessions work in parallel, each in its own worktree under `.claude/worktrees/`. Change files only in your own worktree, including from scripts.
- All worktrees share one git stash stack. Prefer a temporary commit. If you must stash, use `git stash push -u -m "<unique tag>"` and restore it with `git stash apply <sha>`. A hook blocks `git stash pop` and untagged stashes.
- Stop only the servers and processes you started.

## Code layout

- `src/app/components/<feature>/`: screens and components.
- `src/app/routes.tsx` and `src/app/routing/*Routes.tsx`: routes. Load every page through `lazyRoute`, so it stays out of the initial bundle.
- `src/services/<domain>/`: API calls. Use `apiClient` from `src/services/common/apiClient.ts`, which handles auth, CSRF, permissions and errors. Do not call `fetch` or create a new axios instance.
- `src/hooks/`, `src/contexts/`, `src/schemas/`, `src/types/`: shared code.

## Things that go wrong

- **Bundle budget:** this is the most common CI failure. The limits are in `scripts/check-bundle-budget.mjs`, and initial CSS is very close to its limit. Fix the cause instead of raising a limit.
- **API contract test:** it compares `contracts/api-contract-manifest.json` with the backend only when `../mana-community-service` exists. In a worktree it skips that half and still passes, so check paths against the backend yourself.
- **Unit tests:** they run in Node, not a browser, so there is no DOM.
- **React Compiler is on:** do not add `useMemo` or `useCallback` by habit.
- **Playwright sports tests:** many older ones already fail and CI does not run them. Check whether a failure is also on `develop` before treating it as yours.
