import { apiClient } from '../common/apiClient';

const BASE = '/child-security';

export interface ChildProfile {
  id: number;
  communityId: string;
  childName: string;
  dateOfBirth: string;
  age: number;
  flatNumber: string;
  towerName: string;
  photoUrl: string;
  schoolName: string;
  schoolGrade: string;
  busRouteId: number;
  busRouteCode: string;
  exitLockEnabled: boolean;
  busTrackingEnabled: boolean;
  status: 'ACTIVE' | 'INACTIVE' | 'GRADUATED';
}

export interface GuardianAuthorization {
  id: number;
  childId: number;
  communityId: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string;
  relationship: string;
  role: 'PRIMARY_PARENT' | 'SECONDARY_PARENT' | 'GRANDPARENT' | 'AUTHORIZED_PICKUP' | 'EMERGENCY_CONTACT';
  authLevel: 'FULL_APPROVE' | 'APPROVE_WITH_OTP' | 'VIEW_ONLY' | 'EMERGENCY_ONLY';
  escalationOrder: number;
  ivrEnabled: boolean;
  pushNotificationEnabled: boolean;
  isActive: boolean;
}

export interface ChildExitRequest {
  id: number;
  childId: number;
  childName: string;
  communityId: string;
  flatNumber: string;
  towerName: string;
  exitType: 'UNACCOMPANIED' | 'WITH_GUARDIAN' | 'WITH_AUTHORIZED_PICKUP' | 'SCHOOL_BUS' | 'EMERGENCY';
  status: 'PENDING' | 'APPROVED' | 'DENIED' | 'EXPIRED' | 'AUTO_LOCKED' | 'EMERGENCY_OVERRIDE';
  escalationState: 'AWAITING_PRIMARY' | 'PRIMARY_TIMEOUT_ESCALATE_BACKUP' | 'IVR_TRIGGERED' | 'IVR_CONNECTED' | 'GUARDIAN_RESPONDED' | 'ALL_ESCALATIONS_EXHAUSTED' | 'AUTO_DENY';
  guardOnDuty: string;
  gateId: string;
  requestedAt: string;
  primaryNotifiedAt: string;
  escalatedAt: string;
  ivrTriggeredAt: string;
  approvedAt: string;
  deniedAt: string;
  approvedByGuardianId: number;
  approvedByName: string;
  approvalMethod: string;
  companionName: string;
  companionPhone: string;
  companionRelation: string;
  escalationTimeoutSeconds: number;
  totalEscalationAttempts: number;
  remarks: string;
}

export interface EscalationLog {
  id: number;
  exitRequestId: number;
  guardianId: number;
  guardianName: string;
  guardianPhone: string;
  method: 'PUSH_NOTIFICATION' | 'SMS' | 'IVR_CALL' | 'WHATSAPP' | 'IN_APP_ALERT';
  outcome: 'PENDING' | 'APPROVED' | 'DENIED' | 'NO_RESPONSE' | 'CALL_FAILED' | 'VOICEMAIL';
  initiatedAt: string;
  respondedAt: string;
  responseTimeSeconds: number;
  attemptNumber: number;
  ivrCallSid: string;
  remarks: string;
}

export interface SchoolBusRoute {
  id: number;
  communityId: string;
  routeCode: string;
  schoolName: string;
  busNumber: string;
  driverName: string;
  driverPhone: string;
  attendantName: string;
  attendantPhone: string;
  rfidTagId: string;
  morningPickupTime: string;
  afternoonDropTime: string;
  totalChildren: number;
  isActive: boolean;
  currentStatus: 'NOT_STARTED' | 'EN_ROUTE_PICKUP' | 'AT_SCHOOL' | 'EN_ROUTE_DROP' | 'AT_GATE' | 'COMPLETED';
}

