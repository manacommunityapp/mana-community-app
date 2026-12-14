import { createBrowserRouter, useParams, useNavigate, Navigate, Outlet } from "react-router";
import { useState, useEffect } from "react";
import { lazyRoute } from "./lazyRoute";
import { useHrmOrg } from "../contexts/HrmOrgContext";
const HrmLayout = lazyRoute(() => import("./components/hrm/HrmLayout"), "HrmLayout");
const HrmDashboard = lazyRoute(() => import("./components/hrm/HrmDashboard"), "HrmDashboard");
const EmployeeDirectory = lazyRoute(() => import("./components/hrm/EmployeeDirectory"), "EmployeeDirectory");
const EmployeeProfile = lazyRoute(() => import("./components/hrm/EmployeeProfile"), "EmployeeProfile");
const AttendanceManagement = lazyRoute(() => import("./components/hrm/AttendanceManagement"), "AttendanceManagement");
const LeaveManagement = lazyRoute(() => import("./components/hrm/LeaveManagement"), "LeaveManagement");
const ShiftManagement = lazyRoute(() => import("./components/hrm/ShiftManagement"), "ShiftManagement");
const HrmSettings = lazyRoute(() => import("./components/hrm/HrmSettings"), "HrmSettings");
const OrgHierarchy = lazyRoute(() => import("./components/hrm/OrgHierarchy"), "OrgHierarchy");
const RecruitmentBoard = lazyRoute(() => import("./components/hrm/RecruitmentBoard"), "RecruitmentBoard");
const PerformanceManagement = lazyRoute(() => import("./components/hrm/PerformanceManagement"), "PerformanceManagement");
const LearningDevelopment = lazyRoute(() => import("./components/hrm/LearningDevelopment"), "LearningDevelopment");
const PayrollManagement = lazyRoute(() => import("./components/hrm/PayrollManagement"));
const ExpenseManagement = lazyRoute(() => import("./components/hrm/ExpenseManagement"));
const AssetManagement = lazyRoute(() => import("./components/hrm/AssetManagement"));
const TasksBoard = lazyRoute(() => import("./components/hrm/TasksBoard"));
const HelpDesk = lazyRoute(() => import("./components/hrm/HelpDesk"));
const HrAnalyticsDashboard = lazyRoute(() => import("./components/hrm/HrAnalyticsDashboard"));
const ComplianceAlerts = lazyRoute(() => import("./components/hrm/ComplianceAlerts"));
const AuditTrailViewer = lazyRoute(() => import("./components/hrm/AuditTrailViewer"));
const RoleManagement = lazyRoute(() => import("./components/hrm/RoleManagement"));
const CustomReportBuilder = lazyRoute(() => import("./components/hrm/CustomReportBuilder"));
const SkillPassport = lazyRoute(() => import("./components/hrm/SkillPassport"));
const WorkforcePool = lazyRoute(() => import("./components/hrm/WorkforcePool"));
const JobBoard = lazyRoute(() => import("./components/hrm/JobBoard"));
const DutyHandover = lazyRoute(() => import("./components/hrm/DutyHandover"));
const IntegrationSettings = lazyRoute(() => import("./components/hrm/IntegrationSettings"));
const ForecastDashboard = lazyRoute(() => import("./components/hrm/ForecastDashboard"));
const BiometricTurnstileMonitor = lazyRoute(() => import("./components/access/BiometricTurnstileMonitor"), "BiometricTurnstileMonitor");
const FaceAttendanceKiosk = lazyRoute(() => import("./components/access/FaceAttendanceKiosk"), "FaceAttendanceKiosk");
const ContractorWorkforceManagement = lazyRoute(() => import("./components/hrm/ContractorWorkforceManagement"), "ContractorWorkforceManagement");
const AiTimeGuardDashboard = lazyRoute(() => import("./components/hrm/AiTimeGuardDashboard"), "AiTimeGuardDashboard");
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
const MyListings = lazyRoute(() => import("./components/marketplace/MyListings"), "MyListings");
const WishlistPage = lazyRoute(() => import("./components/marketplace/WishlistPage"), "WishlistPage");
const OrdersPage = lazyRoute(() => import("./components/marketplace/OrdersPage"), "OrdersPage");
const DonationsPage = lazyRoute(() => import("./components/marketplace/DonationsPage"), "DonationsPage");
const LostAndFoundPage = lazyRoute(() => import("./components/marketplace/LostAndFoundPage"), "LostAndFoundPage");
const CreateListingPage = lazyRoute(() => import("./components/marketplace/CreateListingPage"), "CreateListingPage");
const Jobs = lazyRoute(() => import("./components/jobs/Jobs"), "Jobs");
const Events = lazyRoute(() => import("./components/events/Events.legacy"), "Events");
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
const SportsChallengesHub = lazyRoute(() => import("./components/sports/SportsChallengesHub"), "SportsChallengesHub");
const SportsRankingsHub = lazyRoute(() => import("./components/sports/SportsRankingsHub"), "SportsRankingsHub");
const SportsFanHub = lazyRoute(() => import("./components/sports/SportsFanHub"), "SportsFanHub");
const PublicTournamentMicrosite = lazyRoute(() => import("./components/sports/PublicTournamentMicrosite"), "PublicTournamentMicrosite");
const EventsAccessManagement = lazyRoute(() => import("./components/events/EventsAccessManagement"), "EventsAccessManagement");
const AdminAccessManagement = lazyRoute(() => import("./components/admin/AdminAccessManagement"), "AdminAccessManagement");
const EventEditor = lazyRoute(() => import("./components/events/EventEditor"), "EventEditor");
const EventPublicRegistration = lazyRoute(() => import("./components/events/EventPublicRegistration"), "EventPublicRegistration");
const Login = lazyRoute(() => import("./components/commons/login/Login"), "Login");
const Signup = lazyRoute(() => import("./components/commons/login/Signup"), "Signup");
const ForgotPassword = lazyRoute(() => import("./components/commons/login/ForgotPassword"), "ForgotPassword");
const KYCVerification = lazyRoute(() => import("./components/commons/verification/KYCVerification"), "KYCVerification");
const KycWizardPage = lazyRoute(() => import("./components/kyc/KycWizardPage"), "KycWizardPage");
const ComplianceReportsPage = lazyRoute(() => import("./components/kyc/ComplianceReportsPage"), "ComplianceReportsPage");
const SocialCirclesPage = lazyRoute(() => import("./components/social/SocialCirclesPage"), "SocialCirclesPage");
const MKitDashboard = lazyRoute(() => import("./components/mkit/MKitDashboard"), "MKitDashboard");
const GroupOrdersPage = lazyRoute(() => import("./components/marketplace/GroupOrdersPage"), "GroupOrdersPage");
const SmartDevicesPage = lazyRoute(() => import("./components/ops/SmartDevicesPage"), "SmartDevicesPage");
const CommunityWalletPage = lazyRoute(() => import("./components/finance/CommunityWalletPage"));
const IoTSensorDashboard = lazyRoute(() => import("./components/iot/IoTSensorDashboard"));
const ReputationPage = lazyRoute(() => import("./components/profile/ReputationPage"));
const InsightsDashboard = lazyRoute(() => import("./components/community-ops/InsightsDashboard"));
const PlatformOpsDashboard = lazyRoute(() => import("./components/platform/PlatformOpsDashboard"));
const ResidentDashboard = lazyRoute(() => import("./components/resident/ResidentDashboard"));
const FmOpsDashboard = lazyRoute(() => import("./components/fm/FmOpsDashboard"));
const CommunityManagerDashboard = lazyRoute(() => import("./components/community-ops/CommunityManagerDashboard"));
const PrivacyPage = lazyRoute(() => import("./components/commons/privacy/PrivacyPage"), "PrivacyPage");
const TermsPage = lazyRoute(() => import("./components/commons/privacy/TermsPage"), "TermsPage");
const AdminDashboard = lazyRoute(() => import("./components/admin/AdminDashboard"), "AdminDashboard");
const BusinessRevenueDashboard = lazyRoute(() => import("./components/admin/BusinessRevenueDashboard"), "BusinessRevenueDashboard");
const SmartDashboard = lazyRoute(() => import("./components/commons/SmartDashboard"), "SmartDashboard");
const AdminHub = lazyRoute(() => import("./components/admin/AdminHub"), "AdminHub");
const ExpensesDashboard = lazyRoute(() => import("./components/finance/ExpensesDashboard"), "ExpensesDashboard");
const Chat = lazyRoute(() => import("./components/chat/Chat"), "Chat");
const AppFlowChatbot = lazyRoute(() => import("./components/chat/AppFlowChatbot"));
const AssetCheckout = lazyRoute(() => import("./components/assets/AssetCheckout"), "AssetCheckout");
const ExpenseUpload = lazyRoute(() => import("./components/assets/ExpenseUpload"), "ExpenseUpload");
const TreasurerQueue = lazyRoute(() => import("./components/assets/TreasurerQueue"), "TreasurerQueue");
const InventoryDashboard = lazyRoute(() => import("./components/inventory/InventoryDashboard"), "InventoryDashboard");
const InventoryManagement = lazyRoute(() => import("./components/inventory/InventoryManagement"), "InventoryManagement");

