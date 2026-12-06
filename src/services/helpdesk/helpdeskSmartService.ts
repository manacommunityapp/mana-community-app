import { ticketService, type TicketResponse } from "./ticketService";

export type TicketPriority = "EMERGENCY" | "HIGH" | "MEDIUM" | "LOW";
export type TicketStatus = "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "ON_HOLD" | "RESOLVED" | "CLOSED" | "REOPENED";

export interface TicketTimelineEntry {
  id: string;
  action: string;
  note: string;
  author: string;
  timestamp: string;
}

export interface SmartTicket {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: string;
  subCategory: string;
  location: string;
  tower: string;
  flatNumber: string;
  priority: TicketPriority;
  status: TicketStatus;
  slaHours: number;
  slaDeadline: string;
  createdAt: string;
  updatedAt: string;
  assignedTo?: string;
  assignedToId?: number;
  assignedPhone?: string;
  workStarted?: string;
  workCompleted?: string;
  photos: string[];
  timeline: TicketTimelineEntry[];
  residentRating?: number;
  residentComment?: string;
  closureOtp?: string;
  scheduledAt?: string;
  resolutionProofUrl?: string;
  raisedById?: number;
  residentSignoff?: boolean;
  reopened?: boolean;
  department?: string;
  holdReason?: string;
}

export interface ClassificationResult {
  category: string;
  subCategory: string;
  priority: TicketPriority;
  isEmergency: boolean;
}

const KEYWORD_RULES: Array<{ keywords: string[]; category: string; subCategory: string; priority: TicketPriority; isEmergency: boolean }> = [
  { keywords: ["flood", "burst pipe", "water gushing", "overflow", "sewage overflow"], category: "Plumbing", subCategory: "Flood/Overflow", priority: "EMERGENCY", isEmergency: true },
  { keywords: ["gas leak", "smell gas", "gas smell"], category: "Safety", subCategory: "Gas Leak", priority: "EMERGENCY", isEmergency: true },
  { keywords: ["fire", "smoke", "burning"], category: "Safety", subCategory: "Fire Hazard", priority: "EMERGENCY", isEmergency: true },
  { keywords: ["lift stuck", "elevator stuck", "trapped in lift", "lift malfunction"], category: "Lift", subCategory: "Lift Malfunction", priority: "HIGH", isEmergency: false },
  { keywords: ["water leak", "leaking pipe", "dripping", "seepage"], category: "Plumbing", subCategory: "Leak/Seepage", priority: "HIGH", isEmergency: false },
  { keywords: ["power cut", "no electricity", "power outage", "tripped", "short circuit"], category: "Electrical", subCategory: "Power Issue", priority: "HIGH", isEmergency: false },
  { keywords: ["light not working", "bulb fused", "light out"], category: "Electrical", subCategory: "Lighting", priority: "MEDIUM", isEmergency: false },
  { keywords: ["treadmill", "gym equipment", "gym machine"], category: "Amenities", subCategory: "Gym Equipment", priority: "MEDIUM", isEmergency: false },
  { keywords: ["parking", "car park", "vehicle"], category: "Parking", subCategory: "Parking Issue", priority: "LOW", isEmergency: false },
  { keywords: ["lift", "elevator"], category: "Lift", subCategory: "General Lift Issue", priority: "MEDIUM", isEmergency: false },
  { keywords: ["plumbing", "tap", "flush", "toilet", "pipe"], category: "Plumbing", subCategory: "General Plumbing", priority: "MEDIUM", isEmergency: false },
  { keywords: ["electrical", "socket", "plug", "wiring"], category: "Electrical", subCategory: "General Electrical", priority: "MEDIUM", isEmergency: false },
  { keywords: ["cleanliness", "garbage", "waste", "trash", "dirty"], category: "Housekeeping", subCategory: "Cleanliness", priority: "LOW", isEmergency: false },
];

export function classifyTicket(description: string): ClassificationResult {
  const text = description.toLowerCase();
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some(k => text.includes(k))) {
      return { category: rule.category, subCategory: rule.subCategory, priority: rule.priority, isEmergency: rule.isEmergency };
    }
  }
  return { category: "General", subCategory: "Other", priority: "LOW", isEmergency: false };
}

