import { sportsRoutes } from "./routing/sportsRoutes";
import { adminRoutes } from "./routing/adminRoutes";
import { servicesRoutes } from "./routing/servicesRoutes";
import { communityRoutes } from "./routing/communityRoutes";
import { financeRoutes } from "./routing/financeRoutes";
import { vendorAdminRoutes } from "./routing/vendorAdminRoutes";
import { vendorPortalRoutes } from "./routing/vendorPortalRoutes";
import { vendorMarketplaceRoutes } from "./routing/vendorMarketplaceRoutes";
import { foodRoutes } from "./routing/foodRoutes";
import { cpnRoutes } from "./routing/cpnRoutes";
import { hrmRoutes } from "./routing/hrmRoutes";
import { BreakfastComboCustomizer, Chat, DailyBasketManager, DiningReservations, FaceAttendanceKiosk, FreshKitchenHub, GeneratorMaintenanceDashboard, ManaFreshPage, VendorProductionCapacityView, WaterMaintenanceDashboard } from "./routing/shared";
import { createBrowserRouter, useParams, Navigate, Outlet } from "react-router";

import { lazyRoute } from "./lazyRoute";

const BiometricTurnstileMonitor = lazyRoute(() => import("./components/access/BiometricTurnstileMonitor"), "BiometricTurnstileMonitor");
const OfflineSyncManager = lazyRoute(() => import("./components/sync/OfflineSyncManager"), "OfflineSyncManager");
const SmartMeterDashboard = lazyRoute(() => import("./components/iot/SmartMeterDashboard"), "SmartMeterDashboard");
const NotificationPreferenceCenter = lazyRoute(() => import("./components/notification/NotificationPreferenceCenter"), "NotificationPreferenceCenter");
const AnprGateLiveMonitor = lazyRoute(() => import("./components/parking/AnprGateLiveMonitor"), "AnprGateLiveMonitor");
const EvChargingManagement = lazyRoute(() => import("./components/parking/EvChargingManagement"), "EvChargingManagement");
const SchoolBusView = lazyRoute(() => import("./components/mobility/SchoolBusView"), "SchoolBusView");
const CarpoolHubView = lazyRoute(() => import("./components/mobility/CarpoolHubView"), "CarpoolHubView");
const CampaignDashboardPage = lazyRoute(() => import("../pages/adtech/CampaignDashboardPage"), "CampaignDashboardPage");
const AdAnalyticsPage = lazyRoute(() => import("../pages/adtech/AdAnalyticsPage"), "AdAnalyticsPage");
const AdvertiserWorkspacePage = lazyRoute(() => import("../pages/adtech/AdvertiserWorkspacePage"), "AdvertiserWorkspacePage");
const CommunityInventoryPage = lazyRoute(() => import("../pages/adtech/CommunityInventoryPage"), "CommunityInventoryPage");
const VouchersPage = lazyRoute(() => import("../pages/voucher/VouchersPage"), "VouchersPage");
const KioskPage = lazyRoute(() => import("../pages/voucher/KioskPage"));
const StatutoryTaxEnginePage = lazyRoute(() => import("../pages/accounting/StatutoryTaxEnginePage"), "StatutoryTaxEnginePage");
const AuditTallySyncPage = lazyRoute(() => import("../pages/accounting/AuditTallySyncPage"), "AuditTallySyncPage");
const FinOpsDashboardPage = lazyRoute(() => import("../pages/finops/FinOpsDashboardPage"), "FinOpsDashboardPage");
const VernacularVoiceConsolePage = lazyRoute(() => import("../pages/localization/VernacularVoiceConsolePage"), "VernacularVoiceConsolePage");
const ClubhouseConsolePage = lazyRoute(() => import("../pages/clubhouse/ClubhouseConsolePage"), "ClubhouseConsolePage");
const AuditForensicsPage = lazyRoute(() => import("../pages/forensics/AuditForensicsPage"), "AuditForensicsPage");
const RecoveryConsolePage = lazyRoute(() => import("../pages/recovery/RecoveryConsolePage"), "RecoveryConsolePage");
const DailyHelpConsolePage = lazyRoute(() => import("../pages/dailyhelp/DailyHelpConsolePage"), "DailyHelpConsolePage");
const IntercomMatrixPage = lazyRoute(() => import("../pages/notification/IntercomMatrixPage"), "IntercomMatrixPage");
import { Layout } from "./components/commons/layout/Layout";
const Feed = lazyRoute(() => import("./components/community/Feed"), "Feed");
const Marketplace = lazyRoute(() => import("./components/marketplace/Marketplace"), "Marketplace");
const MarketplaceLayout = lazyRoute(() => import("./components/marketplace/MarketplaceLayout"), "MarketplaceLayout");
const ProductDetail = lazyRoute(() => import("./components/marketplace/ProductDetail"), "ProductDetail");
const StorePage = lazyRoute(() => import("./components/marketplace/StorePage"), "StorePage");
const MyListings = lazyRoute(() => import("./components/marketplace/MyListings"), "MyListings");
const WishlistPage = lazyRoute(() => import("./components/marketplace/WishlistPage"), "WishlistPage");
const OrdersPage = lazyRoute(() => import("./components/marketplace/OrdersPage"), "OrdersPage");
const DonationsPage = lazyRoute(() => import("./components/marketplace/DonationsPage"), "DonationsPage");
const LostAndFoundPage = lazyRoute(() => import("./components/marketplace/LostAndFoundPage"), "LostAndFoundPage");
const CreateListingPage = lazyRoute(() => import("./components/marketplace/CreateListingPage"), "CreateListingPage");
const Jobs = lazyRoute(() => import("./components/jobs/Jobs"), "Jobs");
const EventsLayout = lazyRoute(() => import("./components/events/EventsLayout"), "EventsLayout");
const EventsDashboard = lazyRoute(() => import("./components/events/EventsDashboard"), "EventsDashboard");
const EventDashboardWrapper = lazyRoute(() => import("./components/events/EventDashboardWrapper"), "EventDashboardWrapper");
const EventUserDashboardPreview = lazyRoute(() => import("./components/events/EventUserDashboardPreview"), "EventUserDashboardPreview");
const EventMemberFlow = lazyRoute(() => import("./components/events/EventMemberFlow"), "EventMemberFlow");
const EventsSchedule = lazyRoute(() => import("./components/events/EventsSchedule"), "EventsSchedule");
const EventsRegistrationHub = lazyRoute(() => import("./components/events/EventsRegistrationHub"), "EventsRegistrationHub");
const EventsFormsHub = lazyRoute(() => import("./components/events/EventsFormsHub"), "EventsFormsHub");
const EventsPeople = lazyRoute(() => import("./components/events/EventsPeople"), "EventsPeople");
const EventsFundraising = lazyRoute(() => import("./components/events/EventsFundraising"), "EventsFundraising");
const EventsOperations = lazyRoute(() => import("./components/events/EventsOperations"), "EventsOperations");
const EventsGallery = lazyRoute(() => import("./components/events/EventsGallery"), "EventsGallery");
const EventsReports = lazyRoute(() => import("./components/events/EventsReports"), "EventsReports");
const EventsPoojaSeva = lazyRoute(() => import("./components/events/EventsPoojaSeva"), "EventsPoojaSeva");
const EventsMealTokens = lazyRoute(() => import("./components/events/EventsMealTokens"), "EventsMealTokens");
const TrustedVisitorsManagement = lazyRoute(() => import("./components/visitors/TrustedVisitorsManagement"), "TrustedVisitorsManagement");
const GroupInviteManagement = lazyRoute(() => import("./components/visitors/GroupInviteManagement"), "GroupInviteManagement");
const EventsAccessManagement = lazyRoute(() => import("./components/events/EventsAccessManagement"), "EventsAccessManagement");
const EventEditor = lazyRoute(() => import("./components/events/EventEditor"), "EventEditor");
const EventPublicRegistration = lazyRoute(() => import("./components/events/EventPublicRegistration"), "EventPublicRegistration");
const Login = lazyRoute(() => import("./components/commons/login/Login"), "Login");
const Signup = lazyRoute(() => import("./components/commons/login/Signup"), "Signup");
const ForgotPassword = lazyRoute(() => import("./components/commons/login/ForgotPassword"), "ForgotPassword");
const KYCVerification = lazyRoute(() => import("./components/commons/verification/KYCVerification"), "KYCVerification");
const KycWizardPage = lazyRoute(() => import("./components/kyc/KycWizardPage"), "KycWizardPage");
const ComplianceReportsPage = lazyRoute(() => import("./components/kyc/ComplianceReportsPage"), "ComplianceReportsPage");
const SocialCirclesPage = lazyRoute(() => import("./components/social/SocialCirclesPage"), "SocialCirclesPage");
const SocialHubPage = lazyRoute(() => import("./components/social/SocialHubPage"), "SocialHubPage");
const SocialHubCircleWorkspace = lazyRoute(() => import("./components/social/SocialHubCircleWorkspace"), "SocialHubCircleWorkspace");
const MKitDashboard = lazyRoute(() => import("./components/mkit/MKitDashboard"), "MKitDashboard");
const GroupOrdersPage = lazyRoute(() => import("./components/marketplace/GroupOrdersPage"), "GroupOrdersPage");
const SmartDevicesPage = lazyRoute(() => import("./components/ops/SmartDevicesPage"), "SmartDevicesPage");
const CommunityWalletPage = lazyRoute(() => import("./components/finance/CommunityWalletPage"));
const IoTSensorDashboard = lazyRoute(() => import("./components/iot/IoTSensorDashboard"));
const ReputationPage = lazyRoute(() => import("./components/profile/ReputationPage"));
const AnalyticsHub = lazyRoute(() => import("./components/analytics/AnalyticsHub"));
const AnalyticsModulePage = lazyRoute(() => import("./components/analytics/AnalyticsModulePage"));
const InsightsDashboard = lazyRoute(() => import("./components/community-ops/InsightsDashboard"));
const PlatformOpsDashboard = lazyRoute(() => import("./components/platform/PlatformOpsDashboard"));
const ResidentDashboard = lazyRoute(() => import("./components/resident/ResidentDashboard"));
const FmOpsDashboard = lazyRoute(() => import("./components/fm/FmOpsDashboard"));
const CommunityManagerDashboard = lazyRoute(() => import("./components/community-ops/CommunityManagerDashboard"));
const PrivacyPage = lazyRoute(() => import("./components/commons/privacy/PrivacyPage"), "PrivacyPage");
const TermsPage = lazyRoute(() => import("./components/commons/privacy/TermsPage"), "TermsPage");
const AdminDashboard = lazyRoute(() => import("./components/admin/AdminDashboard"), "AdminDashboard");
const AppFlowChatbot = lazyRoute(() => import("./components/chat/AppFlowChatbot"));
const CommAdminDashboard = lazyRoute(() => import("./components/comm/CommAdminDashboard"), "CommAdminDashboard");
const AssetCheckout = lazyRoute(() => import("./components/assets/AssetCheckout"), "AssetCheckout");
const ExpenseUpload = lazyRoute(() => import("./components/assets/ExpenseUpload"), "ExpenseUpload");
const TreasurerQueue = lazyRoute(() => import("./components/assets/TreasurerQueue"), "TreasurerQueue");

