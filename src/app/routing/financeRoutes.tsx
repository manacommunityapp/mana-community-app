import type { RouteObject } from "react-router";
import { lazyRoute } from "../lazyRoute";
import { PermissionGuard } from "../components/commons/guards/PermissionGuard";
import { VIEW_ADMIN } from "../../constants/permissions";

const BudgetDashboard = lazyRoute(() => import("../components/finance/BudgetDashboard"), "BudgetDashboard");

const FinancialReports = lazyRoute(() => import("../components/finance/FinancialReports"), "FinancialReports");

const LedgerFinance = lazyRoute(() => import("../components/finance/LedgerFinance"), "LedgerFinance");

const EventBudgetsView = lazyRoute(() => import("../components/finance/budget/EventBudgetsView"), "EventBudgetsView");

const TournamentBudgetsView = lazyRoute(() => import("../components/finance/budget/TournamentBudgetsView"), "TournamentBudgetsView");

export const financeRoutes: RouteObject = {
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
      };
