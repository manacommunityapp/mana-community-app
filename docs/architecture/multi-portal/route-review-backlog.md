# Route Review Backlog

This is the work queue for validating the generated
[`route-inventory.csv`](./route-inventory.csv). The inventory is evidence for
review, not an approval to migrate. A route is complete only when its owner,
access rules, tenant boundary, API behavior, and URL behavior have been checked
against the source implementation and backend contract.

## Snapshot

- 667 route records are inventoried.
- 634 route records resolve to a component source file. The other 33 are
  redirects, `Outlet`/guard layouts, or path-only parent routes without a
  standalone component symbol.
- 508 routes have transitive service dependencies and 176 have context
  dependencies. These counts overlap.
- 370 have heuristic ownership `unassigned (review ownership)`.
- 16 have no effective route guard detected by the inventory. This does not
  establish that they are public; inspect router-level and backend controls.
- No static `TenantGuard` was detected in the effective guard column. Tenant
  scope may be enforced through workspace context or backend authorization and
  must be verified at the API boundary.
- The CSV review columns remain `pending` / `required`; no rows have been
  approved for extraction.

## Review order

### 1. Review public routes and component resolution

**Frontend route-definition review completed for the 16 records without a
detected effective route guard.** Their definitions break down as follows:

| Route group | Count | Source-level finding | Still to verify |
| --- | ---: | --- | --- |
| `/onboarding`, `/auth/resident-onboarding`, `/resident-auth` | 3 | Compatibility redirects to `/signup`; no auth gate | Query-string preservation and external links using legacy paths |
| `/login`, `/signup`, `/forgot-password` | 3 | Intentionally public identity flows | Identity-service rate limits, OTP/reset-token rules, and canonical auth ownership |
| `/privacy`, `/terms` | 2 | Public legal pages | Content ownership and legal URL continuity across domains |
| `/public/manakit`, `/public/mkit`, `/public/tools` | 3 | `MKitDashboardRoute` is public when `useAuth().user` is absent; signed-in users are wrapped in `PermissionGuard requiredModule="MANAKIT_TOOLS"` | Permission hydration behavior and backend authorization for every tool API |
| `/event-register/:eventId?` | 1 | Public registration flow; event/program, user, analytics, and payment service dependencies | Guest PII handling, payment authorization, spam controls, and community/event scoping |
| `/education/apply/:code`, `/education/school/:code`, `/education/verify/:token` | 3 | Public code/token pages; institution enquiry/microsite and document-verification API calls | Code/token entropy, expiry/revocation, response minimization, enquiry abuse controls |
| `/sports/register/external/:token` | 1 | Public external-form metadata and submission endpoints keyed by token | Token lifecycle, submission rate limits, PII retention, moderation/import rules |

This closes only the static frontend classification. Keep these rows in the
generated CSV as pending until backend checks, URL checks, and (where relevant)
data-protection decisions are recorded. The generator now resolves local
function wrappers to their defining router file; dependency lists for local
wrappers stay empty to avoid attributing every route-module dependency to that
wrapper. Dynamic imports still need manual tracing. The remaining 33 records
are route nodes rather than unresolved component references. `MKitDashboardRoute`
also shows why “no detected guard” must not be treated as “public”.

### 2. Verify privileged and tenant-sensitive routes

Review routes with `adminOnly`, `superAdminOnly`, role checks, tenant/community
selectors, financial or membership mutations, moderation, and audit functions.
The first static pass traced these 12 records through `PermissionGuard` and the
route declarations. No explicit `TenantGuard` appears in their effective guard
chains.

| Route group | Routes | Client gate observed | Open verification |
| --- | --- | --- | --- |
| Platform-level | `/admin/audit-logs`, `/admin/business`, `/events/member-flow`, `/platform/revenue` | `superAdminOnly` | Verify server roles, cross-community scope, and audit-log/revenue data access. `/admin/business` and `/platform/revenue` use the same revenue dashboard component family. |
| Community/feature admin | `/academy/admin`, `/cpos/properties/new`, `/deals/admin`, `/events/access`, `/events/dashboard-preview`, `/healthcare`, `/healthcare-ops` | `adminOnly`; several also require a module or event permissions | Verify the intended role set per product, community/organisation scoping, and server-side checks for every mutation/read. Healthcare's admin-only landing route needs a product decision for doctor/patient access. |
| Sports administration | `/sports/analytics` | `sportsAdminOnly` + `SPORTS` module | Verify sports-admin community scope and backend report/export/payment endpoints. |

