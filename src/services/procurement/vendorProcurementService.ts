import { apiClient } from "../common/apiClient";

const API_BASE = '/api/vendor-procurement';

export interface MatchResult {
  matched: boolean;
  resultType: string;
  details: string;
  workflowId: number | null;
}

export interface ApprovalStepResult {
  success: boolean;
  message: string;
  newStatus: string;
  nextLevel: string | null;
}

export interface PurchaseOrder {
  id: number;
  communityId: number;
  poNumber: string;
  vendorName: string;
  vendorGstin: string;
  category: string;
  totalAmount: number;
  gstAmount: number;
  netPayable: number;
  status: string;
  description: string;
  expectedDeliveryDate: string;
  raisedBy: string;
}

export interface VendorInvoice {
  id: number;
  invoiceNumber: string;
  communityId: number;
  invoiceAmount: number;
  gstAmount: number;
  tdsDeducted: number;
  netPayable: number;
  invoiceDate: string;
  dueDate: string;
  status: string;
  matchResult: string;
  matchDiscrepancy: string;
}

export interface ApprovalWorkflow {
  id: number;
  communityId: number;
  invoiceId: number;
  poNumber: string;
  invoiceNumber: string;
  amount: number;
  currentLevel: string;
  status: string;
  estateManagerId: string;
  estateManagerApprovedAt: string;
  treasurerId: string;
  treasurerApprovedAt: string;
  secretaryId: string;
  secretaryApprovedAt: string;
  rejectedBy: string;
  rejectionReason: string;
}

export interface AmcContract {
  id: number;
  communityId: number;
  contractNumber: string;
  vendorName: string;
  assetCategory: string;
  assetIdentifier: string;
  annualValue: number;
  startDate: string;
  endDate: string;
  warrantyExpiry: string;
  serviceIntervalDays: number;
  sparePartThreshold: number;
  status: string;
  renewalAlertDays: number;
  contactPerson: string;
  contactPhone: string;
  slaResponseHours: string;
}

export interface ExpiryAlert {
  contractNumber: string;
  assetIdentifier: string;
  vendorName: string;
  category: string;
  alertType: string;
  expiryDate: string;
  daysLeft: number;
  annualValue: number;
}

export interface MaintenanceSchedule {
  id: number;
  communityId: number;
  assetIdentifier: string;
  scheduledDate: string;
  status: string;
  technicianName: string;
  technicianPhone: string;
  completedAt: string;
  completionNotes: string;
  sparePartsUsed: number;
  sparePartDetails: string;
  checklistJson: string;
}

export interface MatchSummary {
  totalInvoices: number;
  matched: number;
  failed: number;
  pendingMatch: number;
  approved: number;
  pendingApproval: number;
}

export interface AmcDashboard {
  totalContracts: number;
  active: number;
  expiringSoon: number;
  expired: number;
  overdueSchedules: number;
  upcomingThisWeek: number;
  byCategory: Record<string, number>;
}

// Three-Way Matching
export const performMatch = (invoiceId: number) =>
  apiClient.post<MatchResult>(`${API_BASE}/match/${invoiceId}`);

export const getMatchSummary = (communityId: number) =>
  apiClient.get<MatchSummary>(`${API_BASE}/match/summary/${communityId}`);

export const getInvoices = (communityId: number) =>
  apiClient.get<VendorInvoice[]>(`${API_BASE}/invoices/${communityId}`);

export const getPurchaseOrders = (communityId: number) =>
  apiClient.get<PurchaseOrder[]>(`${API_BASE}/purchase-orders/${communityId}`);

// Approvals
export const processApproval = (workflowId: number, approved: boolean, remarks: string) =>
  apiClient.post<ApprovalStepResult>(`${API_BASE}/approval/${workflowId}`, { approved, remarks });

export const getPendingApprovals = (communityId: number, level: string) =>
  apiClient.get<ApprovalWorkflow[]>(`${API_BASE}/approvals/pending/${communityId}`, { params: { level } });

export const getAllApprovals = (communityId: number) =>
  apiClient.get<ApprovalWorkflow[]>(`${API_BASE}/approvals/${communityId}`);

// AMC Contracts
export const getContracts = (communityId: number) =>
  apiClient.get<AmcContract[]>(`${API_BASE}/amc/contracts/${communityId}`);

export const getExpiryAlerts = (communityId: number) =>
  apiClient.get<ExpiryAlert[]>(`${API_BASE}/amc/expiry-alerts/${communityId}`);

export const getAmcDashboard = (communityId: number) =>
  apiClient.get<AmcDashboard>(`${API_BASE}/amc/dashboard/${communityId}`);

// Maintenance
export const generateSchedules = (communityId: number, monthsAhead: number) =>
  apiClient.post<{ schedulesCreated: number; contractsProcessed: number }>(`${API_BASE}/maintenance/generate/${communityId}`, undefined, { params: { monthsAhead } });

export const getUpcomingMaintenance = (communityId: number, days: number) =>
  apiClient.get<MaintenanceSchedule[]>(`${API_BASE}/maintenance/upcoming/${communityId}`, { params: { days } });

export const getOverdueMaintenance = (communityId: number) =>
  apiClient.get<MaintenanceSchedule[]>(`${API_BASE}/maintenance/overdue/${communityId}`);

export const completeSchedule = (scheduleId: number, technicianName: string, notes: string, sparePartsUsed: number, sparePartDetails: string) =>
  apiClient.post<MaintenanceSchedule>(`${API_BASE}/maintenance/complete/${scheduleId}`, { technicianName, notes, sparePartsUsed, sparePartDetails });

// Demo
export const seedDemoData = (communityId: number) =>
  apiClient.post<{ poId: number; grnId: number; invoiceId: number; message: string }>(`${API_BASE}/demo/seed/${communityId}`);
