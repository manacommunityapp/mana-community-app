/**
 * View model for the Emergency Center, backed by the SOS API.
 *
 * Nothing here is stored in the browser: an SOS exists only once the server accepts it, and a
 * failed request is surfaced to the person who raised it.
 */
import { apiClient } from "../common/apiClient";
import { sosService, type EmergencyType, type SosIncidentResponse } from "./sosService";

export type EmergencyCategory =
  | "MEDICAL" | "FIRE" | "LIFT" | "SECURITY" | "GAS_LEAK"
  | "FLOOD" | "POWER" | "CHILD_SAFETY" | "NATURAL_DISASTER" | "OTHER";

export type EmergencyStatus =
  | "TRIGGERED"
  | "ACKNOWLEDGED"
  | "ASSIGNED"
  | "RESPONDING"
  | "ON_SCENE"
  | "UNDER_ACTION"
  | "RESOLVED"
  | "CLOSED"
  | "ESCALATED";

export type EmergencySeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface IncidentUpdate {
  id: string;
  note: string;
  author: string;
  timestamp: string;
}

export interface EmergencyIncident {
  id: string;
  incidentNumber: string;
  category: EmergencyCategory;
  title: string;
  description: string;
  location: string;
  tower: string;
  flatNumber: string;
  severity: EmergencySeverity;
  status: EmergencyStatus;
  reportedBy: string;
  reportedByPhone: string;
  reportedAt: string;
  acknowledgedAt?: string;
  assignedAt?: string;
  assignedResponder?: string;
  responderPhone?: string;
  responderRole?: string;
  etaMinutes?: number;
  enRouteAt?: string;
  onSceneAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  escalatedAt?: string;
  escalationLevel?: string;
  slaBreached?: boolean;
  updates: IncidentUpdate[];
}

export interface EmergencyContact {
  id: string;
  name: string;
  role: string;
  phone: string;
  available24x7: boolean;
  coversTower?: string;
}

interface ContactDto {
  id: string | number;
  name?: string | null;
  role: string;
  phone: string;
  available?: string | null;
}

interface UpdateDto {
  id: number;
  author: string | null;
  note: string;
  createdAt: string;
}

/** India's single emergency number, shown even when the society directory is empty. */
export const NATIONAL_EMERGENCY: EmergencyContact = {
  id: "national-112",
  name: "Emergency Response Support System",
  role: "National emergency number",
  phone: "112",
  available24x7: true,
};

const TYPE_BY_CATEGORY: Record<EmergencyCategory, EmergencyType> = {
  MEDICAL: "MEDICAL",
  FIRE: "FIRE",
  LIFT: "LIFT_STUCK",
  SECURITY: "SECURITY_INTRUDER",
  GAS_LEAK: "GAS_LEAK",
  FLOOD: "GENERAL_PANIC",
  POWER: "GENERAL_PANIC",
  CHILD_SAFETY: "GENERAL_PANIC",
  NATURAL_DISASTER: "GENERAL_PANIC",
  OTHER: "GENERAL_PANIC",
};

const CATEGORY_BY_TYPE: Record<EmergencyType, EmergencyCategory> = {
  MEDICAL: "MEDICAL",
  FIRE: "FIRE",
  LIFT_STUCK: "LIFT",
  SECURITY_INTRUDER: "SECURITY",
  THEFT: "SECURITY",
  GAS_LEAK: "GAS_LEAK",
  GENERAL_PANIC: "OTHER",
};

/** Categories the server has no type for travel at the start of the notes. */
const CATEGORY_TAG = /^\[category:([A-Z_]+)\]\s*/;

function categoryOf(incident: SosIncidentResponse): EmergencyCategory {
  const tagged = incident.notes?.match(CATEGORY_TAG)?.[1] as EmergencyCategory | undefined;
  return tagged && tagged in TYPE_BY_CATEGORY ? tagged : CATEGORY_BY_TYPE[incident.emergencyType] ?? "OTHER";
}

function statusOf(incident: SosIncidentResponse): EmergencyStatus {
  switch (incident.status) {
    case "DISPATCHED":
      return incident.etaMinutes != null ? "RESPONDING" : "ASSIGNED";
    case "ON_SITE":
      return "ON_SCENE";
    case "FALSE_ALARM":
      return "CLOSED";
    default:
      return incident.status;
  }
}

