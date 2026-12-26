import type { RouteObject } from "react-router";
import { useState, useEffect } from "react";
import { lazyRoute } from "../lazyRoute";
import { useHrmOrg } from "../../contexts/HrmOrgContext";
import { PermissionGuard } from "../components/commons/guards/PermissionGuard";
import { VIEW_HRM } from "../../constants/permissions";
import { FaceAttendanceKiosk } from "./shared";
import { HrLoadProblem } from "../components/hrm/HrLoadProblem";

const HrmLayout = lazyRoute(() => import("../components/hrm/HrmLayout"), "HrmLayout");

const HrmDashboard = lazyRoute(() => import("../components/hrm/HrmDashboard"), "HrmDashboard");

const EmployeeDirectory = lazyRoute(() => import("../components/hrm/EmployeeDirectory"), "EmployeeDirectory");

const EmployeeProfile = lazyRoute(() => import("../components/hrm/EmployeeProfile"), "EmployeeProfile");

const AttendanceManagement = lazyRoute(() => import("../components/hrm/AttendanceManagement"), "AttendanceManagement");

const LeaveManagement = lazyRoute(() => import("../components/hrm/LeaveManagement"), "LeaveManagement");

const ShiftManagement = lazyRoute(() => import("../components/hrm/ShiftManagement"), "ShiftManagement");

const HrmSettings = lazyRoute(() => import("../components/hrm/HrmSettings"), "HrmSettings");

const OrgHierarchy = lazyRoute(() => import("../components/hrm/OrgHierarchy"), "OrgHierarchy");

const RecruitmentBoard = lazyRoute(() => import("../components/hrm/RecruitmentBoard"), "RecruitmentBoard");

const PerformanceManagement = lazyRoute(() => import("../components/hrm/PerformanceManagement"), "PerformanceManagement");

const LearningDevelopment = lazyRoute(() => import("../components/hrm/LearningDevelopment"), "LearningDevelopment");

const PayrollManagement = lazyRoute(() => import("../components/hrm/PayrollManagement"));

const ExpenseManagement = lazyRoute(() => import("../components/hrm/ExpenseManagement"));

const AssetManagement = lazyRoute(() => import("../components/hrm/AssetManagement"));

const TasksBoard = lazyRoute(() => import("../components/hrm/TasksBoard"));

const HelpDesk = lazyRoute(() => import("../components/hrm/HelpDesk"));

const HrAnalyticsDashboard = lazyRoute(() => import("../components/hrm/HrAnalyticsDashboard"));

const ComplianceAlerts = lazyRoute(() => import("../components/hrm/ComplianceAlerts"));

const AuditTrailViewer = lazyRoute(() => import("../components/hrm/AuditTrailViewer"));

const RoleManagement = lazyRoute(() => import("../components/hrm/RoleManagement"));

const CustomReportBuilder = lazyRoute(() => import("../components/hrm/CustomReportBuilder"));

const SkillPassport = lazyRoute(() => import("../components/hrm/SkillPassport"));

const WorkforcePool = lazyRoute(() => import("../components/hrm/WorkforcePool"));

const JobBoard = lazyRoute(() => import("../components/hrm/JobBoard"));

const DutyHandover = lazyRoute(() => import("../components/hrm/DutyHandover"));

const IntegrationSettings = lazyRoute(() => import("../components/hrm/IntegrationSettings"));

const ForecastDashboard = lazyRoute(() => import("../components/hrm/ForecastDashboard"));

const ContractorWorkforceManagement = lazyRoute(() => import("../components/hrm/ContractorWorkforceManagement"), "ContractorWorkforceManagement");

const AiTimeGuardDashboard = lazyRoute(() => import("../components/hrm/AiTimeGuardDashboard"), "AiTimeGuardDashboard");

/** The signed-in person's employee record here, or why it could not be loaded (they may not work for this organisation). */
function useMyEmployeeId(orgId: number | null) {
  const [mine, setMine] = useState<{ orgId: number; employeeId?: number; problem?: unknown } | null>(null);
  useEffect(() => {
    if (!orgId) return;
    let current = true;
    import("../../services/hrm/hrmService")
      .then(({ hrmService }) => hrmService.getMyProfile(orgId))
      .then((me) => { if (current) setMine({ orgId, employeeId: me.id }); })
      .catch((problem: unknown) => { if (current) setMine({ orgId, problem }); });
    return () => { current = false; };
  }, [orgId]);
  return mine?.orgId === orgId ? { employeeId: mine?.employeeId, problem: mine?.problem } : { employeeId: undefined, problem: undefined };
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
  const { employeeId, problem } = useMyEmployeeId(activeOrgId);
  if (problem) return <HrLoadProblem error={problem} allowed="employees" />;
  if (!activeOrgId || !employeeId) return null;
  return <PerformanceManagement orgId={activeOrgId} employeeId={employeeId} />;
}

function HrmLearningPage() {
  const { activeOrgId } = useHrmOrg();
  const { employeeId, problem } = useMyEmployeeId(activeOrgId);
  if (problem) return <HrLoadProblem error={problem} allowed="employees" />;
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

// ── Mana HRM (Human Resource Management) ────────
export const hrmRoutes: RouteObject = {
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
      };
