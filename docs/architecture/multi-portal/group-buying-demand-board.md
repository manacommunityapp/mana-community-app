# Group-buying demand workflow

The source app's Demand Board and catalog now use the shared backend to create
requests and record interest. Offer acceptance uses the offer ID returned by
the backend and opens the resulting server-created deal. Failed writes retain
form input and never create synthetic requests, vote totals or deals.

Direct request links reload the community demand list. Deal details load their
record by ID, so an accepted deal remains accessible after browser refresh.
The standalone request/deal pages distinguish loading, empty, missing-record
and failed-load states. During a
write the affected actions are disabled; closed requests cannot be voted on or
accepted in the client. A vote acknowledgement is followed by a fresh server
read rather than a local counter increment.

## Contracts

| Workflow | Backend contract |
| --- | --- |
| Community requests and direct request view | `GET /group-buying/demand`; select by the returned demand ID |
| Create a request | `POST /group-buying/demand` with title, category and optional demand details |
| Record interest | `POST /group-buying/demand/{id}/upvote`, then reload totals |
| Vendor offer creation (live test fixture) | `POST /group-buying/demand/{id}/offers` with offered price and minimum quantity |
| Resident offer acceptance | `POST /group-buying/demand/{id}/offers/{offerId}/accept`; use the returned deal ID |
| Created deal and deep link | `GET /group-buying/deals/{id}` |

Offer prices use `offeredPrice`, quantities use `minimumQty`, and action
references use the offer's `id`, independently of `vendorId`. Missing ratings,
delivery dates, requester names and timestamps are not fabricated. The client
does not display the old synthetic matching score or first-offer “best match”.

The backend enforces vendor role/community checks when submitting an offer and
request ownership when accepting it. The current response does not expose the
requester's user ID, so the client does not infer ownership from display names.
Access-denied responses remain visible to the caller.

## Backend blockers found during local verification

The first real local run saved a request, then reproduced an HTTP 500 when
reloading it: the vendor-offer collection was accessed after its persistence
session closed. Group-buying reads now default to a read-only transaction.
Existing explicitly annotated writes retain writable transactions.

The next run advanced to vendor submission and found a second defect: the
new offer was saved through a cascading parent merge but its response still
contained an unassigned ID. Persisting and flushing the new offer before
mapping the response gives the resident a usable acceptance reference.

The read-session correction merged through
[service PR #497](https://github.com/manacommunityapp/mana-community-service/pull/497).
The offer identity correction is tracked separately in
[service PR #498](https://github.com/manacommunityapp/mana-community-service/pull/498).
Deploy both corrections with the frontend before enabling the full workflow.
Local verification uses a separately prepared artifact based on the existing
verified backend build with the changed service compiled into it. A full local
Maven rebuild has not been run; backend CI remains the full repository check.

## Tests and fixtures

Local checks passed: 18 frontend service tests, 13 Chromium contract tests
(five demand cases plus eight aftercare regressions), 14 focused backend tests,
the full application type-check and production build. ESLint found no errors;
existing warnings remain.

The real isolated resident/vendor browser case also passed: request creation,
vote refresh, vendor submission with a persisted offer ID, resident acceptance,
and reload of the generated deal and closed request. Direct database checks
confirmed request `FULFILLED`, two recorded interests, one offer, one generated
deal and zero purchase orders for that fixture. No API responses were mocked
in this case.

The service suite covers failed reads/writes, returned offer identity and
renamed price fields, unconfirmed responses, and existing group-buying behavior.
The Chromium contract tests cover create failure/retry, pending submissions,
persisted board reads, rejected votes, fresh totals, denied acceptance, the
offer/deal ID boundary, deep-link refresh and closed-request controls. The
existing aftercare browser tests run alongside them.

`e2e/live/group-buying-demand.spec.ts` performs the actual resident/vendor flow
without HTTP mocks. Its identities are created by
`scripts/portals/seed-group-buying-demand.sql` in
`mana_portal_verify_20261222`; the SQL refuses other databases and requires the
existing synthetic community marker. It creates MEMBER and VENDOR accounts
with group-buying view access and disabled notifications. Passwords are passed
through process environment variables. The business request, vote, offer and
accepted deal are then created through the real API; no payment is attempted.

Use the normal `test:e2e:group-buying` command for the simulated browser suite.
For the live case, start the UI against the corrected isolated backend, set
`E2E_LIVE_URL`, `E2E_DEMAND_IDENTIFIER`, `E2E_DEMAND_VENDOR` and
`E2E_DEMAND_PASSWORD`, then run:

```powershell
npx playwright test -c playwright.live.config.ts e2e/live/group-buying-demand.spec.ts
```

## Remaining contract work

The backend currently returns `hasUpvoted=false` without storing per-user vote
history. These changes do not establish one vote per user or prevent duplicate
votes after a new request/page load. That needs a backend uniqueness contract.
The backend also includes static reliability metrics; this UI omits them until
there is a verified data contract for those values.
The wider selected-community acceptance policy, offer lifecycle and standalone
portal extraction still require their respective route and API reviews.
