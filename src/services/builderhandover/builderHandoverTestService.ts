import axios from 'axios';

export interface SnagListTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  flatNumber: string;
  roomName: string;
  defectType: string;
  severity: string;
  photoAnnotated: boolean;
  assignedContractor: string;
  contractorTrade: string;
  slaDays: number;
  actualDays: number;
  slaBreached: boolean;
  reinspectionDone: boolean;
  signedOff: boolean;
  possessionBlocked: boolean;
  testResult: 'PASS' | 'FAIL' | 'SKIPPED' | 'PENDING';
  failureReason: string;
}

export interface CorpusFundTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  openingBalance: number;
  corpusFundAmount: number;
  gstInputCredit: number;
  escrowDisputedAmount: number;
  balanceLocked: boolean;
  gstCarryoverCorrect: boolean;
  escrowTracked: boolean;
  pendingVendorBills: number;
  pendingBillAmount: number;
  handoverSnapshotGenerated: boolean;
  handoverDate: string;
  rwaAccepted: boolean;
  testResult: 'PASS' | 'FAIL' | 'SKIPPED' | 'PENDING';
  failureReason: string;
}

export interface BuilderHandoverDashboard {
  totalTests: number;
  passed: number;
  failed: number;
  pending: number;
  passRate: number;
  snagTests: SnagListTest[];
  corpusTests: CorpusFundTest[];
}

const API_BASE = '/api/builder-handover-test';

export const builderHandoverTestService = {
  getDashboard: () => axios.get<BuilderHandoverDashboard>(`${API_BASE}/dashboard`),
  seedDemo: () => axios.post<BuilderHandoverDashboard>(`${API_BASE}/seed-demo`),
};
