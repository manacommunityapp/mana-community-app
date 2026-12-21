# @manacommunityapp/api-sdk

Typed HTTP client for the shared Mana backend. Uses HttpOnly cookie sessions,
CSRF double-submit headers, portal identification and structured errors.

```ts
import { createApiClient, createAuthApi, ManaApiError } from "@manacommunityapp/api-sdk";

const client = createApiClient({
  baseUrl: "/api",
  portal: "vendor",
  onUnauthorized: () => { /* redirect to login */ },
});

const auth = createAuthApi(client);
const me = await auth.getMe();
const orders = await client.get("/commerce/orders", { params: { page: 0 } });
```

## Features

- `credentials: "include"` with `X-Platform: web` and `X-Mana-Portal`.
- `X-XSRF-TOKEN` from the `XSRF-TOKEN` cookie on mutating requests.
- `X-Request-Id` correlation header (injectable generator for tests).
- Unwraps `{ success, data }` envelopes; `204` returns `undefined`.
- `ManaApiError` exposes `status`, `code`, `details`, `correlationId`,
  `isNetworkError`, `isUnauthorized`, `isForbidden`, `isRetryable`.
- `createAuthApi` covers login/logout/refresh/public-key/me/communities/switch.

Paths are relative to `baseUrl` (default `/api`), so call `"/orders"` rather
than `"/api/orders"`. Add domain APIs per portal (or generated OpenAPI clients)
on top of this core client rather than duplicating transport logic.
