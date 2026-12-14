import type { RouteObject } from "react-router";
import { lazyRoute } from "../lazyRoute";
import { PermissionGuard } from "../components/commons/guards/PermissionGuard";
import { VIEW_ADMIN, BULK_UPLOAD, MANAGE_COMMUNITIES, MANAGE_ROLES } from "../../constants/permissions";

const AdminAccessManagement = lazyRoute(() => import("../components/admin/AdminAccessManagement"), "AdminAccessManagement");

const BusinessRevenueDashboard = lazyRoute(() => import("../components/admin/BusinessRevenueDashboard"), "BusinessRevenueDashboard");

const SmartDashboard = lazyRoute(() => import("../components/commons/SmartDashboard"), "SmartDashboard");

const AdminHub = lazyRoute(() => import("../components/admin/AdminHub"), "AdminHub");

const ExpensesDashboard = lazyRoute(() => import("../components/finance/ExpensesDashboard"), "ExpensesDashboard");

const AdminCreateUser = lazyRoute(() => import("../components/admin/AdminCreateUser"), "AdminCreateUser");

const AdminBulkUpload = lazyRoute(() => import("../components/admin/AdminBulkUpload"), "AdminBulkUpload");

const AdminVenues = lazyRoute(() => import("../components/admin/AdminVenues"), "AdminVenues");

const AdminCommunity = lazyRoute(() => import("../components/admin/AdminCommunity"), "AdminCommunity");

const AdminRoleManagement = lazyRoute(() => import("../components/admin/AdminRoleManagement"), "AdminRoleManagement");

const AuditTrail = lazyRoute(() => import("../components/admin/AuditTrail"), "AuditTrail");

const EmailTemplateBuilder = lazyRoute(() => import("../components/admin/EmailTemplateBuilder"), "EmailTemplateBuilder");

const EmailTemplatesTab = lazyRoute(() => import("../components/admin/EmailTemplatesTab"), "EmailTemplatesTab");

const PrivacyAdminHub = lazyRoute(() => import("../components/privacy/admin/PrivacyAdminHub"), "PrivacyAdminHub");

const AdminDeletionRequests = lazyRoute(() => import("../components/privacy/admin/AdminDeletionRequests"), "AdminDeletionRequests");

const AdminRetentionPolicies = lazyRoute(() => import("../components/privacy/admin/AdminRetentionPolicies"), "AdminRetentionPolicies");

export const adminRoutes: RouteObject = {
        path: "admin",
        children: [
          { 
            index: true, 
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><AdminHub /></PermissionGuard> 
          },
          { 
            path: "dashboards", 
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><SmartDashboard /></PermissionGuard> 
          },
          {
            path: "business",
            element: <PermissionGuard superAdminOnly><BusinessRevenueDashboard /></PermissionGuard>
          },
          { 
            path: "create-user", 
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><AdminCreateUser /></PermissionGuard> 
          },
          { 
            path: "bulk-upload", 
            element: <PermissionGuard permission={BULK_UPLOAD} requiredModule="ADMIN_HUB"><AdminBulkUpload /></PermissionGuard> 
          },
          { 
            path: "venues", 
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><AdminVenues /></PermissionGuard> 
          },
          { 
            path: "create-community", 
            element: <PermissionGuard permission={MANAGE_COMMUNITIES} requiredModule="ADMIN_HUB"><AdminCommunity /></PermissionGuard> 
          },
          { 
            path: "roles", 
            element: <PermissionGuard permission={MANAGE_ROLES} requiredModule="ADMIN_HUB"><AdminRoleManagement /></PermissionGuard> 
          },
          {
            path: "access-roles",
            element: <PermissionGuard permission={MANAGE_ROLES} requiredModule="ADMIN_HUB"><AdminAccessManagement /></PermissionGuard>
          },
          {
            path: "audit-logs",
            element: <PermissionGuard superAdminOnly><AuditTrail /></PermissionGuard>
          },
          {
            path: "expenses",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><ExpensesDashboard /></PermissionGuard>
          },
          {
            path: "email-gallery",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><EmailTemplatesTab /></PermissionGuard>
          },
          {
            path: "email-templates",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><EmailTemplateBuilder /></PermissionGuard>
          },
          {
            path: "privacy",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><PrivacyAdminHub /></PermissionGuard>
          },
          {
            path: "deletion-requests",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><AdminDeletionRequests /></PermissionGuard>
          },
          {
            path: "retention-policies",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><AdminRetentionPolicies /></PermissionGuard>
          },
        ]
      };
