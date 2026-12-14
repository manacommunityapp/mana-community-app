import type { RouteObject } from "react-router";
import { lazyRoute } from "../lazyRoute";
import { PermissionGuard } from "../components/commons/guards/PermissionGuard";
import { VIEW_SERVICE_CATALOG, VIEW_SERVICE_REQUESTS, MANAGE_SERVICE_CATALOG } from "../../constants/permissions";

// CPN (Community Professional Network) modules


// Service Platform pages
const ServicesLayout = lazyRoute(() => import("../components/services/ServicesLayout"), "ServicesLayout");

const ServiceBrowse = lazyRoute(() => import("../components/services/ServiceBrowse"), "ServiceBrowse");

const MyRequests = lazyRoute(() => import("../components/services/MyRequests"), "MyRequests");

const ProviderDashboard = lazyRoute(() => import("../components/services/ProviderDashboard"), "ProviderDashboard");

const AdminServices = lazyRoute(() => import("../components/services/AdminServices"), "AdminServices");

const InstaHelp = lazyRoute(() => import("../components/services/InstaHelp"), "InstaHelp");

const InteriorsMarketplace = lazyRoute(() => import("../components/services/InteriorsMarketplace"), "InteriorsMarketplace");

const InteriorProjects = lazyRoute(() => import("../components/services/InteriorProjects"), "InteriorProjects");

const InteriorVendors = lazyRoute(() => import("../components/services/InteriorVendors"), "InteriorVendors");

export const servicesRoutes: RouteObject = {
        path: "services",
        element: <PermissionGuard permission={VIEW_SERVICE_CATALOG} requiredModule="SERVICE_PLATFORM"><ServicesLayout /></PermissionGuard>,
        children: [
          { index: true, Component: ServiceBrowse },
          { path: "interiors", Component: InteriorsMarketplace },
            { path: "interiors/vendors", Component: InteriorVendors },
          { path: "interiors/projects", Component: InteriorProjects },
          { path: "interiors/projects/:id", Component: InteriorProjects },
          {
            path: "requests",
            element: <PermissionGuard permission={VIEW_SERVICE_REQUESTS} requiredModule="SERVICE_PLATFORM"><MyRequests /></PermissionGuard>,
          },
          {
            path: "requests/:id",
            element: <PermissionGuard permission={VIEW_SERVICE_REQUESTS} requiredModule="SERVICE_PLATFORM"><MyRequests /></PermissionGuard>,
          },
          { path: "insta-help", Component: InstaHelp },
          { path: "provider", Component: ProviderDashboard },
          {
            path: "admin",
            element: <PermissionGuard permission={MANAGE_SERVICE_CATALOG} requiredModule="SERVICE_PLATFORM"><AdminServices /></PermissionGuard>,
          },
        ],
      };
