# Isolated local portal workflow checks

The workflow test setup uses PostgreSQL database
`mana_portal_verify_20261222` on loopback port 5432 and a current backend on
loopback port 8092. The eight existing portal proxies point to that backend.
The original `postgres` application database is not modified. Only schema
definitions were copied; test identities and business records are synthetic.

## Setup

1. Create the named test database and restore a schema-only export of the local
   development database, including its required schemas/extensions. Do not copy
   existing application rows.
2. Apply the backend's V730 through V735 migrations in the test database with
   `search_path=manacommunity,public`. These include the canonical parcel merge.
   Hibernate schema validation must pass before the test API is considered ready.
3. Set `MANA_LOCAL_FIXTURE_PASSWORD` in the current shell, then run
   `scripts/portals/seed-isolated-tests.sql` using PostgreSQL 17 `psql` with
   `ON_ERROR_STOP=1`. The script refuses every other database name and uses a
   transaction. It creates no users in the original database. Do not commit
   shell credentials or generated password hashes.
4. Build the current `mana-community-service` JAR. Set `DB_PASSWORD` in the
   shell and run `scripts/portals/start-isolated-backend.ps1 -BackendRoot <path>`.
   The launcher uses real authentication, fresh runtime secrets, a separate
   Redis database (13), loopback binding, and disabled external email/SMS/SQS.
   It records logs under the backend's `target/local-run/isolated` directory.
   Migrations are applied explicitly in step 2; the launcher validates the schema
   and does not run Flyway against the original database.
5. Wait for successful backend startup, then run the existing eight-portal
   launcher against `http://127.0.0.1:8092` if it is not already running.

## Synthetic identities and records

| Portal | Test identifier |
| --- | --- |
| Platform Admin | `admin@manacommunity.com` in the isolated database |
| Resident | `resident@portal.test` |
| Community Admin | `community-admin@portal.test` |
| Vendor | `vendor@portal.test` |
| Sports | `sports@portal.test` |
| Healthcare office | `healthcare@portal.test` |
| Service Provider | `provider@portal.test` |
| Operations | `guard@portal.test` |
| Second-community resident | `other-resident@portal.test` |

Passwords come from `MANA_LOCAL_FIXTURE_PASSWORD` when seeding. The dataset has
two communities, selected module/permission grants for each role, a verified
seller/provider, 55 provider requests/work orders, and parcels in both communities.
The roles authorize only synthetic data within this database.

## Run

With Node 24 and `MANA_LOCAL_FIXTURE_PASSWORD` set, use:

```powershell
node scripts/portals/check-isolated-workflows.mjs --root '<frontend workspace>'
```

With all eight portal servers running on ports 5173–5180, also run:

```powershell
node scripts/portals/check-local-startup.mjs
```

This checks each app shell, SPA deep links, transformed Vite entry, and the
anonymous API boundary through each portal proxy. Wait for the backend startup
message before running either command; a 502 response means the proxy cannot
reach a ready backend.

Add `--mutate` to test synthetic request acceptance, forced handover receipt and
cross-community parcel denial. The runner uses the existing SDK HTTP client and
password-encryption function, keeps cookies in memory, and prints check results
without credentials or session tokens. It requires the synthetic identity and
community markers before any mutation. It cannot target a remote API.

The latest run passed 16/16 integration checks with `--mutate` and 8/8 startup
checks. Mutating checks change synthetic rows and create new handovers; they
do not reset the dataset. Tests also read the acknowledged handover back from
both Today and History to exercise item fetching after the service transaction.

These tests cover selected integration blockers and role boundaries. They do not
establish parity for all original routes, healthcare clinical scenarios, payment
provider transactions or every portal workflow. Keep the isolated database while
reviewing results; removal is a separate explicit action.
