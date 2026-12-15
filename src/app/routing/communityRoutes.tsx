import type { RouteObject } from "react-router";
import { lazyRoute } from "../lazyRoute";
import { PermissionGuard } from "../components/commons/guards/PermissionGuard";
import { VIEW_ADMIN, MANAGE_RESOURCES } from "../../constants/permissions";
import { GeneratorMaintenanceDashboard, WaterMaintenanceDashboard } from "./shared";

const InventoryDashboard = lazyRoute(() => import("../components/inventory/InventoryDashboard"), "InventoryDashboard");

const InventoryManagement = lazyRoute(() => import("../components/inventory/InventoryManagement"), "InventoryManagement");

// Community Management grouped pages
const ProcurementDashboard = lazyRoute(() => import("../components/community/ProcurementDashboard"), "ProcurementDashboard");

const MaintenanceDashboard = lazyRoute(() => import("../components/community/MaintenanceDashboard"), "MaintenanceDashboard");

const AssetAuditDashboard = lazyRoute(() => import("../components/community/AssetAuditDashboard"), "AssetAuditDashboard");

const ResourceAdmin = lazyRoute(() => import("../components/bookings/admin/ResourceAdmin"), "ResourceAdmin");

export const communityRoutes: RouteObject = {
        path: "community",
        children: [
          {
            path: "inventory",
            element: <PermissionGuard requiredModule="COMMUNITY_MGMT"><InventoryDashboard /></PermissionGuard>
          },
          {
            path: "inventory-management",
            element: <PermissionGuard requiredModule="COMMUNITY_MGMT"><InventoryManagement /></PermissionGuard>
          },
          {
            path: "procurement",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><ProcurementDashboard /></PermissionGuard>
          },
          {
            path: "maintenance",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><MaintenanceDashboard /></PermissionGuard>
          },
          {
            path: "generator-maintenance",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><GeneratorMaintenanceDashboard /></PermissionGuard>
          },
          {
            path: "water-maintenance",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><WaterMaintenanceDashboard /></PermissionGuard>
          },
          {
            path: "audit",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><AssetAuditDashboard /></PermissionGuard>
          },
          {
            path: "resource-booking",
            element: <PermissionGuard permission={MANAGE_RESOURCES} requiredModule="BOOKINGS"><ResourceAdmin /></PermissionGuard>
          }
        ]
      };
