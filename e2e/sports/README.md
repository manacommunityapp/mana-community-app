# Sports browser tests

Two kinds, run differently.

## Faked server (this folder)

The app runs in a browser; every API call and the live connection are answered by the tests, so
nothing needs a backend or a sign-in.

```
npm run test:e2e:sports
```

The whole folder takes about 40 minutes on a laptop. If something else already uses port 5173, set
`E2E_PORT` (for example `5199`), so the tests start their own server.

| What | Where |
|---|---|
| Every sports screen opens, and super-admin screens stay closed to residents | `sports-all-routes.spec.ts` |
| Auction from setup to results (bid, sell, pass, undo, reset) | `sports-auction-lifecycle.spec.ts` |
| What a viewer sees and asks the server for, with live events | `sports-auction-viewer.spec.ts` |
| Result and team contact downloads, captain withdrawal | `sports-auction-exports.spec.ts` |

Shared helpers are in `../fixtures`: `auth.ts` (the signed-in user), `auction-backend.ts` (an auction
that remembers what was done to it) and `live-socket.ts` (pushes live events to the page).

## Real test server (`../live`)

Signs in for real and uses a deployed test site. It refuses anything that is not localhost, `dev.*`
or `staging.*`.

```
npm run test:e2e:live -- --base https://dev.example.com --auction 2
```

It asks for an organiser's sign-in in the terminal. It opens each sports screen and, with
`--auction`, has a resident watch while the organiser bids, sells and undoes the sale. Use a test
auction: the bid stays on the player. The resident is the first account in `load-accounts.csv`, which
`scripts/load/make-accounts.mjs` creates.
