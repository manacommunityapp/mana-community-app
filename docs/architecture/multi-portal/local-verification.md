# Local multi-portal verification

Verified on 22 December 2026 against the standalone repositories under
`new code base/frontend`. These results cover the workflows below; they do not
establish feature parity with every original application route.

## Current local environment

All eight Vite servers use the rebuilt backend on `127.0.0.1:8092` with real
authentication. PostgreSQL database `mana_portal_verify_20261222` contains only
synthetic identities and business rows in a schema-only copy of the development
database. Redis database 13 separates its caches. The original application
database and the pre-existing backend on port 8082 were not modified.

See [isolated local tests](./isolated-local-tests.md) for reproducible setup,
fixture accounts and commands. No credentials or session tokens are committed.

## Portal checks

All eight portal TypeScript checks and production builds passed. Operations and
Provider builds were repeated after the fixes identified by populated tests.
The startup runner passed **8/8**: shell, SPA deep-link fallback, transformed
entry and anonymous `/api/users/me` returning 401 through each proxy.

| Portal | Local URL | Current `develop` commit | Dedicated-role browser evidence |
| --- | --- | --- | --- |
| Resident | http://127.0.0.1:5173 | `c74ec98` | Resident marketplace rendered without alerts |
| Community Admin | http://127.0.0.1:5174 | `5e6d587` | Authorized Finance dashboard rendered outstanding-balance aging |
| Vendor | http://127.0.0.1:5175 | `7c7726f` | Customer read returned a successful empty state |
| Sports | http://127.0.0.1:5176 | `e36ccdd` | Sports staff tournaments rendered without alerts |
| Healthcare | http://127.0.0.1:5177 | `a3d23f6` | Office diagnostics rendered without alerts |
| Service Provider | http://127.0.0.1:5178 | `cb27af1` | 55 work orders; page two rendered five cards and exactly one pager |
| Operations | http://127.0.0.1:5179 | `63d14ee` | Tower arrivals, parcel-code rejection/collection, complete handover receipt and History |
| Super Admin | http://127.0.0.1:5180 | `6dc6701` | Platform users directory rendered synthetic accounts without alerts |

The previously reported ten setup/API alerts came from an obsolete running
backend, missing seller/module fixtures and the incorrect Tower Arrivals route.
The affected endpoint reads now pass against the rebuilt backend and dedicated
fixtures. This is a focused recheck; the earlier 68-sidebar-route pass is not a
claim that every route has complete business-data coverage.

## Integration and regression evidence

`check-isolated-workflows.mjs --mutate` passed **16/16** checks:

- Platform community, organisation and paged user summaries.
- Resident event/marketplace reads; denial of platform users, staff handovers
  and healthcare office credentials.
- Community Admin member and finance reads.
- Vendor seller profile, customers and settlements.
- Sports tournaments/trainers and healthcare office diagnostics/credentials.
- Provider request and work-order second pages, plus assigned-request acceptance.
- Guard tower arrivals and migrated parcel reads without pickup-code exposure.
- A second-community resident sees exactly their synthetic parcel and cannot
  collect a parcel belonging to the first community.
- Two-item handover creation; incomplete receipt returns 400; complete receipt
  succeeds and retains both items in Today and History.

The parcel browser test rejected an incorrect pickup code before accepting the
correct code. The handover browser test confirmed acknowledgement was disabled
with zero or one of two unresolved items selected, enabled with both selected,
and persisted the acknowledged state in History.

Operations has eight passing handover contract tests; Provider has five passing
pagination contract tests. Backend `GuardShiftAndHandoverTest`,
`PlatformDirectoryContractTest` and `OfficeParcelDeskTest` passed: eleven tests.
The local shared-package suite passed 36 tests across six files, and all five
package TypeScript checks passed.

## Changes delivered

- [Operations PR #9](https://github.com/manacommunityapp/mana-operations-app/pull/9),
  merged into `develop`: multi-item handovers, receipt/history, stale-read
  protection, correct tower routes and parcel failed-load/write guards.
- [Provider PR #8](https://github.com/manacommunityapp/mana-service-provider-portal/pull/8),
  merged into `develop`: pagination, profile refresh after registration,
  load recovery, serialized mutations and one pager per populated list.
- [Backend PR #493](https://github.com/manacommunityapp/mana-community-service/pull/493):
  transaction boundaries and eager item fetching fix the reproduced handover
  receipt HTTP 500. The local backend uses checked commit `9be47828`.
- Earlier Super Admin PR #9, Vendor PR #8 and Community Admin/Sports/Healthcare
  PR #8 are merged into their respective `develop` branches; all five CI builds
  passed. Operations and Provider Portal build CI also passed.

## Remaining work

- Review and extract the remaining original 667 route records. The generated
  inventory remains a candidate map; record permissions, tenant ownership,
  indirect API dependencies and legacy URL behavior before approving parity.
- Provider Technicians/Invoices still lack verified provider-specific API and
  permission contracts. Operations Staff Tasks has a resident-assigned `/my`
  endpoint, but no verified signed-in staff assignment/read/transition contract;
  it remains disabled. Do not wire it using a caller-supplied staff/community ID.
- Extend populated workflow coverage beyond these selected paths: financial
  provider transactions, clinical workflows, notification delivery and broader
  record-level writes were not tested by this dataset.
- Finish the shared healthcare gate rollout. The standalone SDK fix is merged
  into `develop`, and package `0.1.1` was published on 22 December 2026. All
  eight portal lockfiles on `develop` still resolve `0.1.0`. On 23 December the
  `claude/auth-sdk-0.1.1` branches passed a frozen install and build in every
  portal, using packages checked against the published checksums (Config was
  compiled locally). With a community admin account, the Healthcare build using
  `0.1.0` was refused and the one using `0.1.1` opened, and its four pages
  rendered saved records. A resident account was still refused.
  Doctor-only and hospital-admin access remain intentionally unverified and
  unsupported. See
  [route-review-backlog.md](./route-review-backlog.md).
- Complete hosting/TLS, cross-domain cookies, registry access and deployment
  checks before cutover. Local tests do not establish readiness to redirect
  existing users to the new portals.
