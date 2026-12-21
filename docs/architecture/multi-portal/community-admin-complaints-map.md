# Community admin complaints extraction

## Implemented slice

The local `mana-community-admin` portal has a paginated `/complaints`
list with a status filter. It calls `GET /helpdesk?page={page}&size={size}`
through `createCommunityComplaintsApi`; when a status is selected, it adds the
status filter. The UI displays ticket number, subject, category, requester,
assignee, priority, status, and creation time. A ticket detail dialog displays
the description, current remarks, hold reason and comments. Managers can add
comments and change working statuses between open, in progress and on hold.

The portal gate requires an active community and the route additionally checks
`Manage Tickets` and the `HELPDESK` module. Backend `HelpdeskController`
requires `Manage Tickets`, rejects a requested community that differs from the
authenticated user's community, and queries tickets by that community id. The
SDK does not send a community id. The Spring page response is mapped to the
shared `PageResponse` contract.

Detail uses `GET /helpdesk/{id}`; the service checks the ticket's community and
requires a manager or ticket owner. Status updates use
`PATCH /helpdesk/{id}/status`, which requires Manage Tickets and checks the
ticket community. A hold requires remarks. Comments use
`POST /helpdesk/{id}/comments`, which checks community and manager or owner
access. The status selector only offers working states because resolution and
closure use separate proof and resident sign-off workflows.

## Not included

Assignment, scheduling, resolution, reopening, escalation, SLA policy changes,
and work orders remain pending.
Each has separate effects and authorization behavior and needs its own review.
