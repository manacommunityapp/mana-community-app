# Community admin facilities extraction

## Implemented slice

The local `mana-community-admin` portal now has a read-only `/facilities`
directory. It calls `GET /resource-booking/resources` through
`createCommunityFacilitiesApi` and renders category, location, hours, capacity,
booking counts, and status using shared `@manacommunityapp/types` and `@manacommunityapp/ui-kit`.

The portal gate requires a selected community; the route additionally requires
`View Resource Booking` and the `BOOKINGS` module. Backend source review
confirmed `BookingController.getResources` checks `View Resource Booking` or
`View Amenities`, resolves the user's active community, and calls
`ResourceService.getResources` with that community id. The service only returns
active, non-deleted resources scoped to the supplied community. The SDK does
not accept or send a tenant id.

## Not included

Facility/category create, update, or delete; slot setup; booking review,
approvals, cancellations, payments, and analytics are not part of this slice.
Those endpoints have distinct permissions and effects and require separate
route, authorization, and tenant reviews before extraction.