`PermissionGuard` defines `adminOnly` as `ADMIN`, `COMMUNITY_ADMIN`, and
`SUPER_ADMIN`; `sportsAdminOnly` also accepts `SPORTS_ADMIN`. `superAdminOnly`
is a strict platform-role check. The client component additionally checks
module and permission keys where declared, but this is not evidence that the
server enforces the same rules.

Two routes need an explicit least-privilege review: `/events/dashboard-preview`
combines `adminOnly` with `anyPermissions` containing `VIEW_EVENTS` or
`REGISTER_EVENT`, and `/events/access` uses `adminOnly` with event dashboard
permissions. Confirm that these combinations match the intended event-admin
roles and do not grant broader access than the page requires.

This is only a frontend guard trace. Confirm tenant selection in the client
request context and enforce community/organisation ownership at every backend
endpoint. Treat this set as a first-pass privileged filter, not a complete list
of sensitive routes; write operations and data-sensitive screens can be
permission-protected without these role flags.

### 3. Review the 370 unassigned routes by source module

Use component source, route module, navigation registry workspace tags, guard
attributes, and service dependencies together. Resolve mixed areas before
choosing a portal, especially sports resident/admin workflows, vendor service
booking, academy, marketplace administration, and public registration flows.
Keep `shared-shell` candidates separate from product workflows.

### 4. Trace APIs for service-dependent routes

The first static endpoint pass is available in `service-endpoint-candidates.csv`
and `route-api-coverage.csv`, generated by
`scripts/generate-route-api-candidate-inventory.mjs`. It found 3,883 HTTP call
sites in 296 service files and links route records to candidate files. This is
file-level and intentionally over-inclusive: it does not prove that every call
in a service module is used on that route. It also misses or may not resolve
dynamic imports, runtime-selected branches, wrapper-generated URLs, and
nonstandard clients.

For each resolved feature, now inspect the candidate service functions and
backend contract to record the actual HTTP method, endpoint, request/response
shape, tenant selector, mutation side effects, and error behavior. Follow hooks,
contexts, lazy imports, and runtime-selected service branches; the generated
dependency list cannot prove runtime call coverage. Keep `api_review` pending
until this manual check is done.

### 5. Confirm URL compatibility and extraction readiness

Record canonical path, query parameters, route parameters, redirects, external
links, and required old-to-new host/path rewrites. Mark a route ready only when
the target portal has its access check and required API integration and the
backend enforces the same tenant and permission boundary.

## Review record format

For each reviewed source route, record:

| Field | Required evidence |
| --- | --- |
| Portal owner | Product workflow owner; note shared shell if applicable |
| Component | Resolved source file and route entry |
| Access | Authentication, role, permission, module, and loading/failure behavior |
| Tenant scope | How the active community/organisation is selected and enforced server-side |
| API behavior | Service methods, endpoint/method, mutations, and side effects |
| URL behavior | Parameters, query state, redirects, bookmarks, and external links |
| Decision | `reviewed`, `needs backend change`, `needs product decision`, or `ready to extract` |

Do not change generated `human_review` statuses by hand. Capture decisions in a
review log and update the generator or a checked-in decisions overlay only
after a reviewer has inspected the source and API behavior.

## Current reviewed slice

### Marketplace source trace (partial)

| Source route/workflow | Source evidence | Finding |
| --- | --- | --- |
| `/marketplace` | `MarketplaceLayout` + `Marketplace`; `listingService.getListings`, category, flash-sale, group-order, dispute, moderation/admin, privacy, and automation services | Inherits `RequireAuth` and `VIEW_MARKETPLACE` + `MARKETPLACE`. `q` is a search parameter; many other workflows are selected by `tab`. |
| `/marketplace/:id` | `ProductDetail`; `listingService.getById`, wishlist, reviews, offers, moderation report, automation, chat, cart | Same inherited marketplace gate. Includes mutations and interactive flows beyond simply reading a listing. |
| `/marketplace/wishlist` | `WishlistPage`; wishlist get/add/remove and cart context | Same inherited marketplace gate. Add-to-cart navigation is part of the behavior. |
| `/marketplace/orders` | `OrdersPage`; purchase/sales order queries, status/OTP and payment services | Same inherited marketplace gate. Buyer purchase history is extracted; sales, status/OTP actions, and payment retry remain out of scope for the resident slice. |
| `/marketplace/sell`, `/marketplace/create`, `/marketplace/my-listings` | `CreateListingPage`, `MyListings`; listing create/update/status/delete and offers | Adds `CREATE_LISTING`; seller-side access and ownership checks must be verified separately. |

