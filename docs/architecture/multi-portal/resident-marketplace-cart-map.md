# Resident Marketplace Extraction Map

This map records the source behavior and the first resident implementation for
marketplace discovery, listing detail, wishlist, and cart. The original
monolith remains available until the new portal is deployed and old routes are
migrated.

## Current extraction status

The local `mana-resident-app` now has a guarded listing browse page at
`/marketplace`, listing detail at `/marketplace/:listingId`, wishlist at
`/marketplace/wishlist`, and cart at `/marketplace/cart`. Browse supports typed
search, category filtering, pagination, save-to-wishlist, and add-to-cart. The
portal also has a user/community-scoped cart provider, checkout options and
order calls through `@manacommunityapp/api-sdk`, and a redirect for the legacy
`/marketplace?tab=cart` URL. These changes are local and have not been deployed.

## Current flow

| Concern | Existing implementation |
| --- | --- |
| Entry route | `/marketplace`, nested beneath the marketplace access gate |
| Effective access | Root `RequireAuth`; parent `PermissionGuard` requires `View Marketplace` and the `MARKETPLACE` module |
| Wishlist page | `src/app/components/marketplace/WishlistPage.tsx`; loads/removes wishlist entries and calls `useCart().addItem` |
| Listing browse/detail | `Marketplace` and listing cards load from `listingService.getListings`; listing details use `listingService.getById` |
| Cart provider | `src/contexts/CartContext.tsx`; `MarketplaceLayout` wraps its nested routes in `CartProvider` |
| Cart screen | `CartView` inside `src/app/components/marketplace/Marketplace.tsx`, selected by `?tab=cart` |
| Cart navigation | `src/app/components/marketplace/MarketplaceLayout.tsx`; cart tab and top-bar badge use `totalItems` |
| Existing persistence | `safeStorage` under `STORAGE_KEYS.MARKETPLACE_CART` (`mana_marketplace_cart`), shared across browser accounts |
| Resident portal persistence | `mana_marketplace_cart_{userId}_{communityId}`, scoped to the active identity and community |
| Listing API | `GET /marketplace/listings`, `GET /marketplace/listings/{listingId}`, `GET /marketplace/categories`; typed in `@manacommunityapp/api-sdk` |
| Wishlist API | `GET /marketplace/wishlist`, `POST /marketplace/wishlist/{listingId}`, `DELETE /marketplace/wishlist/{listingId}`; typed in `@manacommunityapp/api-sdk` |
| Checkout API | `POST /marketplace/orders`; currently called by `orderService` in `src/services/marketplace/listingService.ts` |
| Coupon API | `POST /marketplace/coupons/validate`; currently called by `couponService` in the same service module |
| Wallet availability | `useCheckoutOptions()` gates Mana Wallet; cash on handover is the safe default |

## Existing cart behavior to preserve

- Sample/stale entries without a numeric listing ID and seller ID cannot be
  ordered. Quantity changes respect the listing's optional stock cap.
- The cart is grouped into one order per seller because the backend accepts one
  seller per order. Successful seller orders are removed immediately; failed
  seller items remain for retry.
- Delivery fees are computed per seller order. Gate delivery adds 15 and
  doorstep delivery adds 30; flat pickup and clubhouse handover add no fee.
- The UI accepts cash on handover or Mana Wallet when the wallet gateway is
  available. UPI and card choices are visibly unavailable. Current delivery
  choices map to `CLUBHOUSE_PICKUP`, `GATE_HANDOVER`, or `DOORSTEP` API values.
- A validated coupon is sent with only the first seller order, avoiding
  redeeming one coupon once per seller. Client totals are for display; the order
  API documents that the backend re-prices from listings.

## Extraction boundary

The resident slice includes listing browse/detail, cart state/provider, cart
checkout view, and wishlist page. These are dedicated feature components while
the old marketplace remains in the monolith. It keeps `/marketplace?tab=cart`
working through a compatibility redirect. The new portal scopes cart state by
user and community to avoid mixing accounts or tenants. It does not import the
old global cart automatically because that value does not identify its owner;
any migration should use an explicit account-aware strategy.

The shared API SDK now exposes typed listing, category, wishlist, order, and
coupon operations, with tests for listing filters, order response normalization,
and coupon validation errors. Before
enabling checkout in the new portal, confirm server-side authorization, pricing,
coupon redemption, and multi-seller partial-failure behavior. Keep pricing and
order validity authoritative on the backend; do not copy those business rules
into a second backend implementation.
