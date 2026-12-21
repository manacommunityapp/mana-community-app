# Community Admin: Member Directory Slice

The local `mana-community-admin` app now has a first read-only workflow at
`/members`. It uses a small response projection and does not include role,
status, KYC, identity-document, or account mutation controls.

## Source and API trace

| Concern | Finding |
| --- | --- |
| Existing source route | There is no standalone legacy member-list route. `/admin/create-user` uses `VIEW_ADMIN` + `ADMIN_HUB`; `/admin/roles` uses `MANAGE_ROLES` + `ADMIN_HUB`. The new `/members` URL is a portal route, not a verified legacy deep-link replacement. |
| Existing service | `userService.getCommunityUsersSummary` in `src/services/common/userService.ts`, described in source as a lightweight community summary for player selection and mentions. |
| Request | `GET /users/community/{communityId}/summary?page={page}&size={size}&search={search}` |
| Response | `{ content, page, size, totalElements, totalPages }`; `UserSummaryResponse` contains id, `fullName`, email, phone, avatar URLs, gender, date of birth, flat number, block, and community id. The new page only displays name, email, phone, flat number and block. |
| New shared API | `createCommunityAdminApi().getMembers(communityId, { page, size, search })` in `@manacommunityapp/api-sdk`. |
| New UI | Read-only searchable, paginated table in `mana-community-admin/src/MembersPage.tsx`. |

## Access and tenant boundary

- The portal gate checks community-admin role/grants and enabled admin/community
  modules and requires a selected community. Platform admins must select a
  community before entering this portal.
- The `/members` route additionally requires `VIEW_ADMIN` and `ADMIN_HUB`.
- The API URL takes the selected community id from the server session snapshot;
  the app does not offer a cross-community selector.
- Backend source review confirmed the endpoint requires an authenticated
  session and, for non-super-admin users, replaces the requested community with
  the caller's active community and rejects a mismatch. A super-admin can query
  an explicitly requested community.
- The endpoint itself has no admin-role `@PreAuthorize` check; its source
  comment describes the summary as intended for player selection and mentions.
  The portal and route checks protect this UI, but do not add server-side admin
  authorization to the endpoint. Confirm that the summary fields are acceptable
  for same-community members and that this route's client-side `VIEW_ADMIN` gate
  matches the product's access policy. If stricter server enforcement is
  required, use an admin-specific endpoint/permission before exposing more
  member data or controls.

## Not included

Creating members, editing roles, enabling/disabling accounts, KYC review,
exports, and community switching from within the directory remain out of scope.
Their legacy controls have distinct permissions and mutation side effects, so
they need their own route and endpoint review before implementation.
