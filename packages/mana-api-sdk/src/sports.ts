import type { CommunitySportsTrainer, KarateAttendanceSummary, KarateBatchSummary, KarateProgramSummary, SportsBatchSummary, SportsCoachSummary, SportsPlayerProfile, SportsTournamentSummary, SportsTrainerSlot, SportsTrainerApplication, SportsTrainerReviewStatus } from '@manacommunityapp/types';
import type { ApiClient } from './http';

export interface SportsPortalApi {
  getCommunityTournaments(sport?: string, status?: string): Promise<SportsTournamentSummary[]>;
  getCoaches(): Promise<SportsCoachSummary[]>;
  getBatches(): Promise<SportsBatchSummary[]>;
  getCommunitySessions(date?: string, sport?: string): Promise<SportsTrainerSlot[]>;
  getCommunityTrainers(): Promise<CommunitySportsTrainer[]>;
  getKaratePrograms(): Promise<KarateProgramSummary[]>;
  getKarateBatches(programId: number): Promise<KarateBatchSummary[]>;
  getKarateAttendance(batchId: number): Promise<KarateAttendanceSummary>;
  getTrainerApplications(): Promise<SportsTrainerApplication[]>;
  reviewTrainer(id: number, status: SportsTrainerReviewStatus, rejectionReason?: string): Promise<SportsTrainerApplication>;
  getMyPlayerProfile(): Promise<SportsPlayerProfile>;
}

export function createSportsPortalApi(client: ApiClient): SportsPortalApi {
  return {
    getCommunityTournaments: (sport, status) => client.get('/tournaments/community', { params: { sport, status } }),
    getCoaches: () => client.get('/sports/vendor/coaching/coaches'),
    getBatches: () => client.get('/sports/vendor/coaching/batches'),
    getCommunitySessions: (date, sport) => client.get('/sports/trainer-slots', { params: { date, sport } }),
    getCommunityTrainers: () => client.get('/sports/trainers'),
    getKaratePrograms: () => client.get('/sports/karate/programs'),
    getKarateBatches: (id) => client.get(`/sports/karate/programs/${id}/batches`),
    getKarateAttendance: (id) => client.get(`/sports/karate/batches/${id}/attendance`),
    getTrainerApplications: () => client.get('/sports/trainers/admin'),
    reviewTrainer: (id, status, rejectionReason) => client.patch(`/sports/trainers/${id}/status`, { status, rejectionReason }),
    getMyPlayerProfile: () => client.get('/sports/badge/players/me'),
  };
}