// Finance Management grouped pages
const InvoicesDashboard = lazyRoute(() => import("./components/finance/InvoicesDashboard"), "InvoicesDashboard");
const MyMoneyDashboard = lazyRoute(() => import("./components/finance/personal/MyMoneyDashboard"), "MyMoneyDashboard");
const ManaSplitHub = lazyRoute(() => import("./components/split/ManaSplitHub"), "ManaSplitHub");
const LogsDashboard = lazyRoute(() => import("./components/admin/LogsDashboard"), "LogsDashboard");
const PlatformOperationsConsole = lazyRoute(() => import("./components/admin/PlatformOperationsConsole"), "PlatformOperationsConsole");
const ProfileDashboard = lazyRoute(() => import("./components/profile/ProfileDashboard"), "ProfileDashboard");
const PrivacyHub = lazyRoute(() => import("./components/privacy/PrivacyHub"), "PrivacyHub");
const ArchitectureDocs = lazyRoute(() => import("./components/architecture/ArchitectureDocs"), "ArchitectureDocs");
import { RootErrorElement } from "./components/commons/error/RootErrorElement";
import { PermissionGuard } from "./components/commons/guards/PermissionGuard";
import { RequireAuth } from "./components/commons/guards/RequireAuth";
import { useAuth } from "../contexts/AuthContext";
import { ConsentGate } from "../components/privacy/ConsentGate";
const PlatformRevenueDashboard = lazyRoute(() => import("./components/platform/BusinessRevenueDashboard"));

function MKitDashboardRoute() {
  const { user } = useAuth();
  // Keep standalone tools public for visitors without a community, and enforce
  // the community module setting for signed-in users.
  if (!user) return <MKitDashboard />;
  return <PermissionGuard requiredModule="MANAKIT_TOOLS"><MKitDashboard /></PermissionGuard>;
}
const SportsExternalPublicRegister = lazyRoute(() => import("./components/sports/SportsExternalPublicRegister"), "SportsExternalPublicRegister");
const VisitorManagement = lazyRoute(() => import("./components/visitors/VisitorManagement"), "VisitorManagement");
const ParkingManagement = lazyRoute(() => import("./components/parking/ParkingManagement"), "ParkingManagement");
const GuardManagement = lazyRoute(() => import("./components/guard/GuardManagement"), "GuardManagement");
const GuardShiftHandover = lazyRoute(() => import("./components/guard/GuardShiftHandover"), "GuardShiftHandover");
const ParcelRoom = lazyRoute(() => import("./components/parcels/ParcelRoom"), "ParcelRoom");
const StaffManagement = lazyRoute(() => import("./components/staff/StaffManagement"), "StaffManagement");
const MaintenanceScheduleAdmin = lazyRoute(() => import("./components/maintenance/MaintenanceScheduleAdmin"), "MaintenanceScheduleAdmin");
const AccessCardsManagement = lazyRoute(() => import("./components/access/AccessCardsManagement"), "AccessCardsManagement");
const NoticeBoard = lazyRoute(() => import("./components/notices/NoticeBoard"), "NoticeBoard");
const ResourceBookingDashboard = lazyRoute(() => import("./components/bookings/ResourceBookingDashboard"), "ResourceBookingDashboard");
const Helpdesk = lazyRoute(() => import("./components/helpdesk/Helpdesk"), "Helpdesk");
const Polling = lazyRoute(() => import("./components/polling/Polling"), "Polling");
const VendorApplication = lazyRoute(() => import("./components/vendor/portal/VendorApplication"), "VendorApplication");
const WellnessHub = lazyRoute(() => import("./components/wellness/WellnessHub"), "WellnessHub");
const DietitianReviewPortal = lazyRoute(() => import("./components/wellness/DietitianReviewPortal"), "DietitianReviewPortal");