// Community Management grouped pages
const ProcurementDashboard = lazyRoute(() => import("./components/community/ProcurementDashboard"), "ProcurementDashboard");
const MaintenanceDashboard = lazyRoute(() => import("./components/community/MaintenanceDashboard"), "MaintenanceDashboard");
const AssetAuditDashboard = lazyRoute(() => import("./components/community/AssetAuditDashboard"), "AssetAuditDashboard");

// Finance Management grouped pages
const InvoicesDashboard = lazyRoute(() => import("./components/finance/InvoicesDashboard"), "InvoicesDashboard");
const BudgetDashboard = lazyRoute(() => import("./components/finance/BudgetDashboard"), "BudgetDashboard");
const FinancialReports = lazyRoute(() => import("./components/finance/FinancialReports"), "FinancialReports");
const LedgerFinance = lazyRoute(() => import("./components/finance/LedgerFinance"), "LedgerFinance");
const MyMoneyDashboard = lazyRoute(() => import("./components/finance/personal/MyMoneyDashboard"), "MyMoneyDashboard");
const EventBudgetsView = lazyRoute(() => import("./components/finance/budget/EventBudgetsView"), "EventBudgetsView");
const TournamentBudgetsView = lazyRoute(() => import("./components/finance/budget/TournamentBudgetsView"), "TournamentBudgetsView");
const ManaSplitHub = lazyRoute(() => import("./components/split/ManaSplitHub"), "ManaSplitHub");
const AdminCreateUser = lazyRoute(() => import("./components/admin/AdminCreateUser"), "AdminCreateUser");
const AdminBulkUpload = lazyRoute(() => import("./components/admin/AdminBulkUpload"), "AdminBulkUpload");
const AdminVenues = lazyRoute(() => import("./components/admin/AdminVenues"), "AdminVenues");
const AdminCommunity = lazyRoute(() => import("./components/admin/AdminCommunity"), "AdminCommunity");
const AdminRoleManagement = lazyRoute(() => import("./components/admin/AdminRoleManagement"), "AdminRoleManagement");
const LogsDashboard = lazyRoute(() => import("./components/admin/LogsDashboard"), "LogsDashboard");
const PlatformOperationsConsole = lazyRoute(() => import("./components/admin/PlatformOperationsConsole"), "PlatformOperationsConsole");
const AuditTrail = lazyRoute(() => import("./components/admin/AuditTrail"), "AuditTrail");
const EmailTemplateBuilder = lazyRoute(() => import("./components/admin/EmailTemplateBuilder"), "EmailTemplateBuilder");
const EmailTemplatesTab = lazyRoute(() => import("./components/admin/EmailTemplatesTab"), "EmailTemplatesTab");
const ProfileDashboard = lazyRoute(() => import("./components/profile/ProfileDashboard"), "ProfileDashboard");
const PrivacyHub = lazyRoute(() => import("./components/privacy/PrivacyHub"), "PrivacyHub");
const PrivacyAdminHub = lazyRoute(() => import("./components/privacy/admin/PrivacyAdminHub"), "PrivacyAdminHub");
const AdminDeletionRequests = lazyRoute(() => import("./components/privacy/admin/AdminDeletionRequests"), "AdminDeletionRequests");
const AdminRetentionPolicies = lazyRoute(() => import("./components/privacy/admin/AdminRetentionPolicies"), "AdminRetentionPolicies");
const ArchitectureDocs = lazyRoute(() => import("./components/architecture/ArchitectureDocs"), "ArchitectureDocs");
import { RootErrorElement } from "./components/commons/error/RootErrorElement";
import { PermissionGuard } from "./components/commons/guards/PermissionGuard";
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

