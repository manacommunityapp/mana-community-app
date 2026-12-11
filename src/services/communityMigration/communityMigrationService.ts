import { apiClient } from "../common/apiClient";

export type MigrationModule =
  | "RESIDENTS" | "FINANCE" | "VISITORS" | "HELPDESK" | "AMENITIES" | "MOVE_IN_OUT"
  | "STAFF" | "VENDORS" | "ASSETS_INVENTORY" | "NOTICES_COMMUNICATIONS" | "DOCUMENTS"
  | "PARKING" | "TRANSPORT" | "PROCUREMENT" | "REPORTING";

export const MIGRATION_MODULES: { key: MigrationModule; label: string }[] = [
  { key: "RESIDENTS", label: "Residents & units" },
  { key: "FINANCE", label: "Finance & billing" },
  { key: "VISITORS", label: "Visitors & gate" },
  { key: "HELPDESK", label: "Helpdesk" },
  { key: "AMENITIES", label: "Amenities" },
  { key: "MOVE_IN_OUT", label: "Move-in/out" },
  { key: "STAFF", label: "Staff" },
  { key: "VENDORS", label: "Vendors" },
  { key: "ASSETS_INVENTORY", label: "Assets & inventory" },
  { key: "NOTICES_COMMUNICATIONS", label: "Notices & communications" },
  { key: "DOCUMENTS", label: "Documents" },
  { key: "PARKING", label: "Parking" },
  { key: "TRANSPORT", label: "Transport" },
  { key: "PROCUREMENT", label: "Procurement" },
  { key: "REPORTING", label: "Reports" },
];

export interface MigrationMilestone {
  code: string;
  title: string;
  sequenceNo: number;
  status: "PLANNED" | "IN_PROGRESS" | "BLOCKED" | "COMPLETED";
  ownerName?: string | null;
  dueAt?: string | null;
  completedAt?: string | null;
  notes?: string | null;
}

export interface MigrationReconciliation {
  id: number;
  moduleKey: MigrationModule;
  sourceRows: number;
  targetRows: number;
  errorRows: number;
  duplicateRows: number;
  sourceControlTotal?: number | null;
  targetControlTotal?: number | null;
  evidenceReference: string;
  status: "MATCHED_PENDING_APPROVAL" | "RECONCILED" | "EXCEPTION";
  createdBy: number;
  approvedBy?: number | null;
  approvedAt?: string | null;
  createdAt: string;
}

export interface MigrationProject {
  id: number;
  communityId: number;
  communityName: string;
  sourceSystem: string;
  targetUnitCount: number;
  targetCutoverAt?: string | null;
  status: string;
  modules: MigrationModule[];
  notes?: string | null;
  createdAt: string;
  milestones: MigrationMilestone[];
  reconciliations: MigrationReconciliation[];
  cutoverReadiness: { ready: boolean; blockers: string[] };
  engagements: MigrationEngagement[];
  handoverIssues: MigrationHandoverIssue[];
}

export interface MigrationEngagement {
  id: number;
  engagementType: "WEEKLY_REVIEW" | "TRAINING";
  title: string;
  sessionAt: string;
  audience: string;
  invitedCount: number;
  attendedCount: number;
  status: "PLANNED" | "COMPLETED" | "CANCELLED";
  notes?: string | null;
  evidenceReference: string;
  createdBy: number;
  createdAt: string;
}

export type MigrationHandoverStatus = "REPORTED" | "SUBMITTED_TO_BUILDER" | "ACKNOWLEDGED" | "IN_PROGRESS" | "RESOLVED" | "REJECTED" | "CLOSED";

export interface MigrationHandoverIssue {
  id: number;
  flatId?: number | null;
  flatLabel?: string | null;
  builderName: string;
  issueCategory: string;
  title: string;
  description?: string | null;
  reportedAt: string;
  warrantyExpiresAt?: string | null;
  builderReference?: string | null;
  status: MigrationHandoverStatus;
  ownerName?: string | null;
  dueAt?: string | null;
  resolutionNotes?: string | null;
  evidenceReference: string;
  createdBy: number;
  updatedBy: number;
  updatedAt: string;
}

