# Mana Multi-Portal Architecture

> Status: **Foundation and first workflow slices merged into develop.**
> This document records what is implemented
> and what still needs product, security, backend or deployment decisions.

## Goals

- One shared backend platform and one user identity.
- Independent UI repositories, deployments and release cycles per portal.
- Shared design system, typed API client, auth/permission SDK and configuration.
- Tenant isolation and audited privileged access across all workspaces.

## Target repository layout

### Core platform (shared backend)

| Repository | Responsibility |
| --- | --- |
| `mana-community-service` | Shared backend APIs and business logic |
| `mana-identity-service` | Authentication, identity and access management |
| `mana-notification-service` | Email, SMS, WhatsApp and push notifications |

### Portal applications (independent UI repos)

| Portal id | Repository | Host key | Main UI modules |
| --- | --- | --- | --- |
| `resident` | `mana-resident-app` | `app` | Dashboard, Community, Activities, Marketplace, Jewellery, Bookings, My Mana |
| `community-admin` | `mana-community-admin` | `community-admin` | Members, Finance, Events, Facilities, Complaints, Reports |
| `super-admin` | `mana-super-admin` | `platform` | Communities, Organisations, Users, Permissions, Subscriptions, Platform Settings |
| `vendor` | `mana-vendor-portal` | `vendor` | Store, Products, Inventory, Orders, Customers, Settlements |
| `sports` | `mana-sports-portal` | `sports` | Academy, Coaches, Players, Sessions, Attendance, Tournaments |
| `healthcare` | `mana-healthcare-portal` | `health` | Hospital, Doctors, Departments, Appointments, Diagnostics |
| `service-provider` | `mana-service-provider-portal` | `partners` | Services, Requests, Technicians, Work Orders, Invoices |
| `operations` | `mana-operations-app` | `ops` | Visitor Entry, Gate Management, Deliveries, Parcel Desk, Staff Tasks |

Portal metadata is centralised in `packages/mana-types/src/portal.ts`
(`PORTAL_IDS`, `PORTALS`, `PORTAL_LIST`) so apps, docs and tooling agree on ids,
repository names and host keys. The eight portal development DNS names and
records are not specified in the checked-in deployment docs. The
existing [Lightsail nginx guide](../../../deploy/nginx/README-dev-nginx.md)
covers only the shared `dev.manacommunityhub.com` host; separate portal hosts,
TLS and production domains remain deployment work. `api.<domain>` fronts the
shared backend. Host keys are only the first DNS label.

### Shared frontend packages

| Package | Target repository | Purpose | Status here |
| --- | --- | --- | --- |
| `@manacommunityapp/ui-kit` | `mana-ui-kit` | Design tokens + shared components | Started in `packages/mana-ui-kit` |
| `@manacommunityapp/auth-sdk` | `mana-auth-sdk` | Portal workspace access, roles, permissions | Started in `packages/mana-auth-sdk` |
| `@manacommunityapp/api-sdk` | `mana-api-sdk` | Typed HTTP client + auth contracts | Started in `packages/mana-api-sdk` |
| `@manacommunityapp/types` | `mana-types` | Shared portal metadata, roles, permissions, API types | Started in `packages/mana-types` |
| `@manacommunityapp/config` | `mana-config` | Shared TypeScript, ESLint, Vite and Tailwind config | Started in `packages/mana-config` |

The root `packages/*` directories preserve the original foundation. Ongoing
package changes are maintained in the five standalone repositories under
`new code base/frontend`; portals consume their versioned GitHub Packages
releases using the `@manacommunityapp` scope. Avoid making independent changes
to both copies. The current local versions are API SDK `0.1.4`, UI Kit `0.1.1`,
and Auth SDK, Types and Config `0.1.0`. Publication uses tag-triggered workflows.

## Architecture at a glance

