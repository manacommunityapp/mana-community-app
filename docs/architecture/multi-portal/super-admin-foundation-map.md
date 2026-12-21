# Super-admin portal foundation

The local `mana-super-admin` portal now verifies the cookie-backed session with
the shared auth SDK and mounts the workspace only when the shared
`super-admin` access rule sees the `SUPER_ADMIN` role. It supports sign-in,
session restoration, sign-out, and an explicit session-verification error
state. Platform feature navigation remains disabled until each API's server
authorization is reviewed.

The public `GET /api/communities` endpoint remains reserved for signup. The
first Communities workflow instead uses `GET /api/communities/platform`, which
is protected by `hasRole('SUPER_ADMIN')` and includes active and inactive
community records. The response projection omits invite codes. Other platform
features still need their own server-protected endpoints.
