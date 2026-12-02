import { createBrowserRouter, useParams, useNavigate, Navigate } from "react-router";
import { useState, useEffect } from "react";
import { useHrmOrg } from "../contexts/HrmOrgContext";
import { HrmLayout } from "./components/hrm/HrmLayout";
import { HrmDashboard } from "./components/hrm/HrmDashboard";
import { EmployeeDirectory } from "./components/hrm/EmployeeDirectory";
import { EmployeeProfile } from "./components/hrm/EmployeeProfile";
import { AttendanceManagement } from "./components/hrm/AttendanceManagement";
import { LeaveManagement } from "./components/hrm/LeaveManagement";
import { ShiftManagement } from "./components/hrm/ShiftManagement";
import { HrmSettings } from "./components/hrm/HrmSettings";
import { OrgHierarchy } from "./components/hrm/OrgHierarchy";
import { RecruitmentBoard } from "./components/hrm/RecruitmentBoard";
import { PerformanceManagement } from "./components/hrm/PerformanceManagement";
import { LearningDevelopment } from "./components/hrm/LearningDevelopment";
import PayrollManagement from "./components/hrm/PayrollManagement";
import ExpenseManagement from "./components/hrm/ExpenseManagement";
import AssetManagement from "./components/hrm/AssetManagement";
import TasksBoard from "./components/hrm/TasksBoard";
import HelpDesk from "./components/hrm/HelpDesk";
import HrAnalyticsDashboard from "./components/hrm/HrAnalyticsDashboard";
import ComplianceAlerts from "./components/hrm/ComplianceAlerts";
import AuditTrailViewer from "./components/hrm/AuditTrailViewer";
import RoleManagement from "./components/hrm/RoleManagement";
import CustomReportBuilder from "./components/hrm/CustomReportBuilder";
import SkillPassport from "./components/hrm/SkillPassport";
import WorkforcePool from "./components/hrm/WorkforcePool";
import JobBoard from "./components/hrm/JobBoard";
import DutyHandover from "./components/hrm/DutyHandover";
import IntegrationSettings from "./components/hrm/IntegrationSettings";
import ForecastDashboard from "./components/hrm/ForecastDashboard";
import { BiometricTurnstileMonitor } from "./components/access/BiometricTurnstileMonitor";
import { FaceAttendanceKiosk } from "./components/access/FaceAttendanceKiosk";
import { ContractorWorkforceManagement } from "./components/hrm/ContractorWorkforceManagement";
import { AiTimeGuardDashboard } from "./components/hrm/AiTimeGuardDashboard";
import { OfflineSyncManager } from "./components/sync/OfflineSyncManager";
import { SmartMeterDashboard } from "./components/iot/SmartMeterDashboard";
import { NotificationPreferenceCenter } from "./components/notification/NotificationPreferenceCenter";
import { AnprGateLiveMonitor } from "./components/parking/AnprGateLiveMonitor";
import { EvChargingManagement } from "./components/parking/EvChargingManagement";
import { SchoolBusView } from "./components/mobility/SchoolBusView";
import { CarpoolHubView } from "./components/mobility/CarpoolHubView";
import { CampaignDashboardPage } from "../pages/adtech/CampaignDashboardPage";
import { AdAnalyticsPage } from "../pages/adtech/AdAnalyticsPage";
import { VouchersPage } from "../pages/voucher/VouchersPage";
import KioskPage from "../pages/voucher/KioskPage";
import { StatutoryTaxEnginePage } from "../pages/accounting/StatutoryTaxEnginePage";
import { AuditTallySyncPage } from "../pages/accounting/AuditTallySyncPage";
import { FinOpsDashboardPage } from "../pages/finops/FinOpsDashboardPage";
import { VernacularVoiceConsolePage } from "../pages/localization/VernacularVoiceConsolePage";
import { ClubhouseConsolePage } from "../pages/clubhouse/ClubhouseConsolePage";
import { AuditForensicsPage } from "../pages/forensics/AuditForensicsPage";
import { RecoveryConsolePage } from "../pages/recovery/RecoveryConsolePage";
import { DailyHelpConsolePage } from "../pages/dailyhelp/DailyHelpConsolePage";
import { IntercomMatrixPage } from "../pages/notification/IntercomMatrixPage";

import { Layout } from "./components/commons/layout/Layout";
import { Feed } from "./components/community/Feed";
import { Marketplace } from "./components/marketplace/Marketplace";
import { MarketplaceLayout } from "./components/marketplace/MarketplaceLayout";
import { ProductDetail } from "./components/marketplace/ProductDetail";
import { MyListings } from "./components/marketplace/MyListings";
import { WishlistPage } from "./components/marketplace/WishlistPage";
import { OrdersPage } from "./components/marketplace/OrdersPage";
import { DonationsPage } from "./components/marketplace/DonationsPage";
import { LostAndFoundPage } from "./components/marketplace/LostAndFoundPage";
import { CreateListingPage } from "./components/marketplace/CreateListingPage";
import { Jobs } from "./components/jobs/Jobs";
import { Events } from "./components/events/Events.legacy";
import { EventsLayout } from "./components/events/EventsLayout";
import { EventsDashboard } from "./components/events/EventsDashboard";
import { EventDashboardWrapper } from "./components/events/EventDashboardWrapper";
import { EventUserDashboardPreview } from "./components/events/EventUserDashboardPreview";
import { EventMemberFlow } from "./components/events/EventMemberFlow";
import { EventsSchedule } from "./components/events/EventsSchedule";
import { EventsRegistrationHub } from "./components/events/EventsRegistrationHub";
import { EventsFormsHub } from "./components/events/EventsFormsHub";
import { EventsPeople } from "./components/events/EventsPeople";
import { EventsFundraising } from "./components/events/EventsFundraising";
import { EventsOperations } from "./components/events/EventsOperations";
import { EventsGallery } from "./components/events/EventsGallery";
import { EventsReports } from "./components/events/EventsReports";
import { EventsPoojaSeva } from "./components/events/EventsPoojaSeva";
import { EventsMealTokens } from "./components/events/EventsMealTokens";
import { TrustedVisitorsManagement } from "./components/visitors/TrustedVisitorsManagement";
import { GroupInviteManagement } from "./components/visitors/GroupInviteManagement";
import { SportsChallengesHub } from "./components/sports/SportsChallengesHub";
import { SportsRankingsHub } from "./components/sports/SportsRankingsHub";

import { EventsAccessManagement } from "./components/events/EventsAccessManagement";
import { AdminAccessManagement } from "./components/admin/AdminAccessManagement";
import { EventEditor } from "./components/events/EventEditor";
import { EventPublicRegistration } from "./components/events/EventPublicRegistration";
import { Login } from "./components/commons/login/Login";
import { Signup } from "./components/commons/login/Signup";
import { ForgotPassword } from "./components/commons/login/ForgotPassword";
import { KYCVerification } from "./components/commons/verification/KYCVerification";
import { KycWizardPage } from "./components/kyc/KycWizardPage";
import { ComplianceReportsPage } from "./components/kyc/ComplianceReportsPage";
import { SocialCirclesPage } from "./components/social/SocialCirclesPage";
import { MKitDashboard } from "./components/mkit/MKitDashboard";
import { GroupOrdersPage } from "./components/marketplace/GroupOrdersPage";
import { SmartDevicesPage } from "./components/ops/SmartDevicesPage";
import CommunityWalletPage from "./components/finance/CommunityWalletPage";
import IoTSensorDashboard from "./components/iot/IoTSensorDashboard";
import ReputationPage from "./components/profile/ReputationPage";
import InsightsDashboard from "./components/community-ops/InsightsDashboard";
import PlatformOpsDashboard from "./components/platform/PlatformOpsDashboard";
import ResidentDashboard from "./components/resident/ResidentDashboard";
import FmOpsDashboard from "./components/fm/FmOpsDashboard";
import CommunityManagerDashboard from "./components/community-ops/CommunityManagerDashboard";
import { PrivacyPage } from "./components/commons/privacy/PrivacyPage";
import { TermsPage } from "./components/commons/privacy/TermsPage";
import { AdminDashboard } from "./components/admin/AdminDashboard";
import { BusinessRevenueDashboard } from "./components/admin/BusinessRevenueDashboard";
import { SmartDashboard } from "./components/commons/SmartDashboard";
import { AdminHub } from "./components/admin/AdminHub";
import { ExpensesDashboard } from "./components/finance/ExpensesDashboard";
import { Chat } from "./components/chat/Chat";
import AppFlowChatbot from "./components/chat/AppFlowChatbot";
import { AssetCheckout } from "./components/assets/AssetCheckout";
import { ExpenseUpload } from "./components/assets/ExpenseUpload";
import { TreasurerQueue } from "./components/assets/TreasurerQueue";
import { InventoryDashboard } from "./components/inventory/InventoryDashboard";
import { InventoryManagement } from "./components/inventory/InventoryManagement";

// Community Management grouped pages
import { ProcurementDashboard } from "./components/community/ProcurementDashboard";
import { MaintenanceDashboard } from "./components/community/MaintenanceDashboard";
import { AssetAuditDashboard } from "./components/community/AssetAuditDashboard";

// Finance Management grouped pages
import { InvoicesDashboard } from "./components/finance/InvoicesDashboard";
import { BudgetDashboard } from "./components/finance/BudgetDashboard";
import { FinancialReports } from "./components/finance/FinancialReports";
import { LedgerFinance } from "./components/finance/LedgerFinance";
import { MyMoneyDashboard } from "./components/finance/personal/MyMoneyDashboard";
import { EventBudgetsView } from "./components/finance/budget/EventBudgetsView";
import { TournamentBudgetsView } from "./components/finance/budget/TournamentBudgetsView";
import { ManaSplitHub } from "./components/split/ManaSplitHub";

import { AdminCreateUser } from "./components/admin/AdminCreateUser";
import { AdminBulkUpload } from "./components/admin/AdminBulkUpload";
import { AdminVenues } from "./components/admin/AdminVenues";
import { AdminCommunity } from "./components/admin/AdminCommunity";
import { AdminRoleManagement } from "./components/admin/AdminRoleManagement";
import { LogsDashboard } from "./components/admin/LogsDashboard";
import { PlatformOperationsConsole } from "./components/admin/PlatformOperationsConsole";
import { AuditTrail } from "./components/admin/AuditTrail";
import { EmailTemplateBuilder } from "./components/admin/EmailTemplateBuilder";
import { EmailTemplatesTab } from "./components/admin/EmailTemplatesTab";
import { ProfileDashboard } from "./components/profile/ProfileDashboard";
import { PrivacyHub } from "./components/privacy/PrivacyHub";
import { PrivacyAdminHub } from "./components/privacy/admin/PrivacyAdminHub";
import { AdminDeletionRequests } from "./components/privacy/admin/AdminDeletionRequests";
import { AdminRetentionPolicies } from "./components/privacy/admin/AdminRetentionPolicies";
import { ArchitectureDocs } from "./components/architecture/ArchitectureDocs";
import { RootErrorElement } from "./components/commons/error/RootErrorElement";
import { PermissionGuard } from "./components/commons/guards/PermissionGuard";
import { useAuth } from "../contexts/AuthContext";
import { ConsentGate } from "../components/privacy/ConsentGate";
import PlatformRevenueDashboard from "./components/platform/BusinessRevenueDashboard";

function MKitDashboardRoute() {
  const { user } = useAuth();
  // Keep standalone tools public for visitors without a community, and enforce
  // the community module setting for signed-in users.
  if (!user) return <MKitDashboard />;
  return <PermissionGuard requiredModule="MANAKIT_TOOLS"><MKitDashboard /></PermissionGuard>;
}

// CPN (Community Professional Network) pages
import { CPNHub } from "./components/cpn/CPNHub";
import { CPNFeed } from "./components/cpn/CPNFeed";
import { CPNJobs } from "./components/cpn/CPNJobs";
import { CPNMentorship } from "./components/cpn/CPNMentorship";
import { CPNAIAssistant } from "./components/cpn/CPNAIAssistant";
import { MyProfessionalProfile } from "./components/cpn/MyProfessionalProfile";
import { ProfessionalDirectory } from "./components/cpn/ProfessionalDirectory";
import {
  CPNReferrals, CPNFreelance, CPNLearning, CPNCompanies,
  CPNBusiness, CPNStartups, CPNCollaborate, CPNResume,
  CPNGamification, CPNAnalytics, CPNNetwork
} from "./components/cpn/CPNSubViews";