The new resident portal implements listing browse/detail, wishlist, cart, and
read-only buyer order history with typed listing/category/wishlist/order calls,
behind the resident marketplace permission/module rule. This is an extraction implementation, not
a completed review of every source marketplace route. The source listing query
supports category, search, price range, seller, sort, and pagination; the
extracted resident browse page carries search, category, price range, sort, and
pagination. Seller filtering and broader tab workflows remain unextracted. The
source also uses `?tab=` for vendors, deals, food, rentals, group orders,
disputes, flash sales, and moderation/admin. The extracted index preserves
`?tab=cart` and `?tab=orders`; other old tab URLs are not yet compatible with cutover.

Tenant findings remain **partially unverified**: backend purchase and sales
list endpoints now require the selected community and query by both user and
community. Source listing responses include `communityId`, but the listing
service call does not itself pass a community ID in its query. Confirm how the
active community reaches the backend and verify server-side tenant filtering
for listing reads and wishlist mutations.

Seller listing ownership was tightened during extraction: both web and mobile
`my-listings`, update, and status handlers now pass the authenticated user's
selected community to `MarketListingService`; the repository filters the list
by seller and community, and mutations reject records outside either scope.
Seller deletion is a soft delete and now checks `Delete Listing`, seller
identity, and selected community. Continue reviewing browse/detail and wishlist
tenant behavior independently.

### Resident event registration (backend tenant gate present; extraction review open)

`POST /api/events/{id}/register` is the source registration endpoint. The
controller allows signed-in resident/member roles and the service checks event
publication/end/deadline, duplicate registration, capacity, and successful
payment for paid events. Backend commit `420e7597` adds a fail-closed check in
`EventService.register(eventId, user, request)`: both the user's selected
community and the event community must exist and match before registration
continues. Regression tests for a cross-community user and a user with no
community pass in the focused `EventServiceTest` suite (29 tests passed).

This closes the identified direct cross-community gap in the current backend
source, but the route remains unapproved for extraction. Confirm the intended
behavior for platform admins and event staff, then verify the live API
boundary. Paid registration also depends on the existing
payment-order flow, so payment initiation, confirmation, and retry need a
separate review. The Resident portal feature branch offers free-event
registration and shows existing registrations; paid sign-up remains out of
scope. Keep the route pending until the role decision, live API check, and
payment behavior are recorded.

### Healthcare office access (client/backend role aligned; package rollout pending)

The currently extracted office endpoints for diagnostics, referrals, no-show
review, provider credentials, follow-ups, and doctor utilization use backend
`HealthRecordAccess.OFFICE`, which accepts `SUPER_ADMIN`, `ADMIN`,
`SOCIETY_ADMIN`, or `COMMUNITY_ADMIN`. The backend derives the caller's
community for office list requests and checks record ownership on writes.
Previously, the shared client rule also admitted `DOCTOR`, `HOSPITAL_ADMIN`,
`HEALTHCARE_ADMIN`, and two healthcare permission strings, even though those
grants were not accepted by the office APIs.

The shared auth SDK change is merged to `develop` at `2a116d5`. It limits
regular access to backend office roles, requires a selected community and the
`HEALTH` module, and its full package suite passed (50 tests; typecheck passed).
The source package is `0.1.1` and its `v0.1.1` release tag has been pushed;
publication is not yet verified because the GitHub workflow API and private
registry are unavailable from this environment. All eight portal lockfiles
still pin `0.1.0`. Verify the release, then update/rebuild the portals before
rollout. Keep patient-facing workflows separate. Add doctor or hospital access
only after a backend authorization contract and community/record scope have
been implemented and verified.

