# Super Admin subscriptions

## Current implementation

- The Super Admin portal lists community SaaS subscriptions and supports create
  and update through the existing protected platform API.
- `GET /api/admin/business-revenue/subscriptions`, `POST` to the same path,
  and `PUT /api/admin/business-revenue/subscriptions/{id}` are guarded by the
  controller-level `SUPER_ADMIN` role check.
- The UI uses the protected platform community directory to select a community.
  Subscription responses expose plan, amount, period, status, and external
  reference only; community details are rendered from the separate directory.
- The UI mirrors backend billing periods (1, 3, 6, or 12 months), supported
  subscription statuses, and validates required fields and non-negative amount.
  Backend validation remains authoritative.
- The update API rejects moving a subscription to a different community. The UI
  disables the community selector while editing and the backend remains the
  authoritative guard.
- The Super Admin overview also reads the controller's protected business
  summary endpoint for the current month, including payment activity, GMV,
  commission, community/vendor activity, refunds, and per-module activity.
  Nullable MRR and unavailable metrics are presented as unavailable rather than
  treated as zero.

## Remaining work

- Confirm production session cookies and CSRF handling against the deployed API.
- Add audit event coverage for create/update and decide whether the portal needs
  history or billing-provider reconciliation views.
- Platform Settings remains disabled until a protected backend contract exists.