```text
                     ┌──────────────────────────────┐
                     │  mana-identity-service       │
                     │  One identity · login/SSO   │
                     └──────────────┬───────────────┘
                                    │
  Resident UI   Community Admin UI   Vendor UI   Sports UI
  Healthcare UI Service Provider UI  Operations  Super Admin
        │              │              │             │
        └──────────────┴──────┬───────┴─────────────┘
                              │  @manacommunityapp/api-sdk (typed contracts)
                     ┌────────▼─────────┐
                     │  Shared Mana API │
                     │  auth · perms ·  │
                     │  business logic  │
                     └────────┬─────────┘
                              │
                  shared database / infrastructure
```

Portals never call each other's databases or private APIs. Example: when a
resident buys jewellery, the Resident App calls the shared backend; the Vendor
Portal reads the same order through the shared backend. Cross-portal state
changes flow through backend APIs/events only.

## Architectural rules

1. **One user identity.** A user can hold multiple roles and belong to multiple
   communities/organisations.
2. **Separate application access.** Each portal evaluates whether the signed-in
   account is authorised for that workspace (`@manacommunityapp/auth-sdk`).
3. **Tenant isolation.** Community A must never access Community B's data without
   explicit authorisation. Modules and data scoping are enforced server-side;
   the client SDK is a UX/defense-in-depth layer, never the authority.
4. **Shared business logic.** Orders, payments, bookings and membership rules
   live in backend services, not portal UIs.
5. **Shared design system.** Buttons, forms, tables, modals and tokens come
   from `@manacommunityapp/ui-kit`; portals may theme tokens and add specialised components.
6. **Independent deployments.** A vendor UI change does not redeploy the
   resident app.
7. **Central audit logging.** Privileged actions and super-admin break-glass
   access must be traceable in the backend.

## Implementation order

| Priority | Workstream | Status |
| --- | --- | --- |
| 1 | Stabilise `mana-community-service` (separate repo) | **In progress** — tenant-scoped reads, registration checks and platform projections continue; parcel mapping, handover staff-role and lazy-item transaction fixes are merged and need deployment verification |
| 2 | Refactor existing frontend into `mana-resident-app` | **Partial** — login/community gate, community-scoped events/facilities dashboard and read-only directories, personal facility booking history/cancellation, event registration history, resident helpdesk submission/tracking, plus marketplace browse/detail/wishlist/cart slice; other resident routes remain |
| 3 | Extract `mana-community-admin` | **Partial** — login/community gate, member directory, upcoming events, facilities directory, complaint details/comments/working-status updates, finance summary, and income/expenditure report |
| 4 | Create `mana-super-admin` | **Partial** — shared login/session, super-admin-only workspace gate, protected community/organisation/user directories, and read-only permissions matrix; mutations and other platform workflows remain |
| 5 | Extract `mana-vendor-portal` | **Partial** — shared login/session, store, products, inventory, orders, customers and settlement screens |
| 6 | Extract & publish `mana-ui-kit` (shared packages started early) | **Foundation published** — API SDK `0.1.4`, UI Kit `0.1.1`, Auth SDK `0.1.0`, Types `0.1.0`, and Config `0.1.0` are released; Auth SDK `0.1.1` is published; the portal lockfiles still need to move to it |
| 7 | Build `mana-sports-portal` | **Partial** — shared login/session, sports access gate, community tournament, trainer and session directories, platform coaching directories, karate attendance and community trainer reviews |
| 8 | Build `mana-healthcare-portal` | **Partial** — shared login/session and restricted office access; diagnostics, utilization, referrals, no-show review, provider credentials and follow-ups. Source caregiver-consent, diagnostics-order, telehealth and resident-health workflows remain under route review |
| 9 | Build `mana-service-provider-portal` | **Partial** — shared login/session, provider service offerings, assigned requests and work orders |
| 10 | Build `mana-operations-app` | **Partial** — visitor/gate workflows, parcels, arrivals, material and utility registers, housekeeping, guard roster, parking and multi-item shift handovers with searchable history are merged; staff tasks remain disabled |

