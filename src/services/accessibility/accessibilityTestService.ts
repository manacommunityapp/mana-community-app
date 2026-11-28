import axios from 'axios';

export interface WcagComplianceTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  pageName: string;
  wcagLevel: string;
  criterionId: string;
  criterionName: string;
  screenReaderCompatible: boolean;
  keyboardNavigable: boolean;
  contrastRatio: number;
  requiredContrast: number;
  altTextPresent: boolean;
  ariaLabelsCorrect: boolean;
  focusIndicatorVisible: boolean;
  toolUsed: string;
  testResult: 'PASS' | 'FAIL' | 'SKIPPED' | 'PENDING';
  failureReason: string;
}

export interface DeviceFragmentationTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  deviceModel: string;
  osName: string;
  osVersion: string;
  screenSize: string;
  ramMb: number;
  browserEngine: string;
  responsiveLayout: boolean;
  touchTargetSize: boolean;
  notchSafeArea: boolean;
  lowEndPerformance: boolean;
  loadTimeSec: number;
  targetLoadTimeSec: number;
  crashFree: boolean;
  testResult: 'PASS' | 'FAIL' | 'SKIPPED' | 'PENDING';
  failureReason: string;
}

export interface OsUpgradeTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  platform: string;
  previousVersion: string;
  upgradedVersion: string;
  appLaunchSuccess: boolean;
  dataIntact: boolean;
  pushTokenRefreshed: boolean;
  biometricWorking: boolean;
  deepLinksWorking: boolean;
  backgroundSyncWorking: boolean;
  permissionsRetained: boolean;
  deprecatedApiUsed: string;
  testResult: 'PASS' | 'FAIL' | 'SKIPPED' | 'PENDING';
  failureReason: string;
}

export interface AccessibilityDashboard {
  totalTests: number;
  passed: number;
  failed: number;
  pending: number;
  passRate: number;
  wcagTests: WcagComplianceTest[];
  deviceTests: DeviceFragmentationTest[];
  osTests: OsUpgradeTest[];
}

const API_BASE = '/api/accessibility-test';

export const accessibilityTestService = {
  getDashboard: () => axios.get<AccessibilityDashboard>(`${API_BASE}/dashboard`),
  seedDemo: () => axios.post<AccessibilityDashboard>(`${API_BASE}/seed-demo`),
};
