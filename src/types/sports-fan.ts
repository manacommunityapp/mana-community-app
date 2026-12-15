export type PickSide = "TEAM_A" | "TEAM_B";
export type PickStatus = "PENDING" | "WON" | "LOST" | "VOID";

export interface FanPickRequest {
  matchId: number;
  pickedSide: PickSide;
  powerPick: boolean;
  playerPick?: string;
  scoreCall?: string;
  pollAnswer?: string;
}

export interface FanPickResponse {
  id: number;
  matchId: number;
  matchTitle: string;
  tournamentName: string;
  pickedSide: PickSide;
  pickedTeamId?: number | null;
  pickedTeamName?: string | null;
  powerPick: boolean;
  playerPick?: string | null;
  scoreCall?: string | null;
  pollAnswer?: string | null;
  status: PickStatus;
  pointsAwarded: number;
  createdAt: string;
  resolvedAt?: string | null;
}

export interface SquadAppearanceCell {
  played: boolean;
  runs?: number;
  balls?: number;
  wickets?: number;
  overs?: string;
}

export interface SquadAppearancePlayer {
  playerName: string;
  teamName: string;
  matchesPlayed: number;
  appearances: Record<number, SquadAppearanceCell>;
}

export interface SquadAppearanceMatch {
  matchId: number;
  matchNumber?: number | null;
  teamA: string;
  teamB: string;
  status: string;
  manOfMatch?: string | null;
}

export interface SquadAppearanceGridResponse {
  configId: number;
  matches: SquadAppearanceMatch[];
  players: SquadAppearancePlayer[];
}

export interface MatchPollOptionResult {
  option: string;
  votes: number;
  percent: number;
}

export interface MatchPollResponse {
  question: string;
  options: MatchPollOptionResult[];
  totalVotes: number;
  myVote?: string | null;
  custom: boolean;
}

export interface FanMatchCard {
  matchId: number;
  tournamentName: string;
  sportName: string;
  sportIcon?: string | null;
  roundLabel: string;
  teamAId?: number | null;
  teamAName: string;
  teamBId?: number | null;
  teamBName: string;
  scheduledAt?: string | null;
  status: string;
  winnerSide?: PickSide | null;
  winnerName?: string | null;
  scoreTeamA?: string | null;
  scoreTeamB?: string | null;
  totalPicks: number;
  teamAPicks: number;
  teamBPicks: number;
  teamAPercent: number;
  teamBPercent: number;
  powerPickCount: number;
  canPick: boolean;
  myPick?: FanPickResponse | null;
  matchPoll?: MatchPollResponse | null;
}

export interface FanBadge {
  badgeCode: string;
  badgeName: string;
  badgeDescription: string;
  badgeIcon: string;
  rarity: "common" | "rare" | "epic" | "legendary" | string;
  earned: boolean;
  earnedAt?: string | null;
}

export interface FanLeaderboardEntry {
  rank: number;
  userId: number;
  userName: string;
  flatNo?: string | null;
  totalPoints: number;
  totalPicks: number;
  correctPicks: number;
  accuracyPct: number;
  currentStreak: number;
  bestStreak: number;
  powerPicksWon: number;
  badges: FanBadge[];
  currentUser: boolean;
}

export interface FanProfile {
  rank: number;
  totalFans: number;
  totalPoints: number;
  totalPicks: number;
  correctPicks: number;
  accuracyPct: number;
  currentStreak: number;
  bestStreak: number;
  powerPicksUsedThisWeek: number;
  powerPicksRemainingThisWeek: number;
  powerPicksWon: number;
  badges: FanBadge[];
  recentPicks: FanPickResponse[];
}