The shared packages were deliberately started before any portal extraction so
new apps do not copy components, auth checks or API code.

## What exists on this branch

- `docs/architecture/multi-portal/README.md` (this file)
- `docs/architecture/multi-portal/portal-extraction-map.md` — initial inventory
  and candidate mapping of routes, workspaces, components, API services, auth
  and role permissions.
- `docs/architecture/multi-portal/resident-marketplace-cart-map.md` — traced
  cart, wishlist, checkout, storage, and payment dependencies for the first
  resident feature extraction slice.
- `docs/architecture/multi-portal/community-admin-members-map.md` — source API,
  access rules and open tenant-verification item for the first admin feature.
- `docs/architecture/multi-portal/community-admin-events-map.md` — upcoming
  events extraction, active-community API behavior, and authorization limits.
- `docs/architecture/multi-portal/community-admin-facilities-map.md` — facility
  directory extraction and backend permission/tenant checks.
- `docs/architecture/multi-portal/community-admin-complaints-map.md` — ticket
  list extraction, pagination, permission, and tenant checks.
- `docs/architecture/multi-portal/community-admin-finance-map.md` — finance
  summary extraction and backend authorization/tenant checks.
- `docs/architecture/multi-portal/community-admin-reports-map.md` — income and
  expenditure report extraction and authorization/tenant checks.
- `docs/architecture/multi-portal/super-admin-communities-map.md` — protected
  platform community directory and response boundary.
- `docs/architecture/multi-portal/super-admin-organizations-map.md` — protected
  scalar organisation directory and endpoint boundary.
- `docs/architecture/multi-portal/super-admin-users-map.md` — paginated
  super-admin user projection and privacy boundary.
- `docs/architecture/multi-portal/super-admin-permissions-map.md` — read-only
  role-menu matrix and protected-write boundary.
- `docs/architecture/multi-portal/super-admin-subscriptions-map.md` — protected
  community SaaS subscription list and create/update workflow.
- `docs/architecture/multi-portal/super-admin-navigation-map.md` — local route
  map, browser history behavior, and deployment fallback requirement.
- `docs/architecture/multi-portal/super-admin-audit-logs-map.md` — protected
  platform-wide audit search, its data boundary, filters, and remaining privacy
  checks.
- `docs/architecture/multi-portal/vendor-orders-map.md` — seller-scoped order
  queue and account-owned product directory, status policy, handover
  verification, and role mapping follow-up.
- The Super Admin overview reads the protected business revenue summary for the
  current month and labels nullable or unavailable metrics instead of showing
  them as zero.
- `docs/architecture/multi-portal/route-inventory.csv` — generated route-level
  paths, component references and resolved source files, direct service import
  candidates, transitive local service and React context dependencies, direct
  and inherited guard attributes, and heuristic portal suggestions. The
  generator currently resolves 634/667 route records to a component source;
  the remaining 33 are route layout/redirect nodes without a standalone
  component symbol. It identifies
  direct service imports on 475 routes, traces local service dependencies on 508
  routes, and finds context dependencies on 176 routes. Treat the dependency list as
  a starting point for API review; dynamic imports, runtime calls, URL
  compatibility and portal ownership still need review before routes move.
- `scripts/generate-route-api-candidate-inventory.mjs` produces
  `service-endpoint-candidates.csv`, `route-api-coverage.csv`, and
  `route-api-candidate-summary.md`. The current static pass found 3,883 HTTP
  call-site candidates across 296 dependent service files. Route-to-service
  coverage is file-level and deliberately over-inclusive; each operation still
  needs review against backend contracts, tenant scope, and authorization.
- Regenerate the two inventories with `npm run multi-portal:route-inventory`
  followed by `npm run multi-portal:api-candidates`.
- `docs/architecture/multi-portal/route-ownership-summary.md` — generated
  candidate-route counts by portal. Unmatched routes are marked unassigned for
  explicit review instead of defaulting to the resident app.