#### Healthcare route parity slice (source reviewed; extraction incomplete)

| Source path | Source component and access | Current extracted coverage | Remaining decision/check |
| --- | --- | --- | --- |
| `/healthcare` | `src/app/components/healthcare/HealthcareHub.tsx`; `adminOnly` plus `HEALTH_RECORDS` consent | Office no-shows, credentials, follow-ups, referrals and diagnostics have equivalents in the standalone portal | The source also has caregiver consent; confirm its office/resident roles and consent API before extraction. The source uses in-page tabs without a URL parameter. |
| `/healthcare-ops` | `src/app/components/healthcare-ops/HealthcareHub.tsx`; `adminOnly` | No-shows, provider credentials, follow-ups, referrals and diagnostics are represented by extracted office screens | Source additionally has slot utilization and diagnostics order management; verify endpoint/response parity with the extracted utilization and diagnostics calls. It also has caregiver consent. |
| `/healthcare/video-room`, `/health/video-room`, `/healthcare/video-room/:appointmentId` | `TelehealthVideoRoom`; authenticated and `HEALTH_RECORDS` consent | Not extracted | Confirm appointment membership, participant identity, room-token authorization, consent and old URL/deep-link behavior before exposing a portal route. |
| `/health`, `/health/:tab`, `/health-dashboard` | Resident health portal/dashboard and a tab redirect; `HEALTH` module and consent on the page routes | Not extracted | Treat these as resident health workflows, separate from office operations. Resolve redirect targets, patient ownership, health-record consent and API scope before assigning them to the Resident portal. |

These source routes overlap in office features but are not interchangeable.
The standalone Healthcare portal currently covers a restricted office slice;
it does not establish parity for caregiver consent, telehealth, resident health
records, or every source diagnostics/utilization behavior.

### Operations shift handover (workflow and API boundary checked; cutover review open)

The source app has two aliases, `/guard/handover` and `/security/handover`, for
`GuardShiftHandover`; the inventory detects sign-in but no explicit route-level
permission guard. The extracted Operations page is `/handovers`. Its workspace
gate requires a selected community, the Visitors module, `Manage Gate`, and an
authorized community staff role. Its API uses `GET /guard/handovers/today`,
`GET /guard/handovers/history`, `POST /guard/handovers`, and
`POST /guard/handovers/{id}/acknowledge`.

On the backend, list and create operations derive community ownership from the
signed-in user, and acknowledgment rejects a handover from another community.
`CommunityStaff` is required on reads, creation, and acknowledgment. The service
uses transactions for writes and reads, and repository queries fetch handover
items with the parent record. This fixed an observed HTTP 500 when validating an
incomplete receipt and when returning item details after the read transaction.
Backend PR #493 is merged into `develop` (merge commit `935bce96`). The focused
backend suites passed 11 tests; isolated two-community checks passed 16/16,
including incomplete-receipt rejection, full receipt, and item reads in Today
and History. Browser checks verified the action stays disabled until every
unresolved item is selected and the acknowledged result appears in History.

The extracted workflow is locally verified, but route cutover is still pending:
map both source aliases and their query/history behavior to a portal host,
confirm any external links, and deploy the backend transaction and staff-role
changes before rollout. The generic `StaffTaskController` still has no verified
staff-scoped list/status contract; its `/my` method returns resident-assigned
tasks. Keep Operations Staff Tasks disabled until signed-in staff identity and
community scope are enforced by the backend.

### Super Admin audit API trace (backend boundary confirmed)

`GET /api/admin/audit-logs` and `/stats` are protected by a strict
`SUPER_ADMIN` role check. The search returns newest-first paginated records and
supports exact module/action/user ID filters. The repository query intentionally
has no tenant predicate, so this endpoint exposes a platform-wide audit view to
platform super administrators. Audit entries include recorded old/new values,
IP addresses, and correlation IDs. The extracted Super Admin portal now has a
read-only page at `/audit-logs`; production rollout still needs a data-retention
and field-redaction decision plus deployed cookie/host checks.
No route in this source trace is marked `ready to extract` until backend
authorization and tenant behavior are confirmed. Donations, group orders,
lost-and-found, disputes, vendor storefronts, marketplace moderation/admin,
flash sales, and full query-tab compatibility remain to be mapped.

