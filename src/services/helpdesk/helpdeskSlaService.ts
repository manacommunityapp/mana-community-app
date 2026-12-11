import { apiClient } from "../common/apiClient";

const API_BASE = '/api/helpdesk-sla';

export interface HelpdeskTicket {
  id?: number;
  communityId: number;
  title: string;
  description: string;
  category: string;
  priority: string;
  tower: string;
  flatNumber: string;
  reportedByUserId: number;
  status?: string;
  escalationLevel?: number;
  slaMinutes?: number;
  slaDeadline?: string;
  slaPaused?: boolean;
  slaElapsedMinutes?: number;
  isParentIncident?: boolean;
  parentIncidentId?: number | null;
  childCount?: number;
  assignedTechnicianId?: number | null;
  resolvedAt?: string | null;
  resolutionNotes?: string;
  attachmentUrls?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface EscalationRule {
  id?: number;
  communityId: number;
  category: string;
  escalationLevel: number;
  escalateAfterMinutes: number;
  escalateToRole: string;
  pauseDuringOffHours: boolean;
  offHoursStart: number;
  offHoursEnd: number;
  active?: boolean;
}

export interface Technician {
  id?: number;
  communityId: number;
  name: string;
  primarySkill: string;
  secondarySkills: string;
  currentTower: string;
  shiftStart: string;
  shiftEnd: string;
  maxConcurrentTickets: number;
  activeTicketCount?: number;
  isAvailable?: boolean;
  active?: boolean;
}

export interface TowerDistance {
  id?: number;
  communityId: number;
  towerA: string;
  towerB: string;
  walkMinutes: number;
}

export interface EscalationEvent {
  ticketId: number;
  newLevel: number;
  escalatedTo: string;
  elapsedMinutes: number;
  title: string;
}

export interface EscalationSweepResult {
  ticketsChecked: number;
  escalations: EscalationEvent[];
}

export interface ClusterResult {
  clustered: boolean;
  parentIncidentId: number | null;
  clusterSize: number;
  message: string;
}

export interface CandidateInfo {
  id: number;
  name: string;
  score: number;
  walkMinutes: number;
  workloadPct: number;
}

export interface DispatchResult {
  assigned: boolean;
  technicianId: number | null;
  technicianName: string | null;
  message: string;
  candidates: CandidateInfo[];
}

// Tickets
export const createTicket = (ticket: HelpdeskTicket) =>
  apiClient.post<HelpdeskTicket>(`${API_BASE}/tickets`, ticket);

export const getTickets = (communityId: number) =>
  apiClient.get<HelpdeskTicket[]>(`${API_BASE}/tickets`, { params: { communityId } });

export const getTicket = (id: number) =>
  apiClient.get<HelpdeskTicket>(`${API_BASE}/tickets/${id}`);

export const getChildTickets = (parentId: number) =>
  apiClient.get<HelpdeskTicket[]>(`${API_BASE}/tickets/${parentId}/children`);

// SLA Escalation
export const runEscalationSweep = () =>
  apiClient.post<EscalationSweepResult>(`${API_BASE}/escalation/sweep`);

export const runPauseCheck = () =>
  apiClient.post<{ status: string }>(`${API_BASE}/escalation/pause-check`);

// Duplicate Clustering
export const detectDuplicates = (ticket: HelpdeskTicket) =>
  apiClient.post<ClusterResult>(`${API_BASE}/clustering/detect`, ticket);

// Technician Dispatch
export const assignTechnician = (ticketId: number) =>
  apiClient.post<DispatchResult>(`${API_BASE}/tickets/${ticketId}/assign`);

export const emergencyOverride = (ticketId: number, technicianId: number) =>
  apiClient.post<DispatchResult>(`${API_BASE}/tickets/${ticketId}/emergency-override/${technicianId}`);

export const getTechnicians = (communityId: number) =>
  apiClient.get<Technician[]>(`${API_BASE}/technicians`, { params: { communityId } });

// Configuration
export const createEscalationRule = (rule: EscalationRule) =>
  apiClient.post<EscalationRule>(`${API_BASE}/escalation-rules`, rule);

export const getEscalationRules = (communityId: number, category: string) =>
  apiClient.get<EscalationRule[]>(`${API_BASE}/escalation-rules`, { params: { communityId, category } });

export const createTechnician = (technician: Technician) =>
  apiClient.post<Technician>(`${API_BASE}/technicians`, technician);

export const createTowerDistance = (distance: TowerDistance) =>
  apiClient.post<TowerDistance>(`${API_BASE}/tower-distances`, distance);
