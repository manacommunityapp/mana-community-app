# Development portal deployment

The eight portal images are published privately to GHCR from each portal's
`develop` branch. `deploy-portals-dev.yml` in the main frontend repository
pulls a selected tag on the existing development Lightsail host and updates
the eight loopback-only container ports together.

## URLs

| Portal | Development URL | Host port |
| --- | --- | ---: |
| Resident | `https://resident.dev.manacommunityhub.com` | 18101 |
| Community admin | `https://community-admin.dev.manacommunityhub.com` | 18102 |
| Vendor | `https://vendor.dev.manacommunityhub.com` | 18103 |
| Sports | `https://sports.dev.manacommunityhub.com` | 18104 |
| Healthcare | `https://health.dev.manacommunityhub.com` | 18105 |
| Service provider | `https://partners.dev.manacommunityhub.com` | 18106 |
| Operations | `https://ops.dev.manacommunityhub.com` | 18107 |
| Super admin | `https://platform.dev.manacommunityhub.com` | 18108 |

Each portal proxies `/api` and `/ws` to the existing `https://dev.manacommunityhub.com`
development API host. The browser talks to its own portal hostname, so API
requests and session cookies remain same-origin from the portal's perspective.
The backend also sees each portal's browser origin. If the development service
sets `CORS_ALLOWED_ORIGINS`, include all eight URLs in that host environment.
The backend development profile now includes them in its default allowlist.

## Host prerequisites

Before dispatching the deployment workflow:

1. Add eight DNS A records for the hostnames above, pointing to the existing
   Lightsail static IP. The tracked host snapshot currently records
   `65.2.128.25`; confirm that the Lightsail static IP has not changed.
2. Issue a Let's Encrypt certificate for each hostname. The tracked Nginx
   configuration for the current dev host has a certificate only for
   `dev.manacommunityhub.com`.
3. Confirm Docker Engine and the Compose plugin are installed on the host.
4. Grant the `mana-community-app` repository read access to each of the eight
   private GHCR container packages. The deployment workflow uses its scoped
   `GITHUB_TOKEN`; it does not store a registry password on the host.
5. Keep the existing repository secrets `DEV_LIGHTSAIL_HOST` and
   `DEV_LIGHTSAIL_SSH_KEY` available in `mana-community-app`.

The deployment workflow accepts a tag per portal, then checks certificates,
Nginx and Docker before it replaces any running containers. It uses the
existing development API and does not change production.

## Rollback

Dispatch the deployment workflow again with each portal's prior immutable
image tag (the full commit SHA published by that portal repository). Mutable
`develop` tags are convenient for the first rollout; use commit tags for
repeatable promotion and rollback.