## Reviewed resident and operations extraction slices

These source routes have a mapped standalone counterpart for the listed
workflows. The legacy routes contain additional tabs and variants. Complete
legacy URL and deployment parity remains pending for the full source route.

| Legacy route | Target portal route | Access review | Backend and remaining scope |
| --- | --- | --- | --- |
| /events and /events/schedule | resident /events | EVENTS module; event view permissions; Register Event for the free registration action | GET /events derives the active community in the portal; direct free registration validates event community. New paid registration requires a reservation lifecycle. Specialised events and schedule variants remain in the legacy app. |
| /events/registration | resident /activities | EVENTS module and event registration/view permission | Personal registration history and existing confirmed reservation payment recovery, using the registration ID and the active community. New registration, specialised activities and manual-payment proof review remain pending. |
| /bookings and /amenity-access | resident /bookings; operations /amenity-gate | BOOKINGS module and View Resource Booking for resident; operations requires Manage Gate or Manage Resources | Shared facility availability, booking history, paid checkout and resident cancellation. Amenity gate uses backend-checked booking eligibility. Legacy rescheduling and additional resource-management tabs remain pending. |
| /helpdesk | resident /helpdesk | HELPDESK module, View Tickets, Create Ticket for submission | Resident-owned ticket history and creation use the existing backend; admin/dispatch/reporting tabs need separate mapping. |
| /guards | operations /guard-roster | GUARDS module, View Guards and Manage Guards for scheduling | GET /guards/shifts/range and POST /guards/shifts scope the caller community. Profiles, SOS, diary, patrol, attendance verification and performance tabs still require extraction. |
| /parking | operations /parking-sessions | PARKING module, community staff role, View Parking for reads and Manage Parking for arrival/departure | GET /parking/sessions/active/summary, POST /parking/sessions/check-in and POST /parking/sessions/{id}/check-out. The updated backend enforces the active community and permissions, records audit entries and rejects cross-community slots. Slot assignment, resident booking, ANPR, EV and enforcement workflows are separate. |
| /gate/operations, /visitors and /parcels | operations /visitor-entry, /gate-management, /deliveries, /group-arrivals, /tower-arrivals, /parcels | VISITORS module and Manage Gate for gate operations; parcel staff role with View Visitors or View Admin | Existing community-scoped visitor, group, tower and parcel APIs. Trusted visitor and group invitation administration, legacy filters and all external deep links need parity review. |

### Resident legacy link compatibility slice

The Resident portal compatibility layer now handles these legacy links without
claiming full source-route parity:

| Legacy path | Resident behavior | Review boundary |
| --- | --- | --- |
| `/marketplace?tab=cart` | Redirect to `/marketplace/cart` | Preserves unrelated query parameters and URL hash. |
| `/marketplace?tab=orders` | Redirect to `/marketplace/orders` | Preserves unrelated query parameters and URL hash. |
| `/events/registration` and `/events/schedule` | Shows an explicit unavailable state | The standalone `/activities` screen covers personal history, but not event registration or schedule workflows. Do not redirect until those workflows are extracted. |
| `/amenity-access` | Shows an explicit unavailable state | The standalone booking screen is not equivalent to the legacy access workflow. Gate eligibility must continue to be checked by the backend. |
| `/marketplace/sell`, `/create`, `/my-listings`, `/donations`, `/group-orders`, `/lost-found` | Shows an explicit unavailable state | These are separate workflows and must not be parsed as listing identifiers. |

This slice protects known links while the wider legacy route review remains
pending. It does not establish end-to-end URL compatibility across the legacy
app, deployed portal hosts, browser history, or every query/tab variant. The
Resident repository's route test covers the redirects and explicit unavailable
boundaries; full deep-link and permission smoke checks remain part of rollout.

Build verification and backend regression checks are tracked in the linked
pull requests in [the architecture status](./README.md). Keep generated
inventory review statuses pending for full legacy routes until deployed portal
URLs, tenant isolation, permission combinations and all remaining tabs have
been smoke-tested. The first development URL and host delivery plan are in
[the development deployment guide](../../../deploy/portals/README.md).