// CPOS (Community Property Operating System) modules
const CPOSDashboardPage = lazyRoute(() => import("./components/cpos/dashboard/DashboardPage"));
const CPOSPropertyListPage = lazyRoute(() => import("./components/cpos/property/PropertyListPage"));
const CPOSPropertyDetailPage = lazyRoute(() => import("./components/cpos/property/PropertyDetailPage"));
const CPOSPropertyCreatePage = lazyRoute(() => import("./components/cpos/property/PropertyCreatePage"));
const CPOSOwnershipPage = lazyRoute(() => import("./components/cpos/ownership/OwnershipPage"));
const CPOSOccupancyPage = lazyRoute(() => import("./components/cpos/occupancy/OccupancyPage"));
const CPOSResidentsPage = lazyRoute(() => import("./components/cpos/occupancy/ResidentsPage"));
const CPOSFinanceDashboard = lazyRoute(() => import("./components/cpos/finance/FinanceDashboard"));
const CPOSAIAdvisorPage = lazyRoute(() => import("./components/cpos/ai/AIAdvisorPage"));
const CPOSAnalyticsDashboard = lazyRoute(() => import("./components/cpos/analytics/AnalyticsDashboard"));
const CPOSDocumentVault = lazyRoute(() => import("./components/cpos/documents/DocumentVault"));
const CPOSCRMPipelinePage = lazyRoute(() => import("./components/cpos/crm/CRMPipelinePage"));
const CPOSLeadsPage = lazyRoute(() => import("./components/cpos/sales/LeadsPage"));
const CPOSLeadDetailPage = lazyRoute(() => import("./components/cpos/crm/LeadDetailPage"));
const CPOSCRMAnalyticsPage = lazyRoute(() => import("./components/cpos/crm/CRMAnalyticsPage"));
const CPOSBrokerCommissionPage = lazyRoute(() => import("./components/cpos/crm/BrokerCommissionPage"));
const CPOSPortalIntegrationsPage = lazyRoute(() => import("./components/cpos/crm/PortalIntegrationsPage"));
const CPOSCrmEmailTemplatesPage = lazyRoute(() => import("./components/cpos/crm/CrmEmailTemplatesPage"), "CrmEmailTemplatesPage");
const CPOSCrmLeaderboardPage = lazyRoute(() => import("./components/cpos/crm/CrmLeaderboardPage"));
const CPOSApprovalsPage = lazyRoute(() => import("./components/cpos/crm/ApprovalsPage"));
const CPOSDripSequencesPage = lazyRoute(() => import("./components/cpos/crm/DripSequencesPage"));
const CPOSCustomReportPage = lazyRoute(() => import("./components/cpos/crm/CustomReportPage"));
const CPOSRentalDashboard = lazyRoute(() => import("./components/cpos/rental/RentalDashboard"));
const CPOSLeasePage = lazyRoute(() => import("./components/cpos/rental/LeasePage"));
// Home Services (Community Help) pages
const HomeServicesLayout = lazyRoute(() => import("./components/home-services/HomeServicesLayout"), "HomeServicesLayout");
const HomeServicesDashboard = lazyRoute(() => import("./components/home-services/HomeServicesDashboard"), "HomeServicesDashboard");
const FindHomeHelp = lazyRoute(() => import("./components/home-services/FindHomeHelp"), "FindHomeHelp");
const MyHomeHelp = lazyRoute(() => import("./components/home-services/MyHomeHelp"), "MyHomeHelp");
const MyHomeServiceBookings = lazyRoute(() => import("./components/home-services/MyHomeServiceBookings"), "MyHomeServiceBookings");
const HomeServiceRequirements = lazyRoute(() => import("./components/home-services/HomeServiceRequirements"), "HomeServiceRequirements");
const WorkerPackagesView = lazyRoute(() => import("./components/home-services/WorkerPackagesView"), "WorkerPackagesView");
const HomeServiceReviews = lazyRoute(() => import("./components/home-services/HomeServiceReviews"), "HomeServiceReviews");
const HomeServiceReports = lazyRoute(() => import("./components/home-services/HomeServiceReports"), "HomeServiceReports");
const HomeServiceAdminDashboard = lazyRoute(() => import("./components/home-services/HomeServiceAdminDashboard"), "HomeServiceAdminDashboard");
const HomeServicePayments = lazyRoute(() => import("./components/home-services/HomeServicePayments"), "HomeServicePayments");
const HomeServiceLeaves = lazyRoute(() => import("./components/home-services/HomeServiceLeaves"), "HomeServiceLeaves");
const HomeServiceSchedule = lazyRoute(() => import("./components/home-services/HomeServiceSchedule"), "HomeServiceSchedule");
const ServiceTechnicianTracker = lazyRoute(() => import("./components/home-services/ServiceTechnicianTracker"), "ServiceTechnicianTracker");

// Vehicle Care (Washcaro integration)
const VehicleCareAdminDashboard = lazyRoute(() => import("./components/vehicle-care/VehicleCareAdminDashboard"), "VehicleCareAdminDashboard");
const VehicleCareVendorPortal = lazyRoute(() => import("./components/vehicle-care/VehicleCareVendorPortal"), "VehicleCareVendorPortal");

// Community Ecosystem New Modules
const EmergencyCenter = lazyRoute(() => import("./components/emergency/EmergencyCenter"), "EmergencyCenter");
const GroupBuyingHub = lazyRoute(() => import("./components/group-buying/GroupBuyingHub"), "GroupBuyingHub");
const GroupBuyingCatalog = lazyRoute(() => import("./components/group-buying/GroupBuyingCatalog"), "GroupBuyingCatalog");
const DealsListing = lazyRoute(() => import("./components/group-buying/DealsListing"), "DealsListing");
const DealDetail = lazyRoute(() => import("./components/group-buying/DealDetail"), "DealDetail");
const DealCheckout = lazyRoute(() => import("./components/group-buying/DealCheckout"), "DealCheckout");
const AlmostUnlocked = lazyRoute(() => import("./components/group-buying/AlmostUnlocked"), "AlmostUnlocked");
const FestivalDeals = lazyRoute(() => import("./components/group-buying/FestivalDeals"), "FestivalDeals");
const MonthlyBaskets = lazyRoute(() => import("./components/group-buying/MonthlyBaskets"), "MonthlyBaskets");
const BuyAgain = lazyRoute(() => import("./components/group-buying/BuyAgain"), "BuyAgain");
const BuyingGroups = lazyRoute(() => import("./components/group-buying/BuyingGroups"), "BuyingGroups");
const CommunitySavingsDashboard = lazyRoute(() => import("./components/group-buying/CommunitySavingsDashboard"), "CommunitySavingsDashboard");
const AIDemandSearch = lazyRoute(() => import("./components/group-buying/AIDemandSearch"), "AIDemandSearch");
const GroupBuyingMyOrders = lazyRoute(() => import("./components/group-buying/MyOrders"), "MyOrders");
const DemandBoard = lazyRoute(() => import("./components/group-buying/DemandBoard"), "DemandBoard");
const DemandDetail = lazyRoute(() => import("./components/group-buying/DemandDetail"), "DemandDetail");
const VendorProfilePage = lazyRoute(() => import("./components/group-buying/VendorProfilePage"), "VendorProfilePage");
const PickupPassPage = lazyRoute(() => import("./components/group-buying/PickupPassPage"), "PickupPassPage");
const PickupScanner = lazyRoute(() => import("./components/group-buying/PickupScanner"), "PickupScanner");
const OrderReviewPage = lazyRoute(() => import("./components/group-buying/OrderReviewPage"), "OrderReviewPage");
const OrderDisputePage = lazyRoute(() => import("./components/group-buying/OrderDisputePage"), "OrderDisputePage");
const ExploreTrips = lazyRoute(() => import("./components/trips/ExploreTrips"), "ExploreTrips");
const SmartHelpdeskDashboard = lazyRoute(() => import("./components/helpdesk/SmartHelpdeskDashboard"), "SmartHelpdeskDashboard");
const PersonalizedFeed = lazyRoute(() => import("./components/graph/PersonalizedFeed"), "PersonalizedFeed");
const DiscoverPage = lazyRoute(() => import("./components/discover/DiscoverPage"), "DiscoverPage");
const MaintenanceDues = lazyRoute(() => import("./components/finance/MaintenanceDues"), "MaintenanceDues");
const AdminBillingDashboard = lazyRoute(() => import("./components/finance/AdminBillingDashboard"), "AdminBillingDashboard");
const SocietyErpDashboard = lazyRoute(() => import("./components/finance/SocietyErpDashboard"), "SocietyErpDashboard");
const IoTEdgeDashboard = lazyRoute(() => import("./components/iot/IoTEdgeDashboard"), "IoTEdgeDashboard");
const LldShowcaseDashboard = lazyRoute(() => import("./components/lld/LldShowcaseDashboard"), "LldShowcaseDashboard");
const HelpdeskSlaDashboard = lazyRoute(() => import("./components/helpdesk/HelpdeskSlaDashboard"), "HelpdeskSlaDashboard");
const HelpdeskSetup = lazyRoute(() => import("./components/helpdesk/HelpdeskSetup"));
const PurchaseRequisitions = lazyRoute(() => import("./components/finance/PurchaseRequisitions"));
const FinanceOffice = lazyRoute(() => import("./components/finance/FinanceOffice"));
const GateOperations = lazyRoute(() => import("./components/visitors/GateOperations"));
const AmenityAccessPage = lazyRoute(() => import("./components/bookings/AmenityAccessPage"));
const SurveysPage = lazyRoute(() => import("./components/surveys/SurveysPage"));
const PropertyListingsPage = lazyRoute(() => import("./components/property/PropertyListingsPage"));
const ParkingEvDashboard = lazyRoute(() => import("./components/parking/ParkingEvDashboard"), "ParkingEvDashboard");
const DsaShowcaseDashboard = lazyRoute(() => import("./components/dsa/DsaShowcaseDashboard"), "DsaShowcaseDashboard");
const VendorProcurementDashboard = lazyRoute(() => import("./components/procurement/VendorProcurementDashboard"), "VendorProcurementDashboard");
const SupplierRfqPortal = lazyRoute(() => import("./components/procurement/SupplierRfqPortal"));
const ArchitectureShowcaseDashboard = lazyRoute(() => import("./components/architecture/ArchitectureShowcaseDashboard"), "ArchitectureShowcaseDashboard");
const TenancyWorkflowDashboard = lazyRoute(() => import("./components/tenancy/TenancyWorkflowDashboard"));
const MobileEngineeringDashboard = lazyRoute(() => import("./components/mobile/MobileEngineeringDashboard"));
const SocietyAssetAuditDashboard = lazyRoute(() => import("./components/assetaudit/AssetAuditDashboard"));
const BuilderHandoverDashboard = lazyRoute(() => import("./components/handover/BuilderHandoverDashboard"));
const StaffPayrollDashboard = lazyRoute(() => import("./components/staffpayroll/StaffPayrollDashboard"));
const StatutoryNoticeDashboard = lazyRoute(() => import("./components/noticeboard/StatutoryNoticeDashboard"));
const ChildSecurityDashboard = lazyRoute(() => import("./components/childsecurity/ChildSecurityDashboard"));
const ChildExitApprovals = lazyRoute(() => import("./components/childsecurity/ChildExitApprovals"));
const RuntimeProfilingDashboard = lazyRoute(() => import("./components/profiling/RuntimeProfilingDashboard"));
const GuardOpsDashboard = lazyRoute(() => import("./components/guardops/GuardOpsDashboard"));
const ErpAuditDashboard = lazyRoute(() => import("./components/erpaudit/ErpAuditDashboard"));
const AccessControlTestDashboard = lazyRoute(() => import("./components/accesscontrol/AccessControlTestDashboard"));
const SosEmergencyTestDashboard = lazyRoute(() => import("./components/sosemergency/SosEmergencyTestDashboard"));
const TestAutomationDashboard = lazyRoute(() => import("./components/testautomation/TestAutomationDashboard"));
const DataMigrationTestDashboard = lazyRoute(() => import("./components/datamigration/DataMigrationTestDashboard"));
const DailySubscriptionTestDashboard = lazyRoute(() => import("./components/dailysubscription/DailySubscriptionTestDashboard"));
const TenantKycTestDashboard = lazyRoute(() => import("./components/tenantkyc/TenantKycTestDashboard"));
const CommunityPollsTestDashboard = lazyRoute(() => import("./components/communitypolls/CommunityPollsTestDashboard"));
const UtilityMeterTestDashboard = lazyRoute(() => import("./components/utilitymeter/UtilityMeterTestDashboard"));
const ChaosResilienceTestDashboard = lazyRoute(() => import("./components/chaosresilience/ChaosResilienceTestDashboard"));
const WhatsappBotTestDashboard = lazyRoute(() => import("./components/whatsappbot/WhatsappBotTestDashboard"));
const MegaTownshipTestDashboard = lazyRoute(() => import("./components/megatownship/MegaTownshipTestDashboard"));
const GuardPayrollTestDashboard = lazyRoute(() => import("./components/guardpayroll/GuardPayrollTestDashboard"));
const DataPrivacyTestDashboard = lazyRoute(() => import("./components/dataprivacy/DataPrivacyTestDashboard"));
const ObservabilityTestDashboard = lazyRoute(() => import("./components/observability/ObservabilityTestDashboard"));
const ClubhousePosTestDashboard = lazyRoute(() => import("./components/clubhousepos/ClubhousePosTestDashboard"));
const BuilderHandoverTestDashboard = lazyRoute(() => import("./components/builderhandover/BuilderHandoverTestDashboard"));
const NoticeboardTestDashboard = lazyRoute(() => import("./components/noticeboard/NoticeboardTestDashboard"));
const AccessibilityTestDashboard = lazyRoute(() => import("./components/accessibility/AccessibilityTestDashboard"));
const PerfBenchmarkTestDashboard = lazyRoute(() => import("./components/perfbenchmark/PerfBenchmarkTestDashboard"));
const BillsAndAutopayDashboard = lazyRoute(() => import("./components/finance/bills/BillsAndAutopayDashboard"), "BillsAndAutopayDashboard");
const SafetyCommandCenter = lazyRoute(() => import("./components/safety/SafetyCommandCenter"), "SafetyCommandCenter");
const CommunityTrustAndSafetyDashboard = lazyRoute(() => import("./components/safety/CommunityTrustAndSafetyDashboard"), "CommunityTrustAndSafetyDashboard");
const PetRegistryDashboard = lazyRoute(() => import("./components/pets/PetRegistryDashboard"), "PetRegistryDashboard");
const HealthPortal = lazyRoute(() => import("../pages/health/HealthPortal"), "HealthPortal");
const InsurancePortal = lazyRoute(() => import("../pages/insurance/InsurancePortal"), "InsurancePortal");
const GoldPortal = lazyRoute(() => import("../pages/gold/GoldPortal"), "GoldPortal");
const JewelleryPortal = lazyRoute(() => import("../pages/jewellery/JewelleryPortal"), "JewelleryPortal");
const MutualFundsPortal = lazyRoute(() => import("../pages/investments/MutualFundsPortal"), "MutualFundsPortal");
const SplitBillPortal = lazyRoute(() => import("../pages/split/SplitBillPortal"), "SplitBillPortal");
const MoviePortal = lazyRoute(() => import("../pages/entertainment/MoviePortal"), "MoviePortal");
const FDPortal = lazyRoute(() => import("../pages/investments/FDPortal"));
const LoanPortal = lazyRoute(() => import("../pages/finance/LoanPortal"));
const KhataBook = lazyRoute(() => import("../pages/finance/KhataBook"));
const ManaPayHub = lazyRoute(() => import("./components/payments/unified/ManaPayHub"), "ManaPayHub");

