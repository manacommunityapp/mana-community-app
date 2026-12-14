import type { RouteObject } from "react-router";
import { lazyRoute } from "../lazyRoute";
import { PermissionGuard } from "../components/commons/guards/PermissionGuard";
import { VIEW_VENDOR_MANAGEMENT, VIEW_COMMERCE_PRODUCTS, VIEW_COMMERCE_ORDERS, MANAGE_COMMERCE_ORDERS, VIEW_COMMERCE_INVENTORY, VIEW_COMMERCE_ANALYTICS, VIEW_COMMERCE_SETTLEMENTS } from "../../constants/permissions";
import { CommerceProductCatalog, FreshDispatchRoutingHub, FreshFulfilmentOrderDesk, FreshVendorSettlementLedger, VendorOrderManagement, VendorProductionCapacityView } from "./shared";

const VendorPortalLayout = lazyRoute(() => import("../components/vendor/portal/VendorPortalLayout"), "VendorPortalLayout");

const VendorPortalDashboard = lazyRoute(() => import("../components/vendor/portal/VendorPortalDashboard"), "VendorPortalDashboard");

const MyServices = lazyRoute(() => import("../components/vendor/portal/MyServices"), "MyServices");

const MyBookings = lazyRoute(() => import("../components/vendor/portal/MyBookings"), "MyBookings");

const MyAvailability = lazyRoute(() => import("../components/vendor/portal/MyAvailability"), "MyAvailability");

const MyPayments = lazyRoute(() => import("../components/vendor/portal/MyPayments"), "MyPayments");

const MyDocuments = lazyRoute(() => import("../components/vendor/portal/MyDocuments"), "MyDocuments");

const MyRatings = lazyRoute(() => import("../components/vendor/portal/MyRatings"), "MyRatings");

const VendorProfile = lazyRoute(() => import("../components/vendor/portal/VendorProfile"), "VendorProfile");

const VendorMerchantPayments = lazyRoute(() => import("../components/vendor/portal/VendorMerchantPayments"), "VendorMerchantPayments");

const VendorProductCatalog = lazyRoute(() => import("../components/vendor/portal/VendorProductCatalog"), "VendorProductCatalog");

const VendorInventoryLedger = lazyRoute(() => import("../components/vendor/portal/VendorInventoryLedger"), "VendorInventoryLedger");

const VendorGroceryOrders = lazyRoute(() => import("../components/vendor/portal/VendorGroceryOrders"), "VendorGroceryOrders");

const VendorVerification = lazyRoute(() => import("../components/vendor/portal/VendorVerification"), "VendorVerification");

const SportsVendorDashboard = lazyRoute(() => import("../components/vendor/portal/sports/SportsVendorDashboard"), "SportsVendorDashboard");

const SportsVenueManager = lazyRoute(() => import("../components/vendor/portal/sports/SportsVenueManager"), "SportsVenueManager");

const SportsSlotCalendar = lazyRoute(() => import("../components/vendor/portal/sports/SportsSlotCalendar"), "SportsSlotCalendar");

const SportsBookingManager = lazyRoute(() => import("../components/vendor/portal/sports/SportsBookingManager"), "SportsBookingManager");

const SportsPricingMatrix = lazyRoute(() => import("../components/vendor/portal/sports/SportsPricingMatrix"), "SportsPricingMatrix");

const SportsCoachingPortal = lazyRoute(() => import("../components/vendor/portal/sports/SportsCoachingPortal"), "SportsCoachingPortal");

const SportsMembershipsPortal = lazyRoute(() => import("../components/vendor/portal/sports/SportsMembershipsPortal"), "SportsMembershipsPortal");

const SportsEventsOrganizerPortal = lazyRoute(() => import("../components/vendor/portal/sports/SportsEventsOrganizerPortal"), "SportsEventsOrganizerPortal");

const SportsSuppliersPortal = lazyRoute(() => import("../components/vendor/portal/sports/SportsSuppliersPortal"), "SportsSuppliersPortal");

const SportsIntelligencePortal = lazyRoute(() => import("../components/vendor/portal/sports/SportsIntelligencePortal"), "SportsIntelligencePortal");

const SportsMultiVenuePortal = lazyRoute(() => import("../components/vendor/portal/sports/SportsMultiVenuePortal"), "SportsMultiVenuePortal");

// Commerce pages
const VendorCommerceProfile = lazyRoute(() => import("../components/commerce/vendors/VendorCommerceProfile"), "VendorCommerceProfile");

const MyCommerceProfile = lazyRoute(() => import("../components/commerce/customer/MyCommerceProfile"));

const LoyaltyWallet = lazyRoute(() => import("../components/commerce/customer/LoyaltyWallet"));

