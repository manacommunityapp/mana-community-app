export interface SportsTournamentEvent {
  id: number;
  name: string;
  sport?: { id: number; name: string } | null;
  venue?: { id: number; name: string; address?: string } | null;
  eventDateStart?: string | null;
  eventDateEnd?: string | null;
  status?: string | null;
  registeredCount?: number | null;
  maxParticipants?: number | null;
}

export interface SportsTournamentSummary {
  id: number;
  name: string;
  communityId?: number;
  communityName?: string | null;
  description?: string | null;
  eventDateStart?: string | null;
  eventDateEnd?: string | null;
  registrationDateStart?: string | null;
  registrationDateEnd?: string | null;
  registrationStatus?: string | null;
  sportsEvents?: SportsTournamentEvent[] | null;
}

export interface SportsCoachSummary {
  id: number;
  name: string;
  bio?: string | null;
  experienceYears?: number | null;
  hourlyRate?: number | null;
  rating?: number | null;
  reviewCount?: number | null;
}

export interface SportsBatchSummary {
  id: number;
  name: string;
  coachId?: number | null;
  coachName?: string | null;
  venueName?: string | null;
  sport?: string | null;
  skillLevel?: string | null;
  ageGroup?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  maxCapacity?: number | null;
  currentEnrolled?: number | null;
  startDate?: string | null;
}

export interface SportsTrainerSlot {
  id: number;
  trainerId: number;
  trainerName?: string | null;
  sport?: string | null;
  slotDate: string;
  startTime: string;
  endTime: string;
  slotType?: string | null;
  maxCapacity?: number | null;
  bookedCount?: number | null;
  venueName?: string | null;
  price?: number | null;
  status?: string | null;
}

export interface CommunitySportsTrainer {
  id: number;
  fullName: string;
  sport?: string | null;
  bio?: string | null;
  experienceYears?: number | null;
  ageGroupsCoached?: string | null;
  status?: string | null;
}

export interface SportsTrainerApplication extends CommunitySportsTrainer {
  certBody?: string | null;
  certYear?: number | null;
}

export type SportsTrainerReviewStatus = 'APPROVED' | 'REJECTED';

export interface SportsPlayerProfile {
  userId: number;
  name: string;
  communityRating: number;
  ratingCount: number;
  totalMatches: number;
  totalTrophies: number;
  sportStats: Array<{ sport: string; matchesPlayed: number; wins: number; losses: number; draws: number; winRate: number; tournaments: number; trophies: number }>;
  badges: Array<{ id: string; name: string; description: string; rarity: string; isEarned: boolean; earnedAt?: string | null }>;
  recentMatches: Array<{ matchId: number; result: string; sport: string; date: string }>;
}

export interface KarateProgramSummary {
  id: number;
  name: string;
  status: string;
}

export interface KarateBatchSummary {
  id: number;
  name: string;
  status: string;
  startDate: string;
  classTime?: string | null;
  venue?: string | null;
}

export interface KarateAttendanceSummary {
  batchId: number;
  batchName: string;
  totalEnrolled: number;
  enrollees: Array<{
    userId: number;
    userName: string;
    classesAttended: number;
    totalClasses: number;
    attendancePct: number;
    lowAttendanceAlert: boolean;
  }>;
}
