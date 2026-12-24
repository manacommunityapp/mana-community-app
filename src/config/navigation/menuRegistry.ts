import type { ComponentType } from "react";
import {
  Users, Package, Store, Briefcase, Trophy, CalendarDays, UserCircle, ShieldCheck,
  MessageCircle, Layers, Gauge, Truck, Landmark, FileText, BarChart3, Receipt,
  ClipboardList, Shield, Megaphone, Building2, Headphones, Vote, Server, Sparkles,
  Home, HeartHandshake, ShieldAlert, ShoppingBag, Compass, CreditCard, GraduationCap,
  Tag, Heart, Stethoscope, Wallet, Car, PieChart, CalendarClock, HeartPulse,
  Calendar, ShoppingCart, Smartphone, Film, Gem, Calculator, Activity, WifiOff,
  Bus, UsersRound, Wrench, Bell, Lock,
} from "lucide-react";
import { isModuleEnabledForUser } from "../../constants/modules";
import {
  VIEW_FEED, VIEW_SPORTS_MENU, VIEW_MARKETPLACE, VIEW_JOBS, VIEW_EVENTS,
  VIEW_ADMIN, VIEW_VISITORS, VIEW_SAFETY, VIEW_NOTICES, VIEW_AMENITIES,
  VIEW_TICKETS, VIEW_POLLS, REGISTER_EVENT, VIEW_EVENT_GALLERY, VIEW_HOME_SERVICE,
  VIEW_EMERGENCY, VIEW_GROUP_BUYING, VIEW_TRIPS, VIEW_DISCOVER, VIEW_MAINTENANCE_DUES,
  PAY_MAINTENANCE_DUES, VIEW_PARKING, MANAGE_RESOURCES, VIEW_HRM, MANAGE_VENDORS,
  VIEW_SERVICE_CATALOG,
} from "../../constants/permissions";
import { CommModerationIcon } from "../../app/components/comm/CommModerationIcon";
import type { MenuRolePermissionResponse } from "../../types/api";

export type MenuWorkspace = "all" | "resident" | "operations" | "vendor";

export interface MenuAccessRule {
  /** Community module key(s) from CANONICAL_MODULES. */
  module?: string | string[];
  /** Backend menuKey in user.menuPermissions[]. */
  menuKey?: string;
  /** Alternative menuKeys accepted in Tier 1 (e.g. social-hub aliases). */
  menuKeyAliases?: string[];
  /** Legacy/granular permissions accepted in Tier 2 fallback. */
  anyPermissions?: string[];
  /** Also permit when user is any admin role in Tier 2 fallback. */
  allowAnyAdminFallback?: boolean;
  /** Also permit when user is community/system admin in Tier 2 fallback. */
  allowAdminFallback?: boolean;
  /** When true (and module gate passed), visible if menuPermissions is empty. */
  defaultVisibleWhenModuleEnabled?: boolean;
  /** Restrict strictly to SUPER_ADMIN. */
  superAdminOnly?: boolean;
  /** Restrict strictly to admin roles. */
  adminOnly?: boolean;
  /** Restrict strictly to VENDOR role (matches Layout.tsx Supplier Quotations rule). */
  strictVendorRoleOnly?: boolean;
  /** Restrict to vendor or admin roles. */
  vendorPortalRole?: boolean;
  /** SuperAdmin bypasses community module check for core admin tools. */
  allowSuperAdminModuleBypass?: boolean;
}

export interface MenuItemDef {
  id: string;
  label: string;
  desc: string;
  icon: ComponentType<{ className?: string }>;
  to: string;
  end?: boolean;
  badge?: string;
  keywords: string;
  category: string;
  color: string;
  bg: string;
  workspaces: Exclude<MenuWorkspace, "all">[];
  /** Show in the primary sidebar section; false = search/launcher/contextual only. */
  showInSidebar?: boolean;
  /** Default pinned item IDs for the compact "Pinned" quick-access group. */
  pinnedByDefault?: boolean;
  /** Action ID for non-route modals (e.g. "directory"). */
  actionId?: "directory";
  access: MenuAccessRule;
}

export interface MenuSectionDef {
  id: string;
  title: string;
  /** Collapsible group renders as an accordion in the sidebar. */
  collapsible?: boolean;
  /** Route prefix used to auto-expand collapsible groups (e.g. "/community"). */
  activePrefix?: string;
  /** Collapsed icon for icon-rail mode on collapsible groups. */
  groupIcon?: ComponentType<{ className?: string }>;
  /** Admin section styling/divider. */
  isAdminSection?: boolean;
  items: MenuItemDef[];
}

export interface MenuVisibilityContext {
  communityId?: number | null;
  enabledModules?: string[];
  permissions: string[];
  menuPermissions?: MenuRolePermissionResponse[];
  role?: string;
  roles?: string[];
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isAnyAdmin: boolean;
  isVendor?: boolean;
}

