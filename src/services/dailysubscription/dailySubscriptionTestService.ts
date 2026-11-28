import axios from 'axios';

const API_BASE = '/api/daily-subscription-test';

export interface CutoffVacationTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; subscriptionType: string; vendorName: string;
  cutoffTime: string; orderModificationTime: string; beforeCutoff: boolean; modificationAccepted: boolean;
  vacationModeEnabled: boolean; vacationStartDate: string; vacationEndDate: string;
  skippedDays: number; skippedDaysBilled: boolean;
  billingCorrect: boolean; expectedAmount: number; actualAmount: number; varianceAmount: number;
  testResult: string; failureReason: string;
}

export interface WalletRefundTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; walletBalanceBefore: number; walletBalanceAfter: number;
  orderAmount: number; refundAmount: number; batchRunTime: string;
  lowBalanceAlertSent: boolean; subscriptionPaused: boolean;
  autoRefundTriggered: boolean; refundDelayMs: number;
  vendorAction: string; refundReason: string;
  testResult: string; failureReason: string;
}

export interface RiderBatchingTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; riderName: string; totalPackages: number; flatsToDeliver: number;
  batchCheckInCompleted: boolean; individualNotificationsSent: number;
  notificationsDelivered: number; notificationsFailed: number;
  partialExitAllowed: boolean; packagesDelivered: number; packagesReturned: number;
  reconciliationCorrect: boolean; reconciliationMismatch: string;
  testResult: string; failureReason: string;
}

export interface SubscriptionDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  cutoffTests: CutoffVacationTest[];
  walletTests: WalletRefundTest[];
  riderTests: RiderBatchingTest[];
}

export const dailySubscriptionTestService = {
  getDashboard: () => axios.get<SubscriptionDashboard>(`${API_BASE}/dashboard`).then(r => r.data),
  seedDemo: () => axios.post(`${API_BASE}/seed-demo`).then(r => r.data),
};
