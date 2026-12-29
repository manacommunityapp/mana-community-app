# Development portal deployment

The ten portals are static files. The development Lightsail host serves them with the nginx it
already runs, and passes `/api` and `/ws` to the development backend on `127.0.0.1:8082`. The
browser talks only to the portal's own hostname, so requests and session cookies stay same-origin.

| Portal | Development URL |
| --- | --- |
| Resident | `https://resident.dev.manacommunityhub.com` |
| Community admin | `https://community-admin.dev.manacommunityhub.com` |
| Vendor | `https://vendor.dev.manacommunityhub.com` |
| Sports | `https://sports.dev.manacommunityhub.com` |
| Healthcare | `https://health.dev.manacommunityhub.com` |
| Service provider | `https://partners.dev.manacommunityhub.com` |
| Operations | `https://ops.dev.manacommunityhub.com` |
| Super admin | `https://platform.dev.manacommunityhub.com` |
| Workforce | `https://workforce.dev.manacommunityhub.com` |
| Education | `https://education.dev.manacommunityhub.com` |

## Before the first deployment

1. **DNS.** Add one A record, `*.dev.manacommunityhub.com`, pointing to the address of
   `dev.manacommunityhub.com` (`65.2.128.25` on 23 December 2026). Ten separate records work too.
2. **Package access.** For each of the ten portal container packages on GitHub: Package settings →
   Manage Actions access → Add repository → `mana-community-app`, role Read.

The certificate is requested during the first deployment, with the certbot account the host already
has. Docker is not needed on the host.

## Deploying

Change `release-manifest.json` on `develop`. Each value is `develop` or the full commit SHA of a
portal build. `deploy-portals-dev.yml` then:

1. checks DNS and package access, and lists everything that is missing before it touches the host;
2. takes the built files out of each portal's image;
3. runs `deploy-on-host.sh` on the host, which waits for the backend, publishes all ten together,
   checks each portal and its API route through nginx, and puts everything back if a step fails;
4. checks the public addresses.

A backend deployment restarts the backend, which then does not answer for several minutes. The
portal deployment waits up to 25 minutes for it before it changes anything. If the backend still
does not answer, nothing is changed: re-run the failed job once the backend is up.

It can also be started by hand from the Actions tab once the workflow is on the default branch.

## Rollback

Set the portals to earlier commit SHAs in `release-manifest.json`. In an emergency, on the host:

```sh
ls /var/www/mana-portals-dev/vendor/releases
sudo ln -sfn /var/www/mana-portals-dev/vendor/releases/<release> /var/www/mana-portals-dev/vendor/current
```

The host keeps the last three releases.

## Why not eight containers

The host has 2 GB of memory and already swaps while the backend starts. The files take about 3 MB
and need no process of their own. The earlier container plan also sent API calls to
`https://dev.manacommunityhub.com` while keeping the portal's hostname, which nginx would have
answered with the portal again, in a loop.

## Testing a change

`test/run.sh` runs the real script and nginx files in a container: first deployment, update, failed
deployment, and the routes, headers and limits. CI runs it on every pull request.
