# Local multi-portal verification

This records the latest checks against the eight standalone repositories under
`new code base/frontend`. It describes verified behavior, not full migration
parity. The existing application's route inventory remains the extraction queue.

## Repository and build checks

| Portal | Checked commit | Local URL | TypeScript / production build | HTTP smoke checks | Signed-in browser |
| --- | --- | --- | --- | --- | --- |
| Resident | `c74ec98` | http://127.0.0.1:5173 | Passed | Passed | Session and home rendered |
| Community Admin | `4af781d` | http://127.0.0.1:5174 | Passed | Passed | Eight routes; finance correctly unavailable for this account |
| Vendor | `d500ee4` | http://127.0.0.1:5175 | Passed | Passed | Seven routes; seller fixture and two backend routes missing |
| Sports | `b8bc2a3` | http://127.0.0.1:5176 | Passed | Passed | Ten routes and permission-aware home shortcuts rendered |
| Healthcare | `f3433b2` | http://127.0.0.1:5177 | Passed | Passed | Five routes and office follow-up shortcut rendered |
| Service Provider | `ede06bb` | http://127.0.0.1:5178 | Passed | Passed | Services registration form and registration-required request gate rendered |
| Operations | `d3bc2af` | http://127.0.0.1:5179 | Passed | Passed | Session/home, two-item handover form and history navigation checked |
| Super Admin | `27a803f` | http://127.0.0.1:5180 | Passed | Passed | Eight routes; directory retry and disabled subscription creation verified |

HTTP smoke checks verify the React shell, SPA deep-link fallback, Vite entry
transformation, and anonymous `/api/users/me` returning 401 through each proxy.
The browser run used the provided seeded local Super Admin identity. This proves
session restoration across the portals, but does not prove correct access for
every role or completion of every business workflow. The checked source commits
for Community Admin, Vendor, Sports, Healthcare and Super Admin have since been
squash-merged into their respective `develop` branches.

## Signed-in route review

The latest browser pass followed 68 sidebar routes: Resident 12, Community Admin
8, Vendor 7, Sports 10, Healthcare 5, Service Provider 4, Operations 14 and Super
Admin 8. All rendered their route UI or intended access/setup gate. Ten routes
displayed alerts, so this is not an all-green business workflow result:

| Portal/routes | Observed local dependency |
| --- | --- |
| Vendor `/store` | Seeded account has no seller profile |
| Vendor `/customers`, `/settlements` | Backend reports no customer-summary or seller-settlement endpoint |
| Operations `/tower-arrivals` | Backend reports no awaiting-tower endpoint |
| Operations `/parcels` | Backend returns an unexpected-error response; parcel migration remains a prerequisite |
| Super Admin `/communities`, `/organisations`, `/users`, `/subscriptions`, `/settings` | Running backend rejects directory summary paths with an ID conversion error |

Resident cart also warns that configured payment options are unavailable.
Community Admin Finance correctly shows its unavailable gate. Provider Requests
and Work Orders correctly require provider registration. Most lists contain no
seeded business records, so rendering and empty-state checks do not verify
record-level actions or cross-community denial. No business mutations were
submitted in this route pass.

## Focused changes and tests

- [Super Admin PR #9](https://github.com/manacommunityapp/mana-super-admin/pull/9)
  merged into `develop`: directory search/status filters, Refresh/Retry, distinct
  failed-load states, and subscription creation/edit guards after failed
  prerequisite loading. TypeScript, production build and GitHub CI passed.
  Browser checked user Retry, permission filter/clear and disabled Add subscription.
- [Vendor PR #8](https://github.com/manacommunityapp/mana-vendor-portal/pull/8)
  merged into `develop`: Store/Customers/Settlements retry and failed-load
  recovery. Local build/CI and browser failure-state checks passed.
- Community Admin, Sports and Healthcare PR #8 each merged into `develop`:
  implemented-workflow shortcuts replace stale foundation copy; existing route
  permission checks determine Community Admin/Sports shortcut visibility and
  Healthcare office follow-up visibility. All three local builds and CI passed.

- [Operations PR #9](https://github.com/manacommunityapp/mana-operations-app/pull/9):
  multiple categorized handover items, history/search/status filters, explicit
  receipt, community staff gate and obsolete-read protection. Eight contract
  tests and the GitHub Portal build passed. Browser checks added two unsaved
  items, opened History and used Back to restore Today. No handover was submitted.
- [Provider PR #8](https://github.com/manacommunityapp/mana-service-provider-portal/pull/8):
  request/work-order pagination, registration workspace refresh and failed-load
  states. Five pagination contract tests passed. Later populated pages and
  provider mutations need a registered provider fixture; the seeded account has
  no such profile. No provider profile was created by the browser checks.

## Remaining dependencies

- Obtain dedicated local identities and data for community finance, vendor,
  sports staff, healthcare office, registered provider and guard workflows, with
  a second community for denial checks. Do not treat Super Admin checks as
  equivalent to these role-specific cases.
- Deploy/verify the backend parcel status migration and community-staff handover
  restriction before testing those changed contracts end to end. The backend
  changes were pushed separately from these frontend PRs.
- Provider Technicians and Invoices lack a verified provider-specific endpoint
  and permission contract. Operations Staff Tasks also needs its staff-scoped
  backend lifecycle. These navigation items remain disabled.
- Continue reviewing the original 667 route records for feature parity,
  effective permissions, tenant ownership, API behavior and old URL compatibility.
- Merge reviewed branches, verify CI, and complete deployment/cookie/domain
  checks before cutover. Passing local builds and sign-in do not authorize
  redirecting the existing application to the portals.