function getSLAHours(priority: TicketPriority): number {
  switch (priority) {
    case "EMERGENCY": return 2;
    case "HIGH": return 8;
    case "MEDIUM": return 24;
    case "LOW": return 72;
  }
}

const TICKETS_KEY = "mana_smart_tickets";

function loadTickets(): SmartTicket[] {
  try {
    const raw = localStorage.getItem(TICKETS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

function saveTickets(tickets: SmartTicket[]) {
  try { localStorage.setItem(TICKETS_KEY, JSON.stringify(tickets)); } catch {}
}

export const helpdeskSmartService = {
  getTickets(filter?: Partial<{ status: TicketStatus; priority: TicketPriority; tower: string }>): SmartTicket[] {
    let tickets = loadTickets();
    if (filter?.status) tickets = tickets.filter(t => t.status === filter.status);
    if (filter?.priority) tickets = tickets.filter(t => t.priority === filter.priority);
    if (filter?.tower) tickets = tickets.filter(t => t.tower === filter.tower);
    return tickets;
  },

  getTicketById(id: string): SmartTicket | undefined {
    return loadTickets().find(t => t.id === id);
  },

  classifyTicket(description: string): ClassificationResult {
    return classifyTicket(description);
  },

  createTicket(payload: {
    title: string;
    description: string;
    tower: string;
    flatNumber: string;
    reportedBy?: string;
    category?: string;
    subCategory?: string;
    location?: string;
    priority?: TicketPriority;
  }): SmartTicket {
    const classification = classifyTicket(payload.description);
    const priority = payload.priority || classification.priority;
    const slaHours = getSLAHours(priority);
    const ticket: SmartTicket = {
      id: `tk-${Date.now()}`,
      ticketNumber: `TKT-2024-${String(Date.now()).slice(-4)}`,
      title: payload.title,
      description: payload.description,
      category: payload.category || classification.category,
      subCategory: payload.subCategory || classification.subCategory,
      location: payload.location || `Tower ${payload.tower}, Flat ${payload.flatNumber}`,
      tower: payload.tower,
      flatNumber: payload.flatNumber,
      priority,
      status: "OPEN",
      slaHours,
      slaDeadline: new Date(Date.now() + slaHours * 3600000).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      photos: [],
      timeline: [{ id: `t-${Date.now()}`, action: "CREATED", note: "Ticket created", author: payload.reportedBy || "Resident", timestamp: new Date().toISOString() }],
    };
    const tickets = loadTickets();
    saveTickets([ticket, ...tickets]);
    return ticket;
  },

  updateTicketStatus(id: string, status: TicketStatus, note: string, author: string): SmartTicket | null {
    const tickets = loadTickets();
    const idx = tickets.findIndex(t => t.id === id);
    if (idx === -1) return null;
    const entry: TicketTimelineEntry = { id: `t-${Date.now()}`, action: status, note, author, timestamp: new Date().toISOString() };
    tickets[idx] = { ...tickets[idx], status, updatedAt: new Date().toISOString(), timeline: [...tickets[idx].timeline, entry] };
    saveTickets(tickets);
    return tickets[idx];
  },

  submitRating(id: string, rating: number, comment: string): boolean {
    const tickets = loadTickets();
    const idx = tickets.findIndex(t => t.id === id);
    if (idx === -1) return false;
    tickets[idx] = { ...tickets[idx], residentRating: rating, residentComment: comment };
    saveTickets(tickets);
    return true;
  },

  // ──── BACKEND HELPDESK API METHODS ────

  /** Read backend tickets and normalize them to this dashboard's view model. */
  async fetchTicketsApi(canManage = false): Promise<SmartTicket[]> {
    const records = canManage ? await ticketService.getTickets() : await ticketService.getMyTickets();
    return records.map(toSmartTicket);
  },

  /** Create only through the persistent Helpdesk API. */
  async createTicketApi(payload: any): Promise<SmartTicket> {
    const categoryMap: Record<string, string> = {
      PLUMBING: "PLUMBING", ELECTRICAL: "ELECTRICAL", CARPENTRY: "CARPENTRY",
      SECURITY: "SECURITY", PARKING: "PARKING", LIFT: "ELEVATOR", ELEVATOR: "ELEVATOR",
      CLEANLINESS: "CLEANLINESS", HOUSEKEEPING: "CLEANLINESS", GENERAL: "GENERAL", SAFETY: "SECURITY",
    };
    const category = String(payload.category || "GENERAL").toUpperCase();
    const priority = String(payload.priority || "MEDIUM").toUpperCase();
    const created = await ticketService.create({
      subject: String(payload.title || payload.subject || "").trim(),
      description: String(payload.description || "").trim(),
      category: payload.categoryId ? undefined : categoryMap[category] || "GENERAL",
      categoryId: payload.categoryId,
      priority: priority === "EMERGENCY" ? "CRITICAL" : priority,
      locationArea: payload.location || [payload.tower, payload.flatNumber].filter(Boolean).join(", ") || undefined,
      subCategory: payload.subCategory,
      preferredTimeSlot: payload.preferredTimeSlot,
      attachments: payload.attachments,
    });
    return toSmartTicket(created, payload);
  },

  async updateTicketStatusApi(id: string, status: "IN_PROGRESS" | "ON_HOLD", remarks?: string): Promise<SmartTicket> {
    return toSmartTicket(await ticketService.updateStatus(Number(id), status, remarks));
  },

  async resolveTicketApi(id: string, notes: string, proofAttachmentUrl: string, resolutionCode: string): Promise<SmartTicket> {
    return toSmartTicket(await ticketService.resolveTicket(Number(id), { notes, proofAttachmentUrl, resolutionCode }));
  },

  async assignTicketApi(id: string, assigneeId: number): Promise<SmartTicket> {
    return toSmartTicket(await ticketService.assign(Number(id), assigneeId));
  },

  async scheduleTicketApi(id: string, scheduledAt: string): Promise<SmartTicket> {
    return toSmartTicket(await ticketService.schedule(Number(id), scheduledAt));
  },

  async submitRatingApi(ticketId: string, rating: number, comment: string, _closureOtp: string, signOffConfirmed = true): Promise<SmartTicket> {
    const result = await ticketService.submitFeedback(Number(ticketId), {
      satisfactionRating: rating,
      feedbackRemarks: comment,
      signOffConfirmed,
    });
    return toSmartTicket(result);
  },
};

function parsePhotos(value?: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter((url): url is string => typeof url === "string");
  } catch { /* accept legacy comma-separated attachment lists */ }
  return value.split(",").map(url => url.trim()).filter(Boolean);
}

function toSmartTicket(ticket: TicketResponse, fallback: any = {}): SmartTicket {
  const category = String(ticket.category || "GENERAL").toUpperCase();
  const status = ticket.status === "REJECTED" ? "OPEN" : ticket.status;
  const timeline = (ticket.comments || []).map(comment => ({
    id: String(comment.id), action: "Comment", note: comment.message,
    author: comment.authorName || "Resident", timestamp: comment.createdAt,
  }));
  return {
    id: String(ticket.id), ticketNumber: ticket.ticketNumber,
    title: ticket.subject, description: ticket.description,
    category: category === "ELEVATOR" ? "Lift" : category.charAt(0) + category.slice(1).toLowerCase(),
    subCategory: ticket.subCategory || "General Inquiry",
    location: ticket.locationArea || fallback.location || [fallback.tower, fallback.flatNumber].filter(Boolean).join(", "),
    tower: fallback.tower || "", flatNumber: fallback.flatNumber || "",
    priority: (ticket.priority === "CRITICAL" ? "EMERGENCY" : ticket.priority) as TicketPriority,
    status: status as TicketStatus,
    slaHours: 0, slaDeadline: ticket.slaDueAt || "",
    createdAt: ticket.createdAt, updatedAt: ticket.updatedAt,
    assignedTo: ticket.assignedToName || undefined, assignedToId: ticket.assignedToId ?? undefined, assignedPhone: ticket.assignedToPhone || undefined,
    workCompleted: ticket.resolvedAt || undefined,
    photos: parsePhotos(ticket.attachments), timeline,
    residentRating: ticket.satisfactionRating ?? undefined,
    residentComment: ticket.feedbackRemarks || undefined,
    closureOtp: ticket.closureOtp || undefined, scheduledAt: ticket.scheduledAt || undefined,
    resolutionProofUrl: ticket.resolutionProofUrl || undefined,
    raisedById: ticket.raisedById, residentSignoff: ticket.residentSignoff,
    reopened: ticket.reopened, department: ticket.department || undefined, holdReason: ticket.holdReason || undefined,
  };
}
