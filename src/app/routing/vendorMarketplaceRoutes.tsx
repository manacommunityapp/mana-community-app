import type { RouteObject } from "react-router";
import { lazyRoute } from "../lazyRoute";
import { PermissionGuard } from "../components/commons/guards/PermissionGuard";
import { BOOK_VENDOR_SERVICE } from "../../constants/permissions";

const ServiceMarketplace = lazyRoute(() => import("../components/vendor/marketplace/ServiceMarketplace"), "ServiceMarketplace");

const VendorProfilePublic = lazyRoute(() => import("../components/vendor/marketplace/VendorProfilePublic"), "VendorProfilePublic");

const BookingFlow = lazyRoute(() => import("../components/vendor/marketplace/BookingFlow"), "BookingFlow");

const MyBookingsResident = lazyRoute(() => import("../components/vendor/marketplace/MyBookingsResident"), "MyBookingsResident");

const FavoriteVendors = lazyRoute(() => import("../components/vendor/marketplace/FavoriteVendors"), "FavoriteVendors");

export const vendorMarketplaceRoutes: RouteObject = {
        path: "vendor-marketplace",
        children: [
          {
            index: true,
            element: <PermissionGuard permission={BOOK_VENDOR_SERVICE} requiredModule="VENDOR_MANAGEMENT"><ServiceMarketplace /></PermissionGuard>,
          },
          {
            path: "vendor/:vendorId",
            element: <PermissionGuard permission={BOOK_VENDOR_SERVICE} requiredModule="VENDOR_MANAGEMENT"><VendorProfilePublic /></PermissionGuard>,
          },
          {
            path: "vendor/:vendorId/book/:serviceId",
            element: <PermissionGuard permission={BOOK_VENDOR_SERVICE} requiredModule="VENDOR_MANAGEMENT"><BookingFlow /></PermissionGuard>,
          },
          {
            path: "my-bookings",
            element: <PermissionGuard permission={BOOK_VENDOR_SERVICE} requiredModule="VENDOR_MANAGEMENT"><MyBookingsResident /></PermissionGuard>,
          },
          {
            path: "favorites",
            element: <PermissionGuard permission={BOOK_VENDOR_SERVICE} requiredModule="VENDOR_MANAGEMENT"><FavoriteVendors /></PermissionGuard>,
          },
        ],
      };
