import axios from 'axios';

export interface DpdpConsentTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  dataCategory: string; consentPurpose: string; consentCollected: boolean; consentWithdrawable: boolean;
  dataMinimized: boolean; retentionPolicyEnforced: boolean; retentionDays: number; actualRetentionDays: number;
  erasureCompleted: boolean; childDataProtected: boolean; childAge: number; parentalConsentObtained: boolean;
  testResult: string; failureReason: string;
}

export interface CctvForensicsTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  cameraId: string; cameraLocation: string; retentionDays: number; footageEncrypted: boolean;
  accessLogged: boolean; accessRequestedBy: string; accessApprovedBy: string; watermarked: boolean;
  tamperDetected: boolean; chainOfCustodyMaintained: boolean; exportFormat: string; hashVerified: boolean;
  testResult: string; failureReason: string;
}

export interface SecurityAuditTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string; scenario: string;
  endpoint: string; httpMethod: string; attackVector: string; inputSanitized: boolean;
  sqlInjectionBlocked: boolean; xssBlocked: boolean; rateLimitEnforced: boolean;
  requestsPerMinute: number; rateLimitThreshold: number; jwtValidated: boolean;
  roleEscalationBlocked: boolean; vulnerabilitySeverity: string;
  testResult: string; failureReason: string;
}

export interface DataPrivacyDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  consentTests: DpdpConsentTest[]; cctvTests: CctvForensicsTest[]; securityTests: SecurityAuditTest[];
}

const API_BASE = '/api/data-privacy-test';

export const dataPrivacyTestService = {
  getDashboard: () => axios.get<DataPrivacyDashboard>(`${API_BASE}/dashboard`),
  seedDemo: () => axios.post<DataPrivacyDashboard>(`${API_BASE}/seed-demo`),
};