- `pnpm-workspace.yaml` + `packages/*`:
  - `@manacommunityapp/types` — portal registry, roles, core permissions, auth/API contracts.
  - `@manacommunityapp/auth-sdk` — `evaluatePortalAccess`, `PortalAccessProvider`, permission
    helpers, a route-specific marketplace rule, and a community-admin rule that
    requires a selected community; rules for all eight portals with no-fail-open
    semantics.
  - `@manacommunityapp/api-sdk` — cookie-auth fetch client with CSRF, portal header, envelope
    unwrapping, structured errors, `createAuthApi`, typed resident marketplace and
    vendor commerce, visitor gate, and staff parcel operations.
  - `@manacommunityapp/ui-kit` — Mana design tokens CSS + Button, Card, Badge, Input/FormField,
    DataTable, Modal, PageHeader, StatCard, EmptyState, Spinner, AppShell.
  - `@manacommunityapp/config` — shared tsconfig base, ESLint flat-config factory, Vite config
    factory and Tailwind v4 entry CSS.
- Unit tests for each shared package, wired into the root Vitest run.
- `npm run type-check:packages` and `npm run test:packages`, plus a CI step.
- GitHub Packages publication workflows, repository links, and scoped npm config
  in the standalone shared-package repositories.
- Independent GitHub Actions build workflows and Nginx deployment templates in
  all eight portal repositories. They produce static artifacts and preserve SPA
  deep links, same-origin API requests and WebSocket routing.
- Standalone shared-package TypeScript configurations and a compiled JavaScript
  entry for the Vite config package. Private GitHub Packages releases succeeded:
  API SDK `0.1.4`, UI Kit `0.1.1`, and Auth SDK, Types and Config `0.1.0`. The
  dependent repositories were granted Read access.
- The standalone frontend workspace lockfile was regenerated with pnpm 10.28.2.
  A frozen install and all thirteen standalone TypeScript checks passed.
  All eight portal builds also passed with the five shared package archives
  installed in isolated pnpm checkouts. This verifies package exports without
  local workspace links. All eight registry-backed GitHub Actions builds also
  succeeded with the committed standalone pnpm lockfiles and frozen installs.
  The builds upload the static bundles, Nginx templates, and lockfiles.

## Repository status and remaining work

- Thirteen local UI/package repositories exist in the separate frontend
  workspace. All thirteen remotes under `manacommunityapp` are private.
  Standalone repositories have `develop` branches; feature work uses separate
  Foundation changes are merged into `develop` for all thirteen repositories, the main frontend and shared backend. Standalone repositories have `develop` branches; feature work uses separate
  review branches. Operations handover/tower/parcel fixes and Provider
  pagination/profile-refresh changes are merged into their `develop` branches
  through PR #9 and PR #8 respectively.
- The current monolith has not been changed to redirect users to extracted
  portals; existing routes continue to work as before.
- No backend split into `mana-identity-service` / `mana-notification-service`.
- All five shared packages have published private releases through
  the tag-triggered release workflows. The eight portals and shared-package
  dependents have their required repository Read grants.
- All eight portals have extracted local workflows. Sports includes tournament,
  coaching, trainer and session directories, trainer review, karate attendance
  and the player profile. Healthcare includes diagnostics, referrals, no-show
  review and credential verification. Remaining production workflows are not
  all extracted. The feature branch source is committed and pushed.
  Deployment targets remain pending.
