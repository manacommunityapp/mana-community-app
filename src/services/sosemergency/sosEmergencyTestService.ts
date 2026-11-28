import axios from 'axios';

const API_BASE = '/api/sos-emergency-test';

export interface ChildExitGuardrailTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; childName: string; childAge: number; flatNumber: string;
  requestedBy: string; requestedByRole: string;
  primaryParentOnlyLock: boolean; overrideAttempted: boolean; overrideBlocked: boolean; overrideAttemptedBy: string;
  ivrTriggered: boolean; ivrTimeoutSeconds: number; ivrAnswered: boolean; ivrCalledNumber: string;
  backupContactTriggered: boolean; backupContactName: string; autoAlertToGuard: boolean;
  testResult: string; failureReason: string;
}

export interface PanicSosTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; triggeredBy: string; location: string; signalStrength: string; signalBars: number;
  primaryChannel: string; fallbackChannel: string;
  httpDelivered: boolean; httpLatencyMs: number;
  smsFallbackTriggered: boolean; smsDelivered: boolean; smsLatencyMs: number;
  guardTabletSilentMode: boolean; sirenOverrideTriggered: boolean; sirenAudible: boolean;
  totalRecipientsTargeted: number; totalRecipientsReached: number; deliverySuccessPercent: number;
  testResult: string; failureReason: string;
}

export interface EmergencyBroadcastTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; emergencyType: string; affectedTower: string;
  residentsInTower: number; staffInTower: number; activeVisitorsInTower: number;
  totalTargeted: number; totalReached: number; falsePositives: number;
  geoFencingAccurate: boolean; nonAffectedTowerExcluded: boolean; nonAffectedResidentsWronglyAlerted: number;
  broadcastLatencyMs: number; channelUsed: string;
  testResult: string; failureReason: string;
}

export interface SosDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  childExitTests: ChildExitGuardrailTest[];
  panicTests: PanicSosTest[];
  broadcastTests: EmergencyBroadcastTest[];
}

export const sosEmergencyTestService = {
  getDashboard: () => axios.get<SosDashboard>(`${API_BASE}/dashboard`).then(r => r.data),
  seedDemo: () => axios.post(`${API_BASE}/seed-demo`).then(r => r.data),
};