const MyOrders = lazyRoute(() => import("../components/commerce/orders/MyOrders"));

const VendorSettlements = lazyRoute(() => import("../components/vendor/portal/VendorSettlements"), "VendorSettlements");

const CommerceAnalyticsDashboard = lazyRoute(() => import("../components/commerce/vendors/CommerceAnalyticsDashboard"));

const FlashSaleManagement = lazyRoute(() => import("../components/commerce/vendors/FlashSaleManagement"));

const VendorRatingsDashboard = lazyRoute(() => import("../components/commerce/vendors/VendorRatingsDashboard"));

const DisputeManagement = lazyRoute(() => import("../components/commerce/vendors/DisputeManagement"));

const CommissionRulesManager = lazyRoute(() => import("../components/commerce/vendors/CommissionRulesManager"));

const SubscriptionManagement = lazyRoute(() => import("../components/commerce/customer/SubscriptionManagement"));

const ReturnExchangeManagement = lazyRoute(() => import("../components/commerce/orders/ReturnExchangeManagement"));

const WalletDashboard = lazyRoute(() => import("../components/commerce/customer/WalletDashboard"));

const BulkOrderManagement = lazyRoute(() => import("../components/commerce/orders/BulkOrderManagement"));

const CouponManagement = lazyRoute(() => import("../components/commerce/vendors/CouponManagement"));

const FreshVendorCapabilityManager = lazyRoute(() => import("../components/fresh/vendor/FreshVendorCapabilityManager"), "FreshVendorCapabilityManager");

const FreshVendorStaffManager = lazyRoute(() => import("../components/fresh/vendor/FreshVendorStaffManager"), "FreshVendorStaffManager");

const FreshProductCatalogEditor = lazyRoute(() => import("../components/fresh/vendor/FreshProductCatalogEditor"));

const FreshProcessingProductionHub = lazyRoute(() => import("../components/fresh/vendor/FreshProcessingProductionHub"));

const OrderTrackingPage = lazyRoute(() => import("../components/commerce/orders/OrderTrackingPage"));

const SettlementManagement = lazyRoute(() => import("../components/commerce/vendors/SettlementManagement"));

