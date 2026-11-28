import axios from 'axios';

export interface FederatedGateTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  sourceTower: string; destinationTower: string; visitorType: string; crossTowerPassValid: boolean;
  centralGateSync: boolean; syncDelayMs: number; rfidRecognizedAcrossTowers: boolean;
  anprCameraMatched: boolean; vehicleNumber: string; boomBarrierOpened: boolean;
  testResult: string; failureReason: string;
}

export interface SharedAmenityTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  amenityName: string; bookingTower: string; amenityTower: string; crossTowerBookingAllowed: boolean;
  quotaEnforced: boolean; towerQuota: number; currentBookings: number; doubleBookingBlocked: boolean;
  billingToCorrectTower: boolean; amountCharged: number; billingPeriod: string;
  testResult: string; failureReason: string;
}

export interface ConsolidatedBillingTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  towerName: string; invoiceType: string; towerAmount: number; federationLevy: number;
  totalAmount: number; gstApplied: boolean; gstAmount: number; invoiceMerged: boolean;
  paymentSplitCorrect: boolean; paymentGateway: string; receiptGenerated: boolean;
  testResult: string; failureReason: string;
}

export interface MegaTownshipDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  gateTests: FederatedGateTest[]; amenityTests: SharedAmenityTest[]; billingTests: ConsolidatedBillingTest[];
}

const API_BASE = '/api/mega-township-test';

export const megaTownshipTestService = {
  getDashboard: () => axios.get<MegaTownshipDashboard>(`${API_BASE}/dashboard`),
  seedDemo: () => axios.post<MegaTownshipDashboard>(`${API_BASE}/seed-demo`),
};
