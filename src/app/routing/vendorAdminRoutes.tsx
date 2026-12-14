import type { RouteObject } from "react-router";
import { lazyRoute } from "../lazyRoute";
import { PermissionGuard } from "../components/commons/guards/PermissionGuard";
import { MANAGE_VENDORS, MANAGE_WORK_ORDERS, MANAGE_CONTRACTS, MANAGE_VENDOR_PAYMENTS, VIEW_VENDOR_ANALYTICS, VIEW_COMMERCE_VENDORS, VIEW_COMMERCE_PRODUCTS, MANAGE_COMMERCE_ORDERS } from "../../constants/permissions";
import { CommerceProductCatalog, FreshDispatchRoutingHub, FreshFulfilmentOrderDesk, FreshVendorSettlementLedger, VendorOrderManagement } from "./shared";

// Vendor Management System pages
const VendorAdminLayout = lazyRoute(() => import("../components/vendor/admin/VendorAdminLayout"), "VendorAdminLayout");

const VendorAdminDashboard = lazyRoute(() => import("../components/vendor/admin/VendorDashboard"), "VendorDashboard");

const VendorDirectory = lazyRoute(() => import("../components/vendor/admin/VendorDirectory"), "VendorDirectory");

const VendorRegistrations = lazyRoute(() => import("../components/vendor/admin/VendorRegistrations"), "VendorRegistrations");

const VendorCategories = lazyRoute(() => import("../components/vendor/admin/VendorCategories"), "VendorCategories");

const WorkOrdersManagement = lazyRoute(() => import("../components/vendor/admin/WorkOrdersManagement"), "WorkOrdersManagement");

const ContractsManagement = lazyRoute(() => import("../components/vendor/admin/ContractsManagement"), "ContractsManagement");

const PaymentsManagement = lazyRoute(() => import("../components/vendor/admin/PaymentsManagement"), "PaymentsManagement");

const VendorAnalytics = lazyRoute(() => import("../components/vendor/admin/VendorAnalytics"), "VendorAnalytics");

const CommerceVendorDirectory = lazyRoute(() => import("../components/commerce/vendors/CommerceVendorDirectory"), "CommerceVendorDirectory");

const FreshVendorVerificationHub = lazyRoute(() => import("../components/fresh/admin/FreshVendorVerificationHub"), "FreshVendorVerificationHub");

const FreshAdminDashboard = lazyRoute(() => import("../components/fresh/admin/FreshAdminDashboard"));

const FreshPricingApprovalHub = lazyRoute(() => import("../components/fresh/admin/FreshPricingApprovalHub"));

export const vendorAdminRoutes: RouteObject = {
        path: "vendor-admin",
        element: <PermissionGuard permission={MANAGE_VENDORS} requiredModule="VENDOR_MANAGEMENT"><VendorAdminLayout /></PermissionGuard>,
        children: [
          { index: true, Component: VendorAdminDashboard },
          { path: "vendors", Component: VendorDirectory },
          { path: "registrations", element: <PermissionGuard permission={MANAGE_VENDORS}><VendorRegistrations /></PermissionGuard> },
          { path: "fresh", Component: FreshAdminDashboard },
          { path: "fresh/dashboard", Component: FreshAdminDashboard },
          { path: "fresh-dashboard", Component: FreshAdminDashboard },
          { path: "fresh-capabilities", Component: FreshVendorVerificationHub },
          { path: "fresh/capabilities", Component: FreshVendorVerificationHub },
          { path: "fresh/pricing", Component: FreshPricingApprovalHub },
          { path: "fresh-pricing", Component: FreshPricingApprovalHub },
          { path: "fresh/dispatch", Component: FreshDispatchRoutingHub },
          { path: "fresh-dispatch", Component: FreshDispatchRoutingHub },
          { path: "fresh/fulfilment", Component: FreshFulfilmentOrderDesk },
          { path: "fresh-fulfilment", Component: FreshFulfilmentOrderDesk },
          { path: "fresh/settlements", Component: FreshVendorSettlementLedger },
          { path: "fresh-settlements", Component: FreshVendorSettlementLedger },
          { path: "categories", element: <PermissionGuard permission={MANAGE_VENDORS}><VendorCategories /></PermissionGuard> },
          { path: "work-orders", element: <PermissionGuard permission={MANAGE_WORK_ORDERS}><WorkOrdersManagement /></PermissionGuard> },
          { path: "contracts", element: <PermissionGuard permission={MANAGE_CONTRACTS}><ContractsManagement /></PermissionGuard> },
          { path: "payments", element: <PermissionGuard permission={MANAGE_VENDOR_PAYMENTS}><PaymentsManagement /></PermissionGuard> },
          { path: "analytics", element: <PermissionGuard permission={VIEW_VENDOR_ANALYTICS}><VendorAnalytics /></PermissionGuard> },
          {
            path: "commerce-vendors",
            element: (
              <PermissionGuard permission={VIEW_COMMERCE_VENDORS} requiredModule="COMMERCE">
                <CommerceVendorDirectory />
              </PermissionGuard>
            ),
          },
          {
            path: "commerce-catalog",
            element: (
              <PermissionGuard permission={VIEW_COMMERCE_PRODUCTS} requiredModule="COMMERCE">
                <CommerceProductCatalog />
              </PermissionGuard>
            ),
          },
          {
            path: "commerce-orders",
            element: (
              <PermissionGuard permission={MANAGE_COMMERCE_ORDERS} requiredModule="COMMERCE">
                <VendorOrderManagement />
              </PermissionGuard>
            ),
          },
        ],
      };