export interface BusBoardingLog {
  id: number;
  busRouteId: number;
  childId: number;
  childName: string;
  communityId: string;
  boardingDate: string;
  boardingType: 'MORNING_PICKUP' | 'AFTERNOON_DROP';
  boardingStatus: 'BOARDED' | 'DROPPED_SAFE' | 'ABSENT' | 'CANCELLED' | 'PARENT_PICKUP';
  boardedAt: string;
  droppedAt: string;
  droppedConfirmedBy: string;
  parentNotified: boolean;
  parentNotifiedAt: string;
  remarks: string;
}

export interface BusGateEvent {
  id: number;
  busRouteId: number;
  communityId: string;
  rfidTagId: string;
  gateId: string;
  eventType: 'RFID_ENTRY' | 'RFID_EXIT' | 'MANUAL_OVERRIDE';
  scannedAt: string;
  childrenOnBoard: number;
  childrenDropped: number;
  allParentsNotified: boolean;
  notificationsSentAt: string;
  guardOnDuty: string;
}

export interface ExitSecurityDashboard {
  totalChildren: number;
  exitLockEnabled: number;
  pendingExits: number;
  approvedToday: number;
  deniedToday: number;
  autoLockedToday: number;
  avgResponseTime: number;
  escalationRate: number;
  recentExitRequests: ChildExitRequest[];
  escalationLogs: EscalationLog[];
}

export interface BusDashboard {
  totalRoutes: number;
  activeRoutes: number;
  atGate: number;
  enRoute: number;
  completed: number;
  totalBoardedToday: number;
  safeDropoffs: number;
  pendingDropoffs: number;
  parentPickups: number;
  routes: SchoolBusRoute[];
  recentBoardings: BusBoardingLog[];
  recentGateEvents: BusGateEvent[];
}

/** Shapes the server sends; the screens use the view types above. */
export interface ServerExitDashboard {
  totalChildren: number;
  exitLockedChildren: number;
  pendingRequests: number;
  avgResponseTimeSeconds: number;
  children: ChildProfile[];
  exitRequests: ChildExitRequest[];
  escalationLogs: EscalationLog[];
}

export interface ServerBusDashboard {
  totalRoutes: number;
  activeRoutes: number;
  todayBoardings: number;
  safeDropoffs: number;
  pendingDropoffs: number;
  boardingsByStatus: Record<string, number>;
  routes: SchoolBusRoute[];
  boardings: BusBoardingLog[];
  gateEvents: BusGateEvent[];
}

export interface GuardianExit {
  requestId: number;
  guardianId: number;
  childName: string;
  flatNumber: string | null;
  towerName: string | null;
  gateId: string | null;
  guardOnDuty: string | null;
  exitType: ChildExitRequest['exitType'];
  status: ChildExitRequest['status'];
  companionName: string | null;
  companionRelation: string | null;
  companionPhone: string | null;
  requestedAt: string;
  canApprove: boolean;
  approvedByName: string | null;
}

export interface GuardianChild {
  id: number;
  childName: string;
  flatNumber: string | null;
  schoolName: string | null;
  exitLockEnabled: boolean;
  status: ChildProfile['status'];
  primary: boolean;
  guardians: { id: number; name: string; relationship: string | null; role: GuardianAuthorization['role'] }[];
}

export function toExitDashboard(server: ServerExitDashboard, today = new Date()): ExitSecurityDashboard {
  const requests = [...(server.exitRequests ?? [])].sort((a, b) => (b.requestedAt ?? '').localeCompare(a.requestedAt ?? ''));
  const day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const onDay = (status: ChildExitRequest['status'], at: (r: ChildExitRequest) => string | null | undefined) =>
    requests.filter(r => r.status === status && at(r)?.startsWith(day)).length;
  const escalated = requests.filter(r => r.totalEscalationAttempts > 1).length;
  return {
    totalChildren: server.totalChildren,
    exitLockEnabled: server.exitLockedChildren,
    pendingExits: server.pendingRequests,
    approvedToday: onDay('APPROVED', r => r.approvedAt),
    deniedToday: onDay('DENIED', r => r.deniedAt),
    autoLockedToday: onDay('AUTO_LOCKED', r => r.requestedAt),
    avgResponseTime: server.avgResponseTimeSeconds,
    escalationRate: requests.length ? Math.round((escalated * 100) / requests.length) : 0,
    recentExitRequests: requests,
    escalationLogs: server.escalationLogs ?? [],
  };
}

