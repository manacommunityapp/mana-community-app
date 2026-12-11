import { apiClient } from "../common/apiClient";
import { sportsMetaService } from "./sportsMetaService";
import { playerCategoryService } from "./playerCategoryService";
import { sportsEventService } from "./sportsEventService";
import type {
  SportMeta,
  PlayerCategory,
  SportsEvent,
  SportsEventRequest,
  RegistrationRequest,
  EventRegistration,
  SportsTournamentRequest,
  TournamentRegistration,
  SportsTournament,
} from "../../types/api";

export const sportsService = {
  // Sports Meta Service
  getSportsMeta: sportsMetaService.getSportsMeta,
  createSport: sportsMetaService.createSport,
  updateSport: sportsMetaService.updateSport,
  deleteSport: sportsMetaService.deleteSport,

  // Player Category Service
  getCategories: playerCategoryService.getCategories,
  createCategory: playerCategoryService.createCategory,
  updateCategory: playerCategoryService.updateCategory,
  deleteCategory: playerCategoryService.deleteCategory,

  // Sports Event / Tournaments Service
  mapEvent: sportsEventService.mapEvent,
  getOpenTournaments: sportsEventService.getOpenTournaments,
  getOpenEvents: sportsEventService.getOpenEvents,
  getAllOpenTournaments: sportsEventService.getAllOpenTournaments,
  getAllOpenEvents: sportsEventService.getAllOpenEvents,
  getMyTournaments: sportsEventService.getMyTournaments,
  getMyEvents: sportsEventService.getMyEvents,

  /** GET /api/tournaments/all — list of all tournaments (from tournament table via TournamentController) */
  async getAllTournaments(): Promise<SportsTournament[]> {
    return apiClient.get<SportsTournament[]>("/tournaments/all");
  },
  /** GET /api/sports/events/all — list of all events (ignored for now) */
  async getAllEvents(_includeInactive = false): Promise<SportsEvent[]> {
    return Promise.resolve([]);
  },

  /** GET /api/tournaments/community?communityId= — all tournaments for a community (via TournamentController) */
  async getCommunityTournaments(communityId?: number): Promise<SportsTournament[]> {
    const url = communityId ? `/tournaments/community?communityId=${communityId}` : `/tournaments/community`;
    return apiClient.get<SportsTournament[]>(url);
  },
  /** GET /api/sports/events/community?communityId= — all events for a specific community (via SportsController) */
  async getCommunityEvents(communityId: number, includeInactive = false): Promise<SportsEvent[]> {
    const suffix = includeInactive ? "&includeInactive=true" : "";
    return apiClient.get<SportsEvent[]>(`/sports/events/community?communityId=${communityId}${suffix}`)
      .then((res: any) => res.map((x: any) => sportsEventService.mapEvent(x)));
  },

  getTournamentById: sportsEventService.getTournamentById,
  getEventById: sportsEventService.getEventById,
  getEventByUuid: sportsEventService.getEventByUuid,
  getCommunityResidentFamilyMembers: sportsEventService.getCommunityResidentFamilyMembers,
  getRegistrationDetails: sportsEventService.getRegistrationDetails,
  getTournamentMap: sportsEventService.getTournamentMap,
  getEventMap: sportsEventService.getEventMap,
  getConfirmedCount: sportsEventService.getConfirmedCount,
  updateCommittee: sportsEventService.updateCommittee,
  createTournament: sportsEventService.createTournament,
  createEvent: sportsEventService.createEvent,
  createSportsEvent: sportsEventService.createSportsEvent,
  updateTournament: sportsEventService.updateTournament,
  updateEvent: sportsEventService.updateEvent,
  updateSportsEvent: sportsEventService.updateSportsEvent,
  deleteTournament: sportsEventService.deleteTournament,
  deleteEvent: sportsEventService.deleteEvent,
  deleteSportsEvent: sportsEventService.deleteSportsEvent,
  updateTournamentStatus: sportsEventService.updateTournamentStatus,
  updateEventStatus: sportsEventService.updateEventStatus,
  setCaptainNominationOpen: sportsEventService.setCaptainNominationOpen,
  closeTournament: sportsEventService.closeTournament,
  completeTournament: sportsEventService.completeTournament,
  closeSportsEvent: sportsEventService.closeSportsEvent,
  openSportsEvent: sportsEventService.openSportsEvent,
  batchUpdateEventStatus: sportsEventService.batchUpdateEventStatus.bind(sportsEventService),
  batchOpenSportsEvents: sportsEventService.batchOpenSportsEvents.bind(sportsEventService),
  batchCloseSportsEvents: sportsEventService.batchCloseSportsEvents.bind(sportsEventService),
  batchDeleteSportsEvents: sportsEventService.batchDeleteSportsEvents.bind(sportsEventService),
  getClosedTournaments: sportsEventService.getClosedTournaments,
  getClosedEvents: sportsEventService.getClosedEvents,
  getCompletedTournaments: sportsEventService.getCompletedTournaments,
  getCompletedEvents: sportsEventService.getCompletedEvents,
  registerForTournament: sportsEventService.registerForTournament,
  registerForFamilyMember: sportsEventService.registerForFamilyMember,
  registerForOthers: sportsEventService.registerForOthers,
  registerForEvent: sportsEventService.registerForEvent,
  withdraw: sportsEventService.withdraw,
  getTournamentRegistrations: sportsEventService.getTournamentRegistrations,
  getAllTournamentRegistrations: sportsEventService.getAllTournamentRegistrations,
  getEventRegistrations: sportsEventService.getEventRegistrations,
  getRegistrationHistory: sportsEventService.getRegistrationHistory,
  getMyRegistrations: sportsEventService.getMyRegistrations,
  confirmRegistration: sportsEventService.confirmRegistration,
  rejectRegistration: sportsEventService.rejectRegistration,
  nominateCaptain: sportsEventService.nominateCaptain,
  confirmCaptain: sportsEventService.confirmCaptain,
  respondToPartnerInvitation: sportsEventService.respondToPartnerInvitation,
  getPartnerInvitations: sportsEventService.getPartnerInvitations,
  nominatePartner: sportsEventService.nominatePartner,
  batchWithdraw: sportsEventService.batchWithdraw.bind(sportsEventService),
  batchRegister: sportsEventService.batchRegister.bind(sportsEventService),
  getMyRegistrationStatusForEvent: sportsEventService.getMyRegistrationStatusForEvent,
  async getScheduleStats(): Promise<{ totalGames: number; liveNow: number; upcoming: number; completed: number }> {
    return apiClient.get<{ totalGames: number; liveNow: number; upcoming: number; completed: number }>("/sports/schedule/stats");
  },
};
