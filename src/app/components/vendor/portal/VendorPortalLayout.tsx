import { NavLink, Outlet, useLocation } from "react-router";
import {
  LayoutDashboard, Package, Boxes, Briefcase, CalendarCheck, Clock, Wallet,
  FileText, ShieldCheck, Star, UserCircle, ChevronRight, Store, ShoppingBag,
  Tag, BadgeDollarSign, BarChart3, Trophy, Layers, Calendar, Dumbbell, Users,
  Award, Shirt, Zap, Building2, Factory, Truck, type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../../../contexts/AuthContext";
import {
  VIEW_COMMERCE_PRODUCTS, VIEW_COMMERCE_INVENTORY, MANAGE_COMMERCE_ORDERS,
  VIEW_COMMERCE_ANALYTICS, VIEW_COMMERCE_SETTLEMENTS,
} from "../../../../constants/permissions";
import { ModuleSubNav, type ModuleSubNavItem } from "../../commons/layout/ModuleSubNav";

type PortalNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  permission?: string;
  anyPermissions?: string[];
  group?: string;
};

const portalNav: PortalNavItem[] = [
  // Primary inline items
  { to: "/vendor-portal", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/vendor-portal/order-management", label: "Orders", icon: ShoppingBag, permission: MANAGE_COMMERCE_ORDERS },
  { to: "/vendor-portal/bookings", label: "Bookings", icon: CalendarCheck },
  { to: "/vendor-portal/products", label: "Product Catalog", icon: Package, permission: VIEW_COMMERCE_PRODUCTS },
  { to: "/vendor-portal/services", label: "My Services", icon: Briefcase },
  { to: "/vendor-portal/settlement-management", label: "Settlements", icon: BadgeDollarSign, permission: VIEW_COMMERCE_SETTLEMENTS },
  { to: "/vendor-portal/commerce-analytics", label: "Analytics", icon: BarChart3, permission: VIEW_COMMERCE_ANALYTICS },

  // Grouped overflow: Commerce & Availability
  { to: "/vendor-portal/inventory", label: "Inventory", icon: Boxes, permission: VIEW_COMMERCE_INVENTORY, group: "Commerce & Catalog" },
  { to: "/vendor-portal/grocery-orders", label: "Grocery Orders", icon: ShoppingBag, permission: MANAGE_COMMERCE_ORDERS, group: "Commerce & Catalog" },
  { to: "/vendor-portal/flash-sales", label: "Offers", icon: Tag, permission: MANAGE_COMMERCE_ORDERS, group: "Commerce & Catalog" },
  { to: "/vendor-portal/availability", label: "Availability", icon: Clock, group: "Commerce & Catalog" },

  // Grouped overflow: Sports Business
  { to: "/vendor-portal/sports", label: "Sports Business", icon: Trophy, group: "Sports Business" },
  { to: "/vendor-portal/sports/venues", label: "Venues & Courts", icon: Layers, group: "Sports Business" },
  { to: "/vendor-portal/sports/calendar", label: "Court Calendar", icon: Calendar, group: "Sports Business" },
  { to: "/vendor-portal/sports/bookings", label: "Sports Bookings", icon: CalendarCheck, group: "Sports Business" },
  { to: "/vendor-portal/sports/pricing", label: "Court Pricing", icon: BadgeDollarSign, group: "Sports Business" },
  { to: "/vendor-portal/sports/coaching", label: "Coaches & Batches", icon: Dumbbell, group: "Sports Business" },
  { to: "/vendor-portal/sports/memberships", label: "Students & Roster", icon: Users, group: "Sports Business" },
  { to: "/vendor-portal/sports/events", label: "Events & Leagues", icon: Award, group: "Sports Business" },
  { to: "/vendor-portal/sports/suppliers", label: "Sports Supplies", icon: Shirt, group: "Sports Business" },
  { to: "/vendor-portal/sports/intelligence", label: "Sports Intelligence", icon: Zap, group: "Sports Business" },
  { to: "/vendor-portal/sports/branches", label: "Multi-Venue Hub", icon: Building2, group: "Sports Business" },

  // Grouped overflow: Fresh Ops
  { to: "/vendor-portal/fresh/capabilities", label: "Fresh Capabilities", icon: ShieldCheck, group: "Fresh & Kitchen Ops" },
  { to: "/vendor-portal/fresh/staff", label: "Vendor Staff", icon: Users, group: "Fresh & Kitchen Ops" },
  { to: "/vendor-portal/fresh/catalog", label: "Fresh Catalog & Pricing", icon: Package, group: "Fresh & Kitchen Ops" },
  { to: "/vendor-portal/fresh/production", label: "Fresh Production & QC", icon: Factory, group: "Fresh & Kitchen Ops" },
  { to: "/vendor-portal/fresh/dispatch", label: "Fresh Route Dispatch", icon: Truck, group: "Fresh & Kitchen Ops" },
  { to: "/vendor-portal/fresh/settlements", label: "Fresh Settlements", icon: BadgeDollarSign, group: "Fresh & Kitchen Ops" },
  { to: "/vendor-portal/production-capacity", label: "Kitchen Capacity", icon: Layers, group: "Fresh & Kitchen Ops" },

  // Grouped overflow: Finance & Business Profile
  { to: "/vendor-portal/payments", label: "Payments", icon: Wallet, group: "Finance & Profile" },
  { to: "/vendor-portal/merchant-payments", label: "Merchant Payments", icon: Store, group: "Finance & Profile" },
  { to: "/vendor-portal/verification", label: "Verification", icon: ShieldCheck, group: "Finance & Profile" },
  { to: "/vendor-portal/documents", label: "Documents", icon: FileText, group: "Finance & Profile" },
  { to: "/vendor-portal/ratings", label: "Ratings", icon: Star, group: "Finance & Profile" },
  { to: "/vendor-portal/profile", label: "Business Profile", icon: UserCircle, group: "Finance & Profile" },
];

export function VendorPortalLayout() {
  const location = useLocation();
  const { hasPermission, isSuperAdmin } = useAuth();
  const visibleNav = portalNav.filter((item) => {
    if (isSuperAdmin) return true;
    if (item.permission && !hasPermission(item.permission)) return false;
    if (item.anyPermissions && !item.anyPermissions.some(hasPermission)) return false;
    return true;
  });

  const activeItem = visibleNav.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  const subNavItems: ModuleSubNavItem[] = visibleNav.map((item) => ({
    id: item.to,
    label: item.label,
    to: item.to,
    icon: item.icon,
    group: item.group,
  }));

  const isNavItemActive = (item: ModuleSubNavItem) => {
    const match = visibleNav.find((v) => v.to === item.to);
    return match?.end ? location.pathname === item.to : location.pathname.startsWith(item.to);
  };

  return (
    <div className="min-h-screen font-sans text-[#0d0d2b]">
      {/* Top Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-black tracking-tight m-0 mb-0">
              Vendor<span className="text-indigo-600">Portal</span>
            </h3>
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider m-0">
              Commerce & Services Business Hub
            </p>
          </div>
        </div>

        {/* Breadcrumb */}
        {activeItem && (
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#6b7094]">
            <NavLink to="/" className="hover:underline hover:text-indigo-600 transition-colors">
              Home
            </NavLink>
            <ChevronRight className="w-3 h-3 text-slate-300" />
            <NavLink to="/vendor-portal" className="hover:underline font-semibold transition-colors">
              Vendor Portal
            </NavLink>
            <ChevronRight className="w-3 h-3 text-slate-300" />
            <NavLink to={activeItem.to} className="text-indigo-600 font-bold hover:underline">
              {activeItem.label}
            </NavLink>
          </div>
        )}
      </div>

      {/* Grouped Navigation Tabs with Overflow Menu */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 shadow-xs">
        <ModuleSubNav
          items={subNavItems}
          isActive={isNavItemActive}
          maxInline={7}
          ariaLabel="Vendor portal sections"
        />
      </div>

      {/* Page Content */}
      <div className="max-w-7xl mx-auto p-4 sm:p-6">
        <Outlet />
      </div>
    </div>
  );
}