// Sports pages
import { SportsLayout }       from "./components/sports/SportsLayout";
import { SportsDashboard }    from "./components/sports/SportsDashboard";
import { SportsSchedule }     from "./components/sports/SportsSchedule";
import { SportsAuction }      from "./components/sports/SportsAuction";
import { SportsAdmin }        from "./components/sports/admin/SportsAdmin";
import { SportsRegister }     from "./components/sports/SportsRegister";
import { SportsMultiRegister }from "./components/sports/SportsMultiRegister";
import { MySports }           from "./components/sports/MySports";
import { SportsAnalytics }    from "./components/sports/SportsAnalytics";
import { SportsTournamentBrowse } from "./components/sports/SportsTournamentBrowse";
import { SportsMyTeams }      from "./components/sports/SportsMyTeams";
import { SportsBadgeShowcase } from "./components/sports/SportsBadgeShowcase";
import { SportsMyAuctions }   from "./components/sports/SportsMyAuctions";
import { SportsTeamRegistration } from "./components/sports/SportsTeamRegistration";
import { SportsTrainers }        from "./components/sports/SportsTrainers";
import { SportsExternalPublicRegister } from "./components/sports/SportsExternalPublicRegister";
import { SportsVenueBrowse } from "./components/sports/venues/SportsVenueBrowse";
import { SportsFeed } from "./components/sports/SportsFeed";
import { SportsMatchmaking } from "./components/sports/SportsMatchmaking";
import { SportsMessages } from "./components/sports/SportsMessages";
import { SportsInsuranceWidget } from "./components/sports/SportsInsuranceWidget";
import { SportsVenueDetail } from "./components/sports/venues/SportsVenueDetail";

function TeamRegisterPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  return <SportsTeamRegistration eventId={Number(eventId)} onClose={() => navigate(-1)} />;
}

function OrgChartPage() {
  const { activeOrgId } = useHrmOrg();
  if (!activeOrgId) return null;
  return <OrgHierarchy orgId={activeOrgId} />;
}

function HrmRecruitmentPage() {
  const { activeOrgId } = useHrmOrg();
  if (!activeOrgId) return null;
  return <RecruitmentBoard orgId={activeOrgId} />;
}

function HrmPerformancePage() {
  const { activeOrgId } = useHrmOrg();
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  useEffect(() => {
    if (!activeOrgId) return;
    import("../services/hrm/hrmService").then(({ hrmService }) =>
      hrmService.getMyProfile(activeOrgId).then(emp => setEmployeeId(emp.id)).catch(() => {})
    );
  }, [activeOrgId]);
  if (!activeOrgId || !employeeId) return null;
  return <PerformanceManagement orgId={activeOrgId} employeeId={employeeId} />;
}

function HrmLearningPage() {
  const { activeOrgId } = useHrmOrg();
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  useEffect(() => {
    if (!activeOrgId) return;
    import("../services/hrm/hrmService").then(({ hrmService }) =>
      hrmService.getMyProfile(activeOrgId).then(emp => setEmployeeId(emp.id)).catch(() => {})
    );
  }, [activeOrgId]);
  if (!activeOrgId || !employeeId) return null;
  return <LearningDevelopment orgId={activeOrgId} employeeId={employeeId} />;
}

function HrmPayrollPage() {
  const { activeOrgId } = useHrmOrg();
  if (!activeOrgId) return null;
  return <PayrollManagement orgId={activeOrgId} isHrAdmin />;
}

function HrmExpensePage() {
  const { activeOrgId } = useHrmOrg();
  if (!activeOrgId) return null;
  return <ExpenseManagement orgId={activeOrgId} isHrAdmin />;
}

function HrmAssetPage() {
  const { activeOrgId } = useHrmOrg();
  if (!activeOrgId) return null;
  return <AssetManagement orgId={activeOrgId} isHrAdmin />;
}

function HrmTasksPage() {
  const { activeOrgId } = useHrmOrg();
  if (!activeOrgId) return null;
  return <TasksBoard orgId={activeOrgId} isHrAdmin />;
}

function HrmHelpDeskPage() {
  const { activeOrgId } = useHrmOrg();
  if (!activeOrgId) return null;
  return <HelpDesk orgId={activeOrgId} isHrAdmin />;
}

function HrmAnalyticsPage() {
  const { activeOrgId } = useHrmOrg();
  if (!activeOrgId) return null;
  return <HrAnalyticsDashboard orgId={activeOrgId} />;
}

function HrmCompliancePage() {
  const { activeOrgId } = useHrmOrg();
  if (!activeOrgId) return null;
  return <ComplianceAlerts orgId={activeOrgId} />;
}

function HrmAuditPage() {
  const { activeOrgId } = useHrmOrg();
  if (!activeOrgId) return null;
  return <AuditTrailViewer orgId={activeOrgId} />;
}

function HrmRolesPage() {
  const { activeOrgId } = useHrmOrg();
  if (!activeOrgId) return null;
  return <RoleManagement orgId={activeOrgId} />;
}

function HrmReportsPage() {
  const { activeOrgId } = useHrmOrg();
  if (!activeOrgId) return null;
  return <CustomReportBuilder orgId={activeOrgId} />;
}

function HrmSkillPassportPage() {
  return <SkillPassport />;
}

function HrmWorkforcePoolPage() {
  return <WorkforcePool />;
}

function HrmJobBoardPage() {
  return <JobBoard />;
}

function HrmDutyHandoverPage() {
  return <DutyHandover />;
}

function HrmIntegrationsPage() {
  return <IntegrationSettings />;
}

function HrmForecastingPage() {
  return <ForecastDashboard />;
}

import {
  MatchDetailPage,
  MatchLivePage,
  MatchScorePage,
  GenericMatchLivePage,
  GenericMatchScorePage,
  LeaderboardPage,
  RaceResultsPage,
  RaceScorePage,
  MatchStreamPage,
  MatchStreamControlPage,
} from "./components/sports/pages/SportsRoutePages";

import { VisitorManagement } from "./components/visitors/VisitorManagement";
import { ParkingManagement } from "./components/parking/ParkingManagement";
import { GuardManagement } from "./components/guard/GuardManagement";
import { GuardShiftHandover } from "./components/guard/GuardShiftHandover";
import { ParcelRoom } from "./components/parcels/ParcelRoom";
import { StaffManagement } from "./components/staff/StaffManagement";
import { MaintenanceScheduleAdmin } from "./components/maintenance/MaintenanceScheduleAdmin";
import { GeneratorMaintenanceDashboard } from "./components/maintenance/GeneratorMaintenanceDashboard";
import { WaterMaintenanceDashboard } from "./components/maintenance/WaterMaintenanceDashboard";
import { AccessCardsManagement } from "./components/access/AccessCardsManagement";
import { NoticeBoard } from "./components/notices/NoticeBoard";
import { ResourceBookingDashboard } from "./components/bookings/ResourceBookingDashboard";
import { ResourceAdmin } from "./components/bookings/admin/ResourceAdmin";
import { Helpdesk } from "./components/helpdesk/Helpdesk";
import { Polling } from "./components/polling/Polling";

// Vendor Management System pages
import { VendorAdminLayout } from "./components/vendor/admin/VendorAdminLayout";
import { VendorDashboard as VendorAdminDashboard } from "./components/vendor/admin/VendorDashboard";
import { VendorDirectory } from "./components/vendor/admin/VendorDirectory";
import { VendorRegistrations } from "./components/vendor/admin/VendorRegistrations";
import { VendorCategories } from "./components/vendor/admin/VendorCategories";
import { WorkOrdersManagement } from "./components/vendor/admin/WorkOrdersManagement";
import { ContractsManagement } from "./components/vendor/admin/ContractsManagement";
import { PaymentsManagement } from "./components/vendor/admin/PaymentsManagement";
import { VendorAnalytics } from "./components/vendor/admin/VendorAnalytics";
import { VendorPortalLayout } from "./components/vendor/portal/VendorPortalLayout";
import { VendorPortalDashboard } from "./components/vendor/portal/VendorPortalDashboard";
import { MyServices } from "./components/vendor/portal/MyServices";
import { MyBookings } from "./components/vendor/portal/MyBookings";
import { MyAvailability } from "./components/vendor/portal/MyAvailability";
import { MyPayments } from "./components/vendor/portal/MyPayments";
import { MyDocuments } from "./components/vendor/portal/MyDocuments";
import { MyRatings } from "./components/vendor/portal/MyRatings";
import { VendorProfile } from "./components/vendor/portal/VendorProfile";
import { VendorMerchantPayments } from "./components/vendor/portal/VendorMerchantPayments";
import { VendorProductCatalog } from "./components/vendor/portal/VendorProductCatalog";
import { VendorInventoryLedger } from "./components/vendor/portal/VendorInventoryLedger";
import { VendorGroceryOrders } from "./components/vendor/portal/VendorGroceryOrders";
import { VendorVerification } from "./components/vendor/portal/VendorVerification";
import { ServiceMarketplace } from "./components/vendor/marketplace/ServiceMarketplace";
import { VendorProfilePublic } from "./components/vendor/marketplace/VendorProfilePublic";
import { BookingFlow } from "./components/vendor/marketplace/BookingFlow";
import { MyBookingsResident } from "./components/vendor/marketplace/MyBookingsResident";
import { FavoriteVendors } from "./components/vendor/marketplace/FavoriteVendors";
import { VendorApplication } from "./components/vendor/portal/VendorApplication";
import { SportsVendorDashboard } from "./components/vendor/portal/sports/SportsVendorDashboard";
import { SportsVenueManager } from "./components/vendor/portal/sports/SportsVenueManager";
import { SportsSlotCalendar } from "./components/vendor/portal/sports/SportsSlotCalendar";
import { SportsBookingManager } from "./components/vendor/portal/sports/SportsBookingManager";
import { SportsPricingMatrix } from "./components/vendor/portal/sports/SportsPricingMatrix";
import { SportsCoachingPortal } from "./components/vendor/portal/sports/SportsCoachingPortal";
import { SportsMembershipsPortal } from "./components/vendor/portal/sports/SportsMembershipsPortal";
import { SportsEventsOrganizerPortal } from "./components/vendor/portal/sports/SportsEventsOrganizerPortal";
import { SportsSuppliersPortal } from "./components/vendor/portal/sports/SportsSuppliersPortal";
import { SportsIntelligencePortal } from "./components/vendor/portal/sports/SportsIntelligencePortal";
import { SportsMultiVenuePortal } from "./components/vendor/portal/sports/SportsMultiVenuePortal";

// Commerce pages
import { VendorCommerceProfile } from "./components/commerce/vendors/VendorCommerceProfile";
import { CommerceVendorDirectory } from "./components/commerce/vendors/CommerceVendorDirectory";
import CommerceProductCatalog from "./components/commerce/products/CommerceProductCatalog";
import MyCommerceProfile from "./components/commerce/customer/MyCommerceProfile";
import LoyaltyWallet from "./components/commerce/customer/LoyaltyWallet";
import MyOrders from "./components/commerce/orders/MyOrders";
import VendorOrderManagement from "./components/commerce/orders/VendorOrderManagement";
import { VendorSettlements } from "./components/vendor/portal/VendorSettlements";
import CommerceAnalyticsDashboard from "./components/commerce/vendors/CommerceAnalyticsDashboard";
import FlashSaleManagement from "./components/commerce/vendors/FlashSaleManagement";
import VendorRatingsDashboard from "./components/commerce/vendors/VendorRatingsDashboard";
import DisputeManagement from "./components/commerce/vendors/DisputeManagement";
import CommissionRulesManager from "./components/commerce/vendors/CommissionRulesManager";
import SubscriptionManagement from "./components/commerce/customer/SubscriptionManagement";
import ReturnExchangeManagement from "./components/commerce/orders/ReturnExchangeManagement";
import WalletDashboard from "./components/commerce/customer/WalletDashboard";
import BulkOrderManagement from "./components/commerce/orders/BulkOrderManagement";
import CouponManagement from "./components/commerce/vendors/CouponManagement";

