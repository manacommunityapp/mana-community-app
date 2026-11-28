import axios from 'axios';

export interface ApiLatencyTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  endpoint: string; httpMethod: string; p50Ms: number; p95Ms: number; p99Ms: number; slaMs: number; slaMet: boolean;
  requestCount: number; errorCount: number; errorRate: number; tracingEnabled: boolean; traceId: string;
  slowQueryDetected: boolean; slowQueryMs: number;
  testResult: string; failureReason: string;
}

export interface ReleaseTelemetryTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  releaseVersion: string; previousVersion: string; rolloutPercent: number;
  crashCount: number; crashRate: number; previousCrashRate: number; crashRateRegression: boolean;
  anrCount: number; anrRate: number; featureFlagEnabled: boolean; featureFlagName: string;
  adoptionPercent: number; autoRollbackTriggered: boolean;
  testResult: string; failureReason: string;
}

export interface AlertEscalationTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  alertName: string; severity: string; channel: string;
  triggerThreshold: number; actualValue: number; alertFired: boolean; alertDelaySeconds: number;
  escalated: boolean; escalatedTo: string; escalationDelayMinutes: number;
  acknowledged: boolean; resolved: boolean; mttrMinutes: number;
  testResult: string; failureReason: string;
}

export interface ObservabilityDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  latencyTests: ApiLatencyTest[]; releaseTests: ReleaseTelemetryTest[]; alertTests: AlertEscalationTest[];
}

const API_BASE = '/api/observability-test';

export const observabilityTestService = {
  getDashboard: () => axios.get<ObservabilityDashboard>(`${API_BASE}/dashboard`),
  seedDemo: () => axios.post<ObservabilityDashboard>(`${API_BASE}/seed-demo`),
};
