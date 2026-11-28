import axios from 'axios';

const API_BASE = '/api/test-automation';

export interface ApiContractTest {
  id: number; communityId: string; testSuiteCode: string; testSuiteName: string;
  framework: string; layer: string; serviceName: string; endpointOrTopic: string; httpMethod: string;
  totalAssertions: number; passedAssertions: number; failedAssertions: number; executionTimeMs: number;
  contractTestEnabled: boolean; consumerService: string; providerService: string;
  schemaBreakingChange: boolean; breakingChangeDescription: string;
  testResult: string; failureReason: string;
}

export interface MobileUiTest {
  id: number; communityId: string; testSuiteCode: string; testSuiteName: string;
  framework: string; platform: string; flowDescription: string;
  deviceModel: string; osVersion: string;
  mockLocationInjected: boolean; mockLocationCoordinates: string;
  mockCameraInjected: boolean; mockCameraImagePath: string;
  totalSteps: number; completedSteps: number; executionTimeMs: number;
  screenshotsCapured: number; videoRecorded: boolean;
  pushNotificationVerified: boolean; crossAppFlowTested: boolean;
  guardAppAction: string; residentAppAction: string;
  testResult: string; failureReason: string;
}

export interface HardwareSimulatorTest {
  id: number; communityId: string; testSuiteCode: string; testSuiteName: string;
  simulatorType: string; simulatorLanguage: string; concurrentDevices: number;
  payloadsPerSecond: number; testDurationSeconds: number;
  totalPayloadsSent: number; totalPayloadsProcessed: number;
  droppedPayloads: number; dropRatePercent: number;
  p50LatencyMs: number; p95LatencyMs: number; p99LatencyMs: number; maxLatencyMs: number;
  stagingEnvironment: boolean; protocolUsed: string;
  peakMemoryMb: number; peakCpuPercent: number;
  testResult: string; failureReason: string;
}

export interface AutomationDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  totalExecutionTimeMs: number; apiSuites: number; mobileSuites: number; hwSimulators: number;
  apiTests: ApiContractTest[];
  mobileTests: MobileUiTest[];
  hardwareTests: HardwareSimulatorTest[];
}

export const testAutomationService = {
  getDashboard: () => axios.get<AutomationDashboard>(`${API_BASE}/dashboard`).then(r => r.data),
  seedDemo: () => axios.post(`${API_BASE}/seed-demo`).then(r => r.data),
};