// New cross-module parity components
const PersonalFinanceDashboard = lazyRoute(() => import("./components/personal-finance/PersonalFinanceDashboard"), "PersonalFinanceDashboard");
const HealthDashboard = lazyRoute(() => import("./components/health/HealthDashboard"), "HealthDashboard");
const WellnessDashboard = lazyRoute(() => import("./components/wellness/WellnessDashboard"));
const FoodJournal = lazyRoute(() => import("./components/wellness/FoodJournal"));
const MealLogger = lazyRoute(() => import("./components/wellness/MealLogger"));
const WaterTracker = lazyRoute(() => import("./components/wellness/WaterTracker"));
const WellnessChallenges = lazyRoute(() => import("./components/wellness/WellnessChallenges"));
const CalorieTracker = lazyRoute(() => import("./components/wellness/CalorieTracker"));
const WellnessProviders = lazyRoute(() => import("./components/wellness/WellnessProviders"));
const WellnessProfilePage = lazyRoute(() => import("./components/wellness/WellnessProfile"));
const WorkoutLogger = lazyRoute(() => import("./components/wellness/WorkoutLogger"));
const WorkoutHistory = lazyRoute(() => import("./components/wellness/WorkoutHistory"));
const BodyMetricsTimeline = lazyRoute(() => import("./components/wellness/BodyMetricsTimeline"));
const ActivityGoalSettings = lazyRoute(() => import("./components/wellness/ActivityGoalSettings"));
const StepCounterWidget = lazyRoute(() => import("./components/wellness/StepCounterWidget"));
const WearableDevices = lazyRoute(() => import("./components/wellness/WearableDevices"));
const UnifiedFitnessDashboard = lazyRoute(() => import("./components/wellness/UnifiedFitnessDashboard"));
const TrainerPrograms = lazyRoute(() => import("./components/wellness/TrainerPrograms"));
const TrainerProgramDetail = lazyRoute(() => import("./components/wellness/TrainerProgramDetail"));
const LogSportsWorkout = lazyRoute(() => import("./components/wellness/LogSportsWorkout"));
const HealthGuardDashboard = lazyRoute(() => import("./components/healthguard/HealthGuardDashboard"), "HealthGuardDashboard");
const EmergencyContacts = lazyRoute(() => import("./components/healthguard/EmergencyContacts"), "EmergencyContacts");
const IncidentTracker = lazyRoute(() => import("./components/healthguard/IncidentTracker"), "IncidentTracker");
const SosScreen = lazyRoute(() => import("./components/healthguard/SosScreen"), "SosScreen");
const HealthProfile = lazyRoute(() => import("./components/healthguard/HealthProfile"), "HealthProfile");
const ResponderHub = lazyRoute(() => import("./components/healthguard/ResponderHub"));
const AmbulanceBookingScreen = lazyRoute(() => import("./components/healthguard/AmbulanceBooking"));
const AdminIncidentDashboard = lazyRoute(() => import("./components/healthguard/AdminIncidentDashboard"));
const AmbulanceDispatch = lazyRoute(() => import("./components/healthguard/AmbulanceDispatch"));
const WearableAlertsDashboard = lazyRoute(() => import("./components/healthguard/WearableAlertsDashboard"));
const ConnectedHealthOverview = lazyRoute(() => import("./components/healthguard/ConnectedHealthOverview"), "ConnectedHealthOverview");
const CommuteDashboard = lazyRoute(() => import("./components/commute/CommuteDashboard"), "CommuteDashboard");
const MobilityDashboard = lazyRoute(() => import("./components/mobility/MobilityDashboard"), "MobilityDashboard");
const SchoolBusLiveTracker = lazyRoute(() => import("./components/mobility/SchoolBusLiveTracker"), "SchoolBusLiveTracker");
const BbpsUtilityPaymentHub = lazyRoute(() => import("./components/finance/BbpsUtilityPaymentHub"), "BbpsUtilityPaymentHub");
const TelehealthVideoRoom = lazyRoute(() => import("./components/healthcare/TelehealthVideoRoom"), "TelehealthVideoRoom");
const CommunityForumHub = lazyRoute(() => import("./components/forum/CommunityForumHub"), "CommunityForumHub");
const ProjectsDashboard = lazyRoute(() => import("./components/projects/ProjectsDashboard"), "ProjectsDashboard");
const AutomationDashboard = lazyRoute(() => import("./components/automation/AutomationDashboard"), "AutomationDashboard");
const IntelligenceDashboard = lazyRoute(() => import("./components/intelligence/IntelligenceDashboard"), "IntelligenceDashboard");
const AiChatDashboard = lazyRoute(() => import("./components/ai-chat/AiChatDashboard"), "AiChatDashboard");
const CalendarDashboard = lazyRoute(() => import("./components/calendar/CalendarDashboard"), "CalendarDashboard");
const FoodOpsHub = lazyRoute(() => import("./components/food-ops/FoodOpsHub"), "FoodOpsHub");
const HealthcareHub = lazyRoute(() => import("./components/healthcare/HealthcareHub"), "HealthcareHub");
const HealthcareOpsHub = lazyRoute(() => import("./components/healthcare-ops/HealthcareHub"), "HealthcareHub");
const SportsOpsHub = lazyRoute(() => import("./components/sports-ops/SportsOpsHub"));
const PaymentsHub = lazyRoute(() => import("./components/payments/PaymentsHub"));
const HomeServicesHub = lazyRoute(() => import("./components/home-services/HomeServicesHub"));
const OpsControlRoom = lazyRoute(() => import("./components/community-ops/OpsControlRoom"), "OpsControlRoom");
const OpsDashboardLive = lazyRoute(() => import("./components/community-ops/OpsDashboardLive"), "OpsDashboardLive");
const StaffAttendance = lazyRoute(() => import("./components/community-ops/StaffAttendance"), "StaffAttendance");
const DigitalPassManager = lazyRoute(() => import("./components/community-ops/DigitalPassManager"), "DigitalPassManager");
const ParcelManager = lazyRoute(() => import("./components/community-ops/ParcelManager"), "ParcelManager");
const MoveRequestManager = lazyRoute(() => import("./components/community-ops/MoveRequestManager"), "MoveRequestManager");
const AssetMaintenance = lazyRoute(() => import("./components/community-ops/AssetMaintenance"), "AssetMaintenance");
const WatchlistManager = lazyRoute(() => import("./components/community-ops/WatchlistManager"), "WatchlistManager");
const RwaReports = lazyRoute(() => import("./components/community-ops/RwaReports"), "RwaReports");
const CommerceDashboard = lazyRoute(() => import("./components/commerce/CommerceDashboard"), "CommerceDashboard");
const ManaCommerceHub = lazyRoute(() => import("./components/commerce/ManaCommerceHub"), "ManaCommerceHub");
const MobileRechargeHub = lazyRoute(() => import("./components/recharge/MobileRechargeHub"), "MobileRechargeHub");

