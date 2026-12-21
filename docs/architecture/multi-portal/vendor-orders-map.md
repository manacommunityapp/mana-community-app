# Vendor order queue

## Extracted workflow

- Vendor portal route: `/orders`.
- Read endpoint: `GET /api/marketplace/orders/sales?page=…&size=…`.
- Status changes use `PUT /api/marketplace/orders/{id}/status?status=…`.
- Delivery confirmation uses `POST /api/marketplace/orders/{id}/verify-otp?otp=…`.
- All endpoints require `View Marketplace`. The backend resolves the current
  user from the session and seller lists are queried by both seller ID and the
  authenticated user's selected community ID.
- Seller status actions mirror `MarketOrderStatusPolicy`: pending can be
  confirmed when paid or cash-on-handover; confirmed/processing can move to
  processing/shipped as allowed; delivered can be completed. Unpaid pending
  orders may be cancelled. Online paid orders are never offered seller cancel.
- Shipped orders require the buyer's handover PIN to become delivered. The UI
  does not expose a direct delivered status update.

## Remaining checks

- Confirm whether vendor users always have a selected community in their session
  and an explicit `View Marketplace` authority in the deployed role mapping.
- Reconcile vendor ID/profile ownership and listing-management APIs before
  enabling product or inventory screens.
- Payment retry, settlements, and order notification behavior remain separate
  workflows.

## Account-owned product directory

- Vendor portal route: `/products`.
- Read endpoint: `GET /api/marketplace/listings/mine`, guarded by
  `View Marketplace` and filtered by the authenticated account's user ID.
- This is a read-only listing directory. It is safe for the current account
  scope, but the backend does not filter by `vendorId`; confirm the relationship
  between vendor profiles and seller user accounts before presenting it as the
  complete vendor catalog.
- Create/edit now use `POST /api/marketplace/listings` and
  `PUT /api/marketplace/listings/{id}`. The backend requires `Create Listing`
  and checks current-user ownership and selected-community scope on updates;
  the UI only shows mutation controls when that permission is present in the
  session.
- The seller list is now filtered by current user and selected community.
  Pause/resume uses the same owner and community check.
- Delete is a soft delete that sets status to `DELETED`. The endpoint requires
  `Delete Listing`, and now checks seller ownership and community scope before
  changing the record. The UI asks for confirmation and only offers it to
  sessions with that permission.
- Availability controls use `PUT /api/marketplace/listings/{id}/status` to pause
  an active listing or resume a paused one. The backend requires `Create
  Listing` and checks current-user ownership. No manual stock adjustment API
  was found in the marketplace module; quantity is displayed from the listing
  projection and order reservation engine remains authoritative.

## Commerce inventory

- Vendor portal route: `/inventory`.
- Read endpoints: `GET /api/vendor/commerce/products`, `/inventory/batches`,
  and `/stats`. Each resolves the logged-in user and the service queries
  products by `vendorUserId`.
- Available stock adjustment uses
  `POST /api/vendor/commerce/variants/{id}/adjust-stock` with an absolute
  non-negative `availableQty`; `VendorCommerceService` verifies the variant's
  product belongs to the logged-in vendor user. The UI only enables this action
  when `Manage Commerce Inventory` is present in the session.
- This commerce inventory is separate from marketplace listing
  `availableQuantity`; the two stock systems have not been reconciled.

## Marketplace settlements

- Vendor portal route: `/settlements`.
- Read endpoint: `GET /api/marketplace/settlements/mine`, requiring
  `View Commerce Settlements`, the authenticated seller ID, and the selected
  community. The repository scopes records by seller and the associated order's
  community and returns newest first with bounded pagination.
- The response includes actual marketplace gross, fee, tax, net, payout mode,
  payout reference, status, and dates. It deliberately excludes bank details.
- No payout request action is exposed. The older vendor commerce payout method
  only returns a fabricated success response, and its settlement DTO hard-codes
  bank fields; that API is not used by this page.

## Customer summaries

- Vendor portal route: `/customers`.
- Read endpoint: `GET /api/vendor/commerce/customers`, requiring
  `View Commerce Orders` and filtering orders by the authenticated seller and
  selected community.
- Only buyer ID, display name, order count, and latest order time are returned.
  No phone, email, address, or order-level private details are exposed.

## Seller store profile

- Vendor portal route: `/store`.
- Read endpoint: `GET /api/marketplace/sellers/me`, which resolves the seller
  profile from the authenticated user's ID.
- The extracted view shows public-facing store state and aggregate counts only.
  The backend response also includes masked KYC and contact fragments; those
  fields are deliberately excluded from the shared portal contract and UI.
- The open/closed toggle uses the existing self-service method. The endpoint
  now requires `Create Listing`; the portal only enables it for active
  seller profiles. There is no KYC gate in this mutation, so the product owner
  should confirm whether active profile state is sufficient.