export function toIncident(incident: SosIncidentResponse): EmergencyIncident {
  const category = categoryOf(incident);
  const tower = incident.buildingBlock ?? "";
  const flatNumber = incident.flatNumber ?? "";
  const location =
    [tower && `Tower ${tower}`, flatNumber && `Flat ${flatNumber}`, incident.locationDetails]
      .filter(Boolean)
      .join(", ") || "Location not given";
  const timeline: IncidentUpdate[] = [
    { id: "triggered", note: "SOS raised", author: incident.residentName, timestamp: incident.triggeredAt },
  ];
  if (incident.acknowledgedAt) {
    timeline.push({ id: "ack", note: "Acknowledged", author: "Security", timestamp: incident.acknowledgedAt });
  }
  if (incident.arrivedAt) {
    timeline.push({ id: "arrived", note: "Responder on scene", author: incident.responderName ?? "Security", timestamp: incident.arrivedAt });
  }
  if (incident.resolvedAt) {
    timeline.push({ id: "resolved", note: incident.resolutionNotes || "Resolved", author: "Security", timestamp: incident.resolvedAt });
  }
  return {
    id: String(incident.id),
    incidentNumber: `SOS-${incident.id}`,
    category,
    title: `${category.replace(/_/g, " ")} emergency - ${location}`,
    description: (incident.notes ?? "").replace(CATEGORY_TAG, ""),
    location,
    tower,
    flatNumber,
    severity: incident.severity,
    status: statusOf(incident),
    reportedBy: incident.residentName,
    reportedByPhone: incident.residentPhone,
    reportedAt: incident.triggeredAt,
    acknowledgedAt: incident.acknowledgedAt ?? undefined,
    onSceneAt: incident.arrivedAt ?? undefined,
    resolvedAt: incident.resolvedAt ?? undefined,
    assignedResponder: incident.responderName ?? undefined,
    etaMinutes: incident.etaMinutes ?? undefined,
    updates: timeline,
  };
}

const newestFirst = (a: EmergencyIncident, b: EmergencyIncident) => b.reportedAt.localeCompare(a.reportedAt);

export const emergencyService = {
  /** Open incidents, plus past ones: the whole society's for staff, otherwise the caller's own. */
  async getIncidents(): Promise<EmergencyIncident[]> {
    // The society-wide lists are staff only; everyone else sees what they raised themselves.
    const active = await sosService.getActive().catch(() => null);
    let past: SosIncidentResponse[];
    if (active === null) {
      past = await sosService.getMy();
    } else {
      past = await sosService
        .getHistory()
        .then((page) => page.content)
        .catch(() => []);
    }
    const byId = new Map<number, SosIncidentResponse>();
    [...past, ...(active ?? [])].forEach((incident) => byId.set(incident.id, incident));
    return [...byId.values()].map(toIncident).sort(newestFirst);
  },

  async getContacts(): Promise<EmergencyContact[]> {
    const listed = await apiClient.get<ContactDto[]>("/emergency/contacts").catch(() => [] as ContactDto[]);
    return [
      ...listed.map((c) => ({
        id: String(c.id),
        name: c.name || c.role,
        role: c.role,
        phone: c.phone,
        available24x7: /24/.test(c.available ?? ""),
      })),
      NATIONAL_EMERGENCY,
    ];
  },

  async triggerSOS(payload: {
    category: EmergencyCategory;
    tower: string;
    flatNumber: string;
    description: string;
  }): Promise<EmergencyIncident> {
    const created = await sosService.trigger({
      emergencyType: TYPE_BY_CATEGORY[payload.category],
      severity: ["MEDICAL", "FIRE", "GAS_LEAK"].includes(payload.category) ? "CRITICAL" : "HIGH",
      buildingBlock: payload.tower,
      flatNumber: payload.flatNumber,
      notes: `[category:${payload.category}] ${payload.description}`,
    });
    return toIncident(created);
  },

  async acknowledge(id: string): Promise<void> {
    await sosService.acknowledge(Number(id));
  },

  async dispatch(id: string, notes?: string): Promise<void> {
    await sosService.dispatch(Number(id), notes);
  },

  async markOnScene(id: string): Promise<void> {
    await sosService.markArrived(Number(id));
  },

  async resolve(id: string, notes: string): Promise<void> {
    await sosService.resolve(Number(id), { status: "RESOLVED", resolutionNotes: notes });
  },

  async getUpdates(id: string): Promise<IncidentUpdate[]> {
    const updates = await apiClient.get<UpdateDto[]>(`/emergency/sos/${id}/updates`);
    return updates.map((u) => ({ id: `note-${u.id}`, note: u.note, author: u.author ?? "Security", timestamp: u.createdAt }));
  },

  async addUpdate(id: string, note: string): Promise<void> {
    await apiClient.post(`/emergency/sos/${id}/updates`, { note });
  },
};
