# Super-admin community directory

## Implemented slice

The local `mana-super-admin` portal has an authenticated Communities page. It
calls `GET /communities/platform` via `createPlatformAdminApi` and lists active
and inactive communities with type, location, enabled module count, and status.
Invite codes are not shown or returned by the endpoint.

Backend `CommunityController.getPlatformCommunities` is protected by
`hasRole('SUPER_ADMIN')`. Its service method uses all community rows, sorts by
name, and maps through the response mapper that explicitly nulls invite codes.
The public `GET /communities` signup route remains unchanged.

## Not included

Create, edit, deactivate/reactivate, module changes, organisation management,
user administration, permissions, billing/subscriptions, and platform settings
remain out of scope. Each mutation needs a separate endpoint review, audit
requirements, and a dedicated confirmation flow.
