import type { RouteObject } from "react-router";
import { lazyRoute } from "../lazyRoute";
import { PermissionGuard } from "../components/commons/guards/PermissionGuard";
import { VIEW_FOOD_RESTAURANTS, VIEW_FOOD_ORDERS, VIEW_FOOD_SUBSCRIPTIONS, VIEW_FOOD_GROCERY, VIEW_FOOD_RECIPES, VIEW_FOOD_NUTRITION, VIEW_FOOD_DINING, VIEW_FOOD_EVENTS, VIEW_FOOD_PANTRY, VIEW_FOOD_CATERING, VIEW_FOOD_PROFILE, VIEW_FOOD_ANALYTICS, VIEW_FOOD_HOME_CHEFS } from "../../constants/permissions";
import { BreakfastComboCustomizer, DailyBasketManager, DiningReservations, FreshKitchenHub, ManaFreshPage } from "./shared";

// Food & Lifestyle OS pages
const DeliverySlotManager = lazyRoute(() => import("../components/food/DeliverySlotManager"), "DeliverySlotManager");

const StockManager = lazyRoute(() => import("../components/food/StockManager"), "StockManager");

const RecurringBasketManager = lazyRoute(() => import("../components/food/RecurringBasketManager"), "RecurringBasketManager");

const DeliveryBatchView = lazyRoute(() => import("../components/food/DeliveryBatchView"), "DeliveryBatchView");

const RefundManager = lazyRoute(() => import("../components/food/RefundManager"), "RefundManager");

const VendorPrepAnalytics = lazyRoute(() => import("../components/food/VendorPrepAnalytics"), "VendorPrepAnalytics");

const FoodLayout = lazyRoute(() => import("../components/food/FoodLayout"), "FoodLayout");

const FoodDashboard = lazyRoute(() => import("../components/food/FoodDashboard"), "FoodDashboard");

const RestaurantBrowse = lazyRoute(() => import("../components/food/RestaurantBrowse"), "RestaurantBrowse");

const RestaurantDetail = lazyRoute(() => import("../components/food/RestaurantDetail"), "RestaurantDetail");

const HomeChefMarketplace = lazyRoute(() => import("../components/food/HomeChefMarketplace"), "HomeChefMarketplace");

const FoodOrders = lazyRoute(() => import("../components/food/FoodOrders"), "FoodOrders");

const MealSubscriptions = lazyRoute(() => import("../components/food/MealSubscriptions"), "MealSubscriptions");

const GroceryMarketplace = lazyRoute(() => import("../components/food/GroceryMarketplace"), "GroceryMarketplace");

const RecipePlatform = lazyRoute(() => import("../components/food/RecipePlatform"), "RecipePlatform");

const NutritionTracker = lazyRoute(() => import("../components/food/NutritionTracker"), "NutritionTracker");

const FoodEvents = lazyRoute(() => import("../components/food/FoodEvents"), "FoodEvents");

const SmartPantry = lazyRoute(() => import("../components/food/SmartPantry"), "SmartPantry");

const CateringPlatform = lazyRoute(() => import("../components/food/CateringPlatform"), "CateringPlatform");

const FoodProfile = lazyRoute(() => import("../components/food/FoodProfile"), "FoodProfile");

const FoodAnalyticsDashboard = lazyRoute(() => import("../components/food/FoodAnalyticsDashboard"), "FoodAnalyticsDashboard");

const HomeChefOnboarding = lazyRoute(() => import("../components/food/HomeChefOnboarding"), "HomeChefOnboarding");

export const foodRoutes: RouteObject = {
        path: "food",
        element: <PermissionGuard permission={VIEW_FOOD_RESTAURANTS} requiredModule="FOOD_OS"><FoodLayout /></PermissionGuard>,
        children: [
          { index: true, Component: FoodDashboard },
          { path: "restaurants", Component: RestaurantBrowse },
          { path: "restaurants/:restaurantId", Component: RestaurantDetail },
          { path: "home-chefs", element: <PermissionGuard permission={VIEW_FOOD_HOME_CHEFS}><HomeChefMarketplace /></PermissionGuard> },
          { path: "become-seller", element: <HomeChefOnboarding /> },
          { path: "orders", element: <PermissionGuard permission={VIEW_FOOD_ORDERS}><FoodOrders /></PermissionGuard> },
          { path: "subscriptions", element: <PermissionGuard permission={VIEW_FOOD_SUBSCRIPTIONS}><MealSubscriptions /></PermissionGuard> },
          { path: "grocery", element: <PermissionGuard permission={VIEW_FOOD_GROCERY}><GroceryMarketplace /></PermissionGuard> },
          { path: "recipes", element: <PermissionGuard permission={VIEW_FOOD_RECIPES}><RecipePlatform /></PermissionGuard> },
          { path: "nutrition", element: <PermissionGuard permission={VIEW_FOOD_NUTRITION}><NutritionTracker /></PermissionGuard> },
          { path: "dining", element: <PermissionGuard permission={VIEW_FOOD_DINING}><DiningReservations /></PermissionGuard> },
          { path: "table-booking", element: <PermissionGuard permission={VIEW_FOOD_DINING}><DiningReservations /></PermissionGuard> },
          { path: "events", element: <PermissionGuard permission={VIEW_FOOD_EVENTS}><FoodEvents /></PermissionGuard> },
          { path: "pantry", element: <PermissionGuard permission={VIEW_FOOD_PANTRY}><SmartPantry /></PermissionGuard> },
          { path: "catering", element: <PermissionGuard permission={VIEW_FOOD_CATERING}><CateringPlatform /></PermissionGuard> },
          { path: "profile", element: <PermissionGuard permission={VIEW_FOOD_PROFILE}><FoodProfile /></PermissionGuard> },
          { path: "analytics", element: <PermissionGuard permission={VIEW_FOOD_ANALYTICS}><FoodAnalyticsDashboard /></PermissionGuard> },
          { path: "fresh-kitchen", Component: FreshKitchenHub },
          { path: "fresh-kitchen/combos/:id", Component: BreakfastComboCustomizer },
          { path: "fresh", Component: ManaFreshPage },
          { path: "daily-basket", Component: DailyBasketManager },
          { path: "slots", element: <DeliverySlotManager /> },
          { path: "stock", element: <StockManager /> },
          { path: "baskets", element: <RecurringBasketManager /> },
          { path: "batches", element: <DeliveryBatchView /> },
          { path: "refunds", element: <RefundManager /> },
          { path: "prep-analytics", element: <VendorPrepAnalytics /> },
        ],
      };
