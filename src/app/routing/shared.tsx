// Route helpers and pages used by more than one section.

import { lazyRoute } from "../lazyRoute";

export const FaceAttendanceKiosk = lazyRoute(() => import("../components/access/FaceAttendanceKiosk"), "FaceAttendanceKiosk");

export const Chat = lazyRoute(() => import("../components/chat/Chat"), "Chat");

export const GeneratorMaintenanceDashboard = lazyRoute(() => import("../components/maintenance/GeneratorMaintenanceDashboard"), "GeneratorMaintenanceDashboard");

export const WaterMaintenanceDashboard = lazyRoute(() => import("../components/maintenance/WaterMaintenanceDashboard"), "WaterMaintenanceDashboard");

export const CommerceProductCatalog = lazyRoute(() => import("../components/commerce/products/CommerceProductCatalog"));

export const VendorOrderManagement = lazyRoute(() => import("../components/commerce/orders/VendorOrderManagement"));

export const DiningReservations = lazyRoute(() => import("../components/food/DiningReservations"), "DiningReservations");

export const FreshKitchenHub = lazyRoute(() => import("../components/fresh-kitchen/FreshKitchenHub"), "FreshKitchenHub");

export const BreakfastComboCustomizer = lazyRoute(() => import("../components/fresh-kitchen/BreakfastComboCustomizer"), "BreakfastComboCustomizer");

export const DailyBasketManager = lazyRoute(() => import("../components/fresh-kitchen/DailyBasketManager"), "DailyBasketManager");

export const VendorProductionCapacityView = lazyRoute(() => import("../components/vendor/portal/VendorProductionCapacityView"), "VendorProductionCapacityView");

export const FreshDispatchRoutingHub = lazyRoute(() => import("../components/fresh/vendor/FreshDispatchRoutingHub"));

export const FreshVendorSettlementLedger = lazyRoute(() => import("../components/fresh/vendor/FreshVendorSettlementLedger"));

export const ManaFreshPage = lazyRoute(() => import("../components/fresh/ManaFreshPage"), "ManaFreshPage");

export const FreshFulfilmentOrderDesk = lazyRoute(() => import("../components/fresh/admin/FreshFulfilmentOrderDesk"), "FreshFulfilmentOrderDesk");
