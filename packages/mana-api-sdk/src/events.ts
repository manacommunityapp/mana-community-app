import type { CommunityEventSummary, ResidentEventRegistration } from "@manacommunityapp/types";
import type { ApiClient } from "./http";

export interface CommunityEventsApi {
  /** Uses the authenticated user's active community; callers cannot supply a tenant id. */
  getUpcomingEvents(): Promise<CommunityEventSummary[]>;
  getMyRegistrations(): Promise<ResidentEventRegistration[]>;
  registerForEvent(eventId: number): Promise<CommunityEventSummary>;
}

export function createCommunityEventsApi(client: ApiClient): CommunityEventsApi {
  return {
    getUpcomingEvents: () => client.get<CommunityEventSummary[]>("/events"),
    getMyRegistrations: () => client.get<ResidentEventRegistration[]>("/events/registrations/my"),
    registerForEvent: (eventId) => client.post<CommunityEventSummary>(`/events/${eventId}/register`, {}),
  };
}