// CPN (Community Professional Network) pages
const CPNHub = lazyRoute(() => import("./components/cpn/CPNHub"), "CPNHub");
const CPNFeed = lazyRoute(() => import("./components/cpn/CPNFeed"), "CPNFeed");
const CPNJobs = lazyRoute(() => import("./components/cpn/CPNJobs"), "CPNJobs");
const CPNMentorship = lazyRoute(() => import("./components/cpn/CPNMentorship"), "CPNMentorship");
const CPNAIAssistant = lazyRoute(() => import("./components/cpn/CPNAIAssistant"), "CPNAIAssistant");
const MyProfessionalProfile = lazyRoute(() => import("./components/cpn/MyProfessionalProfile"), "MyProfessionalProfile");
const ProfessionalDirectory = lazyRoute(() => import("./components/cpn/ProfessionalDirectory"), "ProfessionalDirectory");
const CPNReferrals = lazyRoute(() => import("./components/cpn/CPNSubViews"), "CPNReferrals");
const CPNFreelance = lazyRoute(() => import("./components/cpn/CPNSubViews"), "CPNFreelance");
const CPNLearning = lazyRoute(() => import("./components/cpn/CPNSubViews"), "CPNLearning");
const CPNCompanies = lazyRoute(() => import("./components/cpn/CPNSubViews"), "CPNCompanies");
const CPNBusiness = lazyRoute(() => import("./components/cpn/CPNSubViews"), "CPNBusiness");
const CPNStartups = lazyRoute(() => import("./components/cpn/CPNSubViews"), "CPNStartups");
const CPNCollaborate = lazyRoute(() => import("./components/cpn/CPNSubViews"), "CPNCollaborate");
const CPNResume = lazyRoute(() => import("./components/cpn/CPNSubViews"), "CPNResume");
const CPNGamification = lazyRoute(() => import("./components/cpn/CPNSubViews"), "CPNGamification");
const CPNAnalytics = lazyRoute(() => import("./components/cpn/CPNSubViews"), "CPNAnalytics");
const CPNNetwork = lazyRoute(() => import("./components/cpn/CPNSubViews"), "CPNNetwork");