// Food & Lifestyle OS pages
import { DeliverySlotManager } from "./components/food/DeliverySlotManager";
import { StockManager } from "./components/food/StockManager";
import { RecurringBasketManager } from "./components/food/RecurringBasketManager";
import { DeliveryBatchView } from "./components/food/DeliveryBatchView";
import { RefundManager } from "./components/food/RefundManager";
import { VendorPrepAnalytics } from "./components/food/VendorPrepAnalytics";
import { FoodLayout } from "./components/food/FoodLayout";
import { FoodDashboard } from "./components/food/FoodDashboard";
import { RestaurantBrowse } from "./components/food/RestaurantBrowse";
import { RestaurantDetail } from "./components/food/RestaurantDetail";
import { HomeChefMarketplace } from "./components/food/HomeChefMarketplace";
import { FoodOrders } from "./components/food/FoodOrders";
import { MealSubscriptions } from "./components/food/MealSubscriptions";
import { GroceryMarketplace } from "./components/food/GroceryMarketplace";
import { RecipePlatform } from "./components/food/RecipePlatform";
import { NutritionTracker } from "./components/food/NutritionTracker";
import { DiningReservations } from "./components/food/DiningReservations";
import { FoodEvents } from "./components/food/FoodEvents";
import { SmartPantry } from "./components/food/SmartPantry";
import { CateringPlatform } from "./components/food/CateringPlatform";
import { FoodProfile } from "./components/food/FoodProfile";
import { FoodAnalyticsDashboard } from "./components/food/FoodAnalyticsDashboard";
import { FreshKitchenHub } from "./components/fresh-kitchen/FreshKitchenHub";
import { BreakfastComboCustomizer } from "./components/fresh-kitchen/BreakfastComboCustomizer";
import { DailyBasketManager } from "./components/fresh-kitchen/DailyBasketManager";
import { VendorProductionCapacityView } from "./components/vendor/portal/VendorProductionCapacityView";
import { WellnessHub } from "./components/wellness/WellnessHub";
import { DietitianReviewPortal } from "./components/wellness/DietitianReviewPortal";
import { FreshVendorCapabilityManager } from "./components/fresh/vendor/FreshVendorCapabilityManager";
import { FreshVendorStaffManager } from "./components/fresh/vendor/FreshVendorStaffManager";
import { FreshVendorVerificationHub } from "./components/fresh/admin/FreshVendorVerificationHub";
import FreshAdminDashboard from "./components/fresh/admin/FreshAdminDashboard";
import FreshProductCatalogEditor from "./components/fresh/vendor/FreshProductCatalogEditor";
import FreshPricingApprovalHub from "./components/fresh/admin/FreshPricingApprovalHub";
import FreshProcessingProductionHub from "./components/fresh/vendor/FreshProcessingProductionHub";
import FreshDispatchRoutingHub from "./components/fresh/vendor/FreshDispatchRoutingHub";
import FreshVendorSettlementLedger from "./components/fresh/vendor/FreshVendorSettlementLedger";

// CPOS (Community Property Operating System) modules
import CPOSDashboardPage from "./components/cpos/dashboard/DashboardPage";
import CPOSPropertyListPage from "./components/cpos/property/PropertyListPage";
import CPOSPropertyDetailPage from "./components/cpos/property/PropertyDetailPage";
import CPOSPropertyCreatePage from "./components/cpos/property/PropertyCreatePage";
import CPOSOwnershipPage from "./components/cpos/ownership/OwnershipPage";
import CPOSOccupancyPage from "./components/cpos/occupancy/OccupancyPage";
import CPOSResidentsPage from "./components/cpos/occupancy/ResidentsPage";
import CPOSFinanceDashboard from "./components/cpos/finance/FinanceDashboard";
import CPOSAIAdvisorPage from "./components/cpos/ai/AIAdvisorPage";
import CPOSAnalyticsDashboard from "./components/cpos/analytics/AnalyticsDashboard";
import CPOSDocumentVault from "./components/cpos/documents/DocumentVault";
import CPOSCRMPipelinePage from "./components/cpos/crm/CRMPipelinePage";
import CPOSLeadsPage from "./components/cpos/sales/LeadsPage";
import CPOSLeadDetailPage from "./components/cpos/crm/LeadDetailPage";
import CPOSCRMAnalyticsPage from "./components/cpos/crm/CRMAnalyticsPage";
import CPOSBrokerCommissionPage from "./components/cpos/crm/BrokerCommissionPage";
import CPOSPortalIntegrationsPage from "./components/cpos/crm/PortalIntegrationsPage";
import { CrmEmailTemplatesPage as CPOSCrmEmailTemplatesPage } from "./components/cpos/crm/CrmEmailTemplatesPage";
import CPOSCrmLeaderboardPage from "./components/cpos/crm/CrmLeaderboardPage";
import CPOSApprovalsPage from "./components/cpos/crm/ApprovalsPage";
import CPOSDripSequencesPage from "./components/cpos/crm/DripSequencesPage";
import CPOSCustomReportPage from "./components/cpos/crm/CustomReportPage";
import CPOSRentalDashboard from "./components/cpos/rental/RentalDashboard";
import CPOSLeasePage from "./components/cpos/rental/LeasePage";

// CPN (Community Professional Network) modules


// Service Platform pages
import { ServicesLayout } from "./components/services/ServicesLayout";
import { ServiceBrowse } from "./components/services/ServiceBrowse";
import { MyRequests } from "./components/services/MyRequests";
import { ProviderDashboard } from "./components/services/ProviderDashboard";
import { AdminServices } from "./components/services/AdminServices";
import { InstaHelp } from "./components/services/InstaHelp";
import { InteriorsMarketplace } from "./components/services/InteriorsMarketplace";
import { InteriorProjects } from "./components/services/InteriorProjects";
  import { InteriorVendors } from "./components/services/InteriorVendors";
// Home Services (Community Help) pages
import { HomeServicesLayout } from "./components/home-services/HomeServicesLayout";
import { HomeServicesDashboard } from "./components/home-services/HomeServicesDashboard";
import { FindHomeHelp } from "./components/home-services/FindHomeHelp";
import { MyHomeHelp } from "./components/home-services/MyHomeHelp";
import { MyHomeServiceBookings } from "./components/home-services/MyHomeServiceBookings";
import { HomeServiceRequirements } from "./components/home-services/HomeServiceRequirements";
import { WorkerPackagesView } from "./components/home-services/WorkerPackagesView";
import { HomeServiceReviews } from "./components/home-services/HomeServiceReviews";
import { HomeServiceReports } from "./components/home-services/HomeServiceReports";
import { HomeServiceAdminDashboard } from "./components/home-services/HomeServiceAdminDashboard";
import { HomeServicePayments } from "./components/home-services/HomeServicePayments";
import { HomeServiceLeaves } from "./components/home-services/HomeServiceLeaves";
import { HomeServiceSchedule } from "./components/home-services/HomeServiceSchedule";
import { ServiceTechnicianTracker } from "./components/home-services/ServiceTechnicianTracker";

// Vehicle Care (Washcaro integration)
import { VehicleCareAdminDashboard } from "./components/vehicle-care/VehicleCareAdminDashboard";
import { VehicleCareVendorPortal } from "./components/vehicle-care/VehicleCareVendorPortal";

// Community Ecosystem New Modules
import { EmergencyCenter } from "./components/emergency/EmergencyCenter";
import { GroupBuyingHub } from "./components/group-buying/GroupBuyingHub";
import { GroupBuyingCatalog } from "./components/group-buying/GroupBuyingCatalog";
import { DealsListing } from "./components/group-buying/DealsListing";
import { DealDetail } from "./components/group-buying/DealDetail";
import { DealCheckout } from "./components/group-buying/DealCheckout";
import { AlmostUnlocked } from "./components/group-buying/AlmostUnlocked";
import { FestivalDeals } from "./components/group-buying/FestivalDeals";
import { MonthlyBaskets } from "./components/group-buying/MonthlyBaskets";
import { BuyAgain } from "./components/group-buying/BuyAgain";
import { BuyingGroups } from "./components/group-buying/BuyingGroups";
import { CommunitySavingsDashboard } from "./components/group-buying/CommunitySavingsDashboard";
import { AIDemandSearch } from "./components/group-buying/AIDemandSearch";
import { MyOrders as GroupBuyingMyOrders } from "./components/group-buying/MyOrders";
import { DemandBoard } from "./components/group-buying/DemandBoard";
import { DemandDetail } from "./components/group-buying/DemandDetail";
import { VendorProfilePage } from "./components/group-buying/VendorProfilePage";
import { PickupPassPage } from "./components/group-buying/PickupPassPage";
import { PickupScanner } from "./components/group-buying/PickupScanner";
import { OrderReviewPage } from "./components/group-buying/OrderReviewPage";
import { OrderDisputePage } from "./components/group-buying/OrderDisputePage";
import { ExploreTrips } from "./components/trips/ExploreTrips";
import { SmartHelpdeskDashboard } from "./components/helpdesk/SmartHelpdeskDashboard";
import { PersonalizedFeed } from "./components/graph/PersonalizedFeed";
import { DiscoverPage } from "./components/discover/DiscoverPage";
import { MaintenanceDues } from "./components/finance/MaintenanceDues";
import { AdminBillingDashboard } from "./components/finance/AdminBillingDashboard";
import { SocietyErpDashboard } from "./components/finance/SocietyErpDashboard";
import { IoTEdgeDashboard } from "./components/iot/IoTEdgeDashboard";
import { AmenityBookingDashboard } from "./components/amenity/AmenityBookingDashboard";
import { LldShowcaseDashboard } from "./components/lld/LldShowcaseDashboard";
import { HelpdeskSlaDashboard } from "./components/helpdesk/HelpdeskSlaDashboard";
import { ParkingEvDashboard } from "./components/parking/ParkingEvDashboard";
import { DsaShowcaseDashboard } from "./components/dsa/DsaShowcaseDashboard";
import { VendorProcurementDashboard } from "./components/procurement/VendorProcurementDashboard";
import { ArchitectureShowcaseDashboard } from "./components/architecture/ArchitectureShowcaseDashboard";
import TenancyWorkflowDashboard from "./components/tenancy/TenancyWorkflowDashboard";
import MobileEngineeringDashboard from "./components/mobile/MobileEngineeringDashboard";
import SocietyAssetAuditDashboard from "./components/assetaudit/AssetAuditDashboard";
import BuilderHandoverDashboard from "./components/handover/BuilderHandoverDashboard";
import StaffPayrollDashboard from "./components/staffpayroll/StaffPayrollDashboard";
import StatutoryNoticeDashboard from "./components/noticeboard/StatutoryNoticeDashboard";
import ChildSecurityDashboard from "./components/childsecurity/ChildSecurityDashboard";
import RuntimeProfilingDashboard from "./components/profiling/RuntimeProfilingDashboard";
import GuardOpsDashboard from "./components/guardops/GuardOpsDashboard";
import ErpAuditDashboard from "./components/erpaudit/ErpAuditDashboard";
import AccessControlTestDashboard from "./components/accesscontrol/AccessControlTestDashboard";
import SosEmergencyTestDashboard from "./components/sosemergency/SosEmergencyTestDashboard";
import TestAutomationDashboard from "./components/testautomation/TestAutomationDashboard";
import DataMigrationTestDashboard from "./components/datamigration/DataMigrationTestDashboard";
import DailySubscriptionTestDashboard from "./components/dailysubscription/DailySubscriptionTestDashboard";
import TenantKycTestDashboard from "./components/tenantkyc/TenantKycTestDashboard";
import CommunityPollsTestDashboard from "./components/communitypolls/CommunityPollsTestDashboard";
import UtilityMeterTestDashboard from "./components/utilitymeter/UtilityMeterTestDashboard";
import ChaosResilienceTestDashboard from "./components/chaosresilience/ChaosResilienceTestDashboard";
import WhatsappBotTestDashboard from "./components/whatsappbot/WhatsappBotTestDashboard";
import MegaTownshipTestDashboard from "./components/megatownship/MegaTownshipTestDashboard";
import GuardPayrollTestDashboard from "./components/guardpayroll/GuardPayrollTestDashboard";
import DataPrivacyTestDashboard from "./components/dataprivacy/DataPrivacyTestDashboard";
import ObservabilityTestDashboard from "./components/observability/ObservabilityTestDashboard";
import ClubhousePosTestDashboard from "./components/clubhousepos/ClubhousePosTestDashboard";
import BuilderHandoverTestDashboard from "./components/builderhandover/BuilderHandoverTestDashboard";
import NoticeboardTestDashboard from "./components/noticeboard/NoticeboardTestDashboard";
import AccessibilityTestDashboard from "./components/accessibility/AccessibilityTestDashboard";
import PerfBenchmarkTestDashboard from "./components/perfbenchmark/PerfBenchmarkTestDashboard";
import { BillsAndAutopayDashboard } from "./components/finance/bills/BillsAndAutopayDashboard";
import { SafetyCommandCenter } from "./components/safety/SafetyCommandCenter";
import { CommunityTrustAndSafetyDashboard } from "./components/safety/CommunityTrustAndSafetyDashboard";
import { PetRegistryDashboard } from "./components/pets/PetRegistryDashboard";
import { HealthPortal } from "../pages/health/HealthPortal";
import { InsurancePortal } from "../pages/insurance/InsurancePortal";
import { GoldPortal } from "../pages/gold/GoldPortal";
import { JewelleryPortal } from "../pages/jewellery/JewelleryPortal";
import { MutualFundsPortal } from "../pages/investments/MutualFundsPortal";
import { SplitBillPortal } from "../pages/split/SplitBillPortal";
import { MoviePortal } from "../pages/entertainment/MoviePortal";
import FDPortal from "../pages/investments/FDPortal";
import LoanPortal from "../pages/finance/LoanPortal";
import KhataBook from "../pages/finance/KhataBook";
import { ManaPayHub } from "./components/payments/unified/ManaPayHub";

