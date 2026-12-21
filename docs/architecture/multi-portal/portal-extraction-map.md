# Existing Frontend → Portal Extraction Map

This map is Phase 0 of the split: understand what exists before moving code.
It was produced from `mana-community-app` at the time the branch was created.

## Generated route inventory

`route-inventory.csv` is generated from the router source by:

```sh
node scripts/generate-multi-portal-route-inventory.mjs
```

The current snapshot contains **667 route records** across the main router and
its route modules. It records each route path, source file and line, referenced
component, guard components and guard attributes, plus a heuristic portal
suggestion. It distinguishes route-local guards from inherited ancestor guards,
and records effective guard attributes and the source ancestor routes. It resolves
component references to source files where possible and lists direct service
imports plus service dependencies discovered by following relative imports
through local components and hooks. The latest generation resolves **634 of
667** route records to at least one component source file, shows direct service
imports on **475** records, and finds transitive service dependencies on **508**
records. The remaining 33 records are inline redirects, `Outlet`/guard layout
nodes, or path-only parent routes with no standalone component symbol. It also
resolves local React context dependencies; the latest inventory finds context
dependencies on 176 route records, including `CartContext` for the wishlist.
Dependency tracing
does not resolve dynamic imports, package aliases beyond `@/`, or runtime API
calls, so it is a review aid rather than a complete API call graph. Portal suggestions are
starting points for human review. The `api_review`, `url_compatibility`, and
`human_review` columns remain pending/required: API behavior, legacy URL
behavior, tenant scope, and final portal ownership still need to be mapped
before routes move. The generator uses conservative path and guard rules;
routes it cannot assign confidently are marked `unassigned (review ownership)`
instead of being silently treated as resident routes. See
`route-ownership-summary.md` for current counts.

To complete a row, confirm its owning portal, trace the referenced component to
its API/service calls, capture all role/permission/module checks, and identify
any redirect or deep-link compatibility requirement. Client guards document the
current UI behavior; backend authorization remains authoritative.

## First resident extraction slice: marketplace

The local `mana-resident-app` now implements marketplace listing browse,
listing detail, wishlist, and cart. The source route family includes
`/marketplace`, `/marketplace/:id`, `/marketplace/wishlist`, `/marketplace/orders`,
`/marketplace/sell`, `/marketplace/create`, `/marketplace/my-listings`,
`/marketplace/donations`, `/marketplace/group-orders`,
`/marketplace/lost-found`, and `/marketplace/store/:sellerId`. The root and
detail components also select multiple workflows through `?tab=` values,
including vendors, deals, food, rentals, disputes, and moderation/admin.

The extracted implementation covers browse/search/category/price/sort filters,
detail, wishlist, cart, checkout, and read-only buyer purchase history. The
Resident portal also registers signed-in users for free community events and
shows their registrations; paid sign-up still needs the payment flow. It does not yet
cover seller listing management, payment retry, group
orders, donations, lost-and-found, disputes,
vendor storefronts, marketplace moderation/admin, flash sales, or all existing
query-tab behaviors. Do not redirect the whole `/marketplace` route to the new
portal until those URL paths and workflows have explicit migration decisions.

Source access inherits `RequireAuth` and the marketplace
`VIEW_MARKETPLACE` + `MARKETPLACE` module gate from `/marketplace`; the
create/sell routes add `CREATE_LISTING`. The extracted marketplace subtree
applies `RESIDENT_MARKETPLACE_ACCESS_RULE`. This client check is not a substitute
for backend permission and tenant enforcement. Source API calls pass through
`listingService` and also include automation, flash-sale, chat, payment, and
group-order services depending on the route. The new typed SDK currently covers
listing/category, wishlist, order, checkout-option, and coupon operations;
route-by-route endpoint and tenant checks remain in
[`route-review-backlog.md`](./route-review-backlog.md).

The resident home page also reads upcoming events and facilities from the
authenticated user's active community. `/events` and `/facilities` provide
read-only directories over those endpoints. `/bookings` shows the signed-in
resident's paginated facility booking history and exposes resident cancellation.
The backend checks booking ownership and calculates any cancellation fee and
refund. Creating or changing bookings and event registration remain pending
their payment and permission mapping.

`/helpdesk` now submits tickets through the authenticated resident endpoint and
shows a paginated list from `/api/helpdesk/my`. The create endpoint requires the
backend `Create Ticket` authority and uses the caller's identity and community;
the portal does not send a target resident or community ID.

`/activities` reads `/api/events/registrations/my` for the signed-in account.
New registration remains pending because the existing POST workflow may produce
a payable registration and its payment handoff is not yet mapped.

## 1. Inventory snapshot