export const vendorPortalRoutes: RouteObject = {
        path: "vendor-portal",
        element: (
          <PermissionGuard vendorOnly permission={VIEW_VENDOR_MANAGEMENT}>
            <VendorPortalLayout />
          </PermissionGuard>
        ),
        children: [
          { index: true, Component: VendorPortalDashboard },
          { path: "sports", Component: SportsVendorDashboard },
          { path: "sports/venues", Component: SportsVenueManager },
          { path: "sports/calendar", Component: SportsSlotCalendar },
          { path: "sports/bookings", Component: SportsBookingManager },
          { path: "sports/pricing", Component: SportsPricingMatrix },
          { path: "sports/coaching", Component: SportsCoachingPortal },
          { path: "sports/memberships", Component: SportsMembershipsPortal },
          { path: "sports/events", Component: SportsEventsOrganizerPortal },
          { path: "sports/suppliers", Component: SportsSuppliersPortal },
          { path: "sports/intelligence", Component: SportsIntelligencePortal },
          { path: "sports/branches", Component: SportsMultiVenuePortal },
          { path: "services", Component: MyServices },
          { path: "bookings", Component: MyBookings },
          { path: "availability", Component: MyAvailability },
          { path: "production-capacity", Component: VendorProductionCapacityView },
          { path: "capacity", Component: VendorProductionCapacityView },
          { path: "fresh-capabilities", Component: FreshVendorCapabilityManager },
          { path: "fresh/capabilities", Component: FreshVendorCapabilityManager },
          { path: "fresh-staff", Component: FreshVendorStaffManager },
          { path: "fresh/staff", Component: FreshVendorStaffManager },
          { path: "fresh/catalog", Component: FreshProductCatalogEditor },
          { path: "fresh-catalog", Component: FreshProductCatalogEditor },
          { path: "fresh/production", Component: FreshProcessingProductionHub },
          { path: "fresh-production", Component: FreshProcessingProductionHub },
          { path: "fresh/dispatch", Component: FreshDispatchRoutingHub },
          { path: "fresh-dispatch", Component: FreshDispatchRoutingHub },
          { path: "fresh/fulfilment", Component: FreshFulfilmentOrderDesk },
          { path: "fresh-fulfilment", Component: FreshFulfilmentOrderDesk },
          { path: "fresh/settlements", Component: FreshVendorSettlementLedger },
          { path: "fresh-settlements", Component: FreshVendorSettlementLedger },
          {
            path: "products",
            element: (
              <PermissionGuard permission={VIEW_COMMERCE_PRODUCTS} requiredModule="COMMERCE">
                <VendorProductCatalog />
              </PermissionGuard>
            ),
          },
          {
            path: "inventory",
            element: (
              <PermissionGuard permission={VIEW_COMMERCE_INVENTORY} requiredModule="COMMERCE">
                <VendorInventoryLedger />
              </PermissionGuard>
            ),
          },
          { path: "payments", Component: MyPayments },
          { path: "merchant-payments", Component: VendorMerchantPayments },
          { path: "verification", Component: VendorVerification },
          { path: "documents", Component: MyDocuments },
          { path: "ratings", Component: MyRatings },
          { path: "profile", Component: VendorProfile },
          {
            path: "commerce-profile",
            element: (
              <PermissionGuard permission={VIEW_VENDOR_MANAGEMENT} requiredModule="COMMERCE">
                <VendorCommerceProfile />
              </PermissionGuard>
            ),
          },
          {
            path: "commerce-products",
            element: (
              <PermissionGuard permission={VIEW_COMMERCE_PRODUCTS} requiredModule="COMMERCE">
                <CommerceProductCatalog />
              </PermissionGuard>
            ),
          },
          {
            path: "my-commerce-profile",
            element: (
              <PermissionGuard requiredModule="COMMERCE">
                <MyCommerceProfile />
              </PermissionGuard>
            ),
          },
          {
            path: "loyalty-wallet",
            element: (
              <PermissionGuard requiredModule="COMMERCE">
                <LoyaltyWallet />
              </PermissionGuard>
            ),
          },
          {
            path: "my-orders",
            element: (
              <PermissionGuard permission={VIEW_COMMERCE_ORDERS} requiredModule="COMMERCE">
                <MyOrders />
              </PermissionGuard>
            ),
          },
          {
            path: "orders/:orderId/track",
            element: (
              <PermissionGuard permission={VIEW_COMMERCE_ORDERS} requiredModule="COMMERCE">
                <OrderTrackingPage />
              </PermissionGuard>
            ),
          },
          {
            path: "order-management",
            element: (
              <PermissionGuard permission={MANAGE_COMMERCE_ORDERS} requiredModule="COMMERCE">
                <VendorOrderManagement />
              </PermissionGuard>
            ),
          },
          {
            path: "grocery-orders",
            element: (
              <PermissionGuard permission={MANAGE_COMMERCE_ORDERS} requiredModule="COMMERCE">
                <VendorGroceryOrders />
              </PermissionGuard>
            ),
          },
          {
            path: "settlement-management",
            element: (
              <PermissionGuard permission={VIEW_COMMERCE_SETTLEMENTS} requiredModule="COMMERCE">
                <VendorSettlements />
              </PermissionGuard>
            ),
          },
          {
            path: "admin-settlements",
            element: (
              <PermissionGuard permission={VIEW_COMMERCE_SETTLEMENTS} requiredModule="COMMERCE">
                <SettlementManagement />
              </PermissionGuard>
            ),
          },
          {
            path: "commerce-analytics",
            element: (
              <PermissionGuard permission={VIEW_COMMERCE_ANALYTICS} requiredModule="COMMERCE">
                <CommerceAnalyticsDashboard />
              </PermissionGuard>
            ),
          },
          {
            path: "flash-sales",
            element: (
              <PermissionGuard permission={MANAGE_COMMERCE_ORDERS} requiredModule="COMMERCE">
                <FlashSaleManagement />
              </PermissionGuard>
            ),
          },
          {
            path: "vendor-ratings",
            element: (
              <PermissionGuard permission={MANAGE_COMMERCE_ORDERS} requiredModule="COMMERCE">
                <VendorRatingsDashboard />
              </PermissionGuard>
            ),
          },
          {
            path: "dispute-management",
            element: (
              <PermissionGuard permission={MANAGE_COMMERCE_ORDERS} requiredModule="COMMERCE">
                <DisputeManagement />
              </PermissionGuard>
            ),
          },
          {
            path: "commission-rules",
            element: (
              <PermissionGuard permission={MANAGE_COMMERCE_ORDERS} requiredModule="COMMERCE">
                <CommissionRulesManager />
              </PermissionGuard>
            ),
          },
          {
            path: "subscriptions",
            element: <SubscriptionManagement />,
          },
          {
            path: "returns",
            element: <ReturnExchangeManagement />,
          },
          {
            path: "wallet",
            element: <WalletDashboard />,
          },
          {
            path: "bulk-orders",
            element: <BulkOrderManagement />,
          },
          {
            path: "coupon-management",
            element: (
              <PermissionGuard permission={MANAGE_COMMERCE_ORDERS} requiredModule="COMMERCE">
                <CouponManagement />
              </PermissionGuard>
            ),
          },
        ],
      };
