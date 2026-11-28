import axios from 'axios';

export interface PosTabAuthTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  flatNumber: string; orderDescription: string; orderAmount: number; flatCreditLimit: number;
  currentTabBalance: number; creditLimitExceeded: boolean; authMethod: string; pinVerified: boolean;
  pushApprovalSent: boolean; pushApprovalReceived: boolean; batchReconciled: boolean;
  batchTotal: number; ledgerTotal: number; ledgerMatchesBatch: boolean;
  testResult: string; failureReason: string;
}

export interface GuestPassQuotaTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  amenityName: string; flatNumber: string; freeQuota: number; usedQuota: number; quotaExceeded: boolean;
  weekdayPrice: number; weekendPrice: number; chargedAmount: number; isWeekend: boolean;
  turnstileQrGenerated: boolean; qrSingleUseEnforced: boolean; qrExpired: boolean; qrExpiryMinutes: number;
  testResult: string; failureReason: string;
}

export interface EvChargerOcppTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  chargerId: string; flatNumber: string; vehicleNumber: string; kwhConsumed: number; ratePerKwh: number;
  totalCharge: number; walletBalance: number; walletDeducted: boolean; sessionStarted: boolean;
  sessionStopped: boolean; powerCutDuringCharge: boolean; sessionResumedAfterPowerCut: boolean;
  socPercent: number; overstayDetected: boolean; overstayMinutes: number; overstayPenalty: number;
  testResult: string; failureReason: string;
}

export interface ClubhousePosDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  posTests: PosTabAuthTest[]; guestTests: GuestPassQuotaTest[]; evTests: EvChargerOcppTest[];
}

const API_BASE = '/api/clubhouse-pos-test';

export const clubhousePosTestService = {
  getDashboard: () => axios.get<ClubhousePosDashboard>(`${API_BASE}/dashboard`),
  seedDemo: () => axios.post<ClubhousePosDashboard>(`${API_BASE}/seed-demo`),
};