// Sports pages
const SportsLayout = lazyRoute(() => import("./components/sports/SportsLayout"), "SportsLayout");
const SportsDashboard = lazyRoute(() => import("./components/sports/SportsDashboard"), "SportsDashboard");
const SportsSchedule = lazyRoute(() => import("./components/sports/SportsSchedule"), "SportsSchedule");
const SportsAuction = lazyRoute(() => import("./components/sports/SportsAuction"), "SportsAuction");
const SportsAdmin = lazyRoute(() => import("./components/sports/admin/SportsAdmin"), "SportsAdmin");
const SportsRegister = lazyRoute(() => import("./components/sports/SportsRegister"), "SportsRegister");
const SportsMultiRegister = lazyRoute(() => import("./components/sports/SportsMultiRegister"), "SportsMultiRegister");
const MySports = lazyRoute(() => import("./components/sports/MySports"), "MySports");
const SportsAnalytics = lazyRoute(() => import("./components/sports/SportsAnalytics"), "SportsAnalytics");
const SportsTournamentBrowse = lazyRoute(() => import("./components/sports/SportsTournamentBrowse"), "SportsTournamentBrowse");
const SportsMyTeams = lazyRoute(() => import("./components/sports/SportsMyTeams"), "SportsMyTeams");
const SportsBadgeShowcase = lazyRoute(() => import("./components/sports/SportsBadgeShowcase"), "SportsBadgeShowcase");
const SportsMyAuctions = lazyRoute(() => import("./components/sports/SportsMyAuctions"), "SportsMyAuctions");
const SportsTeamRegistration = lazyRoute(() => import("./components/sports/SportsTeamRegistration"), "SportsTeamRegistration");
const SportsTrainers = lazyRoute(() => import("./components/sports/SportsTrainers"), "SportsTrainers");
const SportsExternalPublicRegister = lazyRoute(() => import("./components/sports/SportsExternalPublicRegister"), "SportsExternalPublicRegister");
const SportsVenueBrowse = lazyRoute(() => import("./components/sports/venues/SportsVenueBrowse"), "SportsVenueBrowse");
const SportsFeed = lazyRoute(() => import("./components/sports/SportsFeed"), "SportsFeed");
const SportsFanPicks = lazyRoute(() => import("./components/sports/SportsFanPicks"), "SportsFanPicks");
const SportsMatchmaking = lazyRoute(() => import("./components/sports/SportsMatchmaking"), "SportsMatchmaking");
const SportsMessages = lazyRoute(() => import("./components/sports/SportsMessages"), "SportsMessages");
const SportsInsuranceWidget = lazyRoute(() => import("./components/sports/SportsInsuranceWidget"), "SportsInsuranceWidget");
const SportsVenueDetail = lazyRoute(() => import("./components/sports/venues/SportsVenueDetail"), "SportsVenueDetail");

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
const MatchDetailPage = lazyRoute(() => import("./components/sports/pages/SportsRoutePages"), "MatchDetailPage");
const MatchLivePage = lazyRoute(() => import("./components/sports/pages/SportsRoutePages"), "MatchLivePage");
const MatchScorePage = lazyRoute(() => import("./components/sports/pages/SportsRoutePages"), "MatchScorePage");
const GenericMatchLivePage = lazyRoute(() => import("./components/sports/pages/SportsRoutePages"), "GenericMatchLivePage");
const GenericMatchScorePage = lazyRoute(() => import("./components/sports/pages/SportsRoutePages"), "GenericMatchScorePage");
const LeaderboardPage = lazyRoute(() => import("./components/sports/pages/SportsRoutePages"), "LeaderboardPage");
const RaceResultsPage = lazyRoute(() => import("./components/sports/pages/SportsRoutePages"), "RaceResultsPage");
const RaceScorePage = lazyRoute(() => import("./components/sports/pages/SportsRoutePages"), "RaceScorePage");
const MatchStreamPage = lazyRoute(() => import("./components/sports/pages/SportsRoutePages"), "MatchStreamPage");
const MatchStreamControlPage = lazyRoute(() => import("./components/sports/pages/SportsRoutePages"), "MatchStreamControlPage");
const VisitorManagement = lazyRoute(() => import("./components/visitors/VisitorManagement"), "VisitorManagement");
const ParkingManagement = lazyRoute(() => import("./components/parking/ParkingManagement"), "ParkingManagement");
const GuardManagement = lazyRoute(() => import("./components/guard/GuardManagement"), "GuardManagement");
const GuardShiftHandover = lazyRoute(() => import("./components/guard/GuardShiftHandover"), "GuardShiftHandover");
const ParcelRoom = lazyRoute(() => import("./components/parcels/ParcelRoom"), "ParcelRoom");
const StaffManagement = lazyRoute(() => import("./components/staff/StaffManagement"), "StaffManagement");
const MaintenanceScheduleAdmin = lazyRoute(() => import("./components/maintenance/MaintenanceScheduleAdmin"), "MaintenanceScheduleAdmin");
const GeneratorMaintenanceDashboard = lazyRoute(() => import("./components/maintenance/GeneratorMaintenanceDashboard"), "GeneratorMaintenanceDashboard");
const WaterMaintenanceDashboard = lazyRoute(() => import("./components/maintenance/WaterMaintenanceDashboard"), "WaterMaintenanceDashboard");
const AccessCardsManagement = lazyRoute(() => import("./components/access/AccessCardsManagement"), "AccessCardsManagement");
const NoticeBoard = lazyRoute(() => import("./components/notices/NoticeBoard"), "NoticeBoard");
const ResourceBookingDashboard = lazyRoute(() => import("./components/bookings/ResourceBookingDashboard"), "ResourceBookingDashboard");
const ResourceAdmin = lazyRoute(() => import("./components/bookings/admin/ResourceAdmin"), "ResourceAdmin");
const Helpdesk = lazyRoute(() => import("./components/helpdesk/Helpdesk"), "Helpdesk");
const Polling = lazyRoute(() => import("./components/polling/Polling"), "Polling");

