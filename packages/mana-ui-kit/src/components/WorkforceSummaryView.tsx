import type { ReactNode } from "react";
import { Badge } from "./Badge";
import { Card, CardContent } from "./Card";
import { DataTable } from "./DataTable";
import { EmptyState } from "./EmptyState";
import { PageHeader } from "./PageHeader";
import { Spinner } from "./Spinner";
import { StatCard } from "./StatCard";

export interface WorkforceSummaryEmployee {
  id: number;
  employeeCode: string;
  firstName: string;
  lastName?: string;
  departmentName?: string;
  designationName?: string;
  employmentStatus: string;
}

export interface WorkforceSummaryAssignment {
  id: number;
  sourceModule: string;
  sourceRefId: number;
  employeeId: number;
  assignmentType?: string;
  status: string;
}

export interface WorkforceSummaryViewProps {
  title: string;
  description: string;
  organizationName?: string | null;
  totalEmployees?: number;
  activeEmployees?: number;
  presentToday?: number;
  pendingLeaves?: number;
  employees: readonly WorkforceSummaryEmployee[];
  assignments: readonly WorkforceSummaryAssignment[];
  loading?: boolean;
  error?: string;
  actions?: ReactNode;
}

export function WorkforceSummaryView({
  title,
  description,
  organizationName,
  totalEmployees,
  activeEmployees,
  presentToday,
  pendingLeaves,
  employees,
  assignments,
  loading = false,
  error,
  actions,
}: WorkforceSummaryViewProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} actions={actions} />

      {error ? (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? <Spinner label="Loading workforce records" /> : null}

      {!loading && !organizationName ? (
        <EmptyState
          title="No HRM organisation linked"
          description="Ask an HR administrator to link your account to an HRM organisation to manage staff, shifts, and assignments."
        />
      ) : null}

      {organizationName ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Organisation" value={organizationName} />
            <StatCard label="Active Staff" value={activeEmployees ?? employees.length} />
            <StatCard label="Present Today" value={presentToday ?? 0} />
            <StatCard label="Pending Leaves" value={pendingLeaves ?? 0} />
          </div>

          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Team Directory</h2>
                {totalEmployees != null ? <span className="text-xs text-[var(--muted-foreground)]">{totalEmployees} total</span> : null}
              </div>
              <DataTable
                rows={employees}
                getRowId={(r) => r.id}
                emptyState="No employees found in this organisation."
                columns={[
                  { key: "employeeCode", header: "Code" },
                  { key: "name", header: "Name", cell: (r) => `${r.firstName} ${r.lastName ?? ""}`.trim() },
                  { key: "departmentName", header: "Department", cell: (r) => r.departmentName ?? "—" },
                  { key: "designationName", header: "Role", cell: (r) => r.designationName ?? "—" },
                  {
                    key: "employmentStatus",
                    header: "Status",
                    cell: (r) => <Badge variant={r.employmentStatus === "ACTIVE" ? "success" : "default"}>{r.employmentStatus}</Badge>,
                  },
                ]}
              />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="text-base font-semibold">Operational Assignments</h2>
              <DataTable
                rows={assignments}
                getRowId={(r) => r.id}
                emptyState="No operational assignments recorded."
                columns={[
                  { key: "sourceModule", header: "Module", cell: (r) => <Badge variant="default">{r.sourceModule}</Badge> },
                  { key: "assignmentType", header: "Task", cell: (r) => r.assignmentType ?? "TASK" },
                  { key: "sourceRefId", header: "Reference", cell: (r) => `#${r.sourceRefId}` },
                  { key: "employeeId", header: "Employee", cell: (r) => `Emp #${r.employeeId}` },
                  {
                    key: "status",
                    header: "Status",
                    cell: (r) => <Badge variant={r.status === "COMPLETED" ? "success" : "warning"}>{r.status}</Badge>,
                  },
                ]}
              />
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
