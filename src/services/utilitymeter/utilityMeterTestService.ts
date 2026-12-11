import axios from 'axios';

const API_BASE = '/api/utility-meter-test';

export interface SmartMeterTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; meterType: string; flatNumber: string;
  currentBalance: number; autoCutoffThreshold: number; autoCutoffTriggered: boolean;
  readingIntervalMinutes: number; outOfOrderReadings: number; readingsReordered: boolean;
  tariffSource: string; tariffRatePerUnit: number; dgTariffRatePerUnit: number; tariffSwitchCorrect: boolean;
  testResult: string; failureReason: string;
}

export interface TankerPatrolTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; verificationType: string; guardName: string; checkpointName: string;
  scannedLatitude: number; scannedLongitude: number;
  expectedLatitude: number; expectedLongitude: number;
  gpsDeviationMeters: number; gpsSpoofDetected: boolean;
  tankerVendor: string; entryWeightKg: number; exitWeightKg: number;
  deliveredLiters: number; invoicedLiters: number; volumeVariancePercent: number;
  testResult: string; failureReason: string;
}

export interface UtilityDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  meterTests: SmartMeterTest[];
  patrolTests: TankerPatrolTest[];
}

export const utilityMeterTestService = {
  getDashboard: () => axios.get<UtilityDashboard>(`${API_BASE}/dashboard`).then(r => r.data),
  seedDemo: () => axios.post(`${API_BASE}/seed-demo`).then(r => r.data),
};
