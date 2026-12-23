# Group-buying order history, reviews and disputes

The source application now reads the authenticated account's group orders and
disputes from the shared backend. Browser-stored group orders, reviews and
disputes are no longer read or written by the group-buying service. API failures
are shown as errors rather than replaced with a cached or empty history.

## API contracts

| Workflow | Endpoint | Client behavior |
| --- | --- | --- |
| Order history and order lookup | `GET /group-buying/my-orders` | Uses server order numbers, deal IDs, unit prices and fulfillment statuses. Empty lists stay empty; failed reads can be retried. |
| Existing review | `GET /group-buying/reviews/deal/{dealId}` | Matches reviews to the verified account order number and displays an existing review after refresh. |
| Submit review | `POST /group-buying/reviews` | Sends `orderId`, `dealId`, `productRating`, `deliveryRating` and `comment`. Both ratings are required. Only delivered or picked-up orders can be reviewed. |
| Report an issue | `POST /group-buying/disputes` | Sends `orderId`, `dealId`, `reason`, `description` and `requestedResolution`. Shows the reference and status returned by the server. |
| Dispute tracking | `GET /group-buying/disputes` | Displays saved dispute status, requested resolution and vendor response in My Orders. |

New review/dispute success states require a server response with the expected
order and deal references. Rejected requests preserve form input. Submitting
disables the action until it finishes. The UI makes no escrow, refund approval
or response-time promises.

The backend remains responsible for order ownership, matching deal references,
completed-order review eligibility, duplicate reviews and dispute validation.
The current order and dispute list endpoints filter by authenticated user;
these checks do not establish isolation to the selected community. That policy
and cross-community behavior still need the wider route migration review.

## Local verification

The local checks passed: 14 service tests, 8 simulated Chromium contract tests,
one live backend browser check, the full app type-check and the production
build. ESLint reported no errors; existing warnings remain. These results apply
to this feature branch, not to an independently deployed portal release.

- The service suite checks empty server history against stale browser data,
  server-field mapping, read failures, rejected and unconfirmed submissions,
  and saved dispute state.
- The local Chromium contract suite covers history, status/error/retry states,
  both review ratings, delayed acknowledgements, duplicate-review rejection,
  existing reviews after reload, dispute rejection/retry/persistence, missing
  orders and pending-payment review denial. These tests simulate API responses.
- The separate live test signs in with an account supplied through environment
  variables. It opens the real history, verifies real list responses and checks
  missing-order review/dispute rejection. It disables credential traces and video
  through the existing live configuration.
- The provided local seeded admin account returned HTTP 200 with zero orders
  and zero disputes. The backend returned HTTP 400 for both missing-order writes.
  A real successful review or dispute save against a designated test order is
  still pending. Successful writes and refresh persistence were exercised with
  simulated backend responses, not claimed as database persistence tests.

Repeat service and simulated browser checks with:

```powershell
npm test -- --run src/services/group-buying/groupBuyingService.test.ts
npm run test:e2e:group-buying
```

For the live check, start this branch's UI with `VITE_PROXY_TARGET` pointing to
the existing local backend (verified on port 8082), set `E2E_LIVE_URL`,
`E2E_ADMIN_IDENTIFIER` and `E2E_ADMIN_PASSWORD` in the process environment, then:

```powershell
npx playwright test -c playwright.live.config.ts e2e/live/group-buying-aftercare.spec.ts
```

No live account values belong in source control. The automated CI browser
command includes only the simulated group-buying suite.

## Delivery status

The later Buy Again, monthly basket, pickup and vendor increments plus this
order-aftercare change are on `codex/group-buying-order-aftercare`. The earlier
festival-only PR #582 merged before those later commits. These later workflows
are proposed separately against develop and still require review and deployment.
