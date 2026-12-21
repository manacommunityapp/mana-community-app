# Super Admin audit logs

## API boundary

- `GET /api/admin/audit-logs` and `/api/admin/audit-logs/stats` are guarded with
  `hasRole('SUPER_ADMIN')` in `AuditLogController`.
- Log search is newest-first and supports exact module, action, and actor user ID
  filters. The server bounds page size to 200; the portal requests 50 records.
- The search query has no tenant predicate. This is a platform-wide audit view,
  available only to the platform SUPER_ADMIN role. Treat actor references,
  recorded old/new values, IP addresses, and correlation IDs as privileged data.
- The page is read-only. It shows daily aggregate counts and lets an
  administrator expand an individual record to inspect its stored values.

## Route

- `/audit-logs` is a direct-loadable Super Admin portal route. The deployment
  host still needs the documented SPA fallback for deep links.
- Current root pages use in-memory filter state; filter values are not encoded
  in the URL and browser history is for section navigation only.

## Remaining checks

- Confirm audit field retention and whether old/new values need redaction for
  specific modules before production rollout.
- Verify the deployed auth cookie and CSRF configuration and host fallback.