export function toBusDashboard(server: ServerBusDashboard): BusDashboard {
  const routes = server.routes ?? [];
  const count = (...states: SchoolBusRoute['currentStatus'][]) => routes.filter(r => states.includes(r.currentStatus)).length;
  return {
    totalRoutes: server.totalRoutes,
    activeRoutes: server.activeRoutes,
    atGate: count('AT_GATE'),
    enRoute: count('EN_ROUTE_PICKUP', 'EN_ROUTE_DROP'),
    completed: count('COMPLETED'),
    totalBoardedToday: server.todayBoardings,
    safeDropoffs: server.safeDropoffs,
    pendingDropoffs: server.pendingDropoffs,
    parentPickups: server.boardingsByStatus?.PARENT_PICKUP ?? 0,
    routes,
    recentBoardings: server.boardings ?? [],
    recentGateEvents: server.gateEvents ?? [],
  };
}

const query = (params: Record<string, string | number | boolean | undefined>) =>
  Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&');

export const childSecurityService = {
  getExitDashboard: () => apiClient.get<ServerExitDashboard>(`${BASE}/exit/dashboard`).then(s => toExitDashboard(s)),
  getBusDashboard: () => apiClient.get<ServerBusDashboard>(`${BASE}/bus/dashboard`).then(toBusDashboard),
  getAllChildren: () => apiClient.get<ChildProfile[]>(`${BASE}/children`),
  getAllRoutes: () => apiClient.get<SchoolBusRoute[]>(`${BASE}/bus/routes`),
  initiateExit: (childId: number, guard: string, gate: string, exitType: string, companionName?: string, companionPhone?: string, companionRelation?: string) =>
    apiClient.post<ChildExitRequest>(`${BASE}/exit/request?${query({ childId, guard, gate, exitType, companionName, companionPhone, companionRelation })}`, {}),
  guardianRespond: (requestId: number, guardianId: number, approved: boolean) =>
    apiClient.post<ChildExitRequest>(`${BASE}/exit/${requestId}/respond?${query({ guardianId, approved })}`, {}),
  processTimeout: (requestId: number) => apiClient.post<ChildExitRequest>(`${BASE}/exit/${requestId}/timeout`, {}),
  rfidScan: (rfidTagId: string, gateId: string, guard: string) =>
    apiClient.post(`${BASE}/bus/rfid-scan?${query({ rfidTagId, gateId, guard })}`, {}),
  confirmDropoff: (boardingId: number, confirmedBy: string) =>
    apiClient.post(`${BASE}/bus/boarding/${boardingId}/confirm?${query({ confirmedBy })}`, {}),
  getMyExits: () => apiClient.get<GuardianExit[]>(`${BASE}/guardian/exits`),
  getMyChildren: () => apiClient.get<GuardianChild[]>(`${BASE}/guardian/children`),
  registerChild: (child: { childName: string; age?: number; schoolName?: string; exitLockEnabled: boolean }) =>
    apiClient.post<GuardianChild>(`${BASE}/guardian/children`, child),
  addGuardian: (childId: number, guardian: { name: string; phone: string; relationship: string; kind: string }) =>
    apiClient.post<GuardianChild>(`${BASE}/guardian/children/${childId}/guardians`, guardian),
  verifyChild: (childId: number) => apiClient.post<ChildProfile>(`${BASE}/children/${childId}/verify`, {}),
  seedDemo: () => apiClient.post(`${BASE}/seed-demo`, {}),
};
