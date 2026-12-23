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

## Per-user vote contract

Migration `V747__group_buy_demand_vote_uniqueness.sql` stores one row for each
demand and user pair. The database primary key makes repeated submissions
idempotent. A demand row lock serializes vote changes with other votes and
offer acceptance. Only a newly inserted vote increments both displayed counts.
The authenticated user's vote IDs are loaded once for the selected community,
and the response sets `hasUpvoted` from that data. The request creator is
recorded as the initial voter when the demand is created.

Existing anonymous counts are retained in `legacy_upvotes_count` and returned
as `legacyUpvotes`. Their voter identities cannot be reconstructed, so the
unique-vote guarantee applies to votes recorded in the ledger. The UI labels
the retained count as historical interests.

Focused unit tests cover repeated submissions, counter changes, viewer-specific
state, creator votes, closed requests, and community isolation. Browser
contract tests cover persisted vote state and historical counts. The live
isolated PostgreSQL test additionally checks simultaneous requests, repeat
submissions, wrong-community access, and database uniqueness.

### Verified against a real server on 23 December 2026

Backend `03fe1516`, packaged with Maven and run against a separate PostgreSQL
database that still had the schema from before votes were recorded:

- `V747` applied to existing demands (totals 7, 1, 0, 3 and a closed 5): totals
  were kept, the creator became the one recorded voter, and the rest moved to
  `legacy_upvotes_count`. A total of 0 becomes 1, for the creator.
- 16 simultaneous votes from one user all succeeded and counted once.
- 16 users voting twice each at the same moment counted 16, three times out of
  three.
- Votes sent while an offer was being accepted: every accepted vote was counted,
  later ones were refused, and one deal was created, five times out of five.
- Six simultaneous acceptances of one offer created one deal; five got 409.
- Votes from another community got 403, and closed demands got 409.
- Every total equalled its historical count plus its recorded votes afterwards.

These checks used the API. The browser case above was not rerun. Backend CI and
the development deployment, which runs the migration, passed for the same commit.

The backend also includes static reliability metrics; this UI omits them until
there is a verified data contract. The wider selected-community acceptance
policy, offer lifecycle and standalone portal extraction still require their
respective route and API reviews.
