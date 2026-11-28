# High-Volume Module Isolation

## Current boundary

The web app sends REST calls through the shared `/api` gateway. Production Nginx
forwards `/api/` and `/ws` to the Spring application on port `8080`; develop
forwards them to the Spring application on port `8081`. The backend source and
service deployment definitions are not present in this repository, so these
files do not establish separate capacity for sports, finance, or visitor
management.

The sports UI already subscribes to live-match STOMP topics and polls the full
match snapshot every 15 seconds only when the WebSocket is disconnected. Score
commands still use REST. That reduces normal spectator polling, but every
request and socket still terminates at the shared backend today.

## Target service boundaries

Keep identity and the public API gateway common. Isolate the work behind it:

| Workload | Runtime boundary | Data and concurrency boundary |
| --- | --- | --- |
| Live sports scoring | Independently deployed scoring command/API service and realtime fanout service; scale both on their own metrics | Ordered, durable score events partitioned by `matchId`; per-match sequence and idempotency key; sports-owned connection pool and event store/read model |
| Finance | Independently protected finance runtime and worker pool | Finance-owned database pool and transaction limits; payment/ledger writes remain authoritative and synchronous where required |
| Visitor management | Independently protected visitor API and gate-facing worker pool | Visitor-owned database pool; reserve capacity for check-in/out; queue noncritical analytics and notifications separately |

Services may share the identity provider and event broker. They must not share
unbounded worker queues, database pools, or autoscaling budgets. Use a separate
database/schema and credentials for each bounded context; do not let sports
workers acquire finance or visitor connections.

## Live scoring flow

1. The scorer submits a command with a stable idempotency key and the expected
   match sequence.
2. The scoring service validates and appends the event durably. Events for one
   match are processed in order; duplicate commands are acknowledged without
   applying the score twice.
3. A transactionally written outbox publishes the accepted event to the sports
   event stream. This avoids a database/stream dual-write gap.
4. A sports-owned projection updates the current match snapshot. The realtime
   fanout service publishes deltas to `/topic/matches/{matchId}/live`.
5. Spectators reconnect from their last sequence using the existing missed-event
   API, then resume the live subscription. Snapshot reads use the sports read
   model/cache and never query finance or visitor stores.

Redis can cache current snapshots and coordinate short-lived locks, but should
not be the only durable record of score events. Keep scoring and fanout
backpressure within the sports service so a burst of viewers cannot block score
submission or consume finance/visitor capacity.

## Gateway routing and deployment

After the backend services exist, route only the live scoring endpoint family
to the sports service. Current client paths include:

- `/api/tournament/match/{matchId}/live`
- `/api/tournament/match/{matchId}/events`
- `/api/tournament/match/{matchId}/ball` and `/undo`
- `/api/tournament/match/generic/**`

Keep tournament administration and registration routes on their current owner
until they are deliberately migrated. Add a dedicated `/ws/sports` endpoint for
the sports fanout service; `/ws` currently serves the shared STOMP backend and
must remain in place for existing topics. The web app should select the sports
socket endpoint through runtime configuration and retain the current REST
snapshot/reconnect fallback.

Use separate upstream definitions and health checks for sports, finance, and
visitor services. Configure distinct connection and request budgets at the
gateway. Set the budgets from measured traffic and service capacity; do not
guess production rate limits. Keep the current single-backend routes as the
default until each new upstream is deployed and healthy.

## Isolation controls

- Reserve minimum instances, CPU, memory, and database connections for finance
  and gate operations.
- Cap sports command concurrency and fanout connections independently; scale
  scoring on accepted commands/queue lag and fanout on connected viewers and
  publish lag.
- Apply per-module rate limits and circuit breakers. Shed or delay spectator
  refreshes before rejecting scorer commands, finance writes, or gate check-in.
- Put sports analytics, exports, and notifications on a separate asynchronous
  queue from score writes.
- Alert on per-module p95/p99 latency, error rate, queue lag, connection-pool
  saturation, and rejected requests.

## Safe rollout

1. Deploy the sports service and its data store without routing production
   traffic; verify health checks, auth, community scoping, and replay behavior.
2. Mirror live-score reads to the sports service and compare snapshots and
   sequences against the current backend.
3. Route a small canary of read traffic, then scorer traffic. Preserve the
   current backend as the rollback target until event parity and latency are
   stable.
4. Move the remaining live-score routes and the `/ws/sports` subscription.
   Migrate finance and visitor runtimes only in their own rollouts with their
   own capacity and data plans.

The repository currently lacks the backend service code, database settings,
and deployment definitions needed to perform these runtime changes. Do not
change the active Nginx upstreams until the corresponding service endpoints
and operational health checks are available.
