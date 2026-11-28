import axios from 'axios';

export interface LoadTestResult {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  endpointPath: string;
  concurrentUsers: number;
  requestsPerSecond: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  targetP95Ms: number;
  errorRate: number;
  throughputRps: number;
  toolUsed: string;
  durationMinutes: number;
  slaBreached: boolean;
  testResult: 'PASS' | 'FAIL' | 'SKIPPED' | 'PENDING';
  failureReason: string;
}

export interface SyntheticMonitorTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  monitorName: string;
  monitorType: string;
  targetUrl: string;
  checkIntervalMin: number;
  uptimePercent: number;
  targetUptimePercent: number;
  incidentCount: number;
  avgResponseMs: number;
  sslCertValid: boolean;
  sslExpiryDays: number;
  alertConfigured: boolean;
  alertChannel: string;
  testResult: 'PASS' | 'FAIL' | 'SKIPPED' | 'PENDING';
  failureReason: string;
}

export interface FrontendPerfTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  pageName: string;
  lcpMs: number;
  targetLcpMs: number;
  fidMs: number;
  targetFidMs: number;
  clsScore: number;
  targetCls: number;
  ttfbMs: number;
  bundleSizeKb: number;
  targetBundleSizeKb: number;
  lighthouseScore: number;
  lazyLoadEnabled: boolean;
  imageSrcsetUsed: boolean;
  testResult: 'PASS' | 'FAIL' | 'SKIPPED' | 'PENDING';
  failureReason: string;
}

export interface PerfBenchmarkDashboard {
  totalTests: number;
  passed: number;
  failed: number;
  pending: number;
  passRate: number;
  loadTests: LoadTestResult[];
  monitorTests: SyntheticMonitorTest[];
  frontendTests: FrontendPerfTest[];
}

const API_BASE = '/api/perf-benchmark-test';

export const perfBenchmarkTestService = {
  getDashboard: () => axios.get<PerfBenchmarkDashboard>(`${API_BASE}/dashboard`),
  seedDemo: () => axios.post<PerfBenchmarkDashboard>(`${API_BASE}/seed-demo`),
};