// Mana Academy
const EducationHub = lazyRoute(() => import("./components/education/EducationHub"), "EducationHub");
const PublicAdmissionForm = lazyRoute(() => import("./components/education/PublicAdmissionForm"), "PublicAdmissionForm");
const PublicInstitutionMicrosite = lazyRoute(() => import("./components/education/PublicInstitutionMicrosite"), "PublicInstitutionMicrosite");
const PublicDocumentVerify = lazyRoute(() => import("./components/education/PublicDocumentVerify"), "PublicDocumentVerify");
const AcademyLayout = lazyRoute(() => import("./components/academy/AcademyLayout"), "AcademyLayout");
const AcademyDashboard = lazyRoute(() => import("./components/academy/AcademyDashboard"), "AcademyDashboard");
const MyLearningView = lazyRoute(() => import("./components/academy/MyLearningView"), "MyLearningView");
const InstructorHubView = lazyRoute(() => import("./components/academy/InstructorHubView"), "InstructorHubView");
const AcademyAdminHub = lazyRoute(() => import("./components/academy/AcademyAdminHub"), "AcademyAdminHub");

// Mana Deals & Community Commerce Network
const OffersLayout = lazyRoute(() => import("./components/offers/OffersLayout"), "OffersLayout");
const OffersDashboard = lazyRoute(() => import("./components/offers/OffersDashboard"), "OffersDashboard");
const MyClaimsView = lazyRoute(() => import("./components/offers/MyClaimsView"), "MyClaimsView");
const MarketEventsView = lazyRoute(() => import("./components/offers/MarketEventsView"), "MarketEventsView");
const BusinessDirectoryView = lazyRoute(() => import("./components/offers/BusinessDirectoryView"), "BusinessDirectoryView");
const CommunityDemandView = lazyRoute(() => import("./components/offers/CommunityDemandView"), "CommunityDemandView");
const CommerceAdminHub = lazyRoute(() => import("./components/offers/CommerceAdminHub"), "CommerceAdminHub");

// Mana Governance (Community Decisions, Meetings & Voting)
const GovernanceLayout = lazyRoute(() => import("./components/governance/GovernanceLayout"), "GovernanceLayout");
const GovernanceDashboard = lazyRoute(() => import("./components/governance/GovernanceDashboard"), "GovernanceDashboard");
const MeetingsManagement = lazyRoute(() => import("./components/governance/MeetingsManagement"), "MeetingsManagement");
const ProposalsHub = lazyRoute(() => import("./components/governance/ProposalsHub"), "ProposalsHub");
const VotingCenter = lazyRoute(() => import("./components/governance/VotingCenter"), "VotingCenter");
const ResolutionsBoard = lazyRoute(() => import("./components/governance/ResolutionsBoard"), "ResolutionsBoard");
const DigitalVault = lazyRoute(() => import("./components/governance/DigitalVault"), "DigitalVault");
const CommitteeAndElections = lazyRoute(() => import("./components/governance/CommitteeAndElections"), "CommitteeAndElections");
const NocRequests = lazyRoute(() => import("./components/governance/NocRequests"), "NocRequests");
const BylawsRulesPanel = lazyRoute(() => import("./components/governance/BylawsRulesPanel"), "BylawsRulesPanel");
const PartnerEcosystemDashboard = lazyRoute(() => import("./components/admin/PartnerEcosystemDashboard"), "PartnerEcosystemDashboard");

// Permission constants
import { VIEW_FEED, VIEW_ADMIN, VIEW_MARKETPLACE, CREATE_LISTING, VIEW_JOBS, VIEW_EVENTS, REGISTER_EVENT, VIEW_EVENT_DASHBOARD, VIEW_EVENT_ADMIN_DASHBOARD, VIEW_EVENT_USER_DASHBOARD, VIEW_EVENT_SCHEDULE, VIEW_EVENT_REGISTRATION, VIEW_EVENT_PEOPLE, VIEW_EVENT_FUNDRAISING, VIEW_EVENT_OPERATIONS, VIEW_EVENT_MEDIA, VIEW_EVENT_GALLERY, VIEW_EVENT_REPORTS, VIEW_EVENT_FORMS, CREATE_EVENT, MANAGE_EVENT_DASHBOARD, MANAGE_EVENT_FORMS, VIEW_VISITORS, VIEW_SAFETY, VIEW_PARKING, MANAGE_PARKING, VIEW_GUARDS, MANAGE_GUARDS, VIEW_NOTICES, VIEW_TICKETS, VIEW_POLLS, VIEW_RESOURCE_BOOKING, VIEW_FOOD_DINING, VIEW_HOME_SERVICE, MANAGE_WORKER, VIEW_EMERGENCY, VIEW_GROUP_BUYING, VIEW_TRIPS, VIEW_DISCOVER, VIEW_MAINTENANCE_DUES, PAY_MAINTENANCE_DUES } from "../constants/permissions";

// Kitty Party & Social Circles pages
const KittyPartyDashboard = lazyRoute(() => import("./components/kitty/kittyPartyDashboard"), "KittyPartyDashboard");
const KittyPartyCircleList = lazyRoute(() => import("./components/kitty/kittyPartyCircleList"), "KittyPartyCircleList");
const KittyPartyCreateCircle = lazyRoute(() => import("./components/kitty/kittyPartyCreateCircle"), "KittyPartyCreateCircle");
const KittyPartyCircleDetails = lazyRoute(() => import("./components/kitty/kittyPartyCircleDetails"), "KittyPartyCircleDetails");
const KittyPartyLedgerView = lazyRoute(() => import("./components/kitty/kittyPartyLedgerView"), "KittyPartyLedgerView");
const KittyPartyHousieRoom = lazyRoute(() => import("./components/kitty/kittyPartyHousieRoom"), "KittyPartyHousieRoom");
const KittyPartyExpenseSplitView = lazyRoute(() => import("./components/kitty/kittyPartyExpenseSplitView"), "KittyPartyExpenseSplitView");