// Vendor Management System pages
const VendorAdminLayout = lazyRoute(() => import("./components/vendor/admin/VendorAdminLayout"), "VendorAdminLayout");
const VendorAdminDashboard = lazyRoute(() => import("./components/vendor/admin/VendorDashboard"), "VendorDashboard");
const VendorDirectory = lazyRoute(() => import("./components/vendor/admin/VendorDirectory"), "VendorDirectory");
const VendorRegistrations = lazyRoute(() => import("./components/vendor/admin/VendorRegistrations"), "VendorRegistrations");
const VendorCategories = lazyRoute(() => import("./components/vendor/admin/VendorCategories"), "VendorCategories");
const WorkOrdersManagement = lazyRoute(() => import("./components/vendor/admin/WorkOrdersManagement"), "WorkOrdersManagement");
const ContractsManagement = lazyRoute(() => import("./components/vendor/admin/ContractsManagement"), "ContractsManagement");
const PaymentsManagement = lazyRoute(() => import("./components/vendor/admin/PaymentsManagement"), "PaymentsManagement");
const VendorAnalytics = lazyRoute(() => import("./components/vendor/admin/VendorAnalytics"), "VendorAnalytics");
const VendorPortalLayout = lazyRoute(() => import("./components/vendor/portal/VendorPortalLayout"), "VendorPortalLayout");
const VendorPortalDashboard = lazyRoute(() => import("./components/vendor/portal/VendorPortalDashboard"), "VendorPortalDashboard");
const MyServices = lazyRoute(() => import("./components/vendor/portal/MyServices"), "MyServices");
const MyBookings = lazyRoute(() => import("./components/vendor/portal/MyBookings"), "MyBookings");
const MyAvailability = lazyRoute(() => import("./components/vendor/portal/MyAvailability"), "MyAvailability");
const MyPayments = lazyRoute(() => import("./components/vendor/portal/MyPayments"), "MyPayments");
const MyDocuments = lazyRoute(() => import("./components/vendor/portal/MyDocuments"), "MyDocuments");
const MyRatings = lazyRoute(() => import("./components/vendor/portal/MyRatings"), "MyRatings");
const VendorProfile = lazyRoute(() => import("./components/vendor/portal/VendorProfile"), "VendorProfile");
const VendorMerchantPayments = lazyRoute(() => import("./components/vendor/portal/VendorMerchantPayments"), "VendorMerchantPayments");
const VendorProductCatalog = lazyRoute(() => import("./components/vendor/portal/VendorProductCatalog"), "VendorProductCatalog");
const VendorInventoryLedger = lazyRoute(() => import("./components/vendor/portal/VendorInventoryLedger"), "VendorInventoryLedger");
const VendorGroceryOrders = lazyRoute(() => import("./components/vendor/portal/VendorGroceryOrders"), "VendorGroceryOrders");
const VendorVerification = lazyRoute(() => import("./components/vendor/portal/VendorVerification"), "VendorVerification");
const ServiceMarketplace = lazyRoute(() => import("./components/vendor/marketplace/ServiceMarketplace"), "ServiceMarketplace");
const VendorProfilePublic = lazyRoute(() => import("./components/vendor/marketplace/VendorProfilePublic"), "VendorProfilePublic");
const BookingFlow = lazyRoute(() => import("./components/vendor/marketplace/BookingFlow"), "BookingFlow");
const MyBookingsResident = lazyRoute(() => import("./components/vendor/marketplace/MyBookingsResident"), "MyBookingsResident");
const FavoriteVendors = lazyRoute(() => import("./components/vendor/marketplace/FavoriteVendors"), "FavoriteVendors");
const VendorApplication = lazyRoute(() => import("./components/vendor/portal/VendorApplication"), "VendorApplication");
const SportsVendorDashboard = lazyRoute(() => import("./components/vendor/portal/sports/SportsVendorDashboard"), "SportsVendorDashboard");
const SportsVenueManager = lazyRoute(() => import("./components/vendor/portal/sports/SportsVenueManager"), "SportsVenueManager");
const SportsSlotCalendar = lazyRoute(() => import("./components/vendor/portal/sports/SportsSlotCalendar"), "SportsSlotCalendar");
const SportsBookingManager = lazyRoute(() => import("./components/vendor/portal/sports/SportsBookingManager"), "SportsBookingManager");
const SportsPricingMatrix = lazyRoute(() => import("./components/vendor/portal/sports/SportsPricingMatrix"), "SportsPricingMatrix");
const SportsCoachingPortal = lazyRoute(() => import("./components/vendor/portal/sports/SportsCoachingPortal"), "SportsCoachingPortal");
const SportsMembershipsPortal = lazyRoute(() => import("./components/vendor/portal/sports/SportsMembershipsPortal"), "SportsMembershipsPortal");
const SportsEventsOrganizerPortal = lazyRoute(() => import("./components/vendor/portal/sports/SportsEventsOrganizerPortal"), "SportsEventsOrganizerPortal");
const SportsSuppliersPortal = lazyRoute(() => import("./components/vendor/portal/sports/SportsSuppliersPortal"), "SportsSuppliersPortal");
const SportsIntelligencePortal = lazyRoute(() => import("./components/vendor/portal/sports/SportsIntelligencePortal"), "SportsIntelligencePortal");
const SportsMultiVenuePortal = lazyRoute(() => import("./components/vendor/portal/sports/SportsMultiVenuePortal"), "SportsMultiVenuePortal");

