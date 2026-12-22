# Run and check the local portals

The launcher starts all eight independent portal repositories against one local backend.
Install the frontend workspace dependencies first and build `mana-config` with its
`build` script. The launcher uses each portal's installed Vite executable.

From this repository, run the following command with the folder that contains the
eight standalone portal repositories.

```powershell
node scripts/portals/local.mjs --root 'D:\Application\applications\mana community\new code base\frontend' --backend http://127.0.0.1:8082
```

| Portal | Local URL |
| --- | --- |
| Resident | http://127.0.0.1:5173 |
| Community Admin | http://127.0.0.1:5174 |
| Vendor | http://127.0.0.1:5175 |
| Sports | http://127.0.0.1:5176 |
| Healthcare | http://127.0.0.1:5177 |
| Service Provider | http://127.0.0.1:5178 |
| Operations | http://127.0.0.1:5179 |
| Super Admin | http://127.0.0.1:5180 |

The launcher binds to loopback, checks all ports and Vite dependencies before
starting, and uses strict ports. Ctrl+C stops the child servers. An unexpected
server exit stops the group so a partially running set is visible as a failure.
Existing `.env.local` files are preserved. The launcher sets `/api` and `/ws`
proxies through the shared Vite configuration to the selected backend.

After starting the backend and portals, run the local HTTP checks.

```powershell
node scripts/portals/check-local.mjs
```

These checks verify each portal shell, a deep link, Vite entry transformation and
an anonymous request through the API proxy. The session endpoint must return 401.
A stopped backend, unexpected authenticated response, or failed transformation
fails the check. Signed-in browser testing additionally requires existing test
account credentials and the appropriate roles, modules and selected community.

Use a backend with `app.security.mock-auth-enabled=false` for access-control
checks. A local mock-auth backend can assign an administrator identity to anonymous
requests, which prevents meaningful sign-in and permission testing. If that backend
already runs on 8082, start an independent instance on an unused port such as 8092
and pass `--backend http://127.0.0.1:8092` to the portal launcher.
Allow the eight loopback portal origins in the backend's `app.cors.allowed-origins`
setting. Provide a private random `JWT_SECRET` when starting an instance with real
authentication. The startup guard rejects the development default signing secret.

All localhost ports share cookies for the same hostname. Sign out before changing
test identities, or use separate browser profiles to test different identities at
the same time. Avoid mixing `localhost` and `127.0.0.1` during a login flow.

## Local verification on 22 December 2026

All eight portals passed TypeScript, production builds, shell and deep-link HTTP
checks, Vite entry transformation, and anonymous session checks against the local
backend on 8092. Each portal's sign-in screen was also verified in the browser.
The existing backend on 8082 was preserved. It returned an administrator identity
to anonymous requests, so a separate backend with mock authentication disabled
was used for these access checks.

The shared packages passed 88 tests, including 50 auth tests covering all eight
portal access rules. Resident route, store-directory and search-state tests added
seven more passing checks. All thirteen standalone repositories passed TypeScript.

The API SDK profile contract was corrected to map the backend's `id` to `userId`
and explicitly inactive accounts to `INACTIVE`. Profile regression tests verify
identity validation and preservation of server-provided permissions and modules.

The seeded Super Admin account subsequently signed in and restored its session
across all eight portals. Read-only navigation exercised Resident, Community Admin,
Vendor, Sports, Healthcare, Service Provider, Operations and Platform Admin pages.
The first signed-in pass found missing platform directory endpoints, a PostgreSQL
parcel-status mapping failure, and missing community payment settings. Finance
requires its action permission, and service-provider actions require a registered
provider workspace. These findings need their own fixes or configured test data.

Resident and staff accounts, populated workflow cases, tenant changes and mutations
still require further tests. These checks do not establish full workflow parity
with the existing frontend. Remaining extractions stay in the route review backlog.
