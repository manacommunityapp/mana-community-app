import axios from 'axios';

export interface ShiftHandoverTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  outgoingGuard: string; incomingGuard: string; shiftType: string;
  scheduledHandoverTime: string; actualHandoverTime: string; delayMinutes: number;
  checklistCompleted: boolean; checklistItems: number; itemsVerified: number;
  keyHandoverLogged: boolean; patrolRouteTransferred: boolean; incidentLogReviewed: boolean; gpsLocationVerified: boolean;
  testResult: string; failureReason: string;
}

export interface AttendancePayrollTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  guardName: string; agencyName: string; totalShifts: number; presentDays: number; absentDays: number;
  overtimeHours: number; basicSalary: number; overtimePay: number; deductions: number; netPay: number;
  esicApplied: boolean; pfDeducted: boolean; esicAmount: number; pfAmount: number;
  payslipGenerated: boolean; paymentMode: string;
  testResult: string; failureReason: string;
}

export interface PatrolComplianceTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  guardName: string; routeName: string; totalCheckpoints: number; scannedCheckpoints: number; missedCheckpoints: number;
  gpsTrackingEnabled: boolean; routeDeviationDetected: boolean; deviationMeters: number;
  scanMethod: string; nightVisionPhotoTaken: boolean; panicButtonTested: boolean;
  patrolDurationMinutes: number; expectedDurationMinutes: number;
  testResult: string; failureReason: string;
}

export interface GuardPayrollDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  shiftTests: ShiftHandoverTest[]; payrollTests: AttendancePayrollTest[]; patrolTests: PatrolComplianceTest[];
}

const API_BASE = '/api/guard-payroll-test';

export const guardPayrollTestService = {
  getDashboard: () => axios.get<GuardPayrollDashboard>(`${API_BASE}/dashboard`),
  seedDemo: () => axios.post<GuardPayrollDashboard>(`${API_BASE}/seed-demo`),
};
