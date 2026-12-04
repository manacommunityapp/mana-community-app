import { apiClient } from '../common/apiClient';

const API_BASE = '/staff-payroll';

export interface DomesticStaffProfile {
  id: number;
  communityId: string;
  fullName: string;
  staffCode: string;
  phoneNumber: string;
  primaryRole: string;
  gatePassNumber: string;
  preferredLanguage: string;
  aadhaarLastFour: string;
  photoUrl: string;
  isActive: boolean;
  joinedDate: string;
}

export interface EmployerContract {
  id: number;
  communityId: string;
  staffId: number;
  employerFlatNumber: string;
  employerTowerName: string;
  employerName: string;
  monthlySalary: number;
  dailyRate: number;
  salaryCycle: string;
  halfDayRule: string;
  paidLeavesPerMonth: number;
  weeklyOffSunday: boolean;
  status: string;
  startDate: string;
}

export interface AttendancePunch {
  id: number;
  staffId: number;
  contractId: number;
  employerFlatNumber: string;
  punchDate: string;
  punchTime: string;
  punchType: string;
  attendanceStatus: string;
  autoMarked: boolean;
  durationMinutes: number;
}

export interface PayrollLedger {
  id: number;
  staffId: number;
  staffName: string;
  contractId: number;
  employerFlatNumber: string;
  employerName: string;
  payrollMonth: string;
  cycleStartDate: string;
  cycleEndDate: string;
  totalDaysInCycle: number;
  daysPresent: number;
  daysAbsent: number;
  halfDays: number;
  paidLeaves: number;
  weeklyOffs: number;
  unpaidLeaves: number;
  grossSalary: number;
  attendanceDeduction: number;
  advanceDeduction: number;
  bonusAmount: number;
  netPayable: number;
  status: string;
}

export interface SalaryAdvance {
  id: number;
  staffId: number;
  staffName: string;
  contractId: number;
  employerFlatNumber: string;
  employerName: string;
  principalAmount: number;
  totalInstallments: number;
  emiAmount: number;
  installmentsPaid: number;
  amountRepaid: number;
  outstandingBalance: number;
  status: string;
  paymentMethod: string;
  upiTransactionId?: string;
  disbursedAt: string;
  firstEmiDate: string;
  lastEmiDate: string;
  terminatedEarly: boolean;
  terminationDate?: string;
  settlementAmount?: number;
  purpose?: string;
  receiptUrlEn?: string;
  receiptUrlHi?: string;
}

export interface AdvanceInstallment {
  id: number;
  advanceId: number;
  staffId: number;
  contractId: number;
  installmentNumber: number;
  amount: number;
  dueDate: string;
  payrollMonth: string;
  status: string;
  deductedAt?: string;
  balanceAfterDeduction: number;
  remarks?: string;
}

export interface StaffSummary {
  staffId: number;
  name: string;
  staffCode: string;
  role: string;
  employers: number;
  totalMonthlySalary: number;
  advanceOutstanding: number;
}

export interface StaffPayrollDashboard {
  totalStaff: number;
  activeContracts: number;
  totalMonthlyWages: number;
  totalPaid: number;
  totalPending: number;
  totalAdvancesOutstanding: number;
  staffByRole: Record<string, number>;
  contractsByCycle: Record<string, number>;
  staffSummaries: StaffSummary[];
  payrolls: PayrollLedger[];
  advances: SalaryAdvance[];
  contracts: EmployerContract[];
}

export interface AdvanceDashboard {
  totalAdvances: number;
  activeAdvances: number;
  terminatedPending: number;
  totalDisbursed: number;
  totalRepaid: number;
  totalOutstanding: number;
  advances: SalaryAdvance[];
  installments: AdvanceInstallment[];
}

export const staffPayrollService = {
  getDashboard: () => apiClient.get<StaffPayrollDashboard>(`${API_BASE}/dashboard`),
  getAdvanceDashboard: () => apiClient.get<AdvanceDashboard>(`${API_BASE}/advances/dashboard`),
  calculatePayroll: (staffId: number, month: string) =>
    apiClient.post<PayrollLedger[]>(`${API_BASE}/payroll/calculate?staffId=${staffId}&month=${encodeURIComponent(month)}`),
  disburseAdvance: (params: { staffId: number; staffName: string; contractId: number; amount: number; installments: number; method: string; upiTxnId?: string; purpose?: string }) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined) q.set(k, String(v)); });
    return apiClient.post<SalaryAdvance>(`${API_BASE}/advances/disburse?${q.toString()}`);
  },
  deductInstallment: (advanceId: number, installmentNumber: number) =>
    apiClient.post<AdvanceInstallment>(`${API_BASE}/advances/${advanceId}/deduct/${installmentNumber}`),
  terminateAdvance: (advanceId: number) =>
    apiClient.post<SalaryAdvance>(`${API_BASE}/advances/${advanceId}/terminate`),
  getAmortizationSchedule: (advanceId: number) =>
    apiClient.get<AdvanceInstallment[]>(`${API_BASE}/advances/${advanceId}/schedule`),
  getAllStaff: () => apiClient.get<DomesticStaffProfile[]>(`${API_BASE}/staff`),
  getAttendance: (staffId: number, from: string, to: string) =>
    apiClient.get<AttendancePunch[]>(`${API_BASE}/attendance/${staffId}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
  getPayroll: (staffId: number, month: string) =>
    apiClient.get<PayrollLedger[]>(`${API_BASE}/payroll/${staffId}?month=${encodeURIComponent(month)}`),
  seedDemo: () => apiClient.post(`${API_BASE}/seed-demo`),
};