// New cross-module parity components
import { PersonalFinanceDashboard } from "./components/personal-finance/PersonalFinanceDashboard";
import { HealthDashboard } from "./components/health/HealthDashboard";
import WellnessDashboard from "./components/wellness/WellnessDashboard";
import FoodJournal from "./components/wellness/FoodJournal";
import MealLogger from "./components/wellness/MealLogger";
import WaterTracker from "./components/wellness/WaterTracker";
import WellnessChallenges from "./components/wellness/WellnessChallenges";
import CalorieTracker from "./components/wellness/CalorieTracker";
import WellnessProviders from "./components/wellness/WellnessProviders";
import WellnessProfilePage from "./components/wellness/WellnessProfile";
import WorkoutLogger from "./components/wellness/WorkoutLogger";
import WorkoutHistory from "./components/wellness/WorkoutHistory";
import BodyMetricsTimeline from "./components/wellness/BodyMetricsTimeline";
import ActivityGoalSettings from "./components/wellness/ActivityGoalSettings";
import StepCounterWidget from "./components/wellness/StepCounterWidget";
import WearableDevices from "./components/wellness/WearableDevices";
import UnifiedFitnessDashboard from "./components/wellness/UnifiedFitnessDashboard";
import TrainerPrograms from "./components/wellness/TrainerPrograms";
import TrainerProgramDetail from "./components/wellness/TrainerProgramDetail";
import LogSportsWorkout from "./components/wellness/LogSportsWorkout";
import { HealthGuardDashboard } from "./components/healthguard/HealthGuardDashboard";
import { EmergencyContacts } from "./components/healthguard/EmergencyContacts";
import { IncidentTracker } from "./components/healthguard/IncidentTracker";
import { SosScreen } from "./components/healthguard/SosScreen";
import { HealthProfile } from "./components/healthguard/HealthProfile";
import ResponderHub from "./components/healthguard/ResponderHub";
import AmbulanceBookingScreen from "./components/healthguard/AmbulanceBooking";
import AdminIncidentDashboard from "./components/healthguard/AdminIncidentDashboard";
import AmbulanceDispatch from "./components/healthguard/AmbulanceDispatch";
import WearableAlertsDashboard from "./components/healthguard/WearableAlertsDashboard";
import { ConnectedHealthOverview } from "./components/healthguard/ConnectedHealthOverview";
import { CommuteDashboard } from "./components/commute/CommuteDashboard";
import { MobilityDashboard } from "./components/mobility/MobilityDashboard";
import { SchoolBusLiveTracker } from "./components/mobility/SchoolBusLiveTracker";
import { BbpsUtilityPaymentHub } from "./components/finance/BbpsUtilityPaymentHub";
import { TelehealthVideoRoom } from "./components/healthcare/TelehealthVideoRoom";
import { CommunityForumHub } from "./components/forum/CommunityForumHub";
import { ProjectsDashboard } from "./components/projects/ProjectsDashboard";
import { AutomationDashboard } from "./components/automation/AutomationDashboard";
import { IntelligenceDashboard } from "./components/intelligence/IntelligenceDashboard";
import { AiChatDashboard } from "./components/ai-chat/AiChatDashboard";
import { CalendarDashboard } from "./components/calendar/CalendarDashboard";
import { FoodOpsHub } from "./components/food-ops/FoodOpsHub";
import { HealthcareHub } from "./components/healthcare/HealthcareHub";
import { HealthcareHub as HealthcareOpsHub } from "./components/healthcare-ops/HealthcareHub";
import SportsOpsHub from "./components/sports-ops/SportsOpsHub";
import PaymentsHub from "./components/payments/PaymentsHub";
import HomeServicesHub from "./components/home-services/HomeServicesHub";
import { OpsControlRoom } from "./components/community-ops/OpsControlRoom";
import { OpsDashboardLive } from "./components/community-ops/OpsDashboardLive";
import OrderTrackingPage from "./components/commerce/orders/OrderTrackingPage";
import { HomeChefOnboarding } from "./components/food/HomeChefOnboarding";
import { StaffAttendance } from "./components/community-ops/StaffAttendance";
import { DigitalPassManager } from "./components/community-ops/DigitalPassManager";
import { ParcelManager } from "./components/community-ops/ParcelManager";
import { MoveRequestManager } from "./components/community-ops/MoveRequestManager";
import { AssetMaintenance } from "./components/community-ops/AssetMaintenance";
import { WatchlistManager } from "./components/community-ops/WatchlistManager";
import { RwaReports } from "./components/community-ops/RwaReports";
import { CommerceDashboard } from "./components/commerce/CommerceDashboard";
import { ManaCommerceHub } from "./components/commerce/ManaCommerceHub";
import SettlementManagement from "./components/commerce/vendors/SettlementManagement";
import { MobileRechargeHub } from "./components/recharge/MobileRechargeHub";

// Mana Academy
import { EducationHub } from "./components/education/EducationHub";
import { PublicAdmissionForm } from "./components/education/PublicAdmissionForm";
import { PublicInstitutionMicrosite } from "./components/education/PublicInstitutionMicrosite";
import { AcademyLayout } from "./components/academy/AcademyLayout";
import { AcademyDashboard } from "./components/academy/AcademyDashboard";
import { MyLearningView } from "./components/academy/MyLearningView";
import { InstructorHubView } from "./components/academy/InstructorHubView";
import { AcademyAdminHub } from "./components/academy/AcademyAdminHub";

// Mana Deals & Community Commerce Network
import { OffersLayout } from "./components/offers/OffersLayout";
import { OffersDashboard } from "./components/offers/OffersDashboard";
import { MyClaimsView } from "./components/offers/MyClaimsView";
import { MarketEventsView } from "./components/offers/MarketEventsView";
import { BusinessDirectoryView } from "./components/offers/BusinessDirectoryView";
import { CommunityDemandView } from "./components/offers/CommunityDemandView";
import { CommerceAdminHub } from "./components/offers/CommerceAdminHub";

// Mana Governance (Community Decisions, Meetings & Voting)
import { GovernanceLayout } from "./components/governance/GovernanceLayout";
import { GovernanceDashboard } from "./components/governance/GovernanceDashboard";
import { MeetingsManagement } from "./components/governance/MeetingsManagement";
import { ProposalsHub } from "./components/governance/ProposalsHub";
import { VotingCenter } from "./components/governance/VotingCenter";
import { ResolutionsBoard } from "./components/governance/ResolutionsBoard";
import { DigitalVault } from "./components/governance/DigitalVault";
import { CommitteeAndElections } from "./components/governance/CommitteeAndElections";
import { NocRequests } from "./components/governance/NocRequests";
import { BylawsRulesPanel } from "./components/governance/BylawsRulesPanel";
import { PartnerEcosystemDashboard } from "./components/admin/PartnerEcosystemDashboard";

// Permission constants
import {
  VIEW_FEED, VIEW_SPORTS_MENU, VIEW_EVENT_REGISTRATIONS,
  VIEW_LIVE_AUCTION, VIEW_AUCTION_CONFIG, VIEW_TEAMS_DASHBOARD,
  VIEW_PLAYER_POOL, VIEW_AUCTION_RESULTS,
  CREATE_EDIT_SPORTS_MAIN, VIEW_ADMIN, BULK_UPLOAD, MANAGE_COMMUNITIES,
  MANAGE_ROLES, VIEW_MARKETPLACE, CREATE_LISTING, VIEW_JOBS, VIEW_EVENTS, REGISTER_EVENT,
  VIEW_EVENT_DASHBOARD, VIEW_EVENT_SCHEDULE, VIEW_EVENT_REGISTRATION, VIEW_EVENT_PEOPLE,
  VIEW_EVENT_FUNDRAISING, VIEW_EVENT_OPERATIONS, VIEW_EVENT_MEDIA, VIEW_EVENT_GALLERY,
  VIEW_EVENT_REPORTS, CREATE_EVENT, MANAGE_EVENT_DASHBOARD, MANAGE_EVENT_FORMS,
  VIEW_VISITORS, VIEW_SAFETY, VIEW_PARKING, MANAGE_PARKING, VIEW_GUARDS, MANAGE_GUARDS,
  VIEW_NOTICES, VIEW_AMENITIES, VIEW_TICKETS, VIEW_POLLS,
  VIEW_VENDOR_MANAGEMENT, MANAGE_VENDORS, BOOK_VENDOR_SERVICE,
  MANAGE_WORK_ORDERS, MANAGE_CONTRACTS, MANAGE_VENDOR_PAYMENTS,
  VIEW_VENDOR_ANALYTICS,
  VIEW_RESOURCE_BOOKING, MANAGE_RESOURCES,
  VIEW_FOOD_RESTAURANTS, VIEW_FOOD_ORDERS, VIEW_FOOD_SUBSCRIPTIONS,
  VIEW_FOOD_GROCERY, VIEW_FOOD_RECIPES, VIEW_FOOD_NUTRITION,
  VIEW_FOOD_DINING, VIEW_FOOD_EVENTS, VIEW_FOOD_PANTRY,
  VIEW_FOOD_CATERING, VIEW_FOOD_PROFILE, VIEW_FOOD_ANALYTICS,
  VIEW_FOOD_HOME_CHEFS,
  VIEW_SERVICE_CATALOG, VIEW_SERVICE_REQUESTS, MANAGE_SERVICE_CATALOG,
  VIEW_HOME_SERVICE, MANAGE_HOME_HELP, MANAGE_WORKER,
  VIEW_EMERGENCY, VIEW_GROUP_BUYING, VIEW_TRIPS, VIEW_DISCOVER, VIEW_MAINTENANCE_DUES, PAY_MAINTENANCE_DUES,
  VIEW_COMMERCE_VENDORS, VIEW_COMMERCE_PRODUCTS, VIEW_COMMERCE_ORDERS, MANAGE_COMMERCE_ORDERS,
  VIEW_COMMERCE_INVENTORY, VIEW_COMMERCE_ANALYTICS, VIEW_COMMERCE_SETTLEMENTS,
  VIEW_HRM,
} from "../constants/permissions";

import { ResidentAuthExperience } from "./components/auth/resident/ResidentAuthExperience";

// Kitty Party & Social Circles pages
import { KittyPartyDashboard } from "./components/kitty/kittyPartyDashboard";
import { KittyPartyCircleList } from "./components/kitty/kittyPartyCircleList";
import { KittyPartyCreateCircle } from "./components/kitty/kittyPartyCreateCircle";
import { KittyPartyCircleDetails } from "./components/kitty/kittyPartyCircleDetails";
import { KittyPartyLedgerView } from "./components/kitty/kittyPartyLedgerView";
import { KittyPartyHousieRoom } from "./components/kitty/kittyPartyHousieRoom";
import { KittyPartyExpenseSplitView } from "./components/kitty/kittyPartyExpenseSplitView";

function HealthSubRouteRedirect() {
  const { tab } = useParams();
  return <Navigate to={`/health?tab=${tab || 'doctors'}`} replace />;
}

