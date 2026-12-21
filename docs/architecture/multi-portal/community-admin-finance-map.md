# Community admin finance extraction

## Implemented slice

The local `mana-community-admin` portal has a read-only `/finance` dashboard.
It calls `GET /cfbos/dashboard/summary` through
`createCommunityFinanceApi` and renders billed, collected, outstanding and
overdue amounts, collection rate, invoice counts, pending expenses, and
outstanding-balance aging buckets.

The portal gate requires an active community; the route also requires `View
Finance` and `FINANCE_MGMT`. The backend controller checks `View Finance` or
`Admin` and reads the community id from the authenticated principal. The
dashboard service queries invoices, expenses, and payments scoped to that
community. The SDK exposes no tenant-id argument.

## Not included

Expense create/approval/disbursement, vendor bills, chart of accounts, ledger
entries, invoice detail, and downloadable finance reports are not included.
These are separate data and mutation surfaces that need endpoint-specific
permission and tenant review.
