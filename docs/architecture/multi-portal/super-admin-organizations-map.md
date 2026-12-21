# Super-admin organisation directory

The local `mana-super-admin` portal has a read-only Organisations page backed
by `GET /api/v1/organizations/platform-summary`. The `OrganizationController`
is protected at class level by `hasRole('SUPER_ADMIN')`; the endpoint returns
only id, name, code, tier, and active status. It deliberately does not return
the entity's lazy `communities` relationship or contact fields.

Create, update, deactivate, and organisation-community assignment actions are
not included. The existing list endpoint returns JPA entities and is not used
by the new page.