export const MENU_SECTIONS: MenuSectionDef[] = [
  {
    id: "core",
    title: "Core & Safety",
    items: [
      {
        id: "core.feed",
        label: "Community Feed",
        desc: "Posts, conversations & updates",
        icon: Users,
        to: "/",
        end: true,
        keywords: "feed home timeline posts updates discussions",
        category: "Core & Safety",
        color: "text-blue-600",
        bg: "bg-blue-50",
        workspaces: ["resident", "operations", "vendor"],
        showInSidebar: true,
        pinnedByDefault: true,
        access: {
          module: "COMMUNITY_FEED",
          menuKey: "community-feed",
          anyPermissions: [VIEW_FEED],
        },
      },
      {
        id: "core.my-dashboard",
        label: "My Dashboard",
        desc: "Personal summary, dues, bookings & quick actions",
        icon: Gauge,
        to: "/my-dashboard",
        keywords: "dashboard summary overview home personal",
        category: "Core & Safety",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["resident"],
        showInSidebar: false,
        access: { defaultVisibleWhenModuleEnabled: true },
      },
      {
        id: "core.chat",
        label: "Community Chat",
        desc: "Direct & group conversations with neighbours",
        icon: MessageCircle,
        to: "/chat",
        badge: "Live",
        keywords: "chat messages dm group talk neighbours",
        category: "Core & Safety",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["resident", "operations", "vendor"],
        showInSidebar: true,
        pinnedByDefault: true,
        access: {
          module: "COMMUNITY_FEED",
          menuKey: "community-feed",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "core.safety",
        label: "Safety & Security",
        desc: "Live ANPR, boom barrier, patrols & staff passes",
        icon: ShieldCheck,
        to: "/safety",
        keywords: "safety security gate guard barrier anpr vehicles staff incident",
        category: "Core & Safety",
        color: "text-emerald-700",
        bg: "bg-emerald-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: ["VISITORS", "SAFETY"],
          menuKey: "safety",
          anyPermissions: [VIEW_SAFETY, VIEW_VISITORS],
          allowAnyAdminFallback: true,
        },
      },
      {
        id: "core.smart-gates",
        label: "Smart Gates",
        desc: "Real-time gate telemetry, contactless entry & QR access",
        icon: ShieldCheck,
        to: "/access/turnstiles",
        badge: "Live",
        keywords: "gates turnstiles qr barrier access security telemetry",
        category: "Core & Safety",
        color: "text-cyan-700",
        bg: "bg-cyan-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: ["VISITORS", "SAFETY"],
          menuKey: "smart-gates",
          anyPermissions: [VIEW_SAFETY, VIEW_VISITORS],
          allowAnyAdminFallback: true,
        },
      },
      {
        id: "core.emergency",
        label: "Emergency SOS",
        desc: "Medical, fire, lift & security emergency alarms",
        icon: ShieldAlert,
        to: "/emergency",
        badge: "24/7",
        keywords: "emergency sos medical fire ambulance lift police alarm",
        category: "Core & Safety",
        color: "text-red-600",
        bg: "bg-red-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: "EMERGENCY",
          menuKey: "emergency",
          anyPermissions: [VIEW_EMERGENCY],
        },
      },
      {
        id: "core.child-approvals",
        label: "Child Exit Approvals",
        desc: "Approve and audit child exit requests at security gates",
        icon: ShieldCheck,
        to: "/child/approvals",
        keywords: "child exit security gate approval kids",
        category: "Core & Safety",
        color: "text-amber-600",
        bg: "bg-amber-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: ["EMERGENCY", "VISITORS", "SAFETY"],
          menuKey: "emergency",
          anyPermissions: [VIEW_EMERGENCY, VIEW_SAFETY, VIEW_VISITORS],
          allowAnyAdminFallback: true,
        },
      },
      {
        id: "core.commute",
        label: "Community Rides",
        desc: "Shared carpooling, commute pools & route discovery",
        icon: Car,
        to: "/commute",
        keywords: "rides carpool commute travel lift transport share pool",
        category: "Core & Safety",
        color: "text-sky-600",
        bg: "bg-sky-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "TRIPS",
          menuKey: "commute",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "core.school-bus",
        label: "School Bus Tracker",
        desc: "Live GPS tracking & stop ETA alerts for school buses",
        icon: Bus,
        to: "/school-bus",
        keywords: "school bus gps tracking kids transport route",
        category: "Core & Safety",
        color: "text-amber-600",
        bg: "bg-amber-50",
        workspaces: ["resident"],
        showInSidebar: false,
        access: {
          module: "TRIPS",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
    ],
  },
  {
    id: "living",
    title: "Living & Facilities",
    items: [
      {
        id: "living.calendar",
        label: "Community Calendar",
        desc: "Unified calendar for events, meetings & schedules",
        icon: Calendar,
        to: "/calendar",
        badge: "NEW",
        keywords: "calendar schedule dates events meetings",
        category: "Living & Facilities",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: "EVENTS",
          menuKey: "calendar",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "living.notices",
        label: "Notices",
        desc: "Official management notifications & circulars",
        icon: Megaphone,
        to: "/notices",
        keywords: "notices circulars announcements broadcast alerts news",
        category: "Living & Facilities",
        color: "text-rose-600",
        bg: "bg-rose-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        pinnedByDefault: true,
        access: {
          module: "NOTICES",
          menuKey: "notices",
          anyPermissions: [VIEW_NOTICES],
        },
      },
      {
        id: "living.mana-pay",
        label: "Mana Pay",
        desc: "UPI, society dues, utility payments & wallet",
        icon: CreditCard,
        to: "/pay",
        badge: "UPI",
        keywords: "pay upi payments wallet dues checkout",
        category: "Living & Facilities",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["resident"],
        showInSidebar: true,
        pinnedByDefault: true,
        access: {
          module: ["FINANCE_MGMT", "PAYMENTS", "MANA_PAY"],
          menuKey: "mana-pay",
          anyPermissions: [VIEW_MAINTENANCE_DUES, PAY_MAINTENANCE_DUES, VIEW_ADMIN],
          allowAnyAdminFallback: true,
        },
      },
      {
        id: "living.recharge",
        label: "Mobile Recharge",
        desc: "Prepaid, postpaid & DTH bill recharges",
        icon: Smartphone,
        to: "/recharge",
        badge: "NEW",
        keywords: "mobile recharge prepaid postpaid dth bbps",
        category: "Living & Facilities",
        color: "text-sky-600",
        bg: "bg-sky-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: ["PAYMENTS", "MANA_PAY", "FINANCE_MGMT"],
          menuKey: "recharge",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "living.bookings",
        label: "Bookings",
        desc: "Clubhouse, sports courts & hall reservations",
        icon: Building2,
        to: "/bookings",
        keywords: "bookings amenities facilities clubhouse court slots reservation",
        category: "Living & Facilities",
        color: "text-cyan-600",
        bg: "bg-cyan-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        pinnedByDefault: true,
        access: {
          module: "BOOKINGS",
          menuKey: "amenity-booking",
          anyPermissions: [VIEW_AMENITIES],
        },
      },
      {
        id: "living.vehicle-care",
        label: "Vehicle Care",
        desc: "Doorstep car wash, detailing & servicing",
        icon: Car,
        to: "/vehicle-care",
        badge: "Wash",
        keywords: "vehicle car wash cleaning detailing servicing",
        category: "Living & Facilities",
        color: "text-blue-600",
        bg: "bg-blue-50",
        workspaces: ["resident", "vendor"],
        showInSidebar: true,
        access: {
          module: "HOME_SERVICES",
          menuKey: "vehicle-care",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "living.parking",
        label: "Parking & Vehicles",
        desc: "Slots, vehicle whitelist, spot marketplace & ANPR gate",
        icon: Car,
        to: "/parking",
        keywords: "parking vehicle car slot basement ev charging spot anpr barrier sticker",
        category: "Living & Facilities",
        color: "text-blue-600",
        bg: "bg-blue-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: ["PARKING", "VISITORS"],
          menuKey: "parking",
          anyPermissions: [VIEW_PARKING, VIEW_VISITORS],
          allowAnyAdminFallback: true,
        },
      },
      {
        id: "living.helpdesk",
        label: "Smart Helpdesk",
        desc: "Maintenance issues, complaints & SLA tracking",
        icon: Headphones,
        to: "/helpdesk-smart",
        keywords: "helpdesk support maintenance ticket issue electrician plumber complaint",
        category: "Living & Facilities",
        color: "text-orange-600",
        bg: "bg-orange-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        pinnedByDefault: true,
        access: {
          module: "HELPDESK",
          menuKey: "helpdesk",
          anyPermissions: [VIEW_TICKETS],
        },
      },
      {
        id: "living.maintenance-dues",
        label: "Maintenance Dues",
        desc: "Society maintenance invoices, payment receipts & ledger",
        icon: CreditCard,
        to: "/finance/maintenance",
        keywords: "maintenance dues payments bills invoices finance receipts pay society fees",
        category: "Living & Facilities",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: "FINANCE_MGMT",
          menuKey: "maintenance-dues",
          anyPermissions: [VIEW_MAINTENANCE_DUES],
          allowAnyAdminFallback: true,
        },
      },
      {
        id: "living.supplier-quotations",
        label: "Supplier Quotations",
        desc: "Respond to community RFQs & submit vendor quotes",
        icon: Truck,
        to: "/vendor/procurement/quotations",
        keywords: "supplier quotations rfq vendor procurement bids",
        category: "Living & Facilities",
        color: "text-amber-600",
        bg: "bg-amber-50",
        workspaces: ["vendor"],
        showInSidebar: true,
        access: {
          module: ["VENDOR_MANAGEMENT", "COMMUNITY_MGMT"],
          menuKey: "supplier-quotations",
          strictVendorRoleOnly: true,
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "living.bills-autopay",
        label: "Bills & Autopay",
        desc: "Recurring utility bills, BBPS & autopay mandates",
        icon: CalendarClock,
        to: "/finance/bills",
        badge: "CRED",
        keywords: "bills autopay electricity water gas broadband bbps",
        category: "Living & Facilities",
        color: "text-violet-600",
        bg: "bg-violet-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "FINANCE_MGMT",
          menuKey: "bills-autopay",
          anyPermissions: [VIEW_MAINTENANCE_DUES, PAY_MAINTENANCE_DUES],
          allowAnyAdminFallback: true,
        },
      },
      {
        id: "living.my-money",
        label: "My Money",
        desc: "Private personal accounts, budgets, goals & receipts vault",
        icon: Wallet,
        to: "/my-money",
        keywords: "finance money budget personal accounts salary spending expense networth goals receipts",
        category: "Living & Facilities",
        color: "text-teal-600",
        bg: "bg-teal-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: ["PERSONAL_FINANCE", "FINANCE_MGMT"],
          menuKey: "my-money",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "living.my-money-analytics",
        label: "My Money Analytics",
        desc: "Personal spending trends, budgets, dues and shared expenses",
        icon: BarChart3,
        to: "/analytics/my-money",
        keywords: "analytics my money personal finance trends budgets splits dues",
        category: "Living & Facilities",
        color: "text-teal-600",
        bg: "bg-teal-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: ["PERSONAL_FINANCE", "FINANCE_MGMT"],
          menuKey: "my-money",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "living.cpos",
        label: "Property OS (CPOS)",
        desc: "Property portfolio, occupancy, CRM pipeline & leases",
        icon: Home,
        to: "/cpos",
        badge: "CPOS",
        keywords: "cpos property os real estate crm leads occupancy leases",
        category: "Living & Facilities",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "CPOS",
          menuKey: "cpos",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "living.visitors",
        label: "Visitors",
        desc: "Guest approvals, entry passes & logs",
        icon: Shield,
        to: "/visitors",
        keywords: "visitors guest gate security pass vehicle parking entry",
        category: "Living & Facilities",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        pinnedByDefault: true,
        access: {
          module: "VISITORS",
          menuKey: "visitors",
          anyPermissions: [VIEW_VISITORS],
        },
      },
      {
        id: "living.iot-meters",
        label: "IoT Smart Metering",
        desc: "Water & electricity telemetry & consumption",
        icon: Activity,
        to: "/iot/meters",
        keywords: "iot meters water electricity telemetry smart consumption",
        category: "Living & Facilities",
        color: "text-cyan-600",
        bg: "bg-cyan-50",
        workspaces: ["operations"],
        showInSidebar: false,
        access: {
          module: ["IOT_MGMT", "COMMUNITY_MGMT"],
          menuKey: "iot-meters",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
    ],
  },
  {
    id: "social",
    title: "Community & Lifestyle",
    items: [
      {
        id: "social.discover",
        label: "Community Discover",
        desc: "Personalized recommendations & skill graph",
        icon: Sparkles,
        to: "/discover",
        keywords: "discover graph recommendations skills neighbors matching",
        category: "Community & Lifestyle",
        color: "text-violet-600",
        bg: "bg-violet-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "DISCOVER",
          menuKey: "discover",
          anyPermissions: [VIEW_DISCOVER],
        },
      },
      {
        id: "social.directory",
        label: "Community Directory",
        desc: "Leadership, committees & emergency contacts",
        icon: UsersRound,
        to: "#directory",
        actionId: "directory",
        keywords: "directory contacts management committee resident phone numbers",
        category: "Community & Lifestyle",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["resident", "operations"],
        showInSidebar: false,
        access: {
          module: ["COMMUNITY_FEED", "DIRECTORY", "COMMUNITY_MGMT"],
          menuKey: "directory",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "social.health",
        label: "Mana Health",
        desc: "Doctors, appointments, clinic bookings & health records",
        icon: Stethoscope,
        to: "/health",
        badge: "New",
        keywords: "health doctor clinic hospital appointment medicine prescription records lab test",
        category: "Community & Lifestyle",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "HEALTH",
          menuKey: "health",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "social.wellness",
        label: "Health Buddy",
        desc: "Meals, workouts, water, steps & wellness challenges",
        icon: HeartPulse,
        to: "/wellness",
        badge: "New",
        keywords: "wellness fitness workout calories diet steps water buddy",
        category: "Community & Lifestyle",
        color: "text-rose-600",
        bg: "bg-rose-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "HEALTH",
          menuKey: "health-buddy",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "social.healthguard",
        label: "Mana HealthGuard",
        desc: "Connected health alerts, ambulance dispatch & responders",
        icon: ShieldAlert,
        to: "/healthguard",
        badge: "SOS",
        keywords: "healthguard ambulance emergency responder wearable alerts",
        category: "Community & Lifestyle",
        color: "text-red-600",
        bg: "bg-red-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: "HEALTH",
          menuKey: "healthguard",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "social.insurance",
        label: "Mana Insurance",
        desc: "Policy vault, coverage comparisons & claims assistance",
        icon: ShieldCheck,
        to: "/insurance",
        badge: "New",
        keywords: "insurance health life motor policy claims",
        category: "Community & Lifestyle",
        color: "text-teal-600",
        bg: "bg-teal-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "INSURANCE",
          menuKey: "insurance",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "social.sports",
        label: "Sports",
        desc: "Tournaments, schedule, auctions & stats",
        icon: Trophy,
        to: "/sports",
        keywords: "sports games matches tournaments auction cricket badminton",
        category: "Community & Lifestyle",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        pinnedByDefault: true,
        access: {
          module: "SPORTS",
          menuKey: "sports",
          anyPermissions: [VIEW_SPORTS_MENU],
        },
      },
      {
        id: "social.events",
        label: "Events",
        desc: "Festivals, registrations & gate passes",
        icon: CalendarDays,
        to: "/events",
        keywords: "events festivals celebrations registration schedule passes tickets",
        category: "Community & Lifestyle",
        color: "text-pink-600",
        bg: "bg-pink-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        pinnedByDefault: true,
        access: {
          module: "EVENTS",
          menuKey: "events",
          anyPermissions: [VIEW_EVENTS, REGISTER_EVENT, VIEW_EVENT_GALLERY],
          allowAdminFallback: true,
        },
      },
      {
        id: "social.movies",
        label: "Movie Night",
        desc: "Open air screenings, movie votes & cinema schedules",
        icon: Film,
        to: "/movies",
        badge: "Cinema",
        keywords: "movies cinema film screening show night entertainment tickets",
        category: "Community & Lifestyle",
        color: "text-pink-600",
        bg: "bg-pink-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: ["ENTERTAINMENT", "MOVIES"],
          menuKey: "movies",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "social.trips",
        label: "Community Trips",
        desc: "Curated weekend getaways, rosters & itineraries",
        icon: Compass,
        to: "/trips",
        keywords: "trips travel itinerary getaway weekend tour trek bus",
        category: "Community & Lifestyle",
        color: "text-blue-600",
        bg: "bg-blue-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "TRIPS",
          menuKey: "trips",
          anyPermissions: [VIEW_TRIPS],
        },
      },
      {
        id: "social.social-hub",
        label: "Social Hub",
        desc: "Kitty circles, housie rooms & interest clubs",
        icon: Users,
        to: "/social-hub",
        badge: "New",
        keywords: "social hub kitty party housie tambola clubs circles",
        category: "Community & Lifestyle",
        color: "text-fuchsia-600",
        bg: "bg-fuchsia-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "SOCIAL_CIRCLES",
          menuKey: "social-hub",
          menuKeyAliases: ["social-circles", "kitty-party"],
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "social.manakit",
        label: "ManaKit",
        desc: "Everyday calculators, splitters & community utility tools",
        icon: Calculator,
        to: "/manakit",
        badge: "Hot",
        keywords: "manakit mkit tools calculators utilities paint emi",
        category: "Community & Lifestyle",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "MANAKIT_TOOLS",
          menuKey: "manakit-tools",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "social.split",
        label: "Mana Split",
        desc: "Expense splitting, debt minimization & community collections",
        icon: PieChart,
        to: "/split",
        badge: "New",
        keywords: "split expense group trip food fuel settlements owe share collection",
        category: "Community & Lifestyle",
        color: "text-purple-600",
        bg: "bg-purple-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: ["FINANCE_MGMT", "PERSONAL_FINANCE"],
          menuKey: "split-bill",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "social.pets",
        label: "Pet Registry",
        desc: "Vaccinations, lost pet alerts & pet community",
        icon: Heart,
        to: "/pets",
        keywords: "pets dogs cats animals vaccination pet-friendly lost-pet",
        category: "Community & Lifestyle",
        color: "text-rose-600",
        bg: "bg-rose-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "HOME_SERVICES",
          menuKey: "pets",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "social.polls",
        label: "Polls",
        desc: "Participate in resident voting & quick polls",
        icon: Vote,
        to: "/polls",
        keywords: "polls voting elections opinions feedback",
        category: "Community & Lifestyle",
        color: "text-violet-600",
        bg: "bg-violet-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: "POLLS",
          menuKey: "polls",
          anyPermissions: [VIEW_POLLS],
        },
      },
      {
        id: "social.surveys",
        label: "Surveys",
        desc: "Structured community feedback forms & resident surveys",
        icon: Vote,
        to: "/surveys",
        keywords: "surveys questionnaires feedback forms",
        category: "Community & Lifestyle",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: "POLLS",
          menuKey: "polls",
          anyPermissions: [VIEW_POLLS],
        },
      },
      {
        id: "social.property-listings",
        label: "Homes for Rent & Sale",
        desc: "Verified flats, villas & rentals inside the community",
        icon: Home,
        to: "/property-listings",
        keywords: "homes rent sale flats apartments property listings",
        category: "Community & Lifestyle",
        color: "text-sky-600",
        bg: "bg-sky-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: ["CPOS", "MARKETPLACE"],
          menuKey: "marketplace",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
    ],
  },
  {
    id: "commerce",
    title: "Commerce & Network",
    items: [
      {
        id: "commerce.marketplace",
        label: "Marketplace",
        desc: "Buy, sell & exchange goods locally",
        icon: Store,
        to: "/marketplace",
        keywords: "marketplace store buy sell buy-sell items products",
        category: "Commerce & Network",
        color: "text-amber-600",
        bg: "bg-amber-50",
        workspaces: ["resident", "vendor"],
        showInSidebar: true,
        pinnedByDefault: true,
        access: {
          module: "MARKETPLACE",
          menuKey: "marketplace",
          anyPermissions: [VIEW_MARKETPLACE],
        },
      },
      {
        id: "commerce.marketplace-orders",
        label: "Marketplace Orders",
        desc: "Track purchases, deliveries & marketplace receipts",
        icon: Package,
        to: "/marketplace/orders",
        keywords: "orders purchases delivery track receipts marketplace",
        category: "Commerce & Network",
        color: "text-amber-600",
        bg: "bg-amber-50",
        workspaces: ["resident", "vendor"],
        showInSidebar: false,
        access: {
          module: "MARKETPLACE",
          menuKey: "marketplace",
          anyPermissions: [VIEW_MARKETPLACE],
        },
      },
      {
        id: "commerce.marketplace-sell",
        label: "Sell in Marketplace",
        desc: "Post pre-owned goods, rentals or items for sale",
        icon: Tag,
        to: "/marketplace/sell",
        keywords: "sell listing post preowned item classifieds marketplace",
        category: "Commerce & Network",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["resident", "vendor"],
        showInSidebar: false,
        access: {
          module: "MARKETPLACE",
          menuKey: "marketplace",
          anyPermissions: [VIEW_MARKETPLACE],
        },
      },
      {
        id: "jewellery.studio",
        label: "Jewellery & Try-On",
        desc: "Virtual AR jewellery try-on, appointments & showroom",
        icon: Gem,
        to: "/jewellery",
        badge: "Studio",
        keywords: "jewellery gold diamond try-on ar showroom appointments",
        category: "Commerce & Network",
        color: "text-amber-600",
        bg: "bg-amber-50",
        workspaces: ["resident", "vendor"],
        showInSidebar: true,
        access: {
          module: "JEWELLERY",
          menuKey: "jewellery",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "commerce.deals",
        label: "Mana Deals",
        desc: "Discounts, market events & community demands",
        icon: Tag,
        to: "/deals",
        keywords: "deals offers discounts market business coupons",
        category: "Commerce & Network",
        color: "text-amber-600",
        bg: "bg-amber-50",
        workspaces: ["resident", "vendor"],
        showInSidebar: true,
        access: {
          module: "COMMUNITY_OFFERS",
          menuKey: "deals",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "commerce.food",
        label: "Food & Dining",
        desc: "Community canteen, cafe menus & pre-orders",
        icon: ShoppingCart,
        to: "/food",
        keywords: "food dining canteen cafe menu order meals delivery",
        category: "Commerce & Network",
        color: "text-orange-600",
        bg: "bg-orange-50",
        workspaces: ["resident", "vendor"],
        showInSidebar: true,
        access: {
          module: "FOOD_OS",
          menuKey: "food",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "commerce.mana-fresh",
        label: "Mana Fresh",
        desc: "Farm-fresh fruits, vegetables & community staples",
        icon: ShoppingBag,
        to: "/fresh",
        badge: "Fresh",
        keywords: "fresh vegetables fruits groceries staples produce",
        category: "Commerce & Network",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "FOOD_OS",
          menuKey: "mana-fresh",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "commerce.fresh-kitchen",
        label: "Fresh Kitchen",
        desc: "Cold-chain ready-to-cook meals & breakfast combos",
        icon: Sparkles,
        to: "/fresh-kitchen",
        badge: "2-4°C",
        keywords: "fresh kitchen breakfast combos ready to cook meals",
        category: "Commerce & Network",
        color: "text-cyan-600",
        bg: "bg-cyan-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "FOOD_OS",
          menuKey: "fresh-kitchen",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "commerce.daily-basket",
        label: "Daily Basket",
        desc: "Morning milk, bread & daily recurring subscriptions",
        icon: ShoppingBag,
        to: "/daily-basket",
        badge: "Daily",
        keywords: "daily basket milk bread eggs morning delivery subscription",
        category: "Commerce & Network",
        color: "text-lime-600",
        bg: "bg-lime-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "FOOD_OS",
          menuKey: "daily-basket",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "commerce.wellness-basket",
        label: "Wellness Nutrition",
        desc: "Dietitian-curated nutrition plans & healthy baskets",
        icon: HeartPulse,
        to: "/wellness-basket",
        badge: "Sub",
        keywords: "wellness nutrition dietitian meal plan healthy basket",
        category: "Commerce & Network",
        color: "text-teal-600",
        bg: "bg-teal-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: ["FOOD_OS", "HEALTH"],
          menuKey: "wellness-basket",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "commerce.academy",
        label: "Mana Academy",
        desc: "Skill workshops, courses & community tutoring",
        icon: GraduationCap,
        to: "/academy",
        keywords: "academy learning teaching instructor courses tutoring classes",
        category: "Commerce & Network",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "ACADEMY",
          menuKey: "academy",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "commerce.education",
        label: "Mana Education",
        desc: "School & institution ERP, admissions & student portal",
        icon: GraduationCap,
        to: "/education",
        keywords: "education school college erp admissions students fees",
        category: "Commerce & Network",
        color: "text-blue-600",
        bg: "bg-blue-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: "EDUCATION",
          menuKey: "education",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "commerce.group-buying",
        label: "Group Buying",
        desc: "Collective purchasing power & bulk discounts",
        icon: ShoppingBag,
        to: "/group-buying",
        keywords: "group buying bulk deals wholesale groceries collective",
        category: "Commerce & Network",
        color: "text-orange-600",
        bg: "bg-orange-50",
        workspaces: ["resident", "vendor"],
        showInSidebar: true,
        access: {
          module: "GROUP_BUYING",
          menuKey: "group-buying",
          anyPermissions: [VIEW_GROUP_BUYING],
        },
      },
      {
        id: "commerce.home-services",
        label: "Home Services",
        desc: "Trusted maids, cooks, drivers & daily community help",
        icon: HeartHandshake,
        to: "/home-services",
        keywords: "home services maid cook driver daily help cleaning",
        category: "Commerce & Network",
        color: "text-violet-600",
        bg: "bg-violet-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: "HOME_SERVICES",
          menuKey: "home-services",
          anyPermissions: [VIEW_HOME_SERVICE],
        },
      },
      {
        id: "commerce.services-platform",
        label: "Service Platform",
        desc: "On-demand technicians, interiors & Insta Help",
        icon: Wrench,
        to: "/services",
        keywords: "services interiors insta help plumber electrician technician",
        category: "Commerce & Network",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["resident", "vendor"],
        showInSidebar: false,
        access: {
          module: "SERVICE_PLATFORM",
          anyPermissions: [VIEW_SERVICE_CATALOG],
        },
      },
      {
        id: "commerce.jobs",
        label: "Jobs & Referrals",
        desc: "Local opportunities & member referrals",
        icon: Briefcase,
        to: "/jobs",
        keywords: "jobs employment referrals hiring vacancies work",
        category: "Commerce & Network",
        color: "text-teal-600",
        bg: "bg-teal-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "JOBS",
          menuKey: "jobs",
          anyPermissions: [VIEW_JOBS],
        },
      },
      {
        id: "commerce.cpn",
        label: "Professional Network",
        desc: "Connect with professionals, startups & mentors",
        icon: Sparkles,
        to: "/cpn",
        keywords: "cpn networking career mentor skills resume startups",
        category: "Commerce & Network",
        color: "text-purple-600",
        bg: "bg-purple-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: "JOBS",
          menuKey: "professional-network",
          anyPermissions: [VIEW_JOBS],
        },
      },
      {
        id: "commerce.governance",
        label: "Governance & Decisions",
        desc: "Committee resolutions, AGM/EGM, proposals & digital vault",
        icon: Landmark,
        to: "/governance",
        keywords: "governance meetings proposals voting resolutions agm elections committee",
        category: "Commerce & Network",
        color: "text-sky-600",
        bg: "bg-sky-50",
        workspaces: ["resident", "operations"],
        showInSidebar: true,
        access: {
          module: "GOVERNANCE",
          menuKey: "governance",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
    ],
  },
  {
    id: "wealth",
    title: "Wealth & Investments",
    items: [
      {
        id: "wealth.fd",
        label: "Fixed Deposits",
        desc: "High-yield fixed deposits & tenure calculators",
        icon: Landmark,
        to: "/fd",
        badge: "8.5%",
        keywords: "fd fixed deposits interest savings investment",
        category: "Wealth & Investments",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: ["FINANCE_MGMT", "PERSONAL_FINANCE"],
          menuKey: "fixed-deposits",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "wealth.gold",
        label: "Digital Gold",
        desc: "24K digital gold vault, SIPs & redemptions",
        icon: Sparkles,
        to: "/gold",
        badge: "24K",
        keywords: "gold 24k digital bullion investment",
        category: "Wealth & Investments",
        color: "text-amber-600",
        bg: "bg-amber-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: ["FINANCE_MGMT", "PERSONAL_FINANCE"],
          menuKey: "digital-gold",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "wealth.mutual-funds",
        label: "Mutual Funds",
        desc: "SIPs, mutual fund portfolios & returns tracking",
        icon: BarChart3,
        to: "/mutual-funds",
        badge: "SIP",
        keywords: "mutual funds sip equity debt portfolio wealth",
        category: "Wealth & Investments",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: ["FINANCE_MGMT", "PERSONAL_FINANCE"],
          menuKey: "mutual-funds",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "wealth.loans",
        label: "Loans & EMI",
        desc: "Pre-approved loans, EMI schedules & credit lines",
        icon: Receipt,
        to: "/loans",
        badge: "Pre-Appr",
        keywords: "loans emi credit home personal finance",
        category: "Wealth & Investments",
        color: "text-blue-600",
        bg: "bg-blue-50",
        workspaces: ["resident"],
        showInSidebar: true,
        access: {
          module: ["FINANCE_MGMT", "PERSONAL_FINANCE"],
          menuKey: "loans",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
    ],
  },
  {
    id: "community-mgmt",
    title: "Community Mgmt",
    collapsible: true,
    activePrefix: "/community",
    groupIcon: Package,
    items: [
      {
        id: "community-mgmt.inventory",
        label: "Inventory",
        desc: "Society stock, consumables & warehouse items",
        icon: Package,
        to: "/community/inventory",
        keywords: "inventory stock consumables warehouse",
        category: "Community Mgmt",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "COMMUNITY_MGMT",
          menuKey: "inventory",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "community-mgmt.inventory-management",
        label: "Inventory Management",
        desc: "Stock transfers, purchase requisitions & thresholds",
        icon: Store,
        to: "/community/inventory-management",
        keywords: "inventory management stock control reorder",
        category: "Community Mgmt",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "COMMUNITY_MGMT",
          menuKey: "inventory-management",
          defaultVisibleWhenModuleEnabled: true,
        },
      },
      {
        id: "community-mgmt.procurement",
        label: "Procurement",
        desc: "RFQs, purchase orders & supplier approvals",
        icon: Truck,
        to: "/community/procurement",
        keywords: "procurement purchase order rfq vendor",
        category: "Community Mgmt",
        color: "text-amber-600",
        bg: "bg-amber-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "COMMUNITY_MGMT",
          menuKey: "procurement",
          anyPermissions: [VIEW_ADMIN],
        },
      },
      {
        id: "community-mgmt.maintenance",
        label: "Maintenance",
        desc: "Preventive schedules, generators, water & AMC",
        icon: CalendarDays,
        to: "/community/maintenance",
        keywords: "maintenance preventive schedule generator water amc",
        category: "Community Mgmt",
        color: "text-orange-600",
        bg: "bg-orange-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: ["MAINTENANCE", "COMMUNITY_MGMT"],
          menuKey: "maintenance",
          anyPermissions: [VIEW_ADMIN],
        },
      },
      {
        id: "community-mgmt.audit",
        label: "Asset Audit",
        desc: "Physical asset verification, depreciation & audit logs",
        icon: ClipboardList,
        to: "/community/audit",
        keywords: "asset audit verification inventory register",
        category: "Community Mgmt",
        color: "text-teal-600",
        bg: "bg-teal-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "COMMUNITY_MGMT",
          menuKey: "audit",
          anyPermissions: [VIEW_ADMIN],
        },
      },
      {
        id: "community-mgmt.resource-booking",
        label: "Resource Booking",
        desc: "Administer bookable facilities, slots & pricing rules",
        icon: Server,
        to: "/community/resource-booking",
        keywords: "resource booking admin facilities rules pricing",
        category: "Community Mgmt",
        color: "text-cyan-600",
        bg: "bg-cyan-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "BOOKINGS",
          menuKey: "resource-booking",
          anyPermissions: [MANAGE_RESOURCES, VIEW_ADMIN],
        },
      },
    ],
  },
  {
    id: "finance-mgmt",
    title: "Finance Mgmt",
    collapsible: true,
    activePrefix: "/finance",
    groupIcon: Landmark,
    items: [
      {
        id: "finance-mgmt.expenses",
        label: "Expenses",
        desc: "Society expenses, purchase orders & vendor payouts",
        icon: Receipt,
        to: "/finance/expenses",
        keywords: "expenses vendor payouts bills accounting",
        category: "Finance Mgmt",
        color: "text-rose-600",
        bg: "bg-rose-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "FINANCE_MGMT",
          menuKey: "expenses",
          anyPermissions: [VIEW_ADMIN],
        },
      },
      {
        id: "finance-mgmt.invoices",
        label: "Invoices & Payments",
        desc: "Society invoices, receipts, estimates & customers",
        icon: FileText,
        to: "/finance/invoices",
        keywords: "invoices receipts payments ledger billing",
        category: "Finance Mgmt",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "FINANCE_MGMT",
          menuKey: "invoices",
          anyPermissions: [VIEW_ADMIN],
        },
      },
      {
        id: "finance-mgmt.budget",
        label: "Budget Allocation",
        desc: "Annual community budgets, event & sports allocations",
        icon: Landmark,
        to: "/finance/budget",
        keywords: "budget allocation variance planning finance",
        category: "Finance Mgmt",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "FINANCE_MGMT",
          menuKey: "budget",
          anyPermissions: [VIEW_ADMIN],
        },
      },
      {
        id: "finance-mgmt.reports",
        label: "Financial Reports",
        desc: "Trial balance, P&L, cashflow & BRS statements",
        icon: BarChart3,
        to: "/finance/reports",
        keywords: "financial reports trial balance pnl cashflow brs",
        category: "Finance Mgmt",
        color: "text-blue-600",
        bg: "bg-blue-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "FINANCE_MGMT",
          menuKey: "reports",
          anyPermissions: [VIEW_ADMIN],
        },
      },
    ],
  },
  {
    id: "enterprise-portals",
    title: "Portals & Operations",
    items: [
      {
        id: "enterprise-portals.analytics",
        label: "Analytics",
        desc: "Figures and trends for every module",
        icon: BarChart3,
        to: "/analytics",
        keywords: "analytics dashboard kpi trends reports insights statistics",
        category: "Portals & Operations",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          anyPermissions: [VIEW_ADMIN],
          allowAnyAdminFallback: true,
        },
      },
      {
        id: "enterprise.hrm",
        label: "Workforce HRM",
        desc: "Employees, attendance, shifts, payroll & leave desk",
        icon: Users,
        to: "/hrm",
        keywords: "hrm hr payroll attendance shifts employees staff",
        category: "Portals & Operations",
        color: "text-pink-600",
        bg: "bg-pink-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "HRM",
          anyPermissions: [VIEW_HRM],
          allowAdminFallback: true,
        },
      },
      {
        id: "enterprise.vendor-admin",
        label: "Vendor Management",
        desc: "Vendor directory, contracts, work orders & settlements",
        icon: Store,
        to: "/vendor-admin",
        keywords: "vendor admin management contracts work orders",
        category: "Portals & Operations",
        color: "text-amber-600",
        bg: "bg-amber-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "VENDOR_MANAGEMENT",
          anyPermissions: [MANAGE_VENDORS, VIEW_ADMIN],
        },
      },
      {
        id: "enterprise.vendor-portal",
        label: "Vendor Portal",
        desc: "Manage storefront, orders, bookings, fresh dispatch & payouts",
        icon: ShoppingBag,
        to: "/vendor-portal",
        keywords: "vendor portal merchant orders catalog settlements",
        category: "Portals & Operations",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["vendor"],
        showInSidebar: true,
        access: {
          module: ["VENDOR_MANAGEMENT", "COMMERCE"],
          vendorPortalRole: true,
          defaultVisibleWhenModuleEnabled: true,
        },
      },
    ],
  },
  {
    id: "admin",
    title: "Admin Settings",
    isAdminSection: true,
    items: [
      {
        id: "admin.hub",
        label: "Admin Hub",
        desc: "Society operations, member verification, roles & module config",
        icon: ShieldCheck,
        to: "/admin",
        keywords: "admin management hub moderation kyc members approval settings roles modules",
        category: "Administration",
        color: "text-red-600",
        bg: "bg-red-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "ADMIN_HUB",
          menuKey: "admin",
          anyPermissions: [VIEW_ADMIN],
          adminOnly: true,
          allowSuperAdminModuleBypass: true,
        },
      },
      {
        id: "admin.comm-moderation",
        label: "Comm Moderation",
        desc: "Moderation queue, chat flags & community safety controls",
        icon: CommModerationIcon,
        to: "/admin/communication",
        keywords: "communication moderation chat flags abuse",
        category: "Administration",
        color: "text-rose-600",
        bg: "bg-rose-50",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          module: "ADMIN",
          anyPermissions: [VIEW_ADMIN],
          adminOnly: true,
          allowSuperAdminModuleBypass: true,
        },
      },
      {
        id: "admin.architecture",
        label: "Architecture Docs",
        desc: "Platform architecture, blueprints & developer documentation",
        icon: Layers,
        to: "/architecture",
        keywords: "architecture docs system design blueprints",
        category: "Administration",
        color: "text-slate-700",
        bg: "bg-slate-100",
        workspaces: ["operations"],
        showInSidebar: true,
        access: {
          superAdminOnly: true,
          allowSuperAdminModuleBypass: true,
        },
      },
    ],
  },
  {
    id: "personal-utility",
    title: "Account & Settings",
    items: [
      {
        id: "personal.profile",
        label: "My Profile",
        desc: "Profile, preferences, family & personal settings",
        icon: UserCircle,
        to: "/profile",
        keywords: "profile account user preferences password settings details family",
        category: "Account & Settings",
        color: "text-indigo-600",
        bg: "bg-indigo-50",
        workspaces: ["resident", "operations", "vendor"],
        showInSidebar: false,
        access: { defaultVisibleWhenModuleEnabled: true },
      },
      {
        id: "personal.family",
        label: "Family & Household",
        desc: "Household members, vehicles & resident dependents",
        icon: UsersRound,
        to: "/profile?tab=family",
        keywords: "family household members dependents vehicles kids spouse",
        category: "Account & Settings",
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        workspaces: ["resident", "operations", "vendor"],
        showInSidebar: false,
        access: { defaultVisibleWhenModuleEnabled: true },
      },
      {
        id: "personal.security",
        label: "Account Security",
        desc: "Password, active sessions & authentication settings",
        icon: Lock,
        to: "/profile?tab=security",
        keywords: "security password sessions 2fa auth login devices",
        category: "Account & Settings",
        color: "text-amber-600",
        bg: "bg-amber-50",
        workspaces: ["resident", "operations", "vendor"],
        showInSidebar: false,
        access: { defaultVisibleWhenModuleEnabled: true },
      },
      {
        id: "personal.notifications",
        label: "Notification Settings",
        desc: "Channel preferences, digests & push alert controls",
        icon: Bell,
        to: "/settings/notifications",
        keywords: "notifications preferences alerts email push digest settings",
        category: "Account & Settings",
        color: "text-blue-600",
        bg: "bg-blue-50",
        workspaces: ["resident", "operations", "vendor"],
        showInSidebar: false,
        access: { defaultVisibleWhenModuleEnabled: true },
      },
      {
        id: "personal.privacy",
        label: "Privacy & DPDP Hub",
        desc: "Consent controls, grievance officer & data rights",
        icon: Shield,
        to: "/privacy-settings",
        keywords: "privacy dpdp consent grievance export delete account data",
        category: "Account & Settings",
        color: "text-slate-700",
        bg: "bg-slate-100",
        workspaces: ["resident", "operations", "vendor"],
        showInSidebar: false,
        access: { defaultVisibleWhenModuleEnabled: true },
      },
      {
        id: "personal.sync",
        label: "Offline Sync Manager",
        desc: "Queued operations, storage status & network sync",
        icon: WifiOff,
        to: "/sync",
        keywords: "sync offline queue storage network cache",
        category: "Account & Settings",
        color: "text-slate-600",
        bg: "bg-slate-50",
        workspaces: ["resident", "operations", "vendor"],
        showInSidebar: false,
        access: { defaultVisibleWhenModuleEnabled: true },
      },
    ],
  },
];

