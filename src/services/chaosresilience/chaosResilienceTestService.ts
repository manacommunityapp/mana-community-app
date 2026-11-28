import axios from 'axios';

const API_BASE = '/api/chaos-resilience-test';

export interface ThirdPartyOutageTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; serviceName: string;
  injectedHttpStatus: number; injectedDelayMs: number; injectedErrorType: string;
  fallbackChannel: string; fallbackTriggered: boolean; fallbackLatencyMs: number;
  userErrorMessageGraceful: boolean; userErrorMessage: string;
  dataLossPrevented: boolean; retryAttempted: boolean; retryCount: number;
  testResult: string; failureReason: string;
}

export interface BackwardCompatibilityTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; oldAppVersion: string; currentApiVersion: string; monthsOld: number;
  jsonParsingSuccessful: boolean; unknownFieldsIgnored: number; missingFieldsHandled: number;
  parsingError: string;
  forceUpdatePromptShown: boolean; forceUpdateBlocking: boolean; appFunctionalAfterDismiss: boolean;
  testResult: string; failureReason: string;
}

export interface SoakStabilityTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; deviceModel: string; testDurationHours: number;
  simulatedVisitorEntries: number; qrScansProcessed: number;
  memoryStartMb: number; memoryEndMb: number; memoryPeakMb: number;
  memoryLeakDetected: boolean; memoryGrowthRatePerHour: number;
  batteryTempStartCelsius: number; batteryTempPeakCelsius: number; batteryOverheatDetected: boolean;
  sqliteCorrupted: boolean; sqliteIntegrityErrors: number; appCrashes: number; anrEvents: number;
  testResult: string; failureReason: string;
}

export interface ChaosDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  outageTests: ThirdPartyOutageTest[];
  compatTests: BackwardCompatibilityTest[];
  soakTests: SoakStabilityTest[];
}

export const chaosResilienceTestService = {
  getDashboard: () => axios.get<ChaosDashboard>(`${API_BASE}/dashboard`).then(r => r.data),
  seedDemo: () => axios.post(`${API_BASE}/seed-demo`).then(r => r.data),
};