export const router = createBrowserRouter([
  {
    path: "/onboarding",
    Component: ResidentAuthExperience,
  },
  {
    path: "/auth/resident-onboarding",
    Component: ResidentAuthExperience,
  },
  {
    path: "/resident-auth",
    Component: ResidentAuthExperience,
  },
  {
    path: "/login",
    Component: Login,
  },
  {
    path: "/signup",
    Component: Signup,
  },
  {
    path: "/forgot-password",
    Component: ForgotPassword,
  },
  {
    path: "/kyc-verification",
    Component: KYCVerification,
  },
  {
    path: "/profile/kyc",
    element: <KycWizardPage />,
  },
  {
    path: "/items/:id",
    Component: AssetCheckout,
  },
  {
    path: "/event-register/:eventId?",
    Component: EventPublicRegistration,
  },
  {
    path: "/sports/register/external/:token",
    Component: SportsExternalPublicRegister,
  },
  {
    path: "/education/apply/:code",
    Component: PublicAdmissionForm,
  },
  {
    path: "/education/school/:code",
    Component: PublicInstitutionMicrosite,
  },
  {
    path: "/privacy",
    Component: PrivacyPage,
  },
  {
    path: "/terms",
    Component: TermsPage,
  },
  {
    path: "/public/manakit",
    Component: MKitDashboardRoute,
  },
  {
    path: "/public/mkit",
    Component: MKitDashboardRoute,
  },
  {
    path: "/public/tools",
    Component: MKitDashboardRoute,
  },
  {
    path: "/",
    Component: Layout,
    errorElement: <RootErrorElement />,
    children: [
      { 
        index: true, 
        element: <PermissionGuard permission={VIEW_FEED} requiredModule="COMMUNITY_FEED"><Feed /></PermissionGuard> 
      },
      { 
        path: "feed", 
        element: <PermissionGuard permission={VIEW_FEED} requiredModule="COMMUNITY_FEED"><Feed /></PermissionGuard> 
      },
      {
        path: "sports",
        Component: SportsLayout,
        children: [
          { 
            index: true, 
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsDashboard /></PermissionGuard> 
          },
          { 
            path: "my-sports", 
            element: <PermissionGuard sportsAdminOnly permission={VIEW_EVENT_REGISTRATIONS} requiredModule="SPORTS"><MySports /></PermissionGuard> 
          },
          {
            path: "tournaments",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsTournamentBrowse /></PermissionGuard>
          },
          {
            path: "my-teams",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsMyTeams /></PermissionGuard>
          },
          {
            path: "badges",
            element: <PermissionGuard superAdminOnly requiredModule="SPORTS"><SportsBadgeShowcase /></PermissionGuard>
          },
          {
            path: "feed",
            element: <PermissionGuard superAdminOnly requiredModule="SPORTS"><SportsFeed /></PermissionGuard>
          },
          {
            path: "find-players",
            element: <PermissionGuard superAdminOnly requiredModule="SPORTS"><SportsMatchmaking /></PermissionGuard>
          },
          {
            path: "messages",
            element: <PermissionGuard superAdminOnly requiredModule="SPORTS"><SportsMessages /></PermissionGuard>
          },
          {
            path: "insurance",
            element: <PermissionGuard superAdminOnly requiredModule="SPORTS"><SportsInsuranceWidget /></PermissionGuard>
          },
          {
            path: "my-auctions",
            element: <PermissionGuard anyPermissions={[VIEW_LIVE_AUCTION, VIEW_AUCTION_CONFIG]} requiredModule="SPORTS"><SportsMyAuctions /></PermissionGuard>
          },
          {
            path: "team-register/:eventId",
            element: <PermissionGuard permission={VIEW_EVENT_REGISTRATIONS} requiredModule="SPORTS"><TeamRegisterPage /></PermissionGuard>
          },
          {
            path: "register",
            element: <PermissionGuard permission={VIEW_EVENT_REGISTRATIONS} requiredModule="SPORTS"><MySports /></PermissionGuard>
          },
          {
            path: "register/:eventUuid",
            element: <PermissionGuard permission={VIEW_EVENT_REGISTRATIONS} requiredModule="SPORTS"><SportsRegister /></PermissionGuard>
          },
          {
            path: "register-tournament/:tournamentId",
            element: <PermissionGuard permission={VIEW_EVENT_REGISTRATIONS} requiredModule="SPORTS"><SportsMultiRegister /></PermissionGuard>
          },
          {
            path: "schedule",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsSchedule /></PermissionGuard>
          },
          {
            path: "schedule/:eventId",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsSchedule /></PermissionGuard>
          },
          {
            path: "trainers",
            element: <PermissionGuard superAdminOnly requiredModule="SPORTS"><SportsTrainers /></PermissionGuard>
          },
          {
            path: "venues",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsVenueBrowse /></PermissionGuard>
          },
          {
            path: "venues/:venueId",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsVenueDetail /></PermissionGuard>
          },
          {
            path: "auction",
            element: <PermissionGuard anyPermissions={[VIEW_LIVE_AUCTION, VIEW_AUCTION_CONFIG, VIEW_TEAMS_DASHBOARD, VIEW_PLAYER_POOL, VIEW_EVENT_REGISTRATIONS, VIEW_AUCTION_RESULTS]} requiredModule="SPORTS"><SportsAuction /></PermissionGuard>
          },
          {
            path: "auction/:eventId",
            element: <PermissionGuard anyPermissions={[VIEW_LIVE_AUCTION, VIEW_AUCTION_CONFIG, VIEW_TEAMS_DASHBOARD, VIEW_PLAYER_POOL, VIEW_EVENT_REGISTRATIONS, VIEW_AUCTION_RESULTS]} requiredModule="SPORTS"><SportsAuction /></PermissionGuard>
          },
          { 
            path: "admin", 
            element: <PermissionGuard permission={CREATE_EDIT_SPORTS_MAIN} requiredModule="SPORTS"><SportsAdmin /></PermissionGuard> 
          },
          {
            path: "analytics",
            element: <PermissionGuard sportsAdminOnly requiredModule="SPORTS"><SportsAnalytics /></PermissionGuard>
          },
          {
            path: "match/:matchId",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><MatchDetailPage /></PermissionGuard>,
          },
          {
            path: "match/:matchId/live",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><MatchLivePage /></PermissionGuard>,
          },
          {
            path: "match/:matchId/score",
            element: <PermissionGuard permission={CREATE_EDIT_SPORTS_MAIN} requiredModule="SPORTS"><MatchScorePage /></PermissionGuard>,
          },
          {
            path: "match/generic/:matchId/live",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><GenericMatchLivePage /></PermissionGuard>,
          },
          {
            path: "match/generic/:matchId/score",
            element: <PermissionGuard permission={CREATE_EDIT_SPORTS_MAIN} requiredModule="SPORTS"><GenericMatchScorePage /></PermissionGuard>,
          },
          {
            path: "leaderboard",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><LeaderboardPage /></PermissionGuard>,
          },
          {
            path: "leaderboard/:tournamentId",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><LeaderboardPage /></PermissionGuard>,
          },
          {
            path: "race/:matchId",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><RaceResultsPage /></PermissionGuard>,
          },
          {
            path: "race/:matchId/score",
            element: <PermissionGuard permission={CREATE_EDIT_SPORTS_MAIN} requiredModule="SPORTS"><RaceScorePage /></PermissionGuard>,
          },
          {
            path: "match/:matchId/stream",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><MatchStreamPage /></PermissionGuard>,
          },
          {
            path: "match/:matchId/stream/manage",
            element: <PermissionGuard permission={CREATE_EDIT_SPORTS_MAIN} requiredModule="SPORTS"><MatchStreamControlPage /></PermissionGuard>,
          },
          {
            path: "challenge",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsChallengesHub /></PermissionGuard>,
          },
          {
            path: "challenges",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsChallengesHub /></PermissionGuard>,
          },
          {
            path: "rankings",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsRankingsHub /></PermissionGuard>,
          },
        ],
      },
      {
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
      },
      {
        path: "marketplace",
        element: <PermissionGuard permission={VIEW_MARKETPLACE} requiredModule="MARKETPLACE"><MarketplaceLayout /></PermissionGuard>,
        children: [
          { index: true, Component: Marketplace },
          { path: ":id", Component: ProductDetail },
          {
            path: "my-listings",
            element: <PermissionGuard permission={CREATE_LISTING} requiredModule="MARKETPLACE"><MyListings /></PermissionGuard>,
          },
          { path: "wishlist", Component: WishlistPage },
          { path: "orders", Component: OrdersPage },
          { path: "donations", Component: DonationsPage },
          { path: "lost-found", Component: LostAndFoundPage },
          { path: "sell", Component: CreateListingPage },
          { path: "create", Component: CreateListingPage },
        ],
      },
      {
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
      },
      {
        path: "home-services",
        element: <PermissionGuard permission={VIEW_HOME_SERVICE} requiredModule="HOME_SERVICES"><HomeServicesLayout /></PermissionGuard>,
        children: [
          { index: true, Component: HomeServicesDashboard },
          { path: "find-help", Component: FindHomeHelp },
          { path: "my-help", Component: MyHomeHelp },
          { path: "bookings", Component: MyHomeServiceBookings },
          { path: "track", Component: ServiceTechnicianTracker },
          { path: "track/:id", Component: ServiceTechnicianTracker },
          { path: "tracking/:id", Component: ServiceTechnicianTracker },
          { path: "requirements", Component: HomeServiceRequirements },
          { path: "schedule", Component: HomeServiceSchedule },
          { path: "payments", Component: HomeServicePayments },
          { path: "leaves", Component: HomeServiceLeaves },
          { path: "packages", Component: WorkerPackagesView },
          { path: "reviews", Component: HomeServiceReviews },
          { path: "reports", Component: HomeServiceReports },
          { path: "admin", element: <PermissionGuard permission={MANAGE_WORKER} requiredModule="HOME_SERVICES"><HomeServiceAdminDashboard /></PermissionGuard> },
        ],
      },
      {
        path: "vehicle-care",
        children: [
          { index: true, element: <PermissionGuard anyPermissions={[VIEW_HOME_SERVICE, VIEW_ADMIN]} requiredModule="HOME_SERVICES"><VehicleCareAdminDashboard /></PermissionGuard> },
          { path: "vendor", element: <PermissionGuard anyPermissions={[VIEW_HOME_SERVICE, VIEW_ADMIN]} requiredModule="HOME_SERVICES"><VehicleCareVendorPortal /></PermissionGuard> },
        ],
      },
      {
        path: "visitors",
        element: <PermissionGuard permission={VIEW_VISITORS} requiredModule="VISITORS"><VisitorManagement /></PermissionGuard>
      },
      {
        path: "visitors/trusted",
        element: <PermissionGuard permission={VIEW_VISITORS} requiredModule="VISITORS"><TrustedVisitorsManagement /></PermissionGuard>
      },
      {
        path: "visitors/whitelist",
        element: <PermissionGuard permission={VIEW_VISITORS} requiredModule="VISITORS"><TrustedVisitorsManagement /></PermissionGuard>
      },
      {
        path: "visitors/group-invite",
        element: <PermissionGuard permission={VIEW_VISITORS} requiredModule="VISITORS"><GroupInviteManagement /></PermissionGuard>
      },
      {
        path: "visitors/group-invites",
        element: <PermissionGuard permission={VIEW_VISITORS} requiredModule="VISITORS"><GroupInviteManagement /></PermissionGuard>
      },
      {
        path: "parcels",
        element: <PermissionGuard anyPermissions={[VIEW_VISITORS, VIEW_ADMIN]} requiredModule="VISITORS"><ParcelRoom /></PermissionGuard>
      },
      {
        path: "access/cards",
        element: <PermissionGuard anyPermissions={[VIEW_SAFETY, VIEW_VISITORS, VIEW_ADMIN]} requiredModule="VISITORS"><AccessCardsManagement /></PermissionGuard>
      },
      {
        path: "staff",
        element: <PermissionGuard anyPermissions={[VIEW_GUARDS, MANAGE_GUARDS, VIEW_ADMIN]} requiredModule="GUARDS"><StaffManagement /></PermissionGuard>
      },
      {
        path: "maintenance/schedules",
        element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><MaintenanceScheduleAdmin /></PermissionGuard>
      },
      {
        path: "maintenance/generator",
        element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><GeneratorMaintenanceDashboard /></PermissionGuard>
      },
      {
        path: "maintenance/water",
        element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><WaterMaintenanceDashboard /></PermissionGuard>
      },
      {
        path: "parking",
        element: <PermissionGuard permission={VIEW_PARKING} requiredModule="PARKING"><ParkingManagement /></PermissionGuard>
      },
      {
        path: "guards",
        element: <PermissionGuard permission={VIEW_GUARDS} requiredModule="GUARDS"><GuardManagement /></PermissionGuard>
      },
      {
        path: "notices",
        element: <PermissionGuard permission={VIEW_NOTICES} requiredModule="NOTICES"><NoticeBoard /></PermissionGuard>
      },
      {
        path: "bookings",
        element: <PermissionGuard permission={VIEW_RESOURCE_BOOKING} requiredModule="BOOKINGS"><ResourceBookingDashboard /></PermissionGuard>
      },
      {
        path: "helpdesk",
        element: <PermissionGuard permission={VIEW_TICKETS} requiredModule="HELPDESK"><SmartHelpdeskDashboard /></PermissionGuard>
      },
      {
        path: "polls",
        element: <PermissionGuard permission={VIEW_POLLS} requiredModule="POLLS"><Polling /></PermissionGuard>
      },
      {
        path: "jobs", 
        element: <PermissionGuard permission={VIEW_JOBS} requiredModule="JOBS"><Jobs /></PermissionGuard> 
      },
      {
        path: "events",
        element: <PermissionGuard requiredModule="EVENTS"><EventsLayout /></PermissionGuard>,
        children: [
          { index: true, element: <PermissionGuard anyPermissions={[VIEW_EVENTS, VIEW_EVENT_DASHBOARD]}><EventDashboardWrapper /></PermissionGuard> },
          { path: "dashboard-preview", element: <PermissionGuard adminOnly anyPermissions={[VIEW_EVENTS, REGISTER_EVENT]}><EventUserDashboardPreview /></PermissionGuard> },
          { path: "member-flow", element: <PermissionGuard superAdminOnly><EventMemberFlow /></PermissionGuard> },
          { path: "schedule", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, VIEW_EVENT_SCHEDULE]}><EventsSchedule /></PermissionGuard> },
          { path: "registration", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, VIEW_EVENT_REGISTRATION, REGISTER_EVENT]}><EventsRegistrationHub /></PermissionGuard> },
          { path: "forms", element: <PermissionGuard anyPermissions={[MANAGE_EVENT_FORMS]}><EventsFormsHub /></PermissionGuard> },
          { path: "people", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, VIEW_EVENT_PEOPLE]}><EventsPeople /></PermissionGuard> },
          { path: "fundraising", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, VIEW_EVENT_FUNDRAISING]}><EventsFundraising /></PermissionGuard> },
          { path: "operations", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, VIEW_EVENT_OPERATIONS]}><EventsOperations /></PermissionGuard> },
          { path: "media", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, VIEW_EVENT_MEDIA, VIEW_EVENT_GALLERY]}><EventsGallery /></PermissionGuard> },
          { path: "reports", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, VIEW_EVENT_MEDIA, VIEW_EVENT_REPORTS, VIEW_EVENT_DASHBOARD]}><EventsReports /></PermissionGuard> },
          { path: "create", element: <PermissionGuard anyPermissions={[CREATE_EVENT, MANAGE_EVENT_DASHBOARD]}><EventEditor /></PermissionGuard> },
          { path: ":id/edit", element: <PermissionGuard anyPermissions={[CREATE_EVENT, MANAGE_EVENT_DASHBOARD]}><EventEditor /></PermissionGuard> },
          { path: "pooja", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, REGISTER_EVENT]}><EventsPoojaSeva /></PermissionGuard> },
          { path: ":id/pooja", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, REGISTER_EVENT]}><EventsPoojaSeva /></PermissionGuard> },
          { path: "meals", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, REGISTER_EVENT]}><EventsMealTokens /></PermissionGuard> },
          { path: ":id/meals", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, REGISTER_EVENT]}><EventsMealTokens /></PermissionGuard> },
        ],
      },
      {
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
      },
      {
        path: "finance",
        children: [
          {
            path: "expenses",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><LedgerFinance section="expense" /></PermissionGuard>
          },
          {
            path: "invoices",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><LedgerFinance section="invoice" /></PermissionGuard>
          },
          {
            path: "accounting",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><LedgerFinance section="accounting" /></PermissionGuard>
          },
          {
            path: "brs",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><LedgerFinance section="accounting" /></PermissionGuard>
          },
          {
            path: "reconciliation",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><LedgerFinance section="accounting" /></PermissionGuard>
          },
          {
            path: "budget",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><BudgetDashboard /></PermissionGuard>
          },
          {
            path: "event-budgets",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><EventBudgetsView /></PermissionGuard>
          },
          {
            path: "tournament-budgets",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><TournamentBudgetsView /></PermissionGuard>
          },
          {
            path: "reports",
            element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><FinancialReports /></PermissionGuard>
          }
        ]
      },
      {
        path: "vendor-apply",
        Component: VendorApplication,
      },
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
          { path: "daily-basket", Component: DailyBasketManager },
          { path: "slots", element: <DeliverySlotManager /> },
          { path: "stock", element: <StockManager /> },
          { path: "baskets", element: <RecurringBasketManager /> },
          { path: "batches", element: <DeliveryBatchView /> },
          { path: "refunds", element: <RefundManager /> },
          { path: "prep-analytics", element: <VendorPrepAnalytics /> },
        ],
      },
      {
        path: "chat",
        element: <Chat />,
      },
      {
        path: "flow-chatbot",
        element: <AppFlowChatbot />,
      },
      {
        path: "profile",
        Component: ProfileDashboard
      },
      {
        path: "privacy-settings",
        Component: PrivacyHub
      },
      {
        path: "privacy-hub",
        Component: PrivacyHub
      },
      {
        path: "my-data",
        Component: PrivacyHub
      },
      {
        path: "cpn",
        element: <PermissionGuard permission={VIEW_JOBS} requiredModule="JOBS"><CPNHub /></PermissionGuard>,
        children: [
          { index: true, element: <CPNFeed /> },
          { path: "feed", element: <CPNFeed /> },
          { path: "directory", element: <ProfessionalDirectory /> },
          { path: "profile", element: <MyProfessionalProfile /> },
          { path: "network", element: <CPNNetwork /> },
          { path: "jobs", element: <CPNJobs /> },
          { path: "referrals", element: <CPNReferrals /> },
          { path: "freelance", element: <CPNFreelance /> },
          { path: "mentorship", element: <CPNMentorship /> },
          { path: "learning", element: <CPNLearning /> },
          { path: "companies", element: <CPNCompanies /> },
          { path: "business", element: <CPNBusiness /> },
          { path: "startups", element: <CPNStartups /> },
          { path: "events", element: <Events /> },
          { path: "collaborate", element: <CPNCollaborate /> },
          { path: "resume", element: <CPNResume /> },
          { path: "ai-assistant", element: <CPNAIAssistant /> },
          { path: "messages", element: <Chat /> },
          { path: "gamification", element: <CPNGamification /> },
          { path: "analytics", element: <CPNAnalytics /> },
        ]
      },
      {
        path: "architecture",
        element: <PermissionGuard permission={VIEW_ADMIN}><ArchitectureDocs /></PermissionGuard>,
      },
      {
        path: "architecture/logs",
        element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><LogsDashboard /></PermissionGuard>
      },
      {
        path: "architecture/operations",
        element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><PlatformOperationsConsole /></PermissionGuard>
      },
      {
        path: "admin/operations",
        element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><PlatformOperationsConsole /></PermissionGuard>
      },
      // ── CPOS (Community Property Operating System) Routes ─────────
      
      // ── Access & Biometric Turnstiles ───────────────────────────
      { path: "access/turnstiles", element: <PermissionGuard anyPermissions={[VIEW_SAFETY, VIEW_VISITORS, VIEW_ADMIN]} requiredModule="VISITORS"><BiometricTurnstileMonitor /></PermissionGuard> },
      { path: "access/kiosk", element: <FaceAttendanceKiosk /> },
      // ── Offline Sync & Queuing ──────────────────────────────────
      { path: "sync", element: <PermissionGuard><OfflineSyncManager /></PermissionGuard> },
      // ── IoT Sub-Metering & Telemetry ────────────────────────────
      { path: "iot/meters", element: <PermissionGuard requiredModule="COMMUNITY_MGMT"><SmartMeterDashboard /></PermissionGuard> },
      // ── Notifications Preference Center ─────────────────────────
      { path: "settings/notifications", element: <PermissionGuard><NotificationPreferenceCenter /></PermissionGuard> },
      // ── Smart Parking & ANPR Live Gate ──────────────────────────
      { path: "parking/anpr", element: <PermissionGuard anyPermissions={[VIEW_PARKING, MANAGE_PARKING, VIEW_ADMIN]} requiredModule="VISITORS"><AnprGateLiveMonitor /></PermissionGuard> },
      { path: "parking/ev-charging", element: <PermissionGuard anyPermissions={[VIEW_PARKING, MANAGE_PARKING, VIEW_ADMIN]} requiredModule="VISITORS"><EvChargingManagement /></PermissionGuard> },
      { path: "parking/ev-book", element: <PermissionGuard anyPermissions={[VIEW_PARKING, MANAGE_PARKING, VIEW_ADMIN]} requiredModule="VISITORS"><EvChargingManagement /></PermissionGuard> },
      { path: "mobility/ev-charging", element: <PermissionGuard anyPermissions={[VIEW_PARKING, MANAGE_PARKING, VIEW_ADMIN]} requiredModule="VISITORS"><EvChargingManagement /></PermissionGuard> },
      // ── School Bus Live GPS & Society Carpool Hub ──────────────
      { path: "school-bus", element: <PermissionGuard><SchoolBusView /></PermissionGuard> },
      { path: "mobility/school-bus", element: <PermissionGuard><SchoolBusView /></PermissionGuard> },
      { path: "carpool", element: <PermissionGuard><CarpoolHubView /></PermissionGuard> },
      { path: "mobility/carpool", element: <PermissionGuard><CarpoolHubView /></PermissionGuard> },
      { path: "cpos", element: <PermissionGuard requiredModule="CPOS"><CPOSDashboardPage /></PermissionGuard> },
      { path: "cpos/properties", element: <PermissionGuard requiredModule="CPOS"><CPOSPropertyListPage /></PermissionGuard> },
      { path: "cpos/properties/new", element: <PermissionGuard requiredModule="CPOS" adminOnly><CPOSPropertyCreatePage /></PermissionGuard> },
      { path: "cpos/properties/:propertyCode", element: <PermissionGuard requiredModule="CPOS"><CPOSPropertyDetailPage /></PermissionGuard> },
      { path: "cpos/ownership", element: <PermissionGuard requiredModule="CPOS"><CPOSOwnershipPage /></PermissionGuard> },
      { path: "cpos/occupancy", element: <PermissionGuard requiredModule="CPOS"><CPOSOccupancyPage /></PermissionGuard> },
      { path: "cpos/residents", element: <PermissionGuard requiredModule="CPOS"><CPOSResidentsPage /></PermissionGuard> },
      { path: "cpos/finance", element: <PermissionGuard requiredModule="CPOS"><CPOSFinanceDashboard /></PermissionGuard> },
      { path: "cpos/ai", element: <PermissionGuard requiredModule="CPOS"><CPOSAIAdvisorPage /></PermissionGuard> },
      { path: "cpos/analytics", element: <PermissionGuard requiredModule="CPOS"><CPOSAnalyticsDashboard /></PermissionGuard> },
      { path: "cpos/documents", element: <PermissionGuard requiredModule="CPOS"><CPOSDocumentVault /></PermissionGuard> },
      { path: "cpos/crm", element: <PermissionGuard requiredModule="CPOS"><CPOSCRMPipelinePage /></PermissionGuard> },
      { path: "cpos/crm/leads", element: <PermissionGuard requiredModule="CPOS"><CPOSLeadsPage /></PermissionGuard> },
      { path: "cpos/crm/leads/:leadId", element: <PermissionGuard requiredModule="CPOS"><CPOSLeadDetailPage /></PermissionGuard> },
      { path: "cpos/crm/analytics", element: <PermissionGuard requiredModule="CPOS"><CPOSCRMAnalyticsPage /></PermissionGuard> },
      { path: "cpos/crm/brokers", element: <PermissionGuard requiredModule="CPOS"><CPOSBrokerCommissionPage /></PermissionGuard> },
      { path: "cpos/crm/integrations", element: <PermissionGuard requiredModule="CPOS"><CPOSPortalIntegrationsPage /></PermissionGuard> },
      { path: "cpos/crm/email-templates", element: <PermissionGuard requiredModule="CPOS"><CPOSCrmEmailTemplatesPage /></PermissionGuard> },
      { path: "cpos/crm/leaderboard", element: <PermissionGuard requiredModule="CPOS"><CPOSCrmLeaderboardPage /></PermissionGuard> },
      { path: "cpos/crm/approvals", element: <PermissionGuard requiredModule="CPOS"><CPOSApprovalsPage /></PermissionGuard> },
      { path: "cpos/crm/drip", element: <PermissionGuard requiredModule="CPOS"><CPOSDripSequencesPage /></PermissionGuard> },
      { path: "cpos/crm/reports", element: <PermissionGuard requiredModule="CPOS"><CPOSCustomReportPage /></PermissionGuard> },
      { path: "cpos/rentals", element: <PermissionGuard requiredModule="CPOS"><CPOSRentalDashboard /></PermissionGuard> },
      { path: "cpos/leases", element: <PermissionGuard requiredModule="CPOS"><CPOSLeasePage /></PermissionGuard> },
      // ── New Community Ecosystem Modules ─────────────────────────
      { path: "emergency", element: <PermissionGuard permission={VIEW_EMERGENCY} requiredModule="EMERGENCY"><EmergencyCenter /></PermissionGuard> },
      { path: "group-buying", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><GroupBuyingHub /></PermissionGuard> },
      { path: "group-buying/deals", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><DealsListing /></PermissionGuard> },
      { path: "group-buying/deal/:dealId", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><DealDetail /></PermissionGuard> },
      { path: "group-buying/checkout/:dealId", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><DealCheckout /></PermissionGuard> },
      { path: "group-buying/almost-unlocked", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><AlmostUnlocked /></PermissionGuard> },
      { path: "group-buying/festival-deals", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><FestivalDeals /></PermissionGuard> },
      { path: "group-buying/monthly-baskets", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><MonthlyBaskets /></PermissionGuard> },
      { path: "group-buying/buy-again", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><BuyAgain /></PermissionGuard> },
      { path: "group-buying/buying-groups", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><BuyingGroups /></PermissionGuard> },
      { path: "group-buying/savings", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><CommunitySavingsDashboard /></PermissionGuard> },
      { path: "group-buying/ai-search", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><AIDemandSearch /></PermissionGuard> },
      { path: "group-buying/my-orders", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><GroupBuyingMyOrders /></PermissionGuard> },
      { path: "group-buying/demand-board", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><DemandBoard /></PermissionGuard> },
      { path: "group-buying/demand/:demandId", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><DemandDetail /></PermissionGuard> },
      { path: "group-buying/vendor/:vendorId", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><VendorProfilePage /></PermissionGuard> },
      { path: "group-buying/pickup-pass/:orderId", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><PickupPassPage /></PermissionGuard> },
      { path: "group-buying/pickup-scanner", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><PickupScanner /></PermissionGuard> },
      { path: "group-buying/review/:orderId", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><OrderReviewPage /></PermissionGuard> },
      { path: "group-buying/dispute/:orderId", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><OrderDisputePage /></PermissionGuard> },
      { path: "group-buying/catalog", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><GroupBuyingCatalog /></PermissionGuard> },
      { path: "fresh-kitchen", element: <PermissionGuard requiredModule="FOOD_OS"><FreshKitchenHub /></PermissionGuard> },
      { path: "fresh-kitchen/combos/:id", element: <PermissionGuard requiredModule="FOOD_OS"><BreakfastComboCustomizer /></PermissionGuard> },
      { path: "daily-basket", element: <PermissionGuard requiredModule="FOOD_OS"><DailyBasketManager /></PermissionGuard> },
      { path: "wellness-basket", element: <PermissionGuard anyModules={["FOOD_OS", "HEALTH"]}><WellnessHub /></PermissionGuard> },
      { path: "wellness-basket/admin", element: <PermissionGuard anyPermissions={[VIEW_ADMIN]}><DietitianReviewPortal /></PermissionGuard> },
      { path: "vendor/portal/capacity", element: <VendorProductionCapacityView /> },
      { path: "trips", element: <PermissionGuard permission={VIEW_TRIPS} requiredModule="TRIPS"><ExploreTrips /></PermissionGuard> },
      { path: "helpdesk-smart", element: <PermissionGuard permission={VIEW_TICKETS} requiredModule="HELPDESK"><SmartHelpdeskDashboard /></PermissionGuard> },
      { path: "discover", element: <PermissionGuard permission={VIEW_DISCOVER} requiredModule="COMMUNITY_GRAPH"><PersonalizedFeed /></PermissionGuard> },
      { path: "search", element: <DiscoverPage /> },
      { path: "finance/maintenance", element: <PermissionGuard permission={VIEW_MAINTENANCE_DUES} requiredModule="FINANCE_MGMT"><MaintenanceDues /></PermissionGuard> },
      { path: "finance/billing", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><AdminBillingDashboard /></PermissionGuard> },
      { path: "finance/society-erp", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><SocietyErpDashboard /></PermissionGuard> },
      { path: "iot/edge", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="IOT_MGMT"><IoTEdgeDashboard /></PermissionGuard> },
      { path: "amenity/booking", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="AMENITY_MGMT"><AmenityBookingDashboard /></PermissionGuard> },
      { path: "lld/showcase", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><LldShowcaseDashboard /></PermissionGuard> },
      { path: "helpdesk/sla", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="HELPDESK_MGMT"><HelpdeskSlaDashboard /></PermissionGuard> },
      { path: "parking/ev", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="PARKING_MGMT"><ParkingEvDashboard /></PermissionGuard> },
      { path: "dsa/showcase", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><DsaShowcaseDashboard /></PermissionGuard> },
      { path: "vendor/procurement", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><VendorProcurementDashboard /></PermissionGuard> },
      { path: "architecture/showcase", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><ArchitectureShowcaseDashboard /></PermissionGuard> },
      { path: "tenancy/workflows", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><TenancyWorkflowDashboard /></PermissionGuard> },
      { path: "mobile/engineering", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><MobileEngineeringDashboard /></PermissionGuard> },
      { path: "asset/audit", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><SocietyAssetAuditDashboard /></PermissionGuard> },
      { path: "builder/handover", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><BuilderHandoverDashboard /></PermissionGuard> },
      { path: "staff/payroll", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><StaffPayrollDashboard /></PermissionGuard> },
      { path: "notices/statutory", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><StatutoryNoticeDashboard /></PermissionGuard> },
      { path: "child/security", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><ChildSecurityDashboard /></PermissionGuard> },
      { path: "runtime/profiling", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><RuntimeProfilingDashboard /></PermissionGuard> },
      { path: "guard/ops", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><GuardOpsDashboard /></PermissionGuard> },
      { path: "erp/audit", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><ErpAuditDashboard /></PermissionGuard> },
      { path: "access-control/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><AccessControlTestDashboard /></PermissionGuard> },
      { path: "sos/emergency", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><SosEmergencyTestDashboard /></PermissionGuard> },
      { path: "test/automation", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><TestAutomationDashboard /></PermissionGuard> },
      { path: "data-migration/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><DataMigrationTestDashboard /></PermissionGuard> },
      { path: "daily-subscription/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><DailySubscriptionTestDashboard /></PermissionGuard> },
      { path: "tenant-kyc/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><TenantKycTestDashboard /></PermissionGuard> },
      { path: "community-polls/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><CommunityPollsTestDashboard /></PermissionGuard> },
      { path: "utility-meter/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><UtilityMeterTestDashboard /></PermissionGuard> },
      { path: "chaos-resilience/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><ChaosResilienceTestDashboard /></PermissionGuard> },
      { path: "whatsapp-bot/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><WhatsappBotTestDashboard /></PermissionGuard> },
      { path: "mega-township/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><MegaTownshipTestDashboard /></PermissionGuard> },
      { path: "guard-payroll/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><GuardPayrollTestDashboard /></PermissionGuard> },
      { path: "data-privacy/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><DataPrivacyTestDashboard /></PermissionGuard> },
      { path: "observability/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><ObservabilityTestDashboard /></PermissionGuard> },
      { path: "clubhouse-pos/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><ClubhousePosTestDashboard /></PermissionGuard> },
      { path: "builder-handover/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><BuilderHandoverTestDashboard /></PermissionGuard> },
      { path: "noticeboard/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><NoticeboardTestDashboard /></PermissionGuard> },
      { path: "accessibility/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><AccessibilityTestDashboard /></PermissionGuard> },
      { path: "perf-benchmark/test", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><PerfBenchmarkTestDashboard /></PermissionGuard> },
      { path: "finance/bills", element: <PermissionGuard anyPermissions={[VIEW_MAINTENANCE_DUES, PAY_MAINTENANCE_DUES, VIEW_ADMIN]} requiredModule="FINANCE_MGMT"><BillsAndAutopayDashboard /></PermissionGuard> },
      { path: "bills", element: <PermissionGuard anyPermissions={[VIEW_MAINTENANCE_DUES, PAY_MAINTENANCE_DUES, VIEW_ADMIN]} requiredModule="FINANCE_MGMT"><BillsAndAutopayDashboard /></PermissionGuard> },
      { path: "pay", element: <PermissionGuard anyPermissions={[VIEW_MAINTENANCE_DUES, PAY_MAINTENANCE_DUES, VIEW_ADMIN]} anyModules={["FINANCE_MGMT", "PAYMENTS", "MANA_PAY"]}><ManaPayHub /></PermissionGuard> },
      { path: "payments", element: <PermissionGuard anyPermissions={[VIEW_MAINTENANCE_DUES, PAY_MAINTENANCE_DUES, VIEW_ADMIN]} anyModules={["FINANCE_MGMT", "PAYMENTS", "MANA_PAY"]}><ManaPayHub /></PermissionGuard> },
      { path: "my-money", element: <MyMoneyDashboard /> },
      { path: "split", element: <ManaSplitHub /> },
      { path: "split/:groupId", element: <ManaSplitHub /> },
      { path: "safety", element: <PermissionGuard anyPermissions={[VIEW_SAFETY, VIEW_VISITORS, VIEW_ADMIN]} anyModules={["VISITORS", "SAFETY"]}><SafetyCommandCenter /></PermissionGuard> },
      { path: "safety/trust", element: <PermissionGuard anyPermissions={[VIEW_SAFETY, VIEW_VISITORS, VIEW_ADMIN]} anyModules={["VISITORS", "SAFETY"]}><CommunityTrustAndSafetyDashboard /></PermissionGuard> },
      { path: "admin/trust-safety", element: <PermissionGuard anyPermissions={[VIEW_ADMIN]} requiredModule="ADMIN_HUB"><CommunityTrustAndSafetyDashboard /></PermissionGuard> },
      { path: "pets", element: <PermissionGuard requiredModule="HOME_SERVICES"><PetRegistryDashboard /></PermissionGuard> },
      { path: "health", element: <ConsentGate purpose="HEALTH_RECORDS"><HealthPortal /></ConsentGate> },
      { path: "insurance", element: <InsurancePortal /> },
      { path: "gold", element: <GoldPortal /> },
      { path: "jewellery", element: <JewelleryPortal /> },
      { path: "jewellery/:id", element: <JewelleryPortal /> },
      { path: "jewellery/try-on", element: <JewelleryPortal /> },
      { path: "jewellery/vendor/:vendorId", element: <JewelleryPortal /> },
      { path: "jewellery/appointments", element: <JewelleryPortal /> },
      { path: "mutual-funds", element: <MutualFundsPortal /> },
      { path: "split-bill", element: <SplitBillPortal /> },
      { path: "movies", element: <PermissionGuard anyModules={["ENTERTAINMENT", "MOVIES"]} requiredModule="ENTERTAINMENT"><MoviePortal /></PermissionGuard> },
      { path: "fd", element: <FDPortal /> },
      { path: "loans", element: <LoanPortal /> },
      // ── Mana Education (institution administration) ─────────────
      { path: "education", element: <EducationHub /> },
      // ── Mana Academy (Community Learning & Skill-Sharing) ────────
      {
        path: "academy",
        element: <PermissionGuard requiredModule="ACADEMY"><AcademyLayout /></PermissionGuard>,
        children: [
          { index: true, element: <AcademyDashboard /> },
          { path: "my-learning", element: <MyLearningView /> },
          { path: "teaching", element: <InstructorHubView /> },
          { path: "admin", element: <PermissionGuard adminOnly requiredModule="ACADEMY"><AcademyAdminHub /></PermissionGuard> },
        ],
      },
      // ── Mana Deals & Community Commerce Network ──────────────
      {
        path: "deals",
        element: <PermissionGuard requiredModule="COMMUNITY_OFFERS"><OffersLayout /></PermissionGuard>,
        children: [
          { index: true, element: <OffersDashboard /> },
          { path: "market-days", element: <MarketEventsView /> },
          { path: "partners", element: <BusinessDirectoryView /> },
          { path: "demands", element: <CommunityDemandView /> },
          { path: "my-claims", element: <MyClaimsView /> },
          { path: "admin", element: <PermissionGuard adminOnly requiredModule="COMMUNITY_OFFERS"><CommerceAdminHub /></PermissionGuard> },
        ],
      },
      // ── AdTech: Brand Campaigns & Resident Ad Serving ──────────────
      {
        path: "adtech",
        children: [
          { index: true, element: <CampaignDashboardPage /> },
          { path: "campaigns", element: <CampaignDashboardPage /> },
          { path: "campaigns/:campaignId/analytics", element: <AdAnalyticsPage /> },
        ],
      },
      // ── Sample Vouchers & Kiosk Redemption ──────────────
      {
        path: "vouchers",
        children: [
          { index: true, element: <VouchersPage /> },
          { path: "kiosk", element: <KioskPage /> },
        ],
      },
      // ── Statutory Accounting, GST/TDS Rule Engine & Tally Sync ──
      {
        path: "accounting",
        children: [
          { index: true, element: <StatutoryTaxEnginePage /> },
          { path: "tax-engine", element: <StatutoryTaxEnginePage /> },
          { path: "tally-audit", element: <AuditTallySyncPage /> },
        ],
      },
      // ── Cloud FinOps & Cost-Aware Telecom Router ───────────────
      { path: "finops", element: <FinOpsDashboardPage /> },
      // ── Vernacular OTA Localization & Voice Gate Entry ─────────
      { path: "localization", element: <VernacularVoiceConsolePage /> },
      // ── Clubhouse Café POS & Pool Guest Passes ─────────────────
      { path: "clubhouse", element: <ClubhouseConsolePage /> },
      // ── Audit Forensics, Event Sourcing & Time-Travel ──────────
      { path: "forensics", element: <AuditForensicsPage /> },
      // ── Data Corruption Recovery & Adaptive Backfills ──────────
      { path: "recovery", element: <RecoveryConsolePage /> },
      // ── Daily Help & Multi-Society Staff Attendance ────────────
      { path: "daily-help", element: <DailyHelpConsolePage /> },
      // ── Notifications & e-Intercom Matrix Testing ──────────────
      { path: "intercom-matrix", element: <IntercomMatrixPage /> },
      // ── New Modules (Web-Mobile Parity) ──────────────
      { path: "personal-finance", element: <PersonalFinanceDashboard /> },
      { path: "khatabook", element: <KhataBook /> },
      { path: "health", element: <ConsentGate purpose="HEALTH_RECORDS"><HealthDashboard /></ConsentGate> },
      {
        path: "wellness",
        children: [
          { index: true, element: <WellnessDashboard /> },
          { path: "food-journal", element: <FoodJournal /> },
          { path: "log-meal", element: <MealLogger /> },
          { path: "water", element: <WaterTracker /> },
          { path: "challenges", element: <WellnessChallenges /> },
          { path: "providers", element: <WellnessProviders /> },
          { path: "profile", element: <WellnessProfilePage /> },
          { path: "log-workout", element: <WorkoutLogger /> },
          { path: "workouts", element: <WorkoutHistory /> },
          { path: "body-metrics", element: <BodyMetricsTimeline /> },
          { path: "goals", element: <ActivityGoalSettings /> },
          { path: "steps", element: <StepCounterWidget /> },
          { path: "devices", element: <WearableDevices /> },
          { path: "fitness", element: <UnifiedFitnessDashboard /> },
          { path: "trainer-programs", element: <TrainerPrograms /> },
          { path: "trainer-programs/:id", element: <TrainerProgramDetail /> },
          { path: "log-sports", element: <LogSportsWorkout /> },
          { path: "calories", element: <CalorieTracker /> },
        ],
      },
      {
        path: "healthguard",
        children: [
          { index: true, element: <HealthGuardDashboard /> },
          { path: "connected-health", element: <ConnectedHealthOverview /> },
          { path: "contacts", element: <EmergencyContacts /> },
          { path: "incidents", element: <IncidentTracker /> },
          { path: "sos", element: <SosScreen /> },
          { path: "profile", element: <HealthProfile /> },
          { path: "responder", element: <ResponderHub /> },
          { path: "ambulance", element: <AmbulanceBookingScreen /> },
          { path: "admin/incidents", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><AdminIncidentDashboard /></PermissionGuard> },
          { path: "ambulance-dispatch", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><AmbulanceDispatch /></PermissionGuard> },
          { path: "admin/wearable-alerts", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><WearableAlertsDashboard /></PermissionGuard> },
        ],
      },
      { path: "commute", element: <CommuteDashboard /> },
      { path: "commute/rides", element: <CommuteDashboard /> },
      { path: "mobility", element: <MobilityDashboard /> },
      { path: "school-bus", element: <SchoolBusLiveTracker /> },
      { path: "bbps", element: <BbpsUtilityPaymentHub /> },
      { path: "finance/bbps", element: <BbpsUtilityPaymentHub /> },
      { path: "personal-finance", element: <PersonalFinanceDashboard /> },
      { path: "finance/pfm", element: <PersonalFinanceDashboard /> },
      { path: "forum", element: <CommunityForumHub /> },
      { path: "community/forum", element: <CommunityForumHub /> },
      { path: "projects", element: <ProjectsDashboard /> },
      { path: "automation", element: <AutomationDashboard /> },
      { path: "intelligence", element: <IntelligenceDashboard /> },
      { path: "ai-chat", element: <AiChatDashboard /> },
      { path: "calendar", element: <CalendarDashboard /> },
      { path: "commerce", element: <CommerceDashboard /> },
      { path: "commerce-hub", element: <ManaCommerceHub /> },
      { path: "commerce/handover", element: <ManaCommerceHub /> },
      // ── Food & Grocery Operations ────────────────────────────────────────
      { path: "food", element: <FoodOpsHub /> },
      // ── Healthcare Operations ─────────────────────────────────────────────
      { path: "healthcare", element: <ConsentGate purpose="HEALTH_RECORDS"><HealthcareHub /></ConsentGate> },
      { path: "healthcare/video-room", element: <ConsentGate purpose="HEALTH_RECORDS"><TelehealthVideoRoom /></ConsentGate> },
      { path: "healthcare/video-room/:appointmentId", element: <ConsentGate purpose="HEALTH_RECORDS"><TelehealthVideoRoom /></ConsentGate> },
      { path: "health/video-room", element: <ConsentGate purpose="HEALTH_RECORDS"><TelehealthVideoRoom /></ConsentGate> },
      { path: "healthcare-ops", element: <HealthcareOpsHub /> },
      { path: "sports-ops", element: <SportsOpsHub /> },
      { path: "payments-ops", element: <PaymentsHub /> },
      { path: "home-services", element: <HomeServicesHub /> },
      // ── Community Operations ─────────────────────────────────────────────
      { path: "ops/control-room", element: <OpsControlRoom /> },
      { path: "ops/dashboard", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><OpsDashboardLive /></PermissionGuard> },
      { path: "ops/attendance", element: <StaffAttendance /> },
      { path: "ops/passes", element: <DigitalPassManager /> },
      { path: "ops/parcels", element: <ParcelManager /> },
      { path: "ops/move-requests", element: <MoveRequestManager /> },
      { path: "ops/assets", element: <AssetMaintenance /> },
      { path: "ops/watchlist", element: <WatchlistManager /> },
      { path: "ops/reports", element: <RwaReports /> },
      { path: "ops/integrations", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><PartnerEcosystemDashboard /></PermissionGuard> },
      // ── Mana Governance (Community Decisions, Meetings & Voting) ────────
      {
        path: "governance",
        element: <PermissionGuard requiredModule="GOVERNANCE"><GovernanceLayout /></PermissionGuard>,
        children: [
          { index: true, element: <GovernanceDashboard /> },
          { path: "dashboard", element: <GovernanceDashboard /> },
          { path: "meetings", element: <MeetingsManagement /> },
          { path: "proposals", element: <ProposalsHub /> },
          { path: "voting", element: <VotingCenter /> },
          { path: "resolutions", element: <ResolutionsBoard /> },
          { path: "vault", element: <DigitalVault /> },
          { path: "committee", element: <CommitteeAndElections /> },
          { path: "noc", element: <NocRequests /> },
          { path: "bylaws", element: <BylawsRulesPanel /> },
        ],
      },
      // ── Mana HRM (Human Resource Management) ────────
      {
        path: "hrm",
        element: <PermissionGuard permission={VIEW_HRM} requiredModule="HRM"><HrmLayout /></PermissionGuard>,
        children: [
          { index: true, element: <HrmDashboard /> },
          { path: "employees", element: <EmployeeDirectory /> },
          { path: "employees/:employeeId", element: <EmployeeProfile /> },
          { path: "attendance", element: <AttendanceManagement /> },
          { path: "leaves", element: <LeaveManagement /> },
          { path: "shifts", element: <ShiftManagement /> },
          { path: "recruitment", element: <HrmRecruitmentPage /> },
          { path: "performance", element: <HrmPerformancePage /> },
          { path: "learning", element: <HrmLearningPage /> },
          { path: "payroll", element: <HrmPayrollPage /> },
          { path: "expenses", element: <HrmExpensePage /> },
          { path: "assets", element: <HrmAssetPage /> },
          { path: "tasks", element: <HrmTasksPage /> },
          { path: "helpdesk", element: <HrmHelpDeskPage /> },
          { path: "analytics", element: <HrmAnalyticsPage /> },
          { path: "compliance", element: <HrmCompliancePage /> },
          { path: "audit", element: <HrmAuditPage /> },
          { path: "roles", element: <HrmRolesPage /> },
          { path: "reports", element: <HrmReportsPage /> },
          { path: "skill-passport",  element: <HrmSkillPassportPage /> },
          { path: "workforce-pool",  element: <HrmWorkforcePoolPage /> },
          { path: "contractors",     element: <ContractorWorkforceManagement /> },
          { path: "timeguard",       element: <AiTimeGuardDashboard /> },
          { path: "kiosk",           element: <FaceAttendanceKiosk /> },
          { path: "job-board",       element: <HrmJobBoardPage /> },
          { path: "duty-handover",   element: <HrmDutyHandoverPage /> },
          { path: "integrations",    element: <HrmIntegrationsPage /> },
          { path: "forecasting",     element: <HrmForecastingPage /> },
          { path: "settings", element: <HrmSettings /> },
          { path: "org-chart", element: <OrgChartPage /> },
        ],
      },
      // ── Mobile Recharge & Route Aliases / Parity Redirects ────────
      { path: "recharge", element: <MobileRechargeHub /> },
      { path: "facilities", element: <Navigate to="/bookings" replace /> },
      { path: "offers", element: <Navigate to="/deals" replace /> },
      // ── Mana Kitty Party & Social Circles ────────
      { path: "kitty-party", element: <KittyPartyDashboard /> },
      { path: "kitty-party/discover", element: <KittyPartyCircleList /> },
      { path: "kitty-party/create", element: <KittyPartyCreateCircle /> },
      { path: "kitty-party/:id", element: <KittyPartyCircleDetails /> },
      { path: "kitty-party/:id/ledger", element: <KittyPartyLedgerView /> },
      { path: "kitty-party/:id/housie", element: <KittyPartyHousieRoom /> },
      { path: "kitty-party/:id/expenses", element: <KittyPartyExpenseSplitView /> },
      // ── Platform & Ops Dashboards ────────
      { path: "platform/revenue", element: <PermissionGuard superAdminOnly><PlatformRevenueDashboard /></PermissionGuard> },
      // ── Next-tier features ────────
      { path: "social", element: <SocialCirclesPage /> },
      { path: "finance/compliance", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><ComplianceReportsPage /></PermissionGuard> },
      { path: "marketplace/group-orders", element: <GroupOrdersPage /> },
      { path: "ops/devices", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><SmartDevicesPage /></PermissionGuard> },
      // ── Future-tier features ────────
      { path: "finance/wallet", element: <CommunityWalletPage /> },
      { path: "ops/iot", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><IoTSensorDashboard /></PermissionGuard> },
      { path: "profile/reputation", element: <ReputationPage /> },
      { path: "ops/insights", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><InsightsDashboard /></PermissionGuard> },
      { path: "platform/ops", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><PlatformOpsDashboard /></PermissionGuard> },
      { path: "ops/community-manager", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><CommunityManagerDashboard /></PermissionGuard> },
      { path: "my-dashboard", element: <ResidentDashboard /> },
      { path: "fm/dashboard", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><FmOpsDashboard /></PermissionGuard> },
      // ── Security Guard Shift Handover ────────
      { path: "guard/handover", element: <GuardShiftHandover /> },
      { path: "security/handover", element: <GuardShiftHandover /> },
      { path: "ai", element: <Navigate to="/ai-chat" replace /> },
      { path: "ai-assistant", element: <Navigate to="/ai-chat" replace /> },
      { path: "sell", element: <Navigate to="/marketplace/sell" replace /> },
      // ── Clubhouse Dining & Table Booking ────────
      { path: "dining/table-booking", element: <PermissionGuard permission={VIEW_FOOD_DINING}><DiningReservations /></PermissionGuard> },
      { path: "dining", element: <PermissionGuard permission={VIEW_FOOD_DINING}><DiningReservations /></PermissionGuard> },
      // ── Home Service Live Technician Tracker ────────
      { path: "services/track", element: <PermissionGuard permission={VIEW_HOME_SERVICE} requiredModule="HOME_SERVICES"><ServiceTechnicianTracker /></PermissionGuard> },
      { path: "services/track/:id", element: <PermissionGuard permission={VIEW_HOME_SERVICE} requiredModule="HOME_SERVICES"><ServiceTechnicianTracker /></PermissionGuard> },
      { path: "home-services/tracking/:id", element: <PermissionGuard permission={VIEW_HOME_SERVICE} requiredModule="HOME_SERVICES"><ServiceTechnicianTracker /></PermissionGuard> },
      // ── ManaKit Everyday Tools ────────
      { path: "manakit", element: <PermissionGuard requiredModule="MANAKIT_TOOLS"><MKitDashboard /></PermissionGuard> },
      { path: "mkit", element: <PermissionGuard requiredModule="MANAKIT_TOOLS"><MKitDashboard /></PermissionGuard> },
      { path: "tools", element: <PermissionGuard requiredModule="MANAKIT_TOOLS"><MKitDashboard /></PermissionGuard> },
      { path: "everyday-tools", element: <PermissionGuard requiredModule="MANAKIT_TOOLS"><MKitDashboard /></PermissionGuard> },
      // ── Mobile Super-Set Harmonization Redirects ────────
      { path: "health/:tab", element: <HealthSubRouteRedirect /> },
      { path: "guard", element: <Navigate to="/visitors?portal=guard" replace /> },
      { path: "guard/*", element: <Navigate to="/visitors?portal=guard" replace /> },
      { path: "sports-admin", element: <Navigate to="/sports/admin" replace /> },
      { path: "sports-admin/*", element: <Navigate to="/sports/admin" replace /> },
      { path: "event-admin", element: <Navigate to="/events/operations" replace /> },
      { path: "event-admin/*", element: <Navigate to="/events/operations" replace /> },
    ],
  },
]);

