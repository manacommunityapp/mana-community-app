# Route Ownership Review Snapshot

Generated from docs/architecture/multi-portal/route-inventory.csv. Candidate ownership is heuristic; none of these rows is approved for extraction until route permissions, tenant scope, API behavior, and URL compatibility are reviewed.

| Suggested portal | Routes | Component source resolved | Routes with service dependencies | Routes with context dependencies | Inheriting guards | No route guard detected |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| community-admin (review mixed routes) | 85 | 82 | 58 | 40 | 85 | 0 |
| healthcare | 15 | 14 | 14 | 1 | 15 | 0 |
| operations | 20 | 20 | 19 | 3 | 20 | 0 |
| resident (review event access) | 12 | 12 | 12 | 8 | 12 | 0 |
| resident (review) | 21 | 21 | 19 | 14 | 20 | 0 |
| service-provider (review customer/provider split) | 6 | 6 | 6 | 0 | 6 | 0 |
| shared-shell | 2 | 2 | 2 | 2 | 1 | 0 |
| sports (review resident/admin split) | 41 | 35 | 34 | 30 | 40 | 1 |
| super-admin | 4 | 4 | 4 | 1 | 4 | 0 |
| unassigned (review ownership) | 370 | 348 | 273 | 70 | 353 | 15 |
| vendor | 91 | 90 | 67 | 7 | 91 | 0 |

`unassigned (review ownership)` routes have no confident path or guard match. `No route guard detected` only means no guard was present in that route's ancestor chain; it is not proof that the page is public or safe. Review application-level auth, route entry behavior, and backend authorization too. Review unassigned routes explicitly before deciding which application owns them. The CSV remains the route-level source of truth.