export const ALL_MENU_ITEMS: MenuItemDef[] = MENU_SECTIONS.flatMap((section) => section.items);

export const DEFAULT_PINNED_MENU_IDS: string[] = ALL_MENU_ITEMS
  .filter((item) => item.pinnedByDefault)
  .map((item) => item.id);

function getUserRoleSet(ctx: MenuVisibilityContext): Set<string> {
  const list = ctx.roles && ctx.roles.length > 0 ? ctx.roles : (ctx.role ?? "").split(",");
  return new Set(
    list
      .map((r) => String(r).trim().toUpperCase().replace(/^ROLE_/, ""))
      .filter(Boolean),
  );
}

function hasMenuKeyPermission(
  menuPermissions: MenuRolePermissionResponse[],
  keys: string[],
): boolean {
  return keys.some((key) =>
    menuPermissions.some((p) => p.menuKey === key && p.canView),
  );
}

/**
 * Unified menu visibility evaluator used across Sidebar, App Launcher, and Cmd+K Search.
 * Mirrors PermissionGuard + Layout hybrid visibility rules without fragile label switching.
 */
export function isMenuItemVisible(
  item: MenuItemDef,
  ctx: MenuVisibilityContext,
): boolean {
  const { access } = item;
  const roleSet = getUserRoleSet(ctx);
  const bypassCommunityModuleGate = ctx.isSuperAdmin && !ctx.communityId;

  if (access.superAdminOnly && !ctx.isSuperAdmin) {
    return false;
  }

  if (access.adminOnly && !ctx.isAnyAdmin && !ctx.isAdmin && !ctx.isSuperAdmin) {
    return false;
  }

  if (access.strictVendorRoleOnly && !ctx.isSuperAdmin) {
    if (!roleSet.has("VENDOR")) return false;
  }

  if (access.vendorPortalRole && !ctx.isSuperAdmin) {
    const isVendorOrAdmin =
      ctx.isVendor ||
      ctx.isAdmin ||
      roleSet.has("VENDOR") ||
      roleSet.has("SPORTS_VENDOR") ||
      roleSet.has("VENDOR_ADMIN");
    if (!isVendorOrAdmin) return false;
  }

  // Community module entitlement gate
  if (access.module) {
    const canBypassModule =
      bypassCommunityModuleGate ||
      (ctx.isSuperAdmin && Boolean(access.allowSuperAdminModuleBypass));
    if (!canBypassModule) {
      if (!Array.isArray(ctx.enabledModules)) return false;
      if (!isModuleEnabledForUser(ctx.enabledModules, access.module)) {
        return false;
      }
    }
  }

  if (ctx.isSuperAdmin) return true;

  // Tier 1: dynamic menuPermissions from backend (/users/me)
  if (access.menuKey && ctx.menuPermissions && ctx.menuPermissions.length > 0) {
    const keys = [access.menuKey, ...(access.menuKeyAliases ?? [])];
    return hasMenuKeyPermission(ctx.menuPermissions, keys);
  }

  // Tier 2: granular permissions fallback
  if (access.anyPermissions && access.anyPermissions.length > 0) {
    if (access.allowAnyAdminFallback && ctx.isAnyAdmin) return true;
    if (access.allowAdminFallback && ctx.isAdmin) return true;
    return access.anyPermissions.some((p) => ctx.permissions.includes(p));
  }

  return Boolean(access.defaultVisibleWhenModuleEnabled);
}