| Area | Location | Scale (approx.) |
| --- | --- | --- |
| Router entry | `src/app/routes.tsx` | ~1,071 lines, ~330 lazy-loaded route components |
| Route modules | `src/app/routing/*.tsx` | 12 route files (admin, community, cpn, finance, food, hrm, services, shared, sports, vendor admin, vendor marketplace, vendor portal) |
| Components | `src/app/components/*` | 121 feature folders + shared `src/components` |
| API/service layer | `src/services/**` | 436 TS files; `common/apiClient.ts` (fetch wrapper), `axiosInstance.ts`, many domain services |
| Navigation registry | `src/config/navigation/menuRegistry.ts` | Sections/items with `workspaces: ["resident" \| "operations" \| "vendor"]` |
| Auth | `src/contexts/AuthContext.tsx`, `src/app/components/commons/guards/*` | Cookie session, `/users/me` sync, `RequireAuth`, `PermissionGuard`, `TenantGuard` |
| Permissions | `src/constants/permissions.ts` | Permission constants, event/sports matrices, role defaults |
| Modules | `src/constants/modules.ts` | 44 canonical community modules + aliases, runtime catalog sync |
| Design tokens | `src/styles/theme.css` | `--mana-*` tokens extracted into `@manacommunityapp/ui-kit` |

### Route module guard profile

| Route file | Base path | Guard/module patterns seen |
| --- | --- | --- |
| `adminRoutes.tsx` | `/admin` | `VIEW_ADMIN` + `ADMIN_HUB`, `superAdminOnly` on business/audit routes, `MANAGE_ROLES`/`MANAGE_COMMUNITIES` |
| `communityRoutes.tsx` | `/community` | `COMMUNITY_MGMT`, `BOOKINGS` (`MANAGE_RESOURCES`), `VIEW_ADMIN` |
| `sportsRoutes.tsx` | `/sports` | `SPORTS` module + granular sports permissions (`VIEW_SPORTS_MENU`, `VIEW_LIVE_AUCTION`, …) |
| `vendorPortalRoutes.tsx` | `/vendor-portal` | vendor role/permissions, `VENDOR_MANAGEMENT`, `COMMERCE`, `SPORTS` (sports vendor routes) |
| `vendorAdminRoutes.tsx` | `/vendor-admin` | `VENDOR_MANAGEMENT`, `COMMERCE`, admin-permission routes |
| `vendorMarketplaceRoutes.tsx` | `/vendor-marketplace` | public/browse vendor marketplace routes |
| `financeRoutes.tsx` | `/finance` | `FINANCE_MGMT` module |
| `foodRoutes.tsx` | `/food` | `FOOD_OS` module |
| `hrmRoutes.tsx` | `/hrm` | `HRM` module (child of `ADMIN_HUB`) |
| `servicesRoutes.tsx` | `/services` | `SERVICE_PLATFORM`, interiors sub-routes |
| `cpnRoutes.tsx` | `/cpn` | `JOBS` module aliases (`CPN`) |
| `shared.tsx` | shared lazy components | reused across route modules |

### Existing navigation workspaces (menuRegistry.ts)

Menu items already tag themselves with one of three workspaces:

- `resident` only: 29 items
- `resident` + `operations`: 20 items
- `operations` only: 17 items
- `resident` + `vendor`: 9 items
- `resident` + `operations` + `vendor`: 8 items
- `vendor` only: 2 items

These are a useful seed for portal boundaries but are **not** identical to the
eight target portals. For example, community admin and super admin screens are
still mixed into the resident layout, and the sports/healthcare/service-provider
portals have no dedicated workspace today.

## 2. Authentication and authorization model (current)

- **Session:** HttpOnly cookies (`credentials: include`); no JWTs in
  localStorage. The client sends `X-Platform: web`, `X-XSRF-TOKEN` (from the
  `XSRF-TOKEN` cookie) on mutations, correlation/trace headers.
- **Login flow:** `authService.login` → `/api/auth/login` (client-side RSA-OAEP
  encryption of password via `/auth/public-key`). On success, `AuthProvider`
  stores a non-authoritative user snapshot and calls `/users/me`.
- **Authoritative grants:** `/users/me` returns `role`, `roles`,
  `permissions`, `enabledModules`, `menuPermissions`, `communityId`, etc. The
  existing guards treat `permissions === undefined` / `enabledModules === undefined`
  as "not loaded yet" and deny/wait rather than fail open.
- **Guards:**
  - `RequireAuth` — signed-in only; redirects to `/login?redirect=…`.
  - `PermissionGuard` — checks `superAdminOnly`, `adminOnly`, `sportsAdminOnly`,
    `vendorOnly`, `anyRoles`, permission/anyPermissions, requiredModule/anyModules.
    `SUPER_ADMIN` bypasses most gates (break-glass; must be audited server-side).
  - `TenantGuard` — waits for resolved community context.
