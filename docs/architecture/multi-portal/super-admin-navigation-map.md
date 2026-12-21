# Super Admin navigation

## Implemented routes

| Path | Section |
| --- | --- |
| `/` | Overview |
| `/communities` | Communities |
| `/organisations` | Organisations |
| `/users` | Users |
| `/permissions` | Permissions |
| `/subscriptions` | Subscriptions |
| `/audit-logs` | Audit logs |

Navigation writes browser history, and the portal listens for `popstate` so
back/forward updates the active section. A direct load of a known path selects
that section. Unknown paths are replaced with `/`.

## Deployment requirement

The web host must serve the portal's `index.html` for these paths while keeping
asset paths valid. This SPA fallback is not configured or deployed from the
current local portal checkout. Existing monolith routes remain unchanged.