// Commerce pages
const VendorCommerceProfile = lazyRoute(() => import("./components/commerce/vendors/VendorCommerceProfile"), "VendorCommerceProfile");
const CommerceVendorDirectory = lazyRoute(() => import("./components/commerce/vendors/CommerceVendorDirectory"), "CommerceVendorDirectory");
const CommerceProductCatalog = lazyRoute(() => import("./components/commerce/products/CommerceProductCatalog"));
const MyCommerceProfile = lazyRoute(() => import("./components/commerce/customer/MyCommerceProfile"));
const LoyaltyWallet = lazyRoute(() => import("./components/commerce/customer/LoyaltyWallet"));
const MyOrders = lazyRoute(() => import("./components/commerce/orders/MyOrders"));
const VendorOrderManagement = lazyRoute(() => import("./components/commerce/orders/VendorOrderManagement"));
const VendorSettlements = lazyRoute(() => import("./components/vendor/portal/VendorSettlements"), "VendorSettlements");
const CommerceAnalyticsDashboard = lazyRoute(() => import("./components/commerce/vendors/CommerceAnalyticsDashboard"));
const FlashSaleManagement = lazyRoute(() => import("./components/commerce/vendors/FlashSaleManagement"));
const VendorRatingsDashboard = lazyRoute(() => import("./components/commerce/vendors/VendorRatingsDashboard"));
const DisputeManagement = lazyRoute(() => import("./components/commerce/vendors/DisputeManagement"));
const CommissionRulesManager = lazyRoute(() => import("./components/commerce/vendors/CommissionRulesManager"));
const SubscriptionManagement = lazyRoute(() => import("./components/commerce/customer/SubscriptionManagement"));
const ReturnExchangeManagement = lazyRoute(() => import("./components/commerce/orders/ReturnExchangeManagement"));
const WalletDashboard = lazyRoute(() => import("./components/commerce/customer/WalletDashboard"));
const BulkOrderManagement = lazyRoute(() => import("./components/commerce/orders/BulkOrderManagement"));
const CouponManagement = lazyRoute(() => import("./components/commerce/vendors/CouponManagement"));

