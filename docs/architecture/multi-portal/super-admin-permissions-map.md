# Super-admin permissions matrix

The local `mana-super-admin` portal has a filtered read-only role × menu
permissions view backed by `GET /api/menu-permissions`. It lists view, add,
update, and delete grants. The existing backend exposes matrix reads to
authenticated users and protects upsert and delete operations with
`hasRole('SUPER_ADMIN')`.

This portal does not enable permission mutations. Editing access grants needs
an explicit review of role scope, audit records, and the backend's bulk-upsert
semantics before those controls are added.