function HealthSubRouteRedirect() {
  const { tab } = useParams();
  return <Navigate to={`/health?tab=${tab || 'doctors'}`} replace />;
}

// The same roles the server accepts for the operations screens.
const STAFF_ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "COMMUNITY_ADMIN", "SOCIETY_ADMIN", "ESTATE_MANAGER", "FACILITY_MANAGER", "FACILITY_ADMIN", "MANAGER", "STAFF"];
const SECURITY_DESK_ROLES = [...STAFF_ADMIN_ROLES, "GUARD", "SECURITY", "SECURITY_GUARD", "SECURITY_STAFF"];

export const router = createBrowserRouter([
  // These showed a design prototype of sign-up filled with example people; they now open the real one.
  { path: "/onboarding", element: <Navigate to="/signup" replace /> },
  { path: "/auth/resident-onboarding", element: <Navigate to="/signup" replace /> },
  { path: "/resident-auth", element: <Navigate to="/signup" replace /> },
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
    element: <RequireAuth><KYCVerification /></RequireAuth>,
  },
  {
    path: "/profile/kyc",
    element: <RequireAuth><KycWizardPage /></RequireAuth>,
  },
  {
    path: "/items/:id",
    element: <RequireAuth><AssetCheckout /></RequireAuth>,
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
    path: "/education/verify/:token",
    Component: PublicDocumentVerify,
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
    element: <RequireAuth><Layout /></RequireAuth>,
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
      sportsRoutes,
      adminRoutes,
      {
        path: "marketplace",
        element: <PermissionGuard permission={VIEW_MARKETPLACE} requiredModule="MARKETPLACE"><MarketplaceLayout /></PermissionGuard>,
        children: [
          { index: true, Component: Marketplace },
          { path: "store/:sellerId", Component: StorePage },
          { path: ":id", Component: ProductDetail },
          {
            path: "my-listings",
            element: <PermissionGuard permission={CREATE_LISTING} requiredModule="MARKETPLACE"><MyListings /></PermissionGuard>,
          },
          { path: "wishlist", Component: WishlistPage },
          { path: "orders", Component: OrdersPage },
          { path: "donations", Component: DonationsPage },
          { path: "lost-found", Component: LostAndFoundPage },
          {
            path: "sell",
            element: <PermissionGuard permission={CREATE_LISTING} requiredModule="MARKETPLACE"><CreateListingPage /></PermissionGuard>,
          },
          {
            path: "create",
            element: <PermissionGuard permission={CREATE_LISTING} requiredModule="MARKETPLACE"><CreateListingPage /></PermissionGuard>,
          },
        ],
      },
      servicesRoutes,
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
        path: "gate/operations",
        element: <PermissionGuard permission={VIEW_VISITORS} requiredModule="VISITORS"><GateOperations /></PermissionGuard>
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
        path: "amenity-access",
        element: <PermissionGuard permission={VIEW_RESOURCE_BOOKING} requiredModule="BOOKINGS"><AmenityAccessPage /></PermissionGuard>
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
          { index: true, element: <PermissionGuard anyPermissions={[VIEW_EVENTS, VIEW_EVENT_DASHBOARD, VIEW_EVENT_ADMIN_DASHBOARD, VIEW_EVENT_USER_DASHBOARD]}><EventDashboardWrapper /></PermissionGuard> },
          { path: "dashboard-preview", element: <PermissionGuard adminOnly anyPermissions={[VIEW_EVENTS, REGISTER_EVENT]}><EventUserDashboardPreview /></PermissionGuard> },
          { path: "member-flow", element: <PermissionGuard superAdminOnly><EventMemberFlow /></PermissionGuard> },
          { path: "schedule", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, VIEW_EVENT_SCHEDULE]}><EventsSchedule /></PermissionGuard> },
          { path: "registration", element: <PermissionGuard anyPermissions={[VIEW_EVENTS, VIEW_EVENT_REGISTRATION, REGISTER_EVENT]}><EventsRegistrationHub /></PermissionGuard> },
          { path: "forms", element: <PermissionGuard anyPermissions={[MANAGE_EVENT_FORMS, VIEW_EVENT_FORMS]}><EventsFormsHub /></PermissionGuard> },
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
          { path: "access", element: <PermissionGuard adminOnly anyPermissions={[MANAGE_EVENT_DASHBOARD, VIEW_EVENT_ADMIN_DASHBOARD, VIEW_EVENT_DASHBOARD]}><EventsAccessManagement /></PermissionGuard> },
        ],
      },
      communityRoutes,
      financeRoutes,
      {
        path: "vendor-apply",
        Component: VendorApplication,
      },
      vendorAdminRoutes,
      vendorPortalRoutes,
      vendorMarketplaceRoutes,
      foodRoutes,
      {
        path: "chat",
        element: <Chat />,
      },
      {
        path: "chat/:id",
        element: <Chat />,
      },
      {
        path: "admin/communication",
        element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><CommAdminDashboard /></PermissionGuard>,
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
        path: "household",
        element: <Navigate to="/profile" replace />
      },
      {
        path: "announcements",
        element: <Navigate to="/notices" replace />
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
      cpnRoutes,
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
      { path: "school-bus", element: <PermissionGuard requiredModule="TRIPS"><SchoolBusView /></PermissionGuard> },
      { path: "mobility/school-bus", element: <PermissionGuard requiredModule="TRIPS"><SchoolBusView /></PermissionGuard> },
      { path: "carpool", element: <PermissionGuard requiredModule="TRIPS"><CarpoolHubView /></PermissionGuard> },
      { path: "mobility/carpool", element: <PermissionGuard requiredModule="TRIPS"><CarpoolHubView /></PermissionGuard> },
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
      { path: "group-buying/pickup-scanner", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING" vendorOnly><PickupScanner /></PermissionGuard> },
      { path: "group-buying/review/:orderId", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><OrderReviewPage /></PermissionGuard> },
      { path: "group-buying/dispute/:orderId", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><OrderDisputePage /></PermissionGuard> },
      { path: "group-buying/catalog", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><GroupBuyingCatalog /></PermissionGuard> },
      { path: "fresh", element: <PermissionGuard requiredModule="FOOD_OS"><ManaFreshPage /></PermissionGuard> },
      { path: "fresh-kitchen", element: <PermissionGuard requiredModule="FOOD_OS"><FreshKitchenHub /></PermissionGuard> },
      { path: "fresh-kitchen/combos/:id", element: <PermissionGuard requiredModule="FOOD_OS"><BreakfastComboCustomizer /></PermissionGuard> },
      { path: "daily-basket", element: <PermissionGuard requiredModule="FOOD_OS"><DailyBasketManager /></PermissionGuard> },
      { path: "wellness-basket", element: <PermissionGuard anyModules={["FOOD_OS", "HEALTH"]}><WellnessHub /></PermissionGuard> },
      { path: "wellness-basket/admin", element: <PermissionGuard anyPermissions={[VIEW_ADMIN]} anyModules={["HEALTH", "FOOD_OS"]}><DietitianReviewPortal /></PermissionGuard> },
      { path: "vendor/portal/capacity", element: <VendorProductionCapacityView /> },
      { path: "trips", element: <PermissionGuard permission={VIEW_TRIPS} requiredModule="TRIPS"><ExploreTrips /></PermissionGuard> },
      { path: "helpdesk-smart", element: <PermissionGuard permission={VIEW_TICKETS} requiredModule="HELPDESK"><SmartHelpdeskDashboard /></PermissionGuard> },
      { path: "discover", element: <PermissionGuard permission={VIEW_DISCOVER} requiredModule="COMMUNITY_GRAPH"><PersonalizedFeed /></PermissionGuard> },
      { path: "search", element: <DiscoverPage /> },
      { path: "finance/maintenance", element: <PermissionGuard permission={VIEW_MAINTENANCE_DUES} requiredModule="FINANCE_MGMT"><MaintenanceDues /></PermissionGuard> },
      { path: "finance/requisitions", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><PurchaseRequisitions /></PermissionGuard> },
      { path: "finance/office", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><FinanceOffice /></PermissionGuard> },
      { path: "finance/billing", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><AdminBillingDashboard /></PermissionGuard> },
      { path: "finance/society-erp", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><SocietyErpDashboard /></PermissionGuard> },
      { path: "iot/edge", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="IOT_MGMT"><IoTEdgeDashboard /></PermissionGuard> },
      // The second booking system is retired from view; its data is still in the database.
      { path: "amenity/booking", element: <Navigate to="/bookings" replace /> },
      { path: "lld/showcase", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><LldShowcaseDashboard /></PermissionGuard> },
      { path: "helpdesk/setup", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="HELPDESK_MGMT"><HelpdeskSetup /></PermissionGuard> },
      { path: "helpdesk/sla", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="HELPDESK_MGMT"><HelpdeskSlaDashboard /></PermissionGuard> },
      { path: "parking/ev", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="PARKING_MGMT"><ParkingEvDashboard /></PermissionGuard> },
      { path: "dsa/showcase", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><DsaShowcaseDashboard /></PermissionGuard> },
      { path: "vendor/procurement", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><VendorProcurementDashboard /></PermissionGuard> },
      { path: "vendor/procurement/quotations", element: <PermissionGuard vendorOnly anyModules={["VENDOR_MANAGEMENT", "COMMUNITY_MGMT"]}><SupplierRfqPortal /></PermissionGuard> },
      { path: "architecture/showcase", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><ArchitectureShowcaseDashboard /></PermissionGuard> },
      { path: "tenancy/workflows", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><TenancyWorkflowDashboard /></PermissionGuard> },
      { path: "mobile/engineering", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><MobileEngineeringDashboard /></PermissionGuard> },
      { path: "asset/audit", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><SocietyAssetAuditDashboard /></PermissionGuard> },
      { path: "builder/handover", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><BuilderHandoverDashboard /></PermissionGuard> },
      { path: "staff/payroll", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><StaffPayrollDashboard /></PermissionGuard> },
      { path: "notices/statutory", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN"><StatutoryNoticeDashboard /></PermissionGuard> },
      { path: "child/approvals", element: <PermissionGuard anyModules={["EMERGENCY", "VISITORS", "SAFETY"]}><ChildExitApprovals /></PermissionGuard> },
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
      { path: "my-money", element: <PermissionGuard anyModules={["PERSONAL_FINANCE", "FINANCE_MGMT"]}><MyMoneyDashboard /></PermissionGuard> },
      { path: "split", element: <PermissionGuard anyModules={["FINANCE_MGMT", "PERSONAL_FINANCE"]}><ManaSplitHub /></PermissionGuard> },
      { path: "split/:groupId", element: <PermissionGuard anyModules={["FINANCE_MGMT", "PERSONAL_FINANCE"]}><ManaSplitHub /></PermissionGuard> },
      { path: "safety", element: <PermissionGuard anyPermissions={[VIEW_SAFETY, VIEW_VISITORS, VIEW_ADMIN]} anyModules={["VISITORS", "SAFETY"]}><SafetyCommandCenter /></PermissionGuard> },
      { path: "safety/trust", element: <PermissionGuard anyPermissions={[VIEW_SAFETY, VIEW_VISITORS, VIEW_ADMIN]} anyModules={["VISITORS", "SAFETY"]}><CommunityTrustAndSafetyDashboard /></PermissionGuard> },
      { path: "admin/trust-safety", element: <PermissionGuard anyPermissions={[VIEW_ADMIN]} requiredModule="ADMIN_HUB"><CommunityTrustAndSafetyDashboard /></PermissionGuard> },
      { path: "pets", element: <PermissionGuard requiredModule="HOME_SERVICES"><PetRegistryDashboard /></PermissionGuard> },
      { path: "surveys", element: <PermissionGuard requiredModule="POLLS"><SurveysPage /></PermissionGuard> },
      { path: "property-listings", element: <PermissionGuard anyModules={["CPOS", "MARKETPLACE"]}><PropertyListingsPage /></PermissionGuard> },
      { path: "health", element: <PermissionGuard requiredModule="HEALTH"><ConsentGate purpose="HEALTH_RECORDS"><HealthPortal /></ConsentGate></PermissionGuard> },
      { path: "insurance", element: <PermissionGuard requiredModule="INSURANCE"><InsurancePortal /></PermissionGuard> },
      { path: "gold", element: <PermissionGuard anyModules={["FINANCE_MGMT", "PERSONAL_FINANCE"]}><GoldPortal /></PermissionGuard> },
      { path: "jewellery", element: <PermissionGuard requiredModule="JEWELLERY"><JewelleryPortal /></PermissionGuard> },
      { path: "jewellery/try-on", element: <PermissionGuard requiredModule="JEWELLERY"><JewelleryPortal /></PermissionGuard> },
      { path: "jewellery/wishlist", element: <PermissionGuard requiredModule="JEWELLERY"><JewelleryPortal /></PermissionGuard> },
      { path: "jewellery/appointments", element: <PermissionGuard requiredModule="JEWELLERY"><JewelleryPortal /></PermissionGuard> },
      { path: "jewellery/merchant", element: <PermissionGuard requiredModule="JEWELLERY"><JewelleryPortal /></PermissionGuard> },
      { path: "jewellery/vendor/appointments", element: <PermissionGuard requiredModule="JEWELLERY"><JewelleryPortal /></PermissionGuard> },
      { path: "jewellery/vendor/:vendorId", element: <PermissionGuard requiredModule="JEWELLERY"><JewelleryPortal /></PermissionGuard> },
      { path: "jewellery/:id", element: <PermissionGuard requiredModule="JEWELLERY"><JewelleryPortal /></PermissionGuard> },
      { path: "mutual-funds", element: <PermissionGuard anyModules={["FINANCE_MGMT", "PERSONAL_FINANCE"]}><MutualFundsPortal /></PermissionGuard> },
      { path: "split-bill", element: <PermissionGuard anyModules={["FINANCE_MGMT", "PERSONAL_FINANCE"]}><SplitBillPortal /></PermissionGuard> },
      { path: "movies", element: <PermissionGuard anyModules={["ENTERTAINMENT", "MOVIES"]} requiredModule="ENTERTAINMENT"><MoviePortal /></PermissionGuard> },
      { path: "fd", element: <PermissionGuard anyModules={["FINANCE_MGMT", "PERSONAL_FINANCE"]}><FDPortal /></PermissionGuard> },
      { path: "loans", element: <PermissionGuard anyModules={["FINANCE_MGMT", "PERSONAL_FINANCE"]}><LoanPortal /></PermissionGuard> },
      // ── Mana Education (institution administration) ─────────────
      { path: "education", element: <PermissionGuard requiredModule="EDUCATION"><EducationHub /></PermissionGuard> },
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
        element: <PermissionGuard permission={VIEW_ADMIN}><Outlet /></PermissionGuard>,
        children: [
          { index: true, element: <CampaignDashboardPage /> },
          { path: "campaigns", element: <CampaignDashboardPage /> },
          { path: "campaigns/:campaignId/analytics", element: <AdAnalyticsPage /> },
          { path: "advertisers", element: <AdvertiserWorkspacePage /> },
          { path: "inventory", element: <CommunityInventoryPage /> },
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
        element: <PermissionGuard permission={VIEW_ADMIN}><Outlet /></PermissionGuard>,
        children: [
          { index: true, element: <StatutoryTaxEnginePage /> },
          { path: "tax-engine", element: <StatutoryTaxEnginePage /> },
          { path: "tally-audit", element: <AuditTallySyncPage /> },
        ],
      },
      // ── Cloud FinOps & Cost-Aware Telecom Router ───────────────
      { path: "finops", element: <PermissionGuard permission={VIEW_ADMIN}><FinOpsDashboardPage /></PermissionGuard> },
      // ── Vernacular OTA Localization & Voice Gate Entry ─────────
      { path: "localization", element: <VernacularVoiceConsolePage /> },
      // ── Clubhouse Café POS & Pool Guest Passes ─────────────────
      { path: "clubhouse", element: <ClubhouseConsolePage /> },
      // ── Audit Forensics, Event Sourcing & Time-Travel ──────────
      { path: "forensics", element: <PermissionGuard permission={VIEW_ADMIN}><AuditForensicsPage /></PermissionGuard> },
      // ── Data Corruption Recovery & Adaptive Backfills ──────────
      { path: "recovery", element: <PermissionGuard permission={VIEW_ADMIN}><RecoveryConsolePage /></PermissionGuard> },
      // ── Daily Help & Multi-Society Staff Attendance ────────────
      { path: "daily-help", element: <DailyHelpConsolePage /> },
      // ── Notifications & e-Intercom Matrix Testing ──────────────
      { path: "intercom-matrix", element: <PermissionGuard permission={VIEW_ADMIN}><IntercomMatrixPage /></PermissionGuard> },
      // ── New Modules (Web-Mobile Parity) ──────────────
      { path: "personal-finance", element: <PermissionGuard anyModules={["PERSONAL_FINANCE", "FINANCE_MGMT"]}><PersonalFinanceDashboard /></PermissionGuard> },
      { path: "khatabook", element: <PermissionGuard anyModules={["PERSONAL_FINANCE", "FINANCE_MGMT"]}><KhataBook /></PermissionGuard> },
      { path: "health-dashboard", element: <PermissionGuard requiredModule="HEALTH"><ConsentGate purpose="HEALTH_RECORDS"><HealthDashboard /></ConsentGate></PermissionGuard> },
      {
        path: "wellness",
        element: <PermissionGuard requiredModule="HEALTH"><Outlet /></PermissionGuard>,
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
        element: <PermissionGuard requiredModule="HEALTH"><Outlet /></PermissionGuard>,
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
      { path: "commute", element: <PermissionGuard requiredModule="TRIPS"><CommuteDashboard /></PermissionGuard> },
      { path: "commute/rides", element: <PermissionGuard requiredModule="TRIPS"><CommuteDashboard /></PermissionGuard> },
      { path: "mobility", element: <PermissionGuard requiredModule="TRIPS"><MobilityDashboard /></PermissionGuard> },
      { path: "school-bus-live", element: <PermissionGuard anyModules={["VISITORS", "TRIPS"]}><SchoolBusLiveTracker /></PermissionGuard> },
      { path: "bbps", element: <PermissionGuard anyModules={["PAYMENTS", "FINANCE_MGMT"]}><BbpsUtilityPaymentHub /></PermissionGuard> },
      { path: "finance/bbps", element: <PermissionGuard anyModules={["PAYMENTS", "FINANCE_MGMT"]}><BbpsUtilityPaymentHub /></PermissionGuard> },
      { path: "finance/pfm", element: <PermissionGuard anyModules={["PERSONAL_FINANCE", "FINANCE_MGMT"]}><PersonalFinanceDashboard /></PermissionGuard> },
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
      { path: "food-ops", element: <FoodOpsHub /> },
      // ── Healthcare Operations ─────────────────────────────────────────────
      { path: "healthcare", element: <PermissionGuard adminOnly><ConsentGate purpose="HEALTH_RECORDS"><HealthcareHub /></ConsentGate></PermissionGuard> },
      { path: "healthcare/video-room", element: <ConsentGate purpose="HEALTH_RECORDS"><TelehealthVideoRoom /></ConsentGate> },
      { path: "healthcare/video-room/:appointmentId", element: <ConsentGate purpose="HEALTH_RECORDS"><TelehealthVideoRoom /></ConsentGate> },
      { path: "health/video-room", element: <ConsentGate purpose="HEALTH_RECORDS"><TelehealthVideoRoom /></ConsentGate> },
      { path: "healthcare-ops", element: <PermissionGuard adminOnly><HealthcareOpsHub /></PermissionGuard> },
      { path: "sports-ops", element: <SportsOpsHub /> },
      { path: "payments-ops", element: <PaymentsHub /> },
      { path: "home-services-hub", element: <HomeServicesHub /> },
      // ── Community Operations ─────────────────────────────────────────────
      { path: "ops/control-room", element: <PermissionGuard anyRoles={SECURITY_DESK_ROLES}><OpsControlRoom /></PermissionGuard> },
      { path: "ops/dashboard", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="ADMIN_HUB"><OpsDashboardLive /></PermissionGuard> },
      { path: "ops/attendance", element: <PermissionGuard anyRoles={STAFF_ADMIN_ROLES}><StaffAttendance /></PermissionGuard> },
      { path: "ops/passes", element: <DigitalPassManager /> },
      { path: "ops/parcels", element: <ParcelManager /> },
      { path: "ops/move-requests", element: <MoveRequestManager /> },
      { path: "ops/assets", element: <AssetMaintenance /> },
      { path: "ops/watchlist", element: <PermissionGuard anyRoles={SECURITY_DESK_ROLES}><WatchlistManager /></PermissionGuard> },
      { path: "ops/reports", element: <PermissionGuard anyRoles={STAFF_ADMIN_ROLES}><RwaReports /></PermissionGuard> },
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
      hrmRoutes,
      // ── Mobile Recharge & Route Aliases / Parity Redirects ────────
      { path: "recharge", element: <PermissionGuard anyModules={["PAYMENTS", "FINANCE_MGMT"]}><MobileRechargeHub /></PermissionGuard> },
      { path: "facilities", element: <Navigate to="/bookings" replace /> },
      { path: "offers", element: <Navigate to="/deals" replace /> },
      // ── Mana Kitty Party & Social Circles ────────
      { path: "kitty-party", element: <PermissionGuard requiredModule="SOCIAL_CIRCLES"><KittyPartyDashboard /></PermissionGuard> },
      { path: "kitty-party/discover", element: <PermissionGuard requiredModule="SOCIAL_CIRCLES"><KittyPartyCircleList /></PermissionGuard> },
      { path: "kitty-party/create", element: <PermissionGuard requiredModule="SOCIAL_CIRCLES"><KittyPartyCreateCircle /></PermissionGuard> },
      { path: "kitty-party/:id", element: <PermissionGuard requiredModule="SOCIAL_CIRCLES"><KittyPartyCircleDetails /></PermissionGuard> },
      { path: "kitty-party/:id/ledger", element: <PermissionGuard requiredModule="SOCIAL_CIRCLES"><KittyPartyLedgerView /></PermissionGuard> },
      { path: "kitty-party/:id/housie", element: <PermissionGuard requiredModule="SOCIAL_CIRCLES"><KittyPartyHousieRoom /></PermissionGuard> },
      { path: "kitty-party/:id/expenses", element: <PermissionGuard requiredModule="SOCIAL_CIRCLES"><KittyPartyExpenseSplitView /></PermissionGuard> },
      // ── Platform & Ops Dashboards ────────
      { path: "platform/revenue", element: <PermissionGuard superAdminOnly><PlatformRevenueDashboard /></PermissionGuard> },
      // ── Next-tier features ────────
      // Mana Social Hub: canonical entry; falls back to legacy /social UI while rollout flags are off.
      { path: "social-hub", element: <PermissionGuard requiredModule="SOCIAL_CIRCLES"><SocialHubPage /></PermissionGuard> },
      { path: "social-hub/circles/:circleId", element: <PermissionGuard requiredModule="SOCIAL_CIRCLES"><SocialHubCircleWorkspace /></PermissionGuard> },
      { path: "social-hub/circles/:circleId/:tab", element: <PermissionGuard requiredModule="SOCIAL_CIRCLES"><SocialHubCircleWorkspace /></PermissionGuard> },
      { path: "social", element: <PermissionGuard requiredModule="SOCIAL_CIRCLES"><SocialHubPage /></PermissionGuard> },
      { path: "finance/compliance", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><ComplianceReportsPage /></PermissionGuard> },
      { path: "marketplace/group-orders", element: <PermissionGuard anyModules={["GROUP_BUYING", "MARKETPLACE"]}><GroupOrdersPage /></PermissionGuard> },
      { path: "ops/devices", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><SmartDevicesPage /></PermissionGuard> },
      // ── Future-tier features ────────
      { path: "finance/wallet", element: <PermissionGuard anyModules={["PAYMENTS", "FINANCE_MGMT"]}><CommunityWalletPage /></PermissionGuard> },
      { path: "ops/iot", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><IoTSensorDashboard /></PermissionGuard> },
      { path: "profile/reputation", element: <PermissionGuard requiredModule="COMMUNITY_FEED"><ReputationPage /></PermissionGuard> },
      // Which modules and pages a person may open is decided by the server.
      { path: "analytics", element: <PermissionGuard><AnalyticsHub /></PermissionGuard> },
      { path: "analytics/:module", element: <PermissionGuard><AnalyticsModulePage /></PermissionGuard> },
      { path: "analytics/:module/:page", element: <PermissionGuard><AnalyticsModulePage /></PermissionGuard> },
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
      { path: "dining/table-booking", element: <PermissionGuard permission={VIEW_FOOD_DINING} requiredModule="FOOD_OS"><DiningReservations /></PermissionGuard> },
      { path: "dining", element: <PermissionGuard permission={VIEW_FOOD_DINING} requiredModule="FOOD_OS"><DiningReservations /></PermissionGuard> },
      // ── Home Service Live Technician Tracker ────────
      { path: "services/track", element: <PermissionGuard permission={VIEW_HOME_SERVICE} requiredModule="HOME_SERVICES"><ServiceTechnicianTracker /></PermissionGuard> },
      { path: "services/track/:id", element: <PermissionGuard permission={VIEW_HOME_SERVICE} requiredModule="HOME_SERVICES"><ServiceTechnicianTracker /></PermissionGuard> },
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