// Food & Lifestyle OS pages
const DeliverySlotManager = lazyRoute(() => import("./components/food/DeliverySlotManager"), "DeliverySlotManager");
const StockManager = lazyRoute(() => import("./components/food/StockManager"), "StockManager");
const RecurringBasketManager = lazyRoute(() => import("./components/food/RecurringBasketManager"), "RecurringBasketManager");
const DeliveryBatchView = lazyRoute(() => import("./components/food/DeliveryBatchView"), "DeliveryBatchView");
const RefundManager = lazyRoute(() => import("./components/food/RefundManager"), "RefundManager");
const VendorPrepAnalytics = lazyRoute(() => import("./components/food/VendorPrepAnalytics"), "VendorPrepAnalytics");
const FoodLayout = lazyRoute(() => import("./components/food/FoodLayout"), "FoodLayout");
const FoodDashboard = lazyRoute(() => import("./components/food/FoodDashboard"), "FoodDashboard");
const RestaurantBrowse = lazyRoute(() => import("./components/food/RestaurantBrowse"), "RestaurantBrowse");
const RestaurantDetail = lazyRoute(() => import("./components/food/RestaurantDetail"), "RestaurantDetail");
const HomeChefMarketplace = lazyRoute(() => import("./components/food/HomeChefMarketplace"), "HomeChefMarketplace");
const FoodOrders = lazyRoute(() => import("./components/food/FoodOrders"), "FoodOrders");
const MealSubscriptions = lazyRoute(() => import("./components/food/MealSubscriptions"), "MealSubscriptions");
const GroceryMarketplace = lazyRoute(() => import("./components/food/GroceryMarketplace"), "GroceryMarketplace");
const RecipePlatform = lazyRoute(() => import("./components/food/RecipePlatform"), "RecipePlatform");
const NutritionTracker = lazyRoute(() => import("./components/food/NutritionTracker"), "NutritionTracker");
const DiningReservations = lazyRoute(() => import("./components/food/DiningReservations"), "DiningReservations");
const FoodEvents = lazyRoute(() => import("./components/food/FoodEvents"), "FoodEvents");
const SmartPantry = lazyRoute(() => import("./components/food/SmartPantry"), "SmartPantry");
const CateringPlatform = lazyRoute(() => import("./components/food/CateringPlatform"), "CateringPlatform");
const FoodProfile = lazyRoute(() => import("./components/food/FoodProfile"), "FoodProfile");
const FoodAnalyticsDashboard = lazyRoute(() => import("./components/food/FoodAnalyticsDashboard"), "FoodAnalyticsDashboard");
const FreshKitchenHub = lazyRoute(() => import("./components/fresh-kitchen/FreshKitchenHub"), "FreshKitchenHub");
const BreakfastComboCustomizer = lazyRoute(() => import("./components/fresh-kitchen/BreakfastComboCustomizer"), "BreakfastComboCustomizer");
const DailyBasketManager = lazyRoute(() => import("./components/fresh-kitchen/DailyBasketManager"), "DailyBasketManager");
const VendorProductionCapacityView = lazyRoute(() => import("./components/vendor/portal/VendorProductionCapacityView"), "VendorProductionCapacityView");
const WellnessHub = lazyRoute(() => import("./components/wellness/WellnessHub"), "WellnessHub");
const DietitianReviewPortal = lazyRoute(() => import("./components/wellness/DietitianReviewPortal"), "DietitianReviewPortal");
const FreshVendorCapabilityManager = lazyRoute(() => import("./components/fresh/vendor/FreshVendorCapabilityManager"), "FreshVendorCapabilityManager");
const FreshVendorStaffManager = lazyRoute(() => import("./components/fresh/vendor/FreshVendorStaffManager"), "FreshVendorStaffManager");
const FreshVendorVerificationHub = lazyRoute(() => import("./components/fresh/admin/FreshVendorVerificationHub"), "FreshVendorVerificationHub");
const FreshAdminDashboard = lazyRoute(() => import("./components/fresh/admin/FreshAdminDashboard"));
const FreshProductCatalogEditor = lazyRoute(() => import("./components/fresh/vendor/FreshProductCatalogEditor"));
const FreshPricingApprovalHub = lazyRoute(() => import("./components/fresh/admin/FreshPricingApprovalHub"));
const FreshProcessingProductionHub = lazyRoute(() => import("./components/fresh/vendor/FreshProcessingProductionHub"));
const FreshDispatchRoutingHub = lazyRoute(() => import("./components/fresh/vendor/FreshDispatchRoutingHub"));
const FreshVendorSettlementLedger = lazyRoute(() => import("./components/fresh/vendor/FreshVendorSettlementLedger"));
const ManaFreshPage = lazyRoute(() => import("./components/fresh/ManaFreshPage"), "ManaFreshPage");
const FreshFulfilmentOrderDesk = lazyRoute(() => import("./components/fresh/admin/FreshFulfilmentOrderDesk"), "FreshFulfilmentOrderDesk");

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

// CPN (Community Professional Network) modules


// Service Platform pages
const ServicesLayout = lazyRoute(() => import("./components/services/ServicesLayout"), "ServicesLayout");
const ServiceBrowse = lazyRoute(() => import("./components/services/ServiceBrowse"), "ServiceBrowse");
const MyRequests = lazyRoute(() => import("./components/services/MyRequests"), "MyRequests");
const ProviderDashboard = lazyRoute(() => import("./components/services/ProviderDashboard"), "ProviderDashboard");
const AdminServices = lazyRoute(() => import("./components/services/AdminServices"), "AdminServices");
const InstaHelp = lazyRoute(() => import("./components/services/InstaHelp"), "InstaHelp");
const InteriorsMarketplace = lazyRoute(() => import("./components/services/InteriorsMarketplace"), "InteriorsMarketplace");
const InteriorProjects = lazyRoute(() => import("./components/services/InteriorProjects"), "InteriorProjects");
const InteriorVendors = lazyRoute(() => import("./components/services/InteriorVendors"), "InteriorVendors");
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
const OrderTrackingPage = lazyRoute(() => import("./components/commerce/orders/OrderTrackingPage"));
const HomeChefOnboarding = lazyRoute(() => import("./components/food/HomeChefOnboarding"), "HomeChefOnboarding");
const StaffAttendance = lazyRoute(() => import("./components/community-ops/StaffAttendance"), "StaffAttendance");
const DigitalPassManager = lazyRoute(() => import("./components/community-ops/DigitalPassManager"), "DigitalPassManager");
const ParcelManager = lazyRoute(() => import("./components/community-ops/ParcelManager"), "ParcelManager");
const MoveRequestManager = lazyRoute(() => import("./components/community-ops/MoveRequestManager"), "MoveRequestManager");
const AssetMaintenance = lazyRoute(() => import("./components/community-ops/AssetMaintenance"), "AssetMaintenance");
const WatchlistManager = lazyRoute(() => import("./components/community-ops/WatchlistManager"), "WatchlistManager");
const RwaReports = lazyRoute(() => import("./components/community-ops/RwaReports"), "RwaReports");
const CommerceDashboard = lazyRoute(() => import("./components/commerce/CommerceDashboard"), "CommerceDashboard");
const ManaCommerceHub = lazyRoute(() => import("./components/commerce/ManaCommerceHub"), "ManaCommerceHub");
const SettlementManagement = lazyRoute(() => import("./components/commerce/vendors/SettlementManagement"));
const MobileRechargeHub = lazyRoute(() => import("./components/recharge/MobileRechargeHub"), "MobileRechargeHub");

