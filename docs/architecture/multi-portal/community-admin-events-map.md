# Community admin events extraction

## Implemented slice

The local `mana-community-admin` portal now has a read-only `/events` page for
upcoming events in the active community. It uses `createCommunityEventsApi`
from `@manacommunityapp/api-sdk`, shared `CommunityEventSummary` types, and the Mana UI
kit table, status badge, and loading/empty states. The route checks `View
Events`, the `EVENTS` module, selected community context, and the community-admin
portal gate.

The SDK calls `GET /events` without a caller-supplied community id. The backend
`EventController.getUpcomingEvents` resolves the default community from the
authenticated user when that query parameter is absent. Its endpoint-level
role expression also allows resident roles, since the same event API serves
resident experiences; the portal's client gate is therefore not an independent
server-side community-admin restriction. Backend request authorization and
tenant scoping remain authoritative and should be reviewed before adding any
community-id query parameter or management mutations.

## Not included

This slice does not implement event creation/editing, registrations, check-in,
fundraising, schedules, reports, or event-specific permission management. The
existing monolith route map and event service still need endpoint-by-endpoint
review before those workflows are extracted.