export function getAvailableWorkspaces(ctx: MenuVisibilityContext): MenuWorkspace[] {
  const roleSet = getUserRoleSet(ctx);
  const workspaces: MenuWorkspace[] = ["all", "resident"];
  const hasOpsAccess =
    ctx.isSuperAdmin ||
    ctx.isAnyAdmin ||
    ctx.isAdmin ||
    ctx.permissions.includes(VIEW_ADMIN) ||
    ctx.permissions.includes(VIEW_HRM) ||
    ctx.permissions.includes(MANAGE_VENDORS);

  const hasVendorAccess =
    ctx.isSuperAdmin ||
    roleSet.has("VENDOR") ||
    roleSet.has("SPORTS_VENDOR") ||
    roleSet.has("VENDOR_ADMIN");

  if (hasOpsAccess) workspaces.push("operations");
  if (hasVendorAccess) workspaces.push("vendor");
  return workspaces;
}

export function getVisibleMenuSections(
  ctx: MenuVisibilityContext,
  options?: {
    workspace?: MenuWorkspace;
    sidebarOnly?: boolean;
    query?: string;
  },
): MenuSectionDef[] {
  const workspace = options?.workspace ?? "all";
  const sidebarOnly = options?.sidebarOnly ?? false;
  const query = options?.query?.trim().toLowerCase() ?? "";

  return MENU_SECTIONS
    .map((section) => {
      const items = section.items.filter((item) => {
        if (sidebarOnly && item.showInSidebar === false) return false;
        if (workspace !== "all" && !item.workspaces.includes(workspace)) return false;
        if (!isMenuItemVisible(item, ctx)) return false;
        if (query) {
          const haystack = `${item.label} ${item.desc} ${item.keywords} ${item.category}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      });
      return { ...section, items };
    })
    .filter((section) => section.items.length > 0);
}

export function getVisibleSearchItems(ctx: MenuVisibilityContext): MenuItemDef[] {
  return ALL_MENU_ITEMS.filter((item) => isMenuItemVisible(item, ctx));
}