// Mana Academy
const EducationHub = lazyRoute(() => import("./components/education/EducationHub"), "EducationHub");
const PublicAdmissionForm = lazyRoute(() => import("./components/education/PublicAdmissionForm"), "PublicAdmissionForm");
const PublicInstitutionMicrosite = lazyRoute(() => import("./components/education/PublicInstitutionMicrosite"), "PublicInstitutionMicrosite");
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
    path: "/sports/live/:tournamentId",
    element: <PublicTournamentMicrosite section="schedule" />,
  },
  {
    path: "/sports/live/:tournamentId/schedule",
    element: <PublicTournamentMicrosite section="schedule" />,
  },
  {
    path: "/sports/live/:tournamentId/stats",
    element: <PublicTournamentMicrosite section="stats" />,
  },
  {
    path: "/sports/live/:tournamentId/teams",
    element: <PublicTournamentMicrosite section="teams" />,
  },
  {
    path: "/sports/live/:tournamentId/prizes",
    element: <PublicTournamentMicrosite section="prizes" />,
  },
  {
    path: "/sports/live/:tournamentId/auction",
    element: <PublicTournamentMicrosite section="auction" />,
  },
  {
    path: "/sports/live/:tournamentId/match/:matchId",
    element: <PublicTournamentMicrosite section="schedule" />,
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
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsFeed /></PermissionGuard>
          },
          {
            path: "fan-picks",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsFanPicks /></PermissionGuard>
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
          {
            path: "fan-zone",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsFanHub /></PermissionGuard>,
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
          { path: "fresh/fulfilment", Component: FreshFulfilmentOrderDesk },
          { path: "fresh-fulfilment", Component: FreshFulfilmentOrderDesk },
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
          { path: "fresh/fulfilment", Component: FreshFulfilmentOrderDesk },
          { path: "fresh-fulfilment", Component: FreshFulfilmentOrderDesk },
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
          { path: "fresh", Component: ManaFreshPage },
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
      { path: "group-buying/pickup-scanner", element: <PermissionGuard permission={VIEW_GROUP_BUYING} requiredModule="GROUP_BUYING"><PickupScanner /></PermissionGuard> },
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
      { path: "jewellery/:id", element: <PermissionGuard requiredModule="JEWELLERY"><JewelleryPortal /></PermissionGuard> },
      { path: "jewellery/try-on", element: <PermissionGuard requiredModule="JEWELLERY"><JewelleryPortal /></PermissionGuard> },
      { path: "jewellery/vendor/:vendorId", element: <PermissionGuard requiredModule="JEWELLERY"><JewelleryPortal /></PermissionGuard> },
      { path: "jewellery/appointments", element: <PermissionGuard requiredModule="JEWELLERY"><JewelleryPortal /></PermissionGuard> },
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
      { path: "healthcare", element: <ConsentGate purpose="HEALTH_RECORDS"><HealthcareHub /></ConsentGate> },
      { path: "healthcare/video-room", element: <ConsentGate purpose="HEALTH_RECORDS"><TelehealthVideoRoom /></ConsentGate> },
      { path: "healthcare/video-room/:appointmentId", element: <ConsentGate purpose="HEALTH_RECORDS"><TelehealthVideoRoom /></ConsentGate> },
      { path: "health/video-room", element: <ConsentGate purpose="HEALTH_RECORDS"><TelehealthVideoRoom /></ConsentGate> },
      { path: "healthcare-ops", element: <HealthcareOpsHub /> },
      { path: "sports-ops", element: <SportsOpsHub /> },
      { path: "payments-ops", element: <PaymentsHub /> },
      { path: "home-services-hub", element: <HomeServicesHub /> },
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
      { path: "social", element: <PermissionGuard requiredModule="SOCIAL_CIRCLES"><SocialCirclesPage /></PermissionGuard> },
      { path: "finance/compliance", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="FINANCE_MGMT"><ComplianceReportsPage /></PermissionGuard> },
      { path: "marketplace/group-orders", element: <PermissionGuard anyModules={["GROUP_BUYING", "MARKETPLACE"]}><GroupOrdersPage /></PermissionGuard> },
      { path: "ops/devices", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><SmartDevicesPage /></PermissionGuard> },
      // ── Future-tier features ────────
      { path: "finance/wallet", element: <PermissionGuard anyModules={["PAYMENTS", "FINANCE_MGMT"]}><CommunityWalletPage /></PermissionGuard> },
      { path: "ops/iot", element: <PermissionGuard permission={VIEW_ADMIN} requiredModule="COMMUNITY_MGMT"><IoTSensorDashboard /></PermissionGuard> },
      { path: "profile/reputation", element: <PermissionGuard requiredModule="COMMUNITY_FEED"><ReputationPage /></PermissionGuard> },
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