export interface MigrationImportBatch {
  id: number;
  moduleKey: MigrationModule;
  fileName: string;
  sha256: string;
  rowCount: number;
  validRows: number;
  errorRows: number;
  duplicateRows: number;
  debitTotal?: number | null;
  creditTotal?: number | null;
  validationErrors: string[];
  status: "VALIDATED" | "EXCEPTION" | "APPLIED";
  createdBy: number;
  createdAt: string;
  appliedRows: number;
  appliedBy?: number | null;
  appliedAt?: string | null;
}

export interface CreateMigrationProject {
  sourceSystem: string;
  targetUnitCount: number;
  targetCutoverAt?: string | null;
  modules: MigrationModule[];
  notes?: string;
}

export const communityMigrationService = {
  async list(communityId: number): Promise<MigrationProject[]> {
    return apiClient.get<MigrationProject[]>(`/admin/communities/${communityId}/migration-projects`, { bypassCache: true });
  },
  async create(communityId: number, request: CreateMigrationProject): Promise<MigrationProject> {
    return apiClient.post<MigrationProject>(`/admin/communities/${communityId}/migration-projects`, request);
  },
  async get(projectId: number): Promise<MigrationProject> {
    return apiClient.get<MigrationProject>(`/admin/migration-projects/${projectId}`, { bypassCache: true });
  },
  async updateMilestone(projectId: number, code: string, request: Pick<MigrationMilestone, "status" | "ownerName" | "dueAt" | "notes">): Promise<MigrationProject> {
    return apiClient.patch<MigrationProject>(`/admin/migration-projects/${projectId}/milestones/${code}`, request);
  },
  async recordReconciliation(projectId: number, request: Omit<MigrationReconciliation, "id" | "status" | "createdBy" | "approvedBy" | "approvedAt" | "createdAt">): Promise<MigrationReconciliation> {
    return apiClient.post<MigrationReconciliation>(`/admin/migration-projects/${projectId}/reconciliations`, request);
  },
  async approveReconciliation(projectId: number, reconciliationId: number): Promise<MigrationReconciliation> {
    return apiClient.post<MigrationReconciliation>(`/admin/migration-projects/${projectId}/reconciliations/${reconciliationId}/approve`, {});
  },
  async startCutover(projectId: number): Promise<MigrationProject> {
    return apiClient.post<MigrationProject>(`/admin/migration-projects/${projectId}/cutover`, {});
  },
  async addEngagement(projectId: number, request: Omit<MigrationEngagement, "id" | "createdBy" | "createdAt">): Promise<MigrationProject> {
    return apiClient.post<MigrationProject>(`/admin/migration-projects/${projectId}/engagements`, request);
  },
  async createHandoverIssue(projectId: number, request: {
    flatId?: number | null; builderName: string; issueCategory: string; title: string; description?: string;
    reportedAt?: string; warrantyExpiresAt?: string; builderReference?: string; ownerName?: string; dueAt?: string; evidenceReference: string;
  }): Promise<MigrationProject> {
    return apiClient.post<MigrationProject>(`/admin/migration-projects/${projectId}/handover-issues`, request);
  },
  async updateHandoverIssue(projectId: number, issueId: number, request: {
    status: MigrationHandoverStatus; ownerName?: string; dueAt?: string; builderReference?: string;
    resolutionNotes?: string; evidenceReference: string;
  }): Promise<MigrationProject> {
    return apiClient.patch<MigrationProject>(`/admin/migration-projects/${projectId}/handover-issues/${issueId}`, request);
  },
  async listImports(projectId: number): Promise<MigrationImportBatch[]> {
    return apiClient.get<MigrationImportBatch[]>(`/admin/migration-projects/${projectId}/imports`, { bypassCache: true });
  },
  async stageImport(projectId: number, moduleKey: MigrationModule, file: File): Promise<MigrationImportBatch> {
    const data = new FormData();
    data.append("moduleKey", moduleKey);
    data.append("file", file);
    return apiClient.postForm<MigrationImportBatch>(`/admin/migration-projects/${projectId}/imports`, data);
  },
  async applyUnitInventory(projectId: number, batchId: number): Promise<MigrationImportBatch> {
    return apiClient.post<MigrationImportBatch>(`/admin/migration-projects/${projectId}/imports/${batchId}/apply-units`, {});
  },
  async applyFinanceDues(projectId: number, batchId: number): Promise<MigrationImportBatch> {
    return apiClient.post<MigrationImportBatch>(`/admin/migration-projects/${projectId}/imports/${batchId}/apply-dues`, {});
  },
};
