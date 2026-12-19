import { apiClient } from "../common/apiClient";
import { familyService } from "../common/familyService";
import type {
  SportsEvent,
  PlayerCategory,
  SportsEventRequest,
  RegistrationRequest,
  EventRegistration,
  SportsTournamentRequest,
  TournamentRegistration,
  PaginatedResponse,
  PartnerPoolEntry,
  PartnerRequest,
  PartnerRequestSummary,
} from "../../types/api";

export interface EventRegistrationDetailsResponse {
  event: SportsEvent;
  categories?: PlayerCategory[];
  siblingCategories?: any[];
}

export interface SportsCommunityFamilyMember {
  id: number;
  name: string;
  relation?: string;
  age?: number;
  gender?: string;
  dob?: string;
}

// Deduplicate concurrent in-flight requests for event/tournament registrations
const registrationsInFlight = new Map<string, Promise<TournamentRegistration[]>>();

export const sportsEventService = {
  mapEvent(e: SportsEvent): SportsEvent {
    if (e) {
      e.status = e.status || e.registrationStatus || e.tournament?.registrationStatus;
    }
    return e;
  },

  /** GET /api/sports/events/{idOrUuid}/registration-details — consolidated registration details */
  async getRegistrationDetails(idOrUuid: string | number): Promise<EventRegistrationDetailsResponse> {
    return apiClient.get<EventRegistrationDetailsResponse>(`/sports/events/${idOrUuid}/registration-details`)
      .then((res: any) => {
        if (res && res.event) {
          res.event = this.mapEvent(res.event);
        }
        return res;
      });
  },

  /** GET /api/sports/tournaments/open?communityId= — tournaments available for registration */
  async getOpenTournaments(communityId: number): Promise<SportsEvent[]> {
    return apiClient.get<SportsEvent[]>(`/sports/tournaments/open?communityId=${communityId}`)
      .then((res: any) => res.map((x: any) => this.mapEvent(x)));
  },
  async getOpenEvents(communityId: number): Promise<SportsEvent[]> {
    return this.getOpenTournaments(communityId);
  },

  /** GET /api/sports/tournaments/open-all — all REGISTRATION_OPEN tournaments (any community) */
  async getAllOpenTournaments(): Promise<SportsEvent[]> {
    return apiClient.get<SportsEvent[]>("/sports/tournaments/open-all")
      .then((res: any) => res.map((x: any) => this.mapEvent(x)));
  },
  async getAllOpenEvents(): Promise<SportsEvent[]> {
    return this.getAllOpenTournaments();
  },

  /** GET /api/sports/tournaments/mine — tournaments created by the authenticated user */
  async getMyTournaments(): Promise<SportsEvent[]> {
    return apiClient.get<SportsEvent[]>("/sports/tournaments/mine")
      .then((res: any) => res.map((x: any) => this.mapEvent(x)));
  },
  async getMyEvents(): Promise<SportsEvent[]> {
    return this.getMyTournaments();
  },

  /** GET /api/sports/events/all — list of all events (ignored for now) */
  async getAllEvents(): Promise<SportsEvent[]> {
    return Promise.resolve([]);
  },

  /** GET /api/sports/events/all — fetch all admin-visible sports events across server pages. */
  async getAllSportsEventsPaged(): Promise<SportsEvent[]> {
    const pageSize = 200;
    const events: SportsEvent[] = [];
    let page = 0;
    let hasMore = true;
    while (hasMore) {
      const response = await apiClient.get<PaginatedResponse<SportsEvent>>(`/sports/events/all?page=${page}&size=${pageSize}`);
      const currentPage = Array.isArray(response?.content) ? response.content : [];
      events.push(...currentPage.map((event) => this.mapEvent(event)));
      hasMore = Boolean(currentPage.length && !response.last);
      page += 1;
    }
    return events;
  },

  /** GET /api/sports/events/community?communityId= — all events for a specific community (via SportsController) */
  async getCommunityEvents(communityId: number): Promise<SportsEvent[]> {
    return apiClient.get<SportsEvent[]>(`/sports/events/community?communityId=${communityId}`)
      .then((res: any) => res.map((x: any) => this.mapEvent(x)));
  },

  /** GET /api/sports/tournaments/{id} — get sports tournament details */
  async getTournamentById(id: number): Promise<SportsEvent> {
    return apiClient.get<SportsEvent>(`/sports/tournaments/${id}`)
      .then((x: any) => this.mapEvent(x));
  },
  async getEventById(id: number): Promise<SportsEvent> {
    return apiClient.get<SportsEvent>(`/sports/events/${id}`)
      .then((x: any) => this.mapEvent(x));
  },

  /** GET /api/sports/events/by-uuid/{uuid} — public lookup for shareable registration links */
  async getEventByUuid(uuid: string): Promise<SportsEvent> {
    return apiClient.get<SportsEvent>(`/sports/events/by-uuid/${uuid}`)
      .then((x: any) => this.mapEvent(x));
  },

  /** GET /api/sports/community-residents/{userId}/family-members — safe family choices for community registration */
  async getCommunityResidentFamilyMembers(userId: number): Promise<SportsCommunityFamilyMember[]> {
    const normalize = (raw: any): SportsCommunityFamilyMember[] => {
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data) ? raw.data
        : Array.isArray(raw?.content) ? raw.content
        : Array.isArray(raw?.familyMembers) ? raw.familyMembers
        : Array.isArray(raw?.members) ? raw.members
        : [];
      return list
        .filter((m: any) => m && m.id != null)
        .map((m: any) => ({
          ...m,
          id: m.id,
          name: m.name || m.fullName || [m.firstName, m.lastName].filter(Boolean).join(" ") || "Family Member",
          relation: m.relation || m.relationship,
          dob: m.dob || m.dateOfBirth || m.birthDate,
          age: m.age ?? m.approxAge,
        }));
    };

    try {
      const primary = normalize(await apiClient.get<any>(`/sports/community-residents/${userId}/family-members`, { bypassCache: true } as any));
      if (primary.length > 0) return primary;
    } catch (err) {
      console.warn("Sports family-members endpoint failed, using generic family endpoints:", err);
    }
    try {
      return normalize(await familyService.getAdminFamilyMembers(userId));
    } catch {
      return [];
    }
  },

  /** GET /api/sports/tournament-list-map — lightweight list of tournament ID and Name */
  async getTournamentMap(communityId?: number): Promise<Array<{ id: number, name: string }>> {
    const url = communityId ? `/sports/tournament-list-map?communityId=${communityId}` : "/sports/tournament-list-map";
    return apiClient.get<Array<{ id: number, name: string }>>(url);
  },
  async getEventMap(communityId?: number): Promise<Array<{ id: number, name: string }>> {
    return this.getTournamentMap(communityId);
  },

  /** GET /api/sports/tournaments/{eventId}/confirmed-count — count of confirmed players */
  async getConfirmedCount(eventId: number): Promise<number> {
    return apiClient.get<number>(`/sports/tournaments/${eventId}/confirmed-count`);
  },

  /** PUT /api/sports/tournaments/{eventId}/committee — update committee member IDs */
  async updateCommittee(eventId: number, committeeIds: number[]): Promise<any> {
    return apiClient.put(`/sports/tournaments/${eventId}/committee`, committeeIds);
  },

  /** POST /api/tournaments — create a new sports tournament (saves Tournament record) */
  async createTournament(data: SportsTournamentRequest): Promise<SportsEvent> {
    return apiClient.post<SportsEvent>("/tournaments", data)
      .then((x: any) => this.mapEvent(x));
  },
  async createEvent(data: SportsEventRequest): Promise<SportsEvent> {
    return this.createTournament(data);
  },

  /** POST /api/sports/events — create a sports event only (no Tournament record) */
  async createSportsEvent(data: SportsEventRequest): Promise<SportsEvent> {
    return apiClient.post<SportsEvent>("/sports/events", data)
      .then((x: any) => this.mapEvent(x));
  },

  /** PUT /api/sports/tournaments/{id} — update tournament details (updates Tournament record) */
  async updateTournament(id: number, data: SportsTournamentRequest): Promise<SportsEvent> {
    return apiClient.put<SportsEvent>(`/sports/tournaments/${id}`, data)
      .then((x: any) => this.mapEvent(x));
  },
  async updateEvent(id: number, data: SportsEventRequest): Promise<SportsEvent> {
    return this.updateTournament(id, data);
  },

  /** PUT /api/sports/events/{id} — update sports event only (no Tournament record update) */
  async updateSportsEvent(id: number, data: SportsEventRequest): Promise<SportsEvent> {
    return apiClient.put<SportsEvent>(`/sports/events/${id}`, data)
      .then((x: any) => this.mapEvent(x));
  },

  /** DELETE /api/sports/tournaments/{id} — delete a tournament */
  async deleteTournament(id: number): Promise<void> {
    return apiClient.delete<void>(`/sports/tournaments/${id}`);
  },

  /** DELETE /api/sports/events/{id} — delete a specific sports event */
  async deleteSportsEvent(id: number): Promise<void> {
    return apiClient.delete<void>(`/sports/events/${id}`);
  },

  async deleteEvent(id: number): Promise<void> {
    return apiClient.delete<void>(`/sports/events/${id}`).catch((err: any) => {
      // Fallback for legacy single-event tournaments mapped under tournaments endpoint
      if (err?.response?.status === 404 || err?.status === 404) {
        return this.deleteTournament(id);
      }
      throw err;
    });
  },

  /** PUT /api/tournaments/{id}/status — update tournament status */
  async updateTournamentStatus(id: number, status: string): Promise<any> {
    return apiClient.put<any>(`/tournaments/${id}/status?status=${status}`).catch((err: any) => {
      if (err?.response?.status === 404 || err?.status === 404) {
        return apiClient.put<any>(`/sports/tournaments/${id}/status?status=${status}`);
      }
      throw err;
    });
  },
  async updateEventStatus(id: number, status: string): Promise<SportsEvent> {
    return apiClient.put<SportsEvent>(`/sports/events/${id}/status?status=${status}`)
      .then((x: any) => this.mapEvent(x));
  },
  async setCaptainNominationOpen(id: number, open: boolean): Promise<SportsEvent> {
    return apiClient.put<SportsEvent>(`/sports/events/${id}/captain-nominations?open=${open}`)
      .then((x: any) => this.mapEvent(x));
  },

  /** Close tournament registration: set status to REGISTRATION_CLOSED */
  async closeTournament(id: number): Promise<any> {
    return this.updateTournamentStatus(id, "REGISTRATION_CLOSED");
  },

  /** Complete tournament: set status to COMPLETED (completely closed) */
  async completeTournament(id: number): Promise<any> {
    return this.updateTournamentStatus(id, "COMPLETED");
  },

  /** Close sports event registration: set status to REGISTRATION_CLOSED */
  async closeSportsEvent(id: number): Promise<SportsEvent> {
    return this.updateEventStatus(id, "REGISTRATION_CLOSED");
  },

  /** Start / open sports event registration: set status to REGISTRATION_OPEN */
  async openSportsEvent(id: number): Promise<SportsEvent> {
    return this.updateEventStatus(id, "REGISTRATION_OPEN");
  },

  /** Batch update event status (PUT /api/sports/events/batch/status) */
  async batchUpdateEventStatus(eventIds: number[], status: string): Promise<SportsEvent[]> {
    if (!eventIds || eventIds.length === 0) return [];
    return apiClient.put<SportsEvent[]>("/sports/events/batch/status", { eventIds, status })
      .then((res: any) => (Array.isArray(res) ? res.map((x: any) => this.mapEvent(x)) : []))
      .catch(async (err: any) => {
        // Fallback to sequential/concurrent single updates if batch endpoint is not available
        if (err?.response?.status === 404 || err?.status === 404) {
          const results = await Promise.all(eventIds.map((id) => this.updateEventStatus(id, status)));
          return results;
        }
        throw err;
      });
  },

  /** Batch open sports events registration */
  async batchOpenSportsEvents(eventIds: number[]): Promise<SportsEvent[]> {
    return this.batchUpdateEventStatus(eventIds, "REGISTRATION_OPEN");
  },

  /** Batch close sports events registration */
  async batchCloseSportsEvents(eventIds: number[]): Promise<SportsEvent[]> {
    return this.batchUpdateEventStatus(eventIds, "REGISTRATION_CLOSED");
  },

  /** Batch delete sports events (POST /api/sports/events/batch/delete) */
  async batchDeleteSportsEvents(eventIds: number[]): Promise<void> {
    if (!eventIds || eventIds.length === 0) return;
    return apiClient.post<void>("/sports/events/batch/delete", { eventIds })
      .catch(async (err: any) => {
        if (err?.response?.status === 404 || err?.status === 404) {
          await Promise.all(eventIds.map((id) => this.deleteEvent(id)));
          return;
        }
        throw err;
      });
  },

  /** GET /api/sports/tournaments/closed — all REGISTRATION_CLOSED tournaments */
  async getClosedTournaments(): Promise<SportsEvent[]> {
    return apiClient.get<SportsEvent[]>("/sports/tournaments/closed")
      .then((res: any) => res.map((x: any) => this.mapEvent(x)));
  },
  async getClosedEvents(): Promise<SportsEvent[]> {
    return this.getClosedTournaments();
  },

  /** GET /api/sports/tournaments/completed — all COMPLETED tournaments */
  async getCompletedTournaments(): Promise<SportsEvent[]> {
    return apiClient.get<SportsEvent[]>("/sports/tournaments/completed")
      .then((res: any) => res.map((x: any) => this.mapEvent(x)));
  },
  async getCompletedEvents(): Promise<SportsEvent[]> {
    return this.getCompletedTournaments();
  },

  /** POST /api/sports/register — register authenticated user for a tournament */
  async registerForTournament(data: RegistrationRequest): Promise<TournamentRegistration> {
    if (!data.eventId) {
      throw new Error("Event ID is mandatory for registration.");
    }
    if (!data.dateOfBirth && (!data.age || data.age <= 0)) {
      throw new Error("Valid Date of Birth / Age is required to register.");
    }
    if (data.gender) {
      const g = String(data.gender).trim().toUpperCase();
      if (!["MALE", "FEMALE", "OTHER", "M", "F", "MEN", "WOMEN"].includes(g)) {
        throw new Error("Valid gender is required to register.");
      }
    }
    return apiClient.post<TournamentRegistration>("/sports/register", data);
  },
  /** POST /api/sports/register — register a saved family member for a tournament */
  async registerForFamilyMember(data: RegistrationRequest): Promise<TournamentRegistration> {
    if (data.familyMemberId == null || String(data.familyMemberId).trim() === "") {
      throw new Error("Family member is required for family registration.");
    }
    return this.registerForTournament(data);
  },
  /** POST /api/sports/register-others — register a community resident or their family member */
  async registerForOthers(data: RegistrationRequest): Promise<TournamentRegistration> {
    if (!data.eventId) {
      throw new Error("Event ID is mandatory for registration.");
    }
    if (data.participantUserId == null) {
      throw new Error("Select a community resident before registering for someone else.");
    }
    return apiClient.post<TournamentRegistration>("/sports/register-others", data);
  },
  async registerForEvent(data: RegistrationRequest): Promise<EventRegistration> {
    return this.registerForTournament(data);
  },

  /** DELETE /api/sports/register/{registrationId} — withdraw from a tournament */
  async withdraw(registrationId: number, reason?: string): Promise<void> {
    const qs = reason ? `?reason=${encodeURIComponent(reason)}` : "";
    return apiClient.delete<void>(`/sports/register/${registrationId}${qs}`);
  },

  /** GET /api/sports/tournaments/{eventId}/registrations — list all registrations for a tournament */
  async getTournamentRegistrations(eventId: number, latestOnly = false): Promise<TournamentRegistration[]> {
    const qs = latestOnly ? "?latestOnly=true" : "";
    const cacheKey = `${eventId}${qs}`;

    const inFlight = registrationsInFlight.get(cacheKey);
    if (inFlight) {
      return inFlight;
    }

    const requestPromise = apiClient
      .get<TournamentRegistration[]>(`/sports/tournaments/${eventId}/registrations${qs}`)
      .finally(() => {
        // Clear in-flight reference once settled so future calls fetch fresh data
        registrationsInFlight.delete(cacheKey);
      });

    registrationsInFlight.set(cacheKey, requestPromise);
    return requestPromise;
  },
  async getEventRegistrations(eventId: number, latestOnly = false): Promise<EventRegistration[]> {
    return this.getTournamentRegistrations(eventId, latestOnly);
  },

  /** GET /api/sports/events/registrations/batch?eventIds=... — single batch call across multiple events */
  async getRegistrationsBatch(eventIds: number[]): Promise<EventRegistration[]> {
    const uniqueIds = Array.from(new Set(eventIds.filter((id) => Number.isFinite(id))));
    if (uniqueIds.length === 0) return [];
    return apiClient.get<EventRegistration[]>(
      `/sports/events/registrations/batch?eventIds=${uniqueIds.join(",")}`
    );
  },

  /** GET /api/sports/tournaments/{tournamentId}/all-registrations — batch load registrations across events */
  async getAllTournamentRegistrations(
    tournamentId: number,
    eventIds?: number[],
    options?: { participantUserId?: number | string; summary?: boolean }
  ): Promise<TournamentRegistration[]> {
    const params = new URLSearchParams();
    if (eventIds && eventIds.length > 0) {
      params.set("eventIds", eventIds.join(","));
    }
    if (options?.participantUserId != null && String(options.participantUserId).trim() !== "") {
      params.set("participantUserId", String(options.participantUserId));
    }
    if (options?.summary) {
      params.set("summary", "true");
    }
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiClient.get<TournamentRegistration[]>(`/sports/tournaments/${tournamentId}/all-registrations${qs}`);
  },

  /** GET /api/sports/tournaments/{eventId}/registrations/{registrationId}/history — lazy load player registration history */
  async getRegistrationHistory(eventId: number, registrationId: number): Promise<TournamentRegistration[]> {
    return apiClient.get<TournamentRegistration[]>(`/sports/tournaments/${eventId}/registrations/${registrationId}/history`);
  },

  /** GET /api/sports/registrations/mine — list all registrations for the current user */
  async getMyRegistrations(): Promise<EventRegistration[]> {
    return apiClient.get<EventRegistration[]>("/sports/registrations/mine");
  },

  /** PUT /api/sports/registrations/{id}/confirm — confirm a registration */
  async confirmRegistration(registrationId: number): Promise<EventRegistration> {
    return apiClient.put<EventRegistration>(`/sports/registrations/${registrationId}/confirm`);
  },

  /** PUT /api/sports/registrations/{id}/reject — reject a registration (optional reason) */
  async rejectRegistration(registrationId: number, reason?: string): Promise<EventRegistration> {
    const url = reason
      ? `/sports/registrations/${registrationId}/reject?reason=${encodeURIComponent(reason)}`
      : `/sports/registrations/${registrationId}/reject`;
    return apiClient.put<EventRegistration>(url);
  },

  /** PUT /api/sports/registrations/{id}/nominate — nominate as captain */
  async nominateCaptain(registrationId: number, nominate: boolean, teamName?: string): Promise<EventRegistration> {
    let url = `/sports/registrations/${registrationId}/nominate?nominate=${nominate}`;
    if (teamName) url += `&teamName=${encodeURIComponent(teamName)}`;
    return apiClient.put<EventRegistration>(url);
  },

  /** PUT /api/sports/registrations/{id}/confirm-captain — confirm captaincy */
  async confirmCaptain(registrationId: number, confirm: boolean): Promise<EventRegistration> {
    return apiClient.put<EventRegistration>(`/sports/registrations/${registrationId}/confirm-captain?confirm=${confirm}`);
  },

  /** PUT /api/sports/registrations/{id}/partner-confirm — partner accepts or declines invitation */
  async respondToPartnerInvitation(registrationId: number, accept: boolean, reason?: string): Promise<EventRegistration> {
    const reasonParam = reason ? `&reason=${encodeURIComponent(reason)}` : "";
    return apiClient.put<EventRegistration>(`/sports/registrations/${registrationId}/partner-confirm?accept=${accept}${reasonParam}`);
  },

  /** GET /api/sports/registrations/partner-invitations — get partner invitations */
  async getPartnerInvitations(status?: string): Promise<EventRegistration[]> {
    const statusParam = status ? `?status=${status}` : "";
    return apiClient.get<EventRegistration[]>(`/sports/registrations/partner-invitations${statusParam}`);
  },

  /** PUT /api/sports/registrations/{id}/nominate-partner — nominate or update partner */
  async nominatePartner(
    registrationId: number,
    partnerUserId?: number | null,
    partnerFamilyMemberId?: number | null,
    autoConfirm?: boolean | null
  ): Promise<EventRegistration> {
    const params = new URLSearchParams();
    if (partnerUserId != null) params.set("partnerUserId", String(partnerUserId));
    if (partnerFamilyMemberId != null) params.set("partnerFamilyMemberId", String(partnerFamilyMemberId));
    if (autoConfirm != null) params.set("autoConfirm", String(autoConfirm));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiClient.put<EventRegistration>(`/sports/registrations/${registrationId}/nominate-partner${qs}`);
  },

  /** GET /api/sports/partner-pool/events/{eventId} — players looking for a partner */
  async getOpenPartnerPool(eventId: number): Promise<PartnerPoolEntry[]> {
    return apiClient.get<PartnerPoolEntry[]>(`/sports/partner-pool/events/${eventId}`);
  },

  /** PUT /api/sports/partner-pool/registrations/{id}/looking — join or leave the open pool */
  async setLookingForPartner(registrationId: number, value: boolean): Promise<PartnerPoolEntry> {
    return apiClient.put<PartnerPoolEntry>(`/sports/partner-pool/registrations/${registrationId}/looking?value=${value}`);
  },

  /** POST /api/sports/partner-pool/requests — ask to pair with an open pool entry */
  async createPartnerRequest(body: {
    targetRegistrationId: number;
    requesterFamilyMemberId?: number | null;
    message?: string;
  }): Promise<PartnerRequest> {
    return apiClient.post<PartnerRequest>("/sports/partner-pool/requests", body);
  },

  /** GET /api/sports/partner-pool/requests/mine — sent and received partner requests */
  async getMyPartnerRequests(): Promise<PartnerRequest[]> {
    return apiClient.get<PartnerRequest[]>("/sports/partner-pool/requests/mine");
  },

  /** GET /api/sports/partner-pool/requests/event/{eventId} — admin view of event requests */
  async getEventPartnerRequests(eventId: number): Promise<PartnerRequest[]> {
    return apiClient.get<PartnerRequest[]>(`/sports/partner-pool/requests/event/${eventId}`);
  },

  /** GET /api/sports/partner-pool/requests/summary — per-event request counts for analytics */
  async getPartnerRequestSummary(eventIds: number[]): Promise<PartnerRequestSummary[]> {
    if (!eventIds.length) return [];
    const params = new URLSearchParams({ eventIds: eventIds.join(",") });
    return apiClient.get<PartnerRequestSummary[]>(`/sports/partner-pool/requests/summary?${params.toString()}`);
  },

  /** PUT /api/sports/partner-pool/requests/{id}/respond — accepting pairs the players */
  async respondToPartnerRequest(requestId: number, accept: boolean, reason?: string): Promise<PartnerRequest> {
    const reasonParam = reason ? `&reason=${encodeURIComponent(reason)}` : "";
    return apiClient.put<PartnerRequest>(`/sports/partner-pool/requests/${requestId}/respond?accept=${accept}${reasonParam}`);
  },

  /** PUT /api/sports/partner-pool/requests/{id}/cancel — requester withdraws a request */
  async cancelPartnerRequest(requestId: number): Promise<PartnerRequest> {
    return apiClient.put<PartnerRequest>(`/sports/partner-pool/requests/${requestId}/cancel`);
  },

  /** POST /api/sports/register-team — register a team with multiple members */
  async registerTeam(data: {
    eventId: number;
    categoryId: number;
    teamName: string;
    logoEmoji?: string;
    logoUrl?: string;
    memberUserIds: number[];
    captainUserId?: number;
  }): Promise<EventRegistration[]> {
    return apiClient.post<EventRegistration[]>("/sports/register-team", data);
  },

  /** POST /api/sports/unregister-multi — batch withdraw registrations */
  async batchWithdraw(registrationIds: number[], reason?: string): Promise<{
    withdrawn: number[];
    failed: Array<{ registrationId: number; reason: string }>;
  }> {
    return apiClient.post("/sports/unregister-multi", { registrationIds, reason });
  },

  /** POST /api/sports/register-multi — batch register players */
  async batchRegister(registrations: RegistrationRequest[]): Promise<{
    registered: Array<{ registrationId: number; playerName: string; status: string }>;
    failed: Array<{ playerName: string; participantUserId?: number; familyMemberId?: number; reason: string }>;
  }> {
    return apiClient.post("/sports/register-multi", { registrations });
  },

  /** GET /api/sports/events/{eventId}/registration-status — get current user's registrations for an event */
  async getMyRegistrationStatusForEvent(eventId: number): Promise<EventRegistration[]> {
    return apiClient.get<EventRegistration[]>(`/sports/events/${eventId}/registration-status`);
  },
};
