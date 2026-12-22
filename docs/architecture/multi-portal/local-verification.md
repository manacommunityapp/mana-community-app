# Local multi-portal verification

This records the latest checks against the eight standalone repositories under
`new code base/frontend`. It describes verified behavior, not full migration
parity. The existing application's route inventory remains the extraction queue.

## Repository and build checks

| Portal | Checked commit | Local URL | TypeScript / production build | HTTP smoke checks | Signed-in browser |
| --- | --- | --- | --- | --- | --- |
| Resident | `c74ec98` | http://127.0.0.1:5173 | Passed | Passed | Session and home rendered |
| Community Admin | `89ae50b` | http://127.0.0.1:5174 | Passed | Passed | Session and home rendered |
| Vendor | `06139ad` | http://127.0.0.1:5175 | Passed | Passed | Session and home rendered |
| Sports | `c48a6f8` | http://127.0.0.1:5176 | Passed | Passed | Session and home rendered |
| Healthcare | `3df24f8` | http://127.0.0.1:5177 | Passed | Passed | Session and home rendered |
| Service Provider | `ede06bb` | http://127.0.0.1:5178 | Passed | Passed | Services registration form and registration-required request gate rendered |
| Operations | `d3bc2af` | http://127.0.0.1:5179 | Passed | Passed | Session/home, two-item handover form and history navigation checked |
| Super Admin | `a356a75` | http://127.0.0.1:5180 | Passed | Passed | Session/home and completed platform overview metrics rendered |

HTTP smoke checks verify the React shell, SPA deep-link fallback, Vite entry
transformation, and anonymous `/api/users/me` returning 401 through each proxy.
The browser run used the provided seeded local Super Admin identity. This proves
session restoration across the portals, but does not prove correct access for
every role or completion of every business workflow. Some homes still contain
foundation/extraction copy that should be replaced as their workflows mature.

## Focused changes and tests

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
