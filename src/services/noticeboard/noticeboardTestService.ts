import axios from 'axios';

export interface NoticeDeliveryTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  noticeType: string;
  noticeTitle: string;
  targetResidents: number;
  deliveredCount: number;
  readCount: number;
  acknowledgedCount: number;
  deliveryRate: number;
  readRate: number;
  channelUsed: string;
  pushSent: boolean;
  smsSent: boolean;
  emailSent: boolean;
  whatsappSent: boolean;
  retryAttempts: number;
  legalReadReceipt: boolean;
  testResult: 'PASS' | 'FAIL' | 'SKIPPED' | 'PENDING';
  failureReason: string;
}

export interface AudienceSegmentTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  segmentName: string;
  segmentCriteria: string;
  expectedRecipients: number;
  actualRecipients: number;
  towerFilter: boolean;
  wingFilter: boolean;
  floorRangeFilter: boolean;
  ownerTenantFilter: boolean;
  languageFilter: boolean;
  noticeLanguage: string;
  translationAccurate: boolean;
  excludeListApplied: boolean;
  testResult: 'PASS' | 'FAIL' | 'SKIPPED' | 'PENDING';
  failureReason: string;
}

export interface DigitalSignageTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  screenLocation: string;
  contentType: string;
  scheduledSlots: number;
  displayedSlots: number;
  autoRotation: boolean;
  rotationIntervalSec: number;
  emergencyOverride: boolean;
  contentExpired: boolean;
  offlineMode: boolean;
  resolution: string;
  brightnessAutoAdjust: boolean;
  testResult: 'PASS' | 'FAIL' | 'SKIPPED' | 'PENDING';
  failureReason: string;
}

export interface NoticeboardDashboard {
  totalTests: number;
  passed: number;
  failed: number;
  pending: number;
  passRate: number;
  deliveryTests: NoticeDeliveryTest[];
  segmentTests: AudienceSegmentTest[];
  signageTests: DigitalSignageTest[];
}

const API_BASE = '/api/noticeboard-test';

export const noticeboardTestService = {
  getDashboard: () => axios.get<NoticeboardDashboard>(`${API_BASE}/dashboard`),
  seedDemo: () => axios.post<NoticeboardDashboard>(`${API_BASE}/seed-demo`),
};
