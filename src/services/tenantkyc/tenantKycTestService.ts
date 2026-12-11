import axios from 'axios';

const API_BASE = '/api/tenant-kyc-test';

export interface MoveOutRevocationTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; flatNumber: string; tenantName: string;
  appAccessRevoked: boolean; guestPasscodesInvalidated: boolean;
  activePasscodesBeforeMoveOut: number; activePasscodesAfterMoveOut: number;
  rfidStickersDeactivated: boolean; dailyHelpUnlinked: boolean;
  gatePassBlocked: boolean; maintenanceDuesPending: boolean; pendingDuesAmount: number;
  revocationDelayMs: number;
  testResult: string; failureReason: string;
}

export interface KycDocumentTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; documentType: string; fileName: string;
  fileSizeBytes: number; maxAllowedSizeBytes: number; fileSizeValid: boolean;
  ocrExtracted: boolean; ocrAccuracyPercent: number;
  ocrExtractedName: string; actualName: string;
  watermarkApplied: boolean; watermarkText: string; managementPreviewRestricted: boolean;
  leaseExpiryReminderSent: boolean; leaseExpiryDate: string; reminderDaysBefore: number;
  testResult: string; failureReason: string;
}

export interface ServiceLiftSlotTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; towerName: string; maxMoveInsPerDay: number; currentBookings: number;
  requestedSlot: string; freightElevatorWindow: string;
  bookingAccepted: boolean; overlapDetected: boolean; overlapWith: string;
  testResult: string; failureReason: string;
}

export interface TenantKycDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  moveOutTests: MoveOutRevocationTest[];
  kycTests: KycDocumentTest[];
  slotTests: ServiceLiftSlotTest[];
}

export const tenantKycTestService = {
  getDashboard: () => axios.get<TenantKycDashboard>(`${API_BASE}/dashboard`).then(r => r.data),
  seedDemo: () => axios.post(`${API_BASE}/seed-demo`).then(r => r.data),
};