- **Community switch:** `POST /api/auth/switch-community`, `GET /api/auth/communities`.
- **Modules:** `CANONICAL_MODULES` in `src/constants/modules.ts`; server catalog
  synced via `communityService.getModuleCatalog()`.

### Shared SDK equivalents already scaffolded

| Current app concept | Shared package |
| --- | --- |
| Roles + role parsing | `@manacommunityapp/types` (`parseRoles`, `hasRole`, …) |
| Permission constants (core subset) | `@manacommunityapp/types` |
| Portal access rules + evaluator | `@manacommunityapp/auth-sdk` (`evaluatePortalAccess`, `PortalAccessProvider`) |
| Cookie/CSRF API client + auth endpoints | `@manacommunityapp/api-sdk` (`createApiClient`, `createAuthApi`) |
| Design tokens | `@manacommunityapp/ui-kit/tokens.css` |
| Vite/TS/ESLint/Tailwind setup | `@manacommunityapp/config` |

> Note: `@manacommunityapp/api-sdk` is intentionally a lean independent client for new
> portals. The existing app continues to use `src/services/common/apiClient.ts`
> until extraction; do not import the new SDK from the old app without a
> migration plan for refresh/retry/offline queue/endpoint permission checks.

## 3. Route → target portal mapping

### `mana-resident-app` (portal id `resident`)

Seed from:
- `/` (feed), `/feed`, `/my-dashboard`, `/chat`, `/profile`, `/my-*`
- `/marketplace/**`, jewellery routes, group-buying, deals/offers
- resident `/events/**` and `/bookings`, `/amenities`, `/notices`, `/polls`, `/helpdesk`
- resident `/sports/**` views (browse, my sports, registration, fan zone)
- `/food/**` ordering/customer views, `/services/**` customer views, `/home-services/**` customer views
- resident `/finance/**` (dues, personal finance, payments) and `/cpn/**` (jobs/network)
- health/wellness resident views (`/health`, healthguard personal views)

Access: any active authenticated user with a community context
(`requireCommunity: true`). Admin routes must be removed from this app, not
merely hidden.

### `mana-community-admin` (portal id `community-admin`)

Seed from:
- `/admin/**` community-scoped pages: create-user, bulk-upload, venues,
  roles/access-roles, email templates, expenses, privacy admin (`VIEW_ADMIN`,
  `BULK_UPLOAD`, `MANAGE_ROLES`, `ADMIN_HUB`)
- `/community/**` inventory, procurement, maintenance, asset audit, resource booking
- `/finance/**` admin/accounting views (expenses, invoices, budgets, reports)
- `/hrm/**` workforce module (`HRM`)
- `/events/**` admin dashboard, registration, people, fundraising, operations, reports, media, forms
- `/vendor-admin/**` vendor oversight and procurement
- facilities/maintenance, complaints/helpdesk management, community reports

Access: community admin roles (`ADMIN`, `COMMUNITY_ADMIN`, `SOCIETY_ADMIN`,
`ESTATE_MANAGER`, `FACILITY_MANAGER`, `FACILITY_ADMIN`, `MANAGER`) or admin
permissions, with `ADMIN_HUB`/`COMMUNITY_MGMT` module enabled.

### `mana-super-admin` (portal id `super-admin`)

Seed from:
- `superAdminOnly` routes in `adminRoutes.tsx`: `/admin/business`, `/admin/audit-logs`
- platform components: `PlatformOpsDashboard`, `PlatformOperationsConsole`,
  `BusinessRevenueDashboard`, `ArchitectureDocs`, platform settings/admin tools
- communities/organisations management offline of a single community
- adtech/campaign admin pages currently under `pages/adtech`
- user/permission administration across tenants, subscriptions

Access: `SUPER_ADMIN` role only. Break-glass access to other portals must be
logged centrally.

### `mana-vendor-portal` (portal id `vendor`)

Seed from:
- `/vendor-portal/**`: dashboard, services, bookings, availability, payments,
  products, inventory, orders, settlements, ratings, documents, verification,
  commerce profile/products/analytics, fresh vendor views, sports vendor sub-tree
- `/vendor-marketplace/**` seller storefronts and bookings
- vendor components under `src/app/components/vendor`, `commerce/vendors`, `fresh/vendor`

Access: vendor roles (`VENDOR`, `VENDOR_ADMIN`, `SPORTS_VENDOR`) or vendor
commerce permissions. Sports vendor pages may later live in `mana-sports-portal`
or remain in vendor portal with a shared module — decide before extraction.

Current local extraction: shared cookie auth/access shell, seller orders with
community-scoped backend lists and policy-limited status/handover actions,
account-owned listings in a read-only products view, and a read-only seller
profile view. Seller profile response contains masked KYC/contact fields that
the portal contract omits. Store open/closed mutation, listing edits, and
vendor-profile-to-seller-account mapping still need review.

