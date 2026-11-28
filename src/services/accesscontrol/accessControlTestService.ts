import axios from 'axios';

const API_BASE = '/api/access-control-test';

export interface SmartLockTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; lockId: string; lockModel: string; flatNumber: string;
  pinType: string; generatedPin: string; validFrom: string; validUntil: string;
  clockDriftToleranceSec: number; actualClockDriftSec: number; internetConnected: boolean;
  pinAccepted: boolean; boundaryMinuteTest: boolean; earlyAccessBlocked: boolean; expiredAccessBlocked: boolean;
  testResult: string; failureReason: string;
}

export interface BiometricTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; gateId: string; gateName: string; subjectName: string; subjectRole: string;
  recognitionType: string; turnstileSyncLatencyMs: number; multiGateSync: boolean;
  gatesPropagated: number; totalGates: number; propagationDelayMs: number;
  spoofAttempt: boolean; spoofMethod: string; spoofRejected: boolean;
  lightingCondition: string; confidenceScore: number; thresholdScore: number;
  accessGranted: boolean; blacklisted: boolean;
  testResult: string; failureReason: string;
}

export interface VehicleAccessTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; vehicleNumber: string; rfidTagId: string;
  gateId: string; gateName: string; basementLevel: string;
  lastEvent: string; attemptedEvent: string;
  antiPassbackTriggered: boolean; entryAllowed: boolean;
  visitorParkingSpotsTotal: number; visitorParkingSpotsUsed: number;
  capacityLimitEnforced: boolean; overflowRedirected: boolean; redirectedTo: string;
  rfidReadDistanceCm: number; rfidReadTimeMs: number;
  boomBarrierOpened: boolean; boomBarrierResponseMs: number;
  testResult: string; failureReason: string;
}

export interface AccessTestDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  smartLockTests: SmartLockTest[];
  biometricTests: BiometricTest[];
  vehicleTests: VehicleAccessTest[];
}

export const accessControlTestService = {
  getDashboard: () => axios.get<AccessTestDashboard>(`${API_BASE}/dashboard`).then(r => r.data),
  seedDemo: () => axios.post(`${API_BASE}/seed-demo`).then(r => r.data),
};
