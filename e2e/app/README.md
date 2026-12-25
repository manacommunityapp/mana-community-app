# Whole-app browser tests

These cover every screen of the app. The API is answered by the tests, so nothing needs a backend
or a sign-in, and nothing leaves your computer.

```
npm run build
E2E_USE_PREVIEW=1 npm run test:e2e:app
```

Without `E2E_USE_PREVIEW=1` they run against the dev server, which builds each screen the first time
it is opened and is much slower. Set `E2E_PORT` if something else already uses the port.

| What | Where |
|---|---|
| Every screen opens with no data yet, and while the server is down | `all-screens.spec.ts` |
| Every screen stays closed when signed out, without the module, and without the permission | `access-control.spec.ts` |
| Old and short addresses still lead to a screen | `redirects.spec.ts` |
| Signing in, notices, polls, helpdesk and visitor passes, from click to what is saved | `journeys.spec.ts` |

One area only: `-g "/finance"`.

## New screens are covered by themselves

`support/route-manifest.ts` reads the addresses and their `PermissionGuard`s from `src/app/routes.tsx`
and `src/app/routing`. A new route needs no change here. If it cannot read one, it stops and names the
file and line rather than leaving the screen out.

A screen with a `:name` in its address opens with `1`; add another value to `SAMPLE_PARAMS` if it
needs one.

## Known bugs

A test marked `test.fail` describes how the app should behave and does not yet. When the bug is
fixed the test reports "expected to fail, but passed": remove the mark.