### `mana-sports-portal` (portal id `sports`)

Seed from:
- `/sports/**` full tree (`sportsRoutes.tsx`): tournaments, teams, schedules,
  auctions, live scoring, match/race pages, leaderboards, trainers, venues,
  challenges/rankings, sports admin/analytics
- `/vendor-portal/sports/**` academy/trainer/venue management
- `src/app/components/sports*`, `sports-ops`

Access uses the sports portal rule and backend permissions. The extracted
portal provides community tournaments, approved trainers, open trainer sessions,
platform coaching directories, karate attendance, and trainer application review.
Karate attendance and batch listing check the caller's community in the backend.
Trainer status changes require sports management permission and check the
trainer's community. The player profile shows the signed-in player's statistics,
badges and recent matches. Player management, attendance recording, and broader
academy and tournament management remain pending.

### `mana-healthcare-portal` (portal id `healthcare`)

Seed from:
- `src/app/components/healthcare/**` (HealthcareHub, telehealth video room)
- `src/app/components/healthcare-ops/**`
- `src/pages/health/**` healthcare views, wellness provider views, healthguard
  provider/admin screens (patient-facing views stay in resident app)
- future: hospital, doctors, departments, appointments, diagnostics workflows

Current extraction progress: `mana-healthcare-portal` now includes a diagnostics
SLA queue (community list, mark delivered, escalate), today's doctor slot
utilization, a referral list with appointment-booked and completion actions, and
a no-show review queue with confirm and reasoned waiver actions, and a provider
credential register with verification and expiry filtering.
These are wired to `/api/healthcare/diagnostics-sla`,
`/api/healthcare/utilization/date`, and `/api/healthcare/referrals`; all require
the backend `HealthRecordAccess.OFFICE` policy and derive the community from the
signed-in principal. No-show review writes also verify the record's owning
community. Patient identifiers are displayed as account IDs only.
Credential review lists omit credential numbers and document links; verify
mutations use the backend service's caller-community check.
Hospital, doctor, department and appointment management remain unmapped provider
workflows.

Access: `DOCTOR`, `HOSPITAL_ADMIN`, `HEALTHCARE_ADMIN` or
`VIEW_HEALTHCARE_ADMIN`/`MANAGE_HEALTHCARE` with `HEALTH` module enabled.
Role/permission names are forward-looking and need backend confirmation.

### `mana-service-provider-portal` (portal id `service-provider`)

Seed from:
- home-services worker/admin pages (requirements, schedule, leaves, packages,
  payments, technician tracker)
- `servicesRoutes` provider/admin views and interiors vendor/project views
- vehicle-care vendor portal
- future: local service businesses, technicians, work orders, invoices

Access: `SERVICE_PROVIDER`, `WORKER`, `TECHNICIAN`, `VENDOR`, `VENDOR_ADMIN`
roles or service permissions, with `HOME_SERVICES`/`SERVICE_PLATFORM` module.

Foundation implementation status: the local Service Provider app now supports
provider registration in the current community, verified provider service
offerings, a provider-scoped assigned-request queue with accept/decline, and a
work-order board that follows the backend transition table. The backend
resolves owner from the authenticated provider; technician management and
invoices remain unmapped or unimplemented.

### `mana-operations-app` (portal id `operations`)

Seed from:
- `/visitors/**`, `/gate/operations`, `/visitors/trusted`, `/visitors/group-invite`
- `/parcels`, `/access/cards`, `/staff`, `/parking`, `/guards`, `/safety`,
  `/amenity-access`, `/access/turnstiles` (monitor views)
- `community-ops` components (staff attendance, digital passes, parcel manager,
  watchlist, ops control room) and guard/guardops components

Access: `STAFF_ADMIN_ROLES` + `GUARD`/security roles or visitor/safety/parking
permissions, with `VISITORS`/`GUARDS`/`SAFETY`/`PARKING` module enabled.

Foundation implementation status: the standalone Operations portal now has
`/visitor-entry`, `/gate-management`, and `/deliveries` routes. Visitor lists,
walk-in creation, and check-in/check-out use the shared `@manacommunityapp/api-sdk`
`createVisitorOperationsApi` contract and the backend's community-scoped
`Manage Gate` endpoints. Gate management also verifies signed visitor QR
tokens. `/parcels` now records deliveries, lists community pending pickups,
and confirms resident collection OTPs. The staff-facing parcel response omits
the stored pickup OTP. `/staff-tasks` remains a disabled placeholder. The
remaining visitor workflows (pre-approval, tower arrival, whitelist,
group invites and audit views), parking, guards and safety still need
their endpoint and permission mapping before extraction.
