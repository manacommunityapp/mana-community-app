# Community admin reports extraction

## Implemented slice

The local `mana-community-admin` portal has a read-only `/reports` income and
expenditure statement. It calls
`GET /finance/reports/income-expenditure` through
`createCommunityFinanceReportsApi` without a tenant parameter and displays
total income, total expenditure, net surplus/deficit, and the returned income
and expense categories.

The route checks `VIEW_ADMIN` and the `FINANCE_MGMT` module; the community-admin
portal gate also requires the selected active community. Backend source review
confirmed the endpoint calls `requireAnyPermission(VIEW_ADMIN)`, derives the
community id from the authenticated user, and passes it into the finance
service. This report is independent of the `/finance` summary permission and
only reads the income/expenditure statement.

## Not included

Balance sheet, GST, cash book, bank book, event reports, exports, and scheduled
reports are not included. Each endpoint needs a separate permission and data
review before being added to the portal.
