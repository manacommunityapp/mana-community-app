# Super-admin user directory

The local `mana-super-admin` portal has a paginated read-only Users page backed
by `GET /api/users/platform-summary`. The endpoint requires
`hasRole('SUPER_ADMIN')`, bounds page size to 100, and returns only user id,
name, email, role, KYC status, and active status. Phone, address, household,
government identity, and mutation fields are excluded.

Role changes, account activation, KYC review, and user detail views are not
included; each requires its own server-side permission and audit review.