- The Resident order-history failure/retry fix is in
  [PR #15](https://github.com/manacommunityapp/mana-resident-app/pull/15),
  last seen open as a draft after its portal build passed. Repeat the check and
  merge after the GitHub approval service is available.
- The isolated test tooling/report is in
  [mana-community-app PR #576](https://github.com/manacommunityapp/mana-community-app/pull/576),
  last seen open as a draft with CI still running. Recheck its final CI result
  and merge after GitHub access is available.
- Repeatable isolated portal test setup and the latest verification report are
  in [isolated-local-tests.md](./isolated-local-tests.md) and
  [local-verification.md](./local-verification.md). The test suite passed
  16/16 selected integration checks and 8/8 startup checks. These are focused
  workflow results, not full-route parity.
- The 667-row route inventory is still an unreviewed candidate map. See
  `route-review-backlog.md` for the ordered review queue; no source route is
  approved for migration by the automated inventory alone.
- The requested reference-product comparison is in
  [reference-product-coverage-audit.md](./reference-product-coverage-audit.md).

## Next steps

Recent frontend changes merged into the standalone `develop` branches: Super
Admin directory filtering/recovery and subscription prerequisite guards (PR #9),
Vendor read/retry states (PR #8), and implemented-workflow home shortcuts in
Community Admin, Sports and Healthcare (each PR #8). All five PR builds passed.
The earlier local browser review covered 68 sidebar routes. Its setup/API
blockers were addressed with a current backend, corrected tower routes and
dedicated synthetic role fixtures. The latest isolated run passed 16/16
integration checks and all eight startup checks. Selected populated browser
workflows passed; this does not approve the entire original route inventory.

See [local verification](./local-verification.md) for checked repository commits,
all-eight local build/smoke results, signed-in browser coverage, focused tests
and the remaining API dependencies. See [isolated local tests](./isolated-local-tests.md)
for the test setup and repeatable runners. Provider pagination and registration
workspace refresh are merged in
[PR #8](https://github.com/manacommunityapp/mana-service-provider-portal/pull/8).

Latest Operations implementation: `/handovers` supports multiple categorized
items, priorities, resolved status, Today/History views, search, status filters,
and explicit receipt of every unresolved item before acknowledgment. It requires
a selected community, a community staff role, Visitors module and Manage Gate.
Eight contract tests, TypeScript checking and the production build passed
locally; the PR's Portal build workflow also passed. The handover backend
staff-role and transaction fixes are merged and must be deployed before rollout.
Authenticated local API/browser tests now verify full receipt and saved History.
The history API is currently unpaginated, so filtering applies to returned
records. See the Operations repository README for its contract and limits.

1. Merge the `claude/auth-sdk-0.1.1` branch in all eight portals. Auth SDK
   `0.1.1` was published on 22 December 2026, but the portal lockfiles on
   `develop` still pin `0.1.0`, whose rule refuses the community office roles
   that the backend accepts, so they cannot open the Healthcare portal. The
   change matches the current backend office roles and
   requires a selected community and HEALTH module. Keep doctor/hospital access
   pending until backend authorization and tenant scope support it; see the
   healthcare item in `route-review-backlog.md`.
2. Configure each portal's deployment target, TLS host, and shared API routing
   using its deployment template and successful CI artifact.
3. Continue extracting `mana-resident-app` route-by-route using
   `portal-extraction-map.md`; review URL routing and deployment before
   redirecting existing users.
4. Continue the `mana-super-admin` and `mana-community-admin` workflows with
   `createManaViteConfig`, `@manacommunityapp/ui-kit` and `@manacommunityapp/auth-sdk`; the Super Admin
   portal now has protected communities, organisations, users, permissions,
  subscription and audit workflows, plus a protected business revenue overview.
5. Mark backend authorization prerequisites: workspace claim/endpoint,
   tenant-scoped roles, audit events for privileged actions.
6. Continue the Operations extraction from its merged visitor, parcel,
   parking and handover foundation. Define an authenticated, tenant-scoped
   backend contract for Staff Tasks before enabling that navigation item.

## Current extraction increment

Following the foundation merges into develop, the next portal branches add
these workflows. The linked pull requests in the following table merged into
develop after successful CI checks. Production deployment and legacy URL
redirects remain pending.

| Portal | Workflow | Pull request |
| --- | --- | --- |
| Operations | Group arrivals, tower arrivals, amenity gate, utility vehicles, material gate passes and read-only community housekeeping tasks | [mana-operations-app#2](https://github.com/manacommunityapp/mana-operations-app/pull/2) |
| Healthcare | Restricted office follow-up queue, due-date filters and completion; operational references and dates only in UI state | [mana-healthcare-portal#2](https://github.com/manacommunityapp/mana-healthcare-portal/pull/2) |
| Resident | Facility slot availability and selection from the existing booking form; booking and cancellation refresh availability | [mana-resident-app#2](https://github.com/manacommunityapp/mana-resident-app/pull/2) |
| Community Admin | Community-scoped paginated booking review and pending approval/rejection with explicit permissions | [mana-community-admin#2](https://github.com/manacommunityapp/mana-community-admin/pull/2) |
| Sports | Community karate grading exam list and scheduling plus a permission gate for attendance | [mana-sports-portal#2](https://github.com/manacommunityapp/mana-sports-portal/pull/2) |
| Shared backend | Karate tenant checks on direct program, batch and exam access and enrollment-scoped result recording | [mana-community-service#479](https://github.com/manacommunityapp/mana-community-service/pull/479) |
| Service Provider | Explicit provider workspace selection and selected-community registration, catalog, request and work-order views | [mana-service-provider-portal#2](https://github.com/manacommunityapp/mana-service-provider-portal/pull/2) |
| Shared backend | Explicitly scoped provider profile, offerings, requests and work-order lists reject a missing community profile | [mana-community-service#480](https://github.com/manacommunityapp/mana-community-service/pull/480) |
| Vendor | Seller order permission gate, backend payment-state transition alignment and cancellation confirmation | [mana-vendor-portal#2](https://github.com/manacommunityapp/mana-vendor-portal/pull/2) |
| Super Admin | Read-only platform module catalog and selected community stored module configuration | [mana-super-admin#2](https://github.com/manacommunityapp/mana-super-admin/pull/2) |

The sports exam and attendance rollout depends on merging and deploying the
karate tenant-isolation correction (merged into develop). Karate result recording still needs a
minimal response projection and separate UI workflow.

Service-provider profile selection is explicit in the portal. The backend correction above closes the fallback to another owned profile for explicitly scoped requests; it has merged and must be deployed with the portal.

Household staff self-service remains a separate prerequisite. The current
staff task API uses domestic-staff record IDs and resident assignment, with no
verified mapping from the signed-in user to a domestic staff record. Do not
enable a general staff task update route before that authorization is resolved.
Housekeeping tasks use the separate community-scoped asset audit dashboard.

Seller offers and disputes need community and transition checks before extraction.

Healthcare follow-up scheduling, clinical-note changes and provider-side
appointment workflows still need their respective contracts.

## Audited module settings and hosted payments

| Repository | Implementation | Pull request |
| --- | --- | --- |
| Shared backend | Community-scoped module reads and required transactional before/after audit records for configuration mutations | [mana-community-service#481](https://github.com/manacommunityapp/mana-community-service/pull/481) |
| Super Admin | Selected-community module toggles, explicit confirmation and refreshed configuration | [mana-super-admin#3](https://github.com/manacommunityapp/mana-super-admin/pull/3) |
| API SDK | Typed unified payment API; private package release 0.1.2 | [mana-api-sdk#2](https://github.com/manacommunityapp/mana-api-sdk/pull/2) |
| Resident | Server-priced paid facility booking, hosted checkout and payment recovery | [mana-resident-app#3](https://github.com/manacommunityapp/mana-resident-app/pull/3) |
| Resident | Hosted payment recovery for existing confirmed event reservations with initiated fees | [mana-resident-app#4](https://github.com/manacommunityapp/mana-resident-app/pull/4) |
| Shared backend | Direct paid event register endpoint rejects mismatched event and registration payment references | [mana-community-service#482](https://github.com/manacommunityapp/mana-community-service/pull/482) |

All six changes in this table have merged into develop, and the SDK release
succeeded. Deploy the backend correction before enabling the event recovery
workflow. Existing paid event reservations use their registration ID. New paid
event registration still needs a reservation lifecycle, capacity enforcement,
expiry and late-payment/refund handling; specialised activity and proof-based
payment workflows have separate rules.

## Resident and Operations route access

| Repository | Implementation | Pull request |
| --- | --- | --- |
| Resident | Module and permission gates for events, registrations, bookings, facilities and helpdesk; overview calls respect feature access | [mana-resident-app#5](https://github.com/manacommunityapp/mana-resident-app/pull/5) |
| Operations | Community guard duty roster and authorized shift scheduling | [mana-operations-app#3](https://github.com/manacommunityapp/mana-operations-app/pull/3) |
| Shared backend | Parking session tenant and staff permission enforcement, required central audit, foreign-slot rejection and check-in retry safety | [mana-community-service#483](https://github.com/manacommunityapp/mana-community-service/pull/483) |
| Operations | Active parking sessions with confirmed entry and departure; route-level community module and permission checks for existing gate workflows | [mana-operations-app#4](https://github.com/manacommunityapp/mana-operations-app/pull/4) |

The resident, roster, parking backend and UI changes have merged into develop.
The new parking workflow still requires the backend deployment before it is
enabled in a live workspace.
The [route review backlog](./route-review-backlog.md) records the extracted
resident and operations route boundaries and the remaining compatibility checks.

## Development portal delivery

Each of the eight portal repositories has a tested standalone container image.
The shared UI kit 0.1.1 is published privately and its date, notification and
profile components are consumed by all eight portals. Each portal now
publishes `develop` and commit-tagged images privately to GHCR. The main
repository Lightsail deployment path runs from a versioned release manifest
on develop and keeps normal feature changes from triggering a rollout.
The initial rollout was stopped by GHCR access denial before any host change;
the deployment guide records the pending package grants, DNS and TLS steps.

The [development deployment guide](../../../deploy/portals/README.md) defines
the eight `*.dev.manacommunityhub.com` URLs, loopback container ports, shared
development API upstream and deployment preconditions. The current host only
has a certificate for `dev.manacommunityhub.com`; separate portal TLS
certificates and DNS records are still required before first rollout.

Production activation requires portal deployment targets, TLS domains, gateway
account settings and allowed checkout domains, sandbox smoke verification,
workspace access and tenant isolation checks against the deployed backend, and
completion of the route-by-route migration review. The existing application
routes remain available through the monolith.

## Group-buying order aftercare

The source app's order history, reviews and disputes now use the shared backend
on `codex/group-buying-order-aftercare`. The increment includes server-confirmed
submissions, existing review display, saved dispute tracking and local browser
coverage. The [aftercare implementation record](./group-buying-order-aftercare.md)
documents contracts and test limits. A dedicated test account and synthetic
completed order now verify real review/dispute saves and reloads against the
isolated local backend, including rejection of a duplicate review.
The festival-only PR #582 and the subsequent aftercare
[PR #585](https://github.com/manacommunityapp/mana-community-app/pull/585) have
merged into develop.

## Group-buying demand workflow

The next increment on `codex/group-buying-demand-board` connects request
creation, interest recording and offer acceptance to the backend and supports
direct request/deal links. The [demand workflow record](./group-buying-demand-board.md)
documents the API fields, local fixtures and remaining vote-history contract.
Real testing exposed backend session and offer-identity defects. The read fix
merged through [service PR #497](https://github.com/manacommunityapp/mana-community-service/pull/497);
the identity fix is in [service PR #498](https://github.com/manacommunityapp/mana-community-service/pull/498).
Both must accompany the frontend rollout. The full resident/vendor workflow
now passes against the corrected isolated backend.
