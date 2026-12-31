// ─── Auth ────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  /** Email address or 10-digit mobile number. */
  identifier: string;
  password?: string;
  encryptedPassword?: string;
}


export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  inviteCode: string;
  password: string;
  dateOfBirth?: string; // yyyy-MM-dd (optional)
  gender: string; // MALE | FEMALE | OTHER
  aadharNumber?: string;
  flatNo?: string;
  block?: string;
  userType?: string; // Owner | Tenant
  occupancyStatus?: string; // Owner | Tenant | Staff
  residentType?: string; // Resident | Non-Resident | Guest
  emailOtpCode: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  otpCode: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  success: boolean;
  message: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword?: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  message: string;
}

export interface AuthResponse {
  userId: string;
  message: string;
  token?: string;
  refreshToken?: string;
  fullName?: string;
  email?: string;
  gender?: string;
  role?: string;
  roles?: string[];
  permissions?: string[];
  communityId?: number;
  towerId?: number;
  flatId?: number;
  tower?: string;
  block?: string;
  flatNo?: string;
  dateOfBirth?: string;
  enabledModules?: string[];
  occupancyStatus?: string;
  userType?: string;
  residentType?: string;
}

export type GovtIdType = "AADHAAR" | "VOTER_ID" | "DRIVING_LICENCE";

export interface KycRequest {
  govtIdType: GovtIdType;
  govtIdNumber: string;
  docType: string;
  s3Key: string;
  s3KeyBack?: string;
  addressOnDocument?: string;
  dobOnDocument?: string;
  nameOnDocument?: string;
  consentGiven: boolean;
}

// ─── Sports ──────────────────────────────────────────────────────────────────

export interface SportMeta {
  id: number;
  name: string;
  iconUrl?: string;
  icon?: string;
  communityId?: number;
  community?: CommunityResponse;
  active: boolean;
  minAge?: number;
  maxAge?: number;
  minPlayers?: number;
  maxPlayers?: number;
  gender?: string;
  playersBorn?: string;
  formats?: MatchFormat[];
  tournamentType?: string;
}

export type PlayerCategoryType = "MENS" | "WOMENS" | "BOYS" | "GIRLS" | "KIDS" | "SENIORS" | "MIXED";

export interface PlayerCategory {
  id: number;
  name: string;
  categoryType: string;       // MENS, WOMENS, BOYS, GIRLS, KIDS, SENIORS, MIXED
  description?: string;
  minAge: number;
  maxAge: number;
  gender: string;          // MALE, FEMALE, ALL
  type?: string;           // DEFAULT, USER, VENDOR
  communityId?: number;
}

export interface BlockFloorResponse {
  floor: number;
  flats: string[];
}

export interface BlockConfigResponse {
  blockName: string;
  totalFloors: number;
  flatsPerFloor: number;
  totalFlats: number;
  floors?: BlockFloorResponse[];
}

export interface BlockConfigRequest {
  blockName: string;
  totalFloors: number;
  flatsPerFloor: number;
}

export interface CommunityResponse {
  id: number;
  name: string;
  code?: string;
  type: string;
  inviteCode?: string;
  city?: string;
  state?: string;
  area?: string;
  subtype?: string;
  active?: boolean;
  enabledModules?: string[];
  blockConfigs?: BlockConfigResponse[];
}

export type Community = CommunityResponse;

export interface AppUser {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  kycStatus: string;
  flatNumber?: string;
  flatNo?: string;
  gender?: string;
  community?: Community;
}

export type EventStatus =
  | "DRAFT"
  | "REGISTRATION_OPEN"
  | "REGISTRATION_CLOSED"
  | "LIVE"
  | "COMPLETED"
  | "CANCELLED";

export type MatchFormat = "SINGLES" | "DOUBLES" | "MIXED_DOUBLES" | "TEAM";
export type TournamentType = "KNOCKOUT" | "ROUND_ROBIN" | "LEAGUE" | "KNOCKOUT_SINGLE" | "KNOCKOUT_DOUBLE" | "GROUP_PLAYOFF" | "CUSTOM";

export interface Court {
  id?: string;
  name: string;
  color: string;
  openingTime?: string;
  closingTime?: string;
}

export interface EventContact {
  id?: number;
  name: string;
  title?: string;
  number: string;
  email: string;
}

export interface Venue {
  id: number;
  name: string;
  address?: string;
  city?: string;
  area?: string;
  mapLink?: string;
  capacity?: number;
  venueType?: string;
  venueCategory?: string;
  openingTime?: string;
  closingTime?: string;
  courts?: Court[];
  contactName?: string;
  contactNumber?: string;
  contactEmail?: string;
  contactTitle?: string;
  contactId?: number;
  contacts?: EventContact[];
  pinCode?: string;
  communityId?: number;
  communityName?: string;
}

export interface Sponsor {
  id?: number;
  category: string;
  name: string;
  url?: string;
}

export interface SportsEvent {
  id: number;
  /** Public, non-sequential id used in shareable registration links. */
  uuid?: string;
  name: string;
  sportName?: string;
  categoryName?: string;
  venueName?: string;
  sport?: SportMeta;
  community?: Community;
  eventDateStart: string; // LocalDate → string
  eventDateEnd: string;
  registrationDateEnd?: string;
  isRegistrationOpen?: boolean;
  venue?: Venue;
  maxParticipants?: number;
  registeredCount?: number;
  registrationStatus?: EventStatus;
  tournament?: any;
  format?: MatchFormat[];
  tournamentType?: TournamentType;
  categories?: PlayerCategory[];
  sponsors?: Sponsor[];
  createdBy?: AppUser;
  createdAt?: string;
  updatedAt?: string;
  auctionStatus?: string;
  auctionEnabled?: boolean;
  captainNominationOpen?: boolean;
  contactName?: string;
  contactNumber?: string;
  contactEmail?: string;
  contactId?: number;
  contactTitle?: string;
  contacts?: EventContact[];
  otherContacts?: { title: string; name: string; detail: string; }[];
  bannerImage?: string;
  tournamentLevel?: "Standard" | "Professional" | "Premium";
  description?: string;
  allowAdminChat?: boolean;
  startTime?: string;
  dueTime?: string;
  minPlayers?: number;
  maxPlayers?: number;
  /** Optional explicit target number of teams; analytics derives one when unset. */
  requiredTeams?: number | null;
  gender?: string;
  playersBorn?: string;
  disputeCommitteeIds?: string | number[] | (string | number)[];
  status?: string;
  /** When true, self-registrations require organiser confirmation (land PENDING). */
  adminApprovalRequired?: boolean;
  /** When true, mixed doubles events enforce complementary genders (1 Male + 1 Female). */
  mandatoryMixedDoubles?: boolean;
  minAge?: number | null;
  maxAge?: number | null;
  allowHigherAgeCategory?: boolean;
  scheduleSummary?: {
    scheduleConfigured?: boolean;
    configId?: number | null;
    configStatus?: string | null;
    totalMatches?: number;
    draftMatches?: number;
    scheduledMatches?: number;
    liveMatches?: number;
    completedMatches?: number;
    nextMatchAt?: string | null;
  };
  operationalPhase?: string;
}

export interface SportsEventRequest {
  name: string;
  sportId: number;
  communityId: number;
  eventDateStart: string;
  eventDateEnd: string;
  venueId?: number;
  maxParticipants?: number;
  format?: string[];
  tournamentType?: string;
  categoryIds?: number[];
  contactName?: string;
  contactNumber?: string;
  contactEmail?: string;
  otherContacts?: { title: string; name: string; detail: string; }[];
  auctionEnabled?: boolean;
  captainNominationOpen?: boolean;
  bannerImage?: string;
  tournamentLevel?: "Standard" | "Professional" | "Premium";
  description?: string;
  allowAdminChat?: boolean;
  startTime?: string;
  dueTime?: string;
  minPlayers?: number;
  maxPlayers?: number;
  requiredTeams?: number;
  gender?: string;
  playersBorn?: string;
  sponsors?: Sponsor[];
  minAge?: number;
  maxAge?: number;
  notifications?: NotificationScheduleRequest[];
  eventId?: number;
  sportsEventIds?: number[];
  adminApprovalRequired?: boolean;
  mandatoryMixedDoubles?: boolean;
  tournamentId?: number;
}

export interface NotificationScheduleRequest {
  id?: string;
  label?: string;
  offset: number;
  enabled: boolean;
  title: string;
  body: string;
  recipients?: string[];
  overrideChannels?: string[];
  priority?: string;
  isCustom?: boolean;
}

export interface RegistrationRequest {
  eventId: number;
  categoryId: number;
  matchType: string;
  role?: string;
  age?: number;
  gender?: string;
  dateOfBirth?: string;
  matches?: number;
  runs?: number;
  wickets?: number;
  strikeRate?: number;
  avgScore?: number;
  partnerUserId?: number | null;
  partnerFamilyMemberId?: number | string | null;
  /** True when a solo doubles entry opts into the open partner pool. */
  lookingForPartner?: boolean;
  captainNomination?: boolean;
  proposedTeamName?: string;
  playerName?: string;
  email?: string;
  relation?: string;
  flatNumber?: string;
  familyMemberId?: number | string | null;
  /** Community resident selected as the participant for Register Others. */
  participantUserId?: number;
  cricHeroesUrl?: string;
  /** Google reCAPTCHA token (only verified when the backend feature is enabled). */
  recaptchaToken?: string;
}

export interface EventRegistration {
  id: number;
  event?: SportsEvent;
  user?: AppUser;
  category?: PlayerCategory;
  status: "PENDING" | "REGISTERED" | "CONFIRMED" | "WITHDRAWN" | "REJECTED";
  playerName?: string;
  email?: string;
  relation?: string;
  flatNumber?: string;
  age?: number;
  gender?: string;
  role?: string;
  cricHeroesUrl?: string;
  verifiedAt?: string;
  /** Optional skill rating used for balanced knockout pairing (Rule 6). */
  rating?: number | null;
  captainNomination?: boolean;
  captainConfirmation?: boolean;
  proposedTeamName?: string;
  seed?: number | null;
  registeredAt?: string;
  phone?: string;
  registrationSource?: "MANA_APP" | "GOOGLE_FORMS" | "ADMIN_IMPORT" | "OFFLINE";
  externalResponseId?: string;
  externalFormId?: number;
  isExternalGuest?: boolean;
  matchFormat?: string;
  matchType?: string;
  partner?: { id?: number; fullName?: string; name?: string; email?: string; phone?: string; flatNo?: string };
  partnerFamilyMember?: { id?: number; name?: string; relation?: string; gender?: string; age?: number; user?: { flatNo?: string; phone?: string; id?: number; fullName?: string } };
  partnerUserId?: number | null;
  partnerFamilyMemberId?: number | string | null;
  partnerName?: string;
  partnerPhone?: string;
  partnerFlatNumber?: string;
  partnerStatus?: string;
  partnerConfirmationStatus?: string;
  partnerDeclineReason?: string;
  /** True when this solo doubles entry is in the open partner pool. */
  lookingForPartner?: boolean;
  familyMember?: { id?: number; name?: string; relation?: string; gender?: string; age?: number };
  familyMemberId?: number | string | null;
  notes?: string;
}

export interface PartnerPoolEntry {
  registrationId: number;
  eventId: number | null;
  eventName: string | null;
  sportName: string | null;
  playerName: string;
  flatNumber: string | null;
  gender: string | null;
  age: number | null;
  categoryName: string | null;
  matchType: string | null;
  registeredAt: string | null;
  pendingRequests: number;
  requestSent: boolean;
}

export interface PartnerRequest {
  id: number;
  eventId: number | null;
  eventName: string | null;
  sportName: string | null;
  targetRegistrationId: number | null;
  targetPlayerName: string;
  targetFlatNumber: string | null;
  targetGender: string | null;
  requesterUserId: number | null;
  requesterFamilyMemberId: number | null;
  requesterName: string;
  requesterFlatNumber: string | null;
  requesterGender: string | null;
  requesterIsFamilyMember: boolean;
  message: string | null;
  status: "REQUESTED" | "ACCEPTED" | "DECLINED" | "CANCELLED" | "EXPIRED";
  declineReason: string | null;
  createdAt: string | null;
  respondedAt: string | null;
  expiresAt: string | null;
  canRespond: boolean;
  canCancel: boolean;
  outgoing: boolean;
}

/** Per-event partner-request counts used by the analytics dashboard. */
export interface PartnerRequestSummary {
  eventId: number;
  pendingRequests: number;
  acceptedRequests: number;
  declinedRequests: number;
  cancelledRequests: number;
  expiredRequests: number;
  totalRequests: number;
}

export interface SportsPlayerRanking {
  id: number;
  player: { id: number; fullName: string; email?: string; flatNo?: string; avatarUrl?: string };
  sport: { id: number; name: string; icon?: string };
  communityId: number;
  rank?: number | null;
  rating?: number | null;
  source: "MANUAL" | "COMPUTED";
  season: string;
  notes?: string | null;
}

export interface SportsPlayerRankingRequest {
  userId: number;
  sportId: number;
  communityId: number;
  rank?: number | null;
  rating?: number | null;
  season?: string;
  notes?: string | null;
}

export interface SportsTournament {
  id: number;
  name: string;
  event?: SportsEvent;
  format?: string[];
  tournamentType?: string;
  createdAt?: string;
  updatedAt?: string;
  communityId?: number;
  communityName?: string;
  description?: string;
  maxParticipants?: number;
  eventDateStart?: string;
  eventDateEnd?: string;
  registrationDateStart?: string;
  registrationDateEnd?: string;
  startTime?: string;
  dueTime?: string;
  bannerImage?: string;
  contactId?: number;
  contactName?: string;
  contactNumber?: string;
  contactEmail?: string;
  contactTitle?: string;
  contacts?: EventContact[];
  otherContacts?: { title: string; name: string; detail: string; }[] | string;
  allowAdminChat?: boolean;
  registrationStatus?: string;
  sportsEvents?: SportsEvent[];
  sponsors?: Sponsor[];
  rules?: string;
  venueName?: string;
  venue?: Venue;
}

export type SportsTournamentRequest = SportsEventRequest;
export type TournamentRegistration = EventRegistration;
export type SportsEventRegistration = EventRegistration;

// ─── Auction ─────────────────────────────────────────────────────────────────

export type PlayerStatus = "UNSOLD" | "SOLD" | "RETAINED" | "QUEUE" | "active" | "next" | "queue" | "SELLING" | "PASSED" | "QUEUED" | "WITHDRAWN";

export interface CricHeroesStats {
  batting?: { innings: number; runs: number; average: number; strikeRate: number; highestScore: string; fifties: number; hundreds: number; fours: number; sixes: number };
  bowling?: { innings: number; overs: number; wickets: number; economy: number; average: number; bestFigures: string; maidens: number; threeWickets: number; fiveWickets: number };
  fielding?: { catches: number; stumpings: number; runOuts: number };
}

export interface AuctionPlayer {
  id: number;
  name: string; // mapped from playerName
  initials?: string;
  role?: string; // mapped from playerRole
  category?: string;
  age?: number;
  basePrice?: number;
  statsJson?: string;
  matches?: number;
  innings?: number;
  runs?: number;
  avgScore?: number;
  wickets?: number;
  strikeRate?: number;
  economy?: number;
  bestBowling?: string;
  status: PlayerStatus;
  assignedTeam?: AuctionTeam;
  soldPrice?: number;
  queueOrder?: number;
  cricHeroesId?: string;
  cricHeroesUrl?: string;
  verifiedAt?: string;
  /** Link to the player's profile picture; absent when initials are shown. */
  profilePicUrl?: string | null;
  /** Block and flat of the player's household, e.g. "Block B, Flat 1008". */
  flatNumber?: string | null;
}

export interface AuctionTeam {
  id: number;
  teamName: string;
  name?: string;
  ownerName?: string;
  ownerUser?: AppUser;
  captainUser?: AppUser;
  colorHex?: string;
  color?: string;
  logoUrl?: string | null;
  emoji?: string;
  totalBudget: number;
  budget: number;
  remainingBudget: number;
  reservedBudget?: number;
  availableBudget?: number;
  spent: number;
  rtmCardsRemaining?: number;
  captainNomination: boolean;
  captainConfirmation: boolean;
  eventId: number;
  /** Event-registration record backing an event-level captain nomination, when available. */
  sourceRegistrationId?: number;
  configId?: number;
  players?: Array<{
    id?: number | string;
    playerId?: number | string;
    userId?: number | string;
    name?: string;
    playerName?: string;
    role?: string;
    playerRole?: string;
    soldPrice?: number;
    category?: string;
    status?: string;
    jerseyNumber?: number | string;
    flatNumber?: string;
  }>;
}

export interface BidRequest {
  configId: number;
  playerId: number;
  teamId: number;
  bidAmount: number;
  isRtm?: boolean;
}

export interface AuctionBid {
  id: number;
  amount: number; // mapped from bidAmount
  player?: AuctionPlayer;
  team?: AuctionTeam;
  createdAt?: string; // mapped from bidAt
}

export interface AuctionBidResponse {
  id: number;
  configId: number;
  playerId: number;
  teamId: number;
  teamName: string;
  bidAmount: number;
  incrementUsed: number;
  isRtm: boolean;
  bidByUserId?: number;
  bidAt: string;
}

export interface AuctionEvent {
  type: 'BID_PLACED' | 'PLAYER_PICKED' | 'PLAYER_SOLD' | 'PLAYER_PASSED' | 'PLAYER_WITHDRAWN' | 'PLAYER_UNDONE' | 'AUCTION_RESET' | 'STATUS_CHANGED';
  payload: any;
  timestamp: string;
}

export interface AuctionUndoResponse {
  undoLogId: number;
  undoneLogId: number;
  undoneAction: 'BID_PLACED' | 'PLAYER_SOLD' | 'PLAYER_PASSED';
  playerId: number;
  playerName: string;
  rtmTeamId?: number | null;
  rtmCardRestored: boolean;
  currentPlayer: PlayerWithBidResponse;
}

export interface AuctionActionHistoryEntry {
  id: number;
  action: string;
  playerId?: number | null;
  playerName?: string | null;
  teamId?: number | null;
  teamName?: string | null;
  amount?: number | null;
  performedBy?: string | null;
  notes?: string | null;
  loggedAt: string;
}

export interface AuctionTeamSummary {
  teamId: number;
  teamName: string;
  playerCount: number;
  totalSpent: number;
  remainingBudget: number;
}

export interface PlayerWithBidResponse {
  playerId: number;
  playerName: string;
  category: string;
  playerRole: string;
  age: number;
  basePrice: number;
  statsJson: string;
  innings?: number;
  bestBowling?: string;
  cricHeroesId?: string;
  cricHeroesUrl?: string;
  verifiedAt?: string;
  currentBid: number;
  nextBid: number;
  nextIncrement: number;
  currentBidTeamName: string;
  queueOrder: number;
  status: string;
  profilePicUrl?: string | null;
  /** Block and flat of the player's household, e.g. "Block B, Flat 1008". */
  flatNumber?: string | null;
}

export interface AuctionStatsResponse {
  totalPlayers: number;
  soldPlayers: number;
  queuedPlayers: number;
  totalTeams: number;
  totalBudget: number;
  totalSpent: number;
}

export interface SoldPlayerRequest {
  playerId: number;
  teamId: number;
  rtmUsed?: boolean;
}

export interface AuctionPlayerRequest {
  playerName: string;
  category: string;
  playerRole?: string;
  age?: number;
  basePrice: number;
  matches?: number;
  innings?: number;
  runs?: number;
  wickets?: number;
  strikeRate?: number;
  economy?: number;
  avgScore?: number;
  bestBowling?: string;
  cricHeroesUrl?: string;
  notes?: string;
}

export interface AuctionTeamRequest {
  configId: number;
  teamName: string;
  ownerName: string;
  ownerUserId?: number;
  colorHex?: string;
  totalBudget: number;
  logoUrl?: string;
  logoEmoji?: string;
}

export interface AuctionConfigRequest {
  sportId: number;
  eventId?: number;
  seasonName: string;
  auctionFormat: string;
  totalTeams: number;
  totalPlayers: number;
  budgetPerTeam: number;
  basePrice: number;
  bidIncrementDefault: number;
  bidIncrementThreshold: number;
  bidIncrementAbove: number;
  bidTimerSeconds: number;
  rtmEnabled?: boolean;
  unsoldRule?: string;
  categories?: string[];
  committeeMembers?: string[];
  /** Players every team must have before any team may buy more. 0 turns it off. */
  squadLimit?: number;
}

export interface AuctionConfigResponse {
  id: number;
  sportId?: number;
  communityId?: number;
  eventId?: number;
  eventName?: string;
  sportName: string;
  seasonName: string;
  auctionFormat: string;
  totalTeams: number;
  totalPlayers: number;
  budgetPerTeam: number;
  basePrice: number;
  bidIncrementDefault: number;
  bidIncrementThreshold: number;
  bidIncrementAbove: number;
  bidTimerSeconds: number;
  rtmEnabled: boolean;
  unsoldRule: string;
  status: string;
  categories: string[];
  committeeMembers: string[];
  /** Players every team must have before any team may buy more; 0 or absent means no limit. */
  squadLimit?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  kycStatus: string;
  profilePicUrl?: string;
  gender?: string;
  dateOfBirth?: string;
  createdAt?: string;
  createdDate?: string;
  flatNo?: string;
  block?: string;
  tower?: string;
  flatId?: number;
  towerId?: number;
  employeeId?: string;
  govtIdType?: string;
  govtIdNumber?: string;
  communityId?: number;
  roleId?: number;
  isActive?: boolean;
  permissions?: string[];
  enabledModules?: string[];
  menuPermissions?: MenuRolePermissionResponse[];
  roles?: string[];
  occupancyStatus?: string;
  residentType?: string;
  userType?: string;
  bio?: string;
  skills?: string[] | string;
  updatedAt?: string;
}

export type RolePermissionsMap = Record<string, string[]>;

export interface RoleResponse {
  id: number;
  name: string;
  permissions?: Array<{
    id: number;
    role: string;
    permissionKey: string;
  }>;
}

export interface SportFormEvent {
  id: string;
  eventName: string;
  startDate: string;
  endDate: string;
  gender: string;
  playersBorn: string;
  format: string;
  formats: string[];
  minPlayers: string;
  maxPlayers: string;
  /** Optional explicit target number of teams. Empty string = derive from capacity. */
  requiredTeams: string;
  minAge: string;
  maxAge: string;
  tournamentType: string;
  venueId?: string | number;
  contactName?: string;
  contactNumber?: string;
  contactEmail?: string;
  contacts?: EventContact[];
  otherContacts?: { title: string; name: string; detail: string; }[];
  auctionEnabled?: boolean;
  captainNominationOpen?: boolean;
  adminApprovalRequired?: boolean;
  mandatoryMixedDoubles?: boolean;
  tournamentId?: number;
}

export interface SportFormEntry {
  id: string;
  name: string;
  icon: string;
  iconUrl?: string;
  sportId: number;
  editingSportId: number | null;
  tournamentId?: number;
  events: SportFormEvent[];
}

// ─── Notifications ───────────────────────────────────────────────────────────

export interface RegistrationOpenNotificationRequest {
  sendEmail: boolean;
  sendPush: boolean;
  sendSms: boolean;
  message?: string;
}

export interface TournamentAnnouncementRequest {
  template: string;
  subject: string;
  message: string;
  sendEmail: boolean;
  sendPush: boolean;
  customHtml?: string | null;
}

// ─── User Profile ────────────────────────────────────────────────────────────

export interface UserStats {
  posts: number;
  connections: number;
  eventsAttended: number;
  itemsSold: number;
  jobsPosted: number;
  sportsPlayed: number;
}

export interface UserProfileResponse {
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  dob?: string; // yyyy-MM-dd
  gender?: string;
  flatNo?: string;
  block?: string;
  role: string;
  kycStatus: string;
  occupancyStatus?: string;
  residentType?: string;
  userType?: string;
  communityName?: string;
  communityType?: string;
  communityCode?: string;
  joinedAt?: string; // yyyy-MM-dd
  bio?: string;
  profilePicUrl?: string;
  coverPicUrl?: string;
  skills: string[];
  stats: UserStats;
  /** Earned achievement badges. Optional — empty/undefined until the backend provides them. */
  achievements?: Achievement[];
}

export interface UserActivityItem {
  id: number;
  type: string;
  text: string;
  time: string;
  timestamp?: string;
  iconType?: string;
  color?: string;
}

export interface Achievement {
  id: number;
  /** Emoji or short symbol shown on the badge (e.g. "🏆"). */
  icon?: string;
  title: string;
  description?: string;
  /** ISO date the badge was earned, if known. */
  earnedAt?: string;
}

export interface UserProfileRequest {
  fullName?: string;
  email?: string;
  phone?: string;
  dob?: string; // yyyy-MM-dd
  gender?: string;
  flatNo?: string;
  block?: string;
  bio?: string;
  skills?: string[];
  profilePicUrl?: string;
  coverPicUrl?: string;
}

// ─── Schedule Generation Log ─────────────────────────────────────────────────

export interface ScheduleGenerationLog {
  id: number;
  configId: number | null;
  eventId: number | null;
  communityId: number | null;
  generatedBy: number | null;
  generatedByName: string | null;
  action: string;
  status: string;
  tournamentType: string | null;
  totalTeams: number | null;
  totalMatches: number | null;
  totalGroups: number | null;
  durationMs: number | null;
  errorMessage: string | null;
  createdAt: string;
}

// ─── App Notification ────────────────────────────────────────────────────────

export interface AppNotification {
  id: number;
  type: string;
  category: string;
  title: string;
  body: string | null;
  icon: string | null;
  actionUrl: string | null;
  referenceType: string | null;
  referenceId: number | null;
  priority: string;
  read: boolean;
  readAt: string | null;
  metadata: string | null;
  createdAt: string;
}

export interface NotificationCountResponse {
  unreadCount: number;
}

export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

// ─── Community Feed ──────────────────────────────────────────────────────────

export type PostTypeEnum = "GENERAL" | "CLASSIFIED" | "POLL" | "LOST_FOUND" | "ANNOUNCEMENT" | "QUESTION" | "SUGGESTION" | "APPRECIATION" | "COMPLAINT" | "ARTICLE" | "EVENT" | "JOB" | "MARKETPLACE" | "HEALTHCARE" | "SPORTS" | "FOOD" | "VENDOR_PROMOTION" | "PROPERTY" | "EMERGENCY" | "ACHIEVEMENT" | "BIRTHDAY" | "COMMUNITY_NEWS" | "MAINTENANCE" | "COMMITTEE_NOTICE" | "MEETING";
export type ReactionTypeEnum = "LIKE" | "LOVE" | "CELEBRATE" | "HELPFUL" | "INTERESTING" | "SUPPORT" | "THANKS";
export type PostVisibility = "PUBLIC" | "COMMUNITY" | "GROUP" | "PRIVATE";
export type PostPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT" | "EMERGENCY";

export interface PostMediaResponse {
  id: number;
  mediaUrl: string;
  mediaType: string;
  thumbnailUrl?: string;
  altText?: string;
  sortOrder: number;
  mediaObjectId?: string;
}

export interface PostGroupSummary {
  id: number;
  name: string;
  slug: string;
  iconUrl?: string;
  groupType: string;
}

export interface PostResponse {
  id: number;
  content: string;
  title?: string;
  imageUrl?: string;
  official: boolean;
  pinned: boolean;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  bookmarksCount: number;
  viewsCount: number;
  likedByCurrentUser: boolean;
  bookmarkedByCurrentUser: boolean;
  currentUserReaction?: ReactionTypeEnum;
  reactionCounts?: Record<string, number>;
  authorId: number;
  authorName: string;
  authorAvatar: string;
  authorRole: string;
  authorProfilePic?: string;
  createdAt: string;
  postType?: PostTypeEnum;
  visibility?: PostVisibility;
  priority?: PostPriority;
  price?: number;
  location?: string;
  pollQuestion?: string;
  pollOptionsList?: string[];
  pollVotes?: Record<string, number>;
  userVotedOption?: string;
  pollEndDate?: string;
  pollAnonymous?: boolean;
  hashtags?: string;
  mentions?: string;
  linkUrl?: string;
  linkTitle?: string;
  linkDescription?: string;
  linkImage?: string;
  eventId?: number;
  eventDate?: string;
  eventEndDate?: string;
  eventVenue?: string;
  media?: PostMediaResponse[];
  group?: PostGroupSummary;
  moderationStatus?: string;
}

export interface CommentResponse {
  id: number;
  postId: number;
  content: string;
  authorId: number;
  authorName: string;
  authorAvatar: string;
  authorRole: string;
  authorProfilePic?: string;
  createdAt: string;
  parentId?: number;
  likesCount: number;
  repliesCount: number;
  pinned: boolean;
  acceptedAnswer: boolean;
  replies?: CommentResponse[];
  likedByCurrentUser?: boolean;
  /** The current user's rich reaction type on this comment, e.g. "LOVE", or undefined if not reacted */
  userCommentReaction?: string;
  /** Per-type reaction counts, e.g. { LIKE: 3, LOVE: 2 } */
  commentReactionCounts?: Record<string, number>;
}

export interface LikeToggleResponse {
  likesCount: number;
  liked: boolean;
}

export interface CommentLikeToggleResponse {
  commentId: number;
  likesCount: number;
  liked: boolean;
}

export interface CommentReactionToggleResponse {
  commentId: number;
  likesCount: number;
  /** The user's new reaction type name (e.g. "LOVE"), or null if they un-reacted */
  userReaction: string | null;
  reactionCounts: Record<string, number>;
}

export interface PostLikerResponse {
  userId: number;
  fullName: string;
  profilePicUrl?: string;
  role: string;
  reactionType: string;
  createdAt: string;
}

export interface CommentLikerResponse {
  userId: number;
  fullName: string;
  profilePicUrl?: string;
  role: string;
  createdAt: string;
}

export interface ReactionResponse {
  totalReactions: number;
  reactionCounts: Record<string, number>;
  currentUserReaction?: ReactionTypeEnum;
}

export interface GroupResponse {
  id: number;
  name: string;
  slug: string;
  description?: string;
  coverImageUrl?: string;
  iconUrl?: string;
  groupType: string;
  category?: string;
  memberCount: number;
  postCount: number;
  requiresApproval: boolean;
  allowMemberPosts: boolean;
  rules?: string;
  tags?: string;
  createdById: number;
  createdByName: string;
  isMember: boolean;
  memberRole?: string;
  createdAt: string;
}

export interface TrendingResponse {
  id: number;
  topic: string;
  topicType: string;
  postCount: number;
  engagementCount: number;
  score: number;
}

export interface EngagementBadge {
  id: number;
  badgeType: string;
  title: string;
  description?: string;
  icon?: string;
  pointsValue: number;
  earnedAt?: string;
}

export interface EngagementScoreResponse {
  userId: number;
  userName: string;
  profilePicUrl?: string;
  totalPoints: number;
  level: number;
  currentStreak: number;
  postsCount: number;
  commentsCount: number;
  reactionsReceived: number;
  helpfulCount: number;
  volunteerPoints: number;
  rankPosition?: number;
  badges: EngagementBadge[];
}

// ─── Committee Groups ────────────────────────────────────────────────────────

export interface CommitteeGroupResponse {
  id: number;
  communityId: number;
  name: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CommitteeGroupRequest {
  name: string;
  description?: string;
  displayOrder?: number;
}

// ─── Community Directory ─────────────────────────────────────────────────────

export interface CommunityLeaderResponse {
  id: number;
  userId: number;
  fullName: string;
  profilePicUrl?: string;
  designation: string;
  committee?: string;
  contactPhone?: string;
  contactEmail?: string;
  flatNo?: string;
  block?: string;
  displayOrder: number;
}

export interface CommunityLeaderRequest {
  userId: number;
  designation: string;
  committee?: string;
  contactPhone?: string;
  contactEmail?: string;
  displayOrder?: number;
}

export interface CommunityWhoToCallResponse {
  id: number;
  communityId: number;
  department: string;
  contactPerson: string;
  userId?: number;
  userFullName?: string;
  userProfilePicUrl?: string;
  phoneNumber: string;
  secondaryPhone?: string;
  email?: string;
  designation?: string;
  availability?: string;
  locationOrDesk?: string;
  icon: string;
  color: string;
  isEmergency: boolean;
  displayOrder: number;
  isActive: boolean;
  createdBy?: number;
  updatedBy?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CommunityWhoToCallRequest {
  department: string;
  contactPerson: string;
  userId?: number;
  phoneNumber: string;
  secondaryPhone?: string;
  email?: string;
  designation?: string;
  availability?: string;
  locationOrDesk?: string;
  icon?: string;
  color?: string;
  isEmergency?: boolean;
  displayOrder?: number;
  isActive?: boolean;
}

export interface CommunityWhoToCallHistoryResponse {
  id: number;
  whoToCallId: number;
  communityId: number;
  action: string;
  changedByUserId?: number;
  changedByName?: string;
  department: string;
  contactPerson: string;
  phoneNumber: string;
  changeSummary?: string;
  snapshotData?: string;
  createdAt: string;
}

export interface CommunityLeaderHistoryResponse {
  id: number;
  leaderId?: number;
  userId: number;
  communityId?: number;
  fullName: string;
  designation: string;
  committee?: string;
  contactPhone?: string;
  contactEmail?: string;
  action: "APPOINTED" | "UPDATED" | "REMOVED" | "RESTORED" | "TERM_ENDED" | string;
  changedByUserId?: number;
  changedByName?: string;
  changeSummary?: string;
  previousDesignation?: string;
  previousCommittee?: string;
  tenureStart?: string;
  tenureEnd?: string;
  createdAt: string;
}

// ─── Chat (backend DTOs) ───────────────────────────────────────────────────────

export interface ChatContactDto {
  id: number;
  name: string;
  role: string;
  avatarInitials: string;
  isOnline: boolean;
  isVerified: boolean;
}

export interface ConversationDto {
  id: number;
  type: string; // DIRECT | GROUP
  title?: string | null;
  isGroup: boolean;
  contact?: ChatContactDto | null;
  lastMessage?: string | null;
  lastMessageAt?: string | null;
  unreadCount: number;
}

export interface ChatMessageDto {
  id: number;
  conversationId: number;
  senderId?: number | null;
  senderName?: string | null;
  type: string; // TEXT | SYSTEM
  content: string;
  createdAt: string;
}

/** Pushed on /topic/chat-user/{userId} so a client updates its list row without refetching. */
export interface ChatConversationEvent {
  conversationId: number;
  lastMessage: string;
  lastMessageAt: string;
  senderId: number;
}

export interface MenuRolePermissionResponse {
  id: number;
  roleId: number;
  roleName: string;
  menuId: number;
  menuKey: string;
  menuLabel: string;
  canView: boolean;
  canAdd: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

// ─── Vendor Management System ───────────────────────────────────────────────

export type VendorStatus = "PENDING" | "ACTIVE" | "INACTIVE" | "SUSPENDED" | "REJECTED" | "BLACKLISTED";
export type VendorRegistrationStatus = "PENDING" | "APPROVED" | "REJECTED" | "CONVERTED";
export type BookingStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "NO_SHOW" | "RESCHEDULED";
export type WorkOrderStatus = "DRAFT" | "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "ON_HOLD" | "COMPLETED" | "CLOSED" | "CANCELLED";
export type WorkOrderPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT" | "CRITICAL";
export type ProcurementStatus = "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED" | "ORDERED" | "RECEIVED" | "CANCELLED";
export type ContractStatus = "DRAFT" | "ACTIVE" | "EXPIRED" | "TERMINATED" | "RENEWED" | "PENDING_RENEWAL";
export type InvoiceStatus = "DRAFT" | "SENT" | "PAID" | "PARTIALLY_PAID" | "OVERDUE" | "CANCELLED" | "DISPUTED";
export type PaymentStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "REFUNDED";
export type PaymentMethod = "BANK_TRANSFER" | "UPI" | "CHEQUE" | "CASH" | "WALLET" | "CARD";

export interface VendorCategoryResponse {
  id: number;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  parentId: number | null;
  parentName: string | null;
  sortOrder: number;
  active: boolean;
  vendorCount?: number;
  children?: VendorCategoryResponse[];
}

export interface VendorCategoryRequest {
  name: string;
  description?: string;
  icon?: string;
  parentId?: number | null;
  sortOrder?: number;
}

export interface VendorOwner {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  profilePicUrl?: string;
}

export interface VendorDocument {
  id: number;
  vendorId: number;
  documentType: string;
  documentName: string;
  fileUrl: string;
  fileSize?: number;
  expiryDate?: string;
  verified: boolean;
  status?: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" | string;
  verifiedAt?: string;
  verifiedBy?: string;
  uploadedAt: string;
  version: number;
}

export interface VendorResponse {
  id: number;
  businessName: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  owner: VendorOwner;
  category: VendorCategoryResponse;
  status: VendorStatus;
  email: string;
  phone: string;
  alternatePhone?: string;
  website?: string;
  address: string;
  city?: string;
  state?: string;
  pinCode?: string;
  latitude?: number;
  longitude?: number;
  logoUrl?: string;
  bannerUrl?: string;
  galleryUrls?: string[];
  gstNumber?: string;
  panNumber?: string;
  licenseNumber?: string;
  avgRating: number;
  totalRatings: number;
  totalBookings: number;
  totalRevenue: number;
  commissionRate?: number;
  communityId: number;
  documents?: VendorDocument[];
  tags?: string[];
  operatingHours?: VendorOperatingHours;
  isFeatured: boolean;
  isVerified: boolean;
  joinedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface VendorRequest {
  businessName: string;
  description?: string;
  shortDescription?: string;
  categoryId: number;
  email: string;
  phone: string;
  alternatePhone?: string;
  website?: string;
  address: string;
  city?: string;
  state?: string;
  pinCode?: string;
  latitude?: number;
  longitude?: number;
  logoUrl?: string;
  bannerUrl?: string;
  galleryUrls?: string[];
  gstNumber?: string;
  panNumber?: string;
  licenseNumber?: string;
  commissionRate?: number;
  tags?: string[];
}

export interface VendorRegistrationResponse {
  id: number;
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  categoryName?: string;
  categoryId?: number;
  businessType?: string;
  status: VendorRegistrationStatus;
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstNumber?: string;
  panNumber?: string;
  applicantUserId?: number;
  applicantUserName?: string;
  applicantUserEmail?: string;
  vendorId?: number;
  communityId?: number;
  createdAt: string;
  updatedAt?: string;
  reviewedAt?: string;
  reviewedByName?: string;
  reviewedById?: number;
  rejectionReason?: string;
  notes?: string;
}

export interface VendorRegistrationRequest {
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  categoryId: number;
  businessType?: "INDIVIDUAL" | "COMPANY" | "PARTNERSHIP" | "PROPRIETORSHIP";
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstNumber?: string;
  panNumber?: string;
}

export interface VendorServiceResponse {
  id: number;
  vendorId: number;
  vendorName?: string;
  name: string;
  description?: string;
  shortDescription?: string;
  categoryId?: number;
  categoryName?: string;
  price: number;
  priceUnit: string;
  discountPrice?: number;
  duration?: number;
  durationUnit?: string;
  imageUrl?: string;
  galleryUrls?: string[];
  active: boolean;
  featured: boolean;
  avgRating: number;
  totalBookings: number;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface VendorServiceRequest {
  name: string;
  description?: string;
  shortDescription?: string;
  categoryId?: number;
  price: number;
  priceUnit?: string;
  discountPrice?: number;
  duration?: number;
  durationUnit?: string;
  imageUrl?: string;
  galleryUrls?: string[];
  tags?: string[];
}

export interface VendorOperatingHours {
  monday?: DaySchedule;
  tuesday?: DaySchedule;
  wednesday?: DaySchedule;
  thursday?: DaySchedule;
  friday?: DaySchedule;
  saturday?: DaySchedule;
  sunday?: DaySchedule;
}

export interface DaySchedule {
  isOpen: boolean;
  openTime?: string;
  closeTime?: string;
  breakStart?: string;
  breakEnd?: string;
}

export interface VendorHoliday {
  id: number;
  vendorId: number;
  date: string;
  reason: string;
  type: "HOLIDAY" | "LEAVE" | "VACATION";
}

export interface VendorAvailability {
  operatingHours: VendorOperatingHours;
  holidays: VendorHoliday[];
  vacationMode: boolean;
  vacationStart?: string;
  vacationEnd?: string;
}

export interface VendorBookingResponse {
  id: number;
  bookingNumber: string;
  vendor: { id: number; businessName: string; logoUrl?: string; phone: string };
  customer: { id: number; fullName: string; email: string; phone: string; profilePicUrl?: string };
  service: { id: number; name: string; price: number; duration?: number };
  status: BookingStatus;
  scheduledDate: string;
  scheduledTime: string;
  endTime?: string;
  duration?: number;
  totalAmount: number;
  notes?: string;
  address?: string;
  cancellationReason?: string;
  completedAt?: string;
  rating?: number;
  review?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VendorBookingRequest {
  vendorId: number;
  serviceId: number;
  scheduledDate: string;
  scheduledTime: string;
  notes?: string;
  address?: string;
}

export interface WorkOrderResponse {
  id: number;
  workOrderNumber: string;
  title: string;
  description: string;
  status: WorkOrderStatus;
  priority: WorkOrderPriority;
  vendor?: { id: number; businessName: string; phone: string };
  assignedTo?: { id: number; fullName: string };
  category?: string;
  location?: string;
  scheduledDate?: string;
  dueDate?: string;
  completedDate?: string;
  estimatedCost?: number;
  actualCost?: number;
  attachments?: string[];
  timeline?: WorkOrderTimelineEntry[];
  createdBy: { id: number; fullName: string };
  communityId: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkOrderRequest {
  title: string;
  description: string;
  priority: WorkOrderPriority;
  vendorId?: number;
  category?: string;
  location?: string;
  scheduledDate?: string;
  dueDate?: string;
  estimatedCost?: number;
  attachments?: string[];
}

export interface WorkOrderTimelineEntry {
  id: number;
  status: WorkOrderStatus;
  comment?: string;
  updatedBy: string;
  timestamp: string;
}

export interface PurchaseRequestResponse {
  id: number;
  requestNumber: string;
  title: string;
  description: string;
  status: ProcurementStatus;
  priority: WorkOrderPriority;
  requestedBy: { id: number; fullName: string };
  approvedBy?: { id: number; fullName: string };
  items: PurchaseRequestItem[];
  totalEstimate: number;
  department?: string;
  justification?: string;
  communityId: number;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseRequestItem {
  id: number;
  itemName: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  unit?: string;
}

export interface PurchaseRequestRequest {
  title: string;
  description: string;
  priority: WorkOrderPriority;
  items: Omit<PurchaseRequestItem, "id" | "totalPrice">[];
  department?: string;
  justification?: string;
}

export interface QuotationResponse {
  id: number;
  quotationNumber: string;
  purchaseRequestId: number;
  vendor: { id: number; businessName: string; email: string; phone: string };
  items: QuotationItem[];
  totalAmount: number;
  validUntil: string;
  termsAndConditions?: string;
  deliveryTimeline?: string;
  status: "SUBMITTED" | "ACCEPTED" | "REJECTED" | "EXPIRED";
  submittedAt: string;
}

export interface QuotationItem {
  id: number;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  remarks?: string;
}

export interface PurchaseOrderResponse {
  id: number;
  poNumber: string;
  vendor: { id: number; businessName: string; email: string; phone: string };
  quotationId?: number;
  purchaseRequestId?: number;
  items: PurchaseOrderItem[];
  totalAmount: number;
  status: ProcurementStatus;
  deliveryDate?: string;
  deliveryAddress?: string;
  termsAndConditions?: string;
  approvedBy?: { id: number; fullName: string };
  communityId: number;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrderItem {
  id: number;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  receivedQuantity?: number;
}

export interface GoodsReceiptResponse {
  id: number;
  grnNumber: string;
  purchaseOrderId: number;
  poNumber: string;
  vendor: { id: number; businessName: string };
  items: GoodsReceiptItem[];
  receivedDate: string;
  receivedBy: { id: number; fullName: string };
  remarks?: string;
  status: "PENDING" | "INSPECTED" | "ACCEPTED" | "REJECTED";
  createdAt: string;
}

export interface GoodsReceiptItem {
  id: number;
  itemName: string;
  orderedQuantity: number;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  remarks?: string;
}

export interface ContractResponse {
  id: number;
  contractNumber: string;
  title: string;
  vendor: { id: number; businessName: string; email: string; phone: string };
  status: ContractStatus;
  startDate: string;
  endDate: string;
  value: number;
  paymentTerms?: string;
  scope?: string;
  termsAndConditions?: string;
  autoRenew: boolean;
  renewalPeriod?: number;
  documentUrl?: string;
  signedByVendor: boolean;
  signedByAdmin: boolean;
  communityId: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContractRequest {
  title: string;
  vendorId: number;
  startDate: string;
  endDate: string;
  value: number;
  paymentTerms?: string;
  scope?: string;
  termsAndConditions?: string;
  autoRenew?: boolean;
  renewalPeriod?: number;
  documentUrl?: string;
}

export interface VendorInvoiceResponse {
  id: number;
  invoiceNumber: string;
  vendor: { id: number; businessName: string; email: string };
  booking?: { id: number; bookingNumber: string };
  workOrder?: { id: number; workOrderNumber: string };
  contract?: { id: number; contractNumber: string };
  status: InvoiceStatus;
  items: InvoiceItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  dueDate: string;
  issueDate: string;
  paidDate?: string;
  notes?: string;
  communityId: number;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: number;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  taxRate?: number;
}

export interface VendorInvoiceRequest {
  vendorId: number;
  bookingId?: number;
  workOrderId?: number;
  contractId?: number;
  items: Omit<InvoiceItem, "id">[];
  dueDate: string;
  notes?: string;
  taxAmount?: number;
  discountAmount?: number;
}

export interface VendorPaymentResponse {
  id: number;
  paymentNumber: string;
  invoiceId: number;
  invoiceNumber: string;
  vendor: { id: number; businessName: string };
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId?: string;
  paidAt?: string;
  processedBy?: { id: number; fullName: string };
  remarks?: string;
  createdAt: string;
}

export interface VendorPaymentRequest {
  invoiceId: number;
  amount: number;
  method: PaymentMethod;
  transactionId?: string;
  remarks?: string;
}

export interface VendorRatingResponse {
  id: number;
  vendorId: number;
  vendorName: string;
  bookingId?: number;
  bookingNumber?: string;
  customer: { id: number; fullName: string; profilePicUrl?: string };
  rating: number;
  title?: string;
  comment?: string;
  reply?: string;
  repliedAt?: string;
  images?: string[];
  helpful: number;
  reported: boolean;
  moderated: boolean;
  moderationStatus?: "PENDING" | "APPROVED" | "REJECTED" | "FLAGGED";
  createdAt: string;
  updatedAt: string;
}

export interface VendorRatingRequest {
  vendorId: number;
  bookingId?: number;
  rating: number;
  title?: string;
  comment?: string;
  images?: string[];
}

export interface VendorPerformanceResponse {
  vendorId: number;
  vendorName: string;
  period: string;
  totalBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  completionRate: number;
  avgRating: number;
  totalRevenue: number;
  avgResponseTime: number;
  onTimeRate: number;
  repeatCustomerRate: number;
  slaCompliance: number;
  customerSatisfaction: number;
  monthlyTrend: MonthlyMetric[];
}

export interface MonthlyMetric {
  month: string;
  bookings: number;
  revenue: number;
  rating: number;
  completionRate: number;
}

export interface VendorDashboardStats {
  totalVendors: number;
  activeVendors: number;
  pendingVendors: number;
  suspendedVendors: number;
  totalBookings: number;
  activeBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalRevenue: number;
  monthlyRevenue: number;
  avgRating: number;
  totalWorkOrders?: number;
  openWorkOrders?: number;
  overdueInvoices: number;
  expiringContracts: number;
  categoryDistribution: { category: string; count: number }[];
  monthlyBookingTrend: { month: string; count: number }[];
  monthlyRevenueTrend: { month: string; amount: number }[];
  recentActivity: VendorActivityItem[];
  topVendors: { vendorId: number; vendorName: string; rating: number; bookings: number; revenue: number }[];
}

export interface VendorActivityItem {
  id: number;
  type: "VENDOR_REGISTERED" | "BOOKING_CREATED" | "BOOKING_COMPLETED" | "PAYMENT_RECEIVED" | "REVIEW_ADDED" | "WORK_ORDER_CREATED" | "CONTRACT_SIGNED";
  message: string;
  timestamp: string;
  vendorName?: string;
  referenceId?: number;
}

export interface VendorFavoriteResponse {
  id: number;
  vendorId: number;
  vendorName: string;
  vendorLogo?: string;
  vendorCategory: string;
  vendorRating: number;
  addedAt: string;
}

export interface VendorSearchParams {
  search?: string;
  categoryId?: number;
  status?: VendorStatus;
  minRating?: number;
  maxRating?: number;
  city?: string;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  page?: number;
  size?: number;
}

export interface VendorPortalStats {
  todayBookings: number;
  pendingBookings: number;
  completedBookings: number;
  totalEarnings: number;
  monthlyEarnings: number;
  pendingPayments: number;
  avgRating: number;
  totalReviews: number;
  openWorkOrders?: number;
  upcomingBookings: VendorBookingResponse[];
  recentPayments: VendorPaymentResponse[];
  ratingBreakdown: { stars: number; count: number }[];
}

// ──── COMMUNITY SERVICES PLATFORM ────

export type ProviderType = "INDIVIDUAL" | "COMPANY";
export type VerificationStatus = "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED";
export type PricingUnit = "FLAT" | "HOURLY" | "PER_UNIT" | "CUSTOM";
export type ServiceUrgency = "NORMAL" | "URGENT" | "EMERGENCY";
export type ServiceRequestStatus = "DRAFT" | "SUBMITTED" | "MATCHING" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "DISPUTED";
export type CspWorkOrderStatus = "CREATED" | "SCHEDULED" | "EN_ROUTE" | "ARRIVED" | "IN_PROGRESS" | "PAUSED" | "COMPLETED" | "CANCELLED";

export interface ServiceDomainResponse {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
  description: string;
  displayOrder: number | null;
  active: boolean;
  metadata: string | null;
  categoryCount: number;
  categories: ServiceCategoryResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface ServiceCategoryResponse {
  id: number;
  domainId: number;
  domainName: string;
  parentCategoryId: number | null;
  parentCategoryName: string | null;
  name: string;
  slug: string;
  icon: string | null;
  description: string;
  requiredCertifications: string | null;
  customFields: string | null;
  displayOrder: number | null;
  active: boolean;
  subCategories: ServiceCategoryResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface ServiceProviderResponse {
  id: number;
  userId: number;
  userName: string;
  vendorId: number | null;
  providerType: string;
  businessName: string;
  phone: string | null;
  email: string | null;
  bio: string | null;
  profileImageUrl: string | null;
  verificationStatus: string;
  avgRating: number | null;
  totalJobsCompleted: number | null;
  serviceAreas: string | null;
  certifications: string | null;
  portfolio?: string | null;
  offerings: ServiceOfferingResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface ServiceOfferingResponse {
  id: number;
  providerId: number;
  providerName: string;
  categoryId: number;
  categoryName: string;
  title: string;
  description: string;
  basePrice: number;
  pricingUnit: string;
  estimatedDurationMinutes: number | null;
  minOrderValue: number | null;
  available: boolean;
  customFieldValues: string | null;
  tags: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceRequestResponse {
  id: number;
  requesterId: number;
  requesterName: string;
  categoryId: number;
  categoryName: string;
  domainName: string;
  title: string;
  description: string;
  preferredDate: string | null;
  preferredTimeSlot: string | null;
  address: string | null;
  urgency: string;
  status: string;
  assignedProviderId: number | null;
  assignedProviderName: string | null;
  assignedOfferingId: number | null;
  estimatedCost: number | null;
  actualCost: number | null;
  customFieldValues: string | null;
  attachments: string | null;
  cancellationReason: string | null;
  workOrder: CspWorkOrderResponse | null;
  createdAt: string;
  updatedAt: string;
}

export interface CspWorkOrderResponse {
  id: number;
  serviceRequestId: number;
  providerId: number;
  providerName: string;
  status: CspWorkOrderStatus;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  actualStart: string | null;
  actualEnd: string | null;
  notes: string | null;
  checklistItems: string | null;
  materialsUsed: string | null;
  beforePhotos: string | null;
  afterPhotos: string | null;
  residentSignoff: boolean;
  residentSignoffAt: string | null;
  providerSignoff: boolean;
  providerSignoffAt: string | null;
  invoiceId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceSearchResult {
  offeringId: number;
  offeringTitle: string;
  offeringDescription: string;
  basePrice: number;
  pricingUnit: string;
  estimatedDurationMinutes: number | null;
  providerId: number;
  providerName: string;
  providerType: string;
  providerRating: number | null;
  providerTotalJobs: number | null;
  verificationStatus: string;
  categoryId: number;
  categoryName: string;
  domainId: number;
  domainName: string;
}

export interface CreateServiceDomainRequest {
  name: string;
  slug: string;
  icon?: string;
  description?: string;
  displayOrder?: number;
  metadata?: string;
}

export interface CreateServiceCategoryRequest {
  domainId: number;
  parentCategoryId?: number;
  name: string;
  slug: string;
  icon?: string;
  description?: string;
  requiredCertifications?: string;
  customFields?: string;
  displayOrder?: number;
}

export interface RegisterProviderRequest {
  providerType: string;
  businessName?: string;
  phone?: string;
  email?: string;
  bio?: string;
  profileImageUrl?: string;
  serviceAreas?: string;
  certifications?: string;
  portfolio?: string;
  vendorId?: number;
}

export interface CreateOfferingRequest {
  categoryId: number;
  title: string;
  description?: string;
  basePrice: number;
  pricingUnit: string;
  estimatedDurationMinutes?: number;
  minOrderValue?: number;
  customFieldValues?: string;
  tags?: string;
}

export interface CreateServiceRequestDto {
  categoryId: number;
  title: string;
  description?: string;
  preferredDate?: string;
  preferredTimeSlot?: string;
  address?: string;
  urgency?: string;
  estimatedCost?: number;
  customFieldValues?: string;
  attachments?: string;
  submitImmediately?: boolean;
}

export interface AssignProviderRequest {
  providerId: number;
  offeringId?: number;
}

export interface UpdateWorkOrderStatusRequest {
  status: string;
  notes?: string;
  checklistItems?: string;
  materialsUsed?: string;
  beforePhotos?: string;
  afterPhotos?: string;
}

export interface UpdateWorkOrderProgressRequest {
  notes?: string;
  checklistItems?: string;
  materialsUsed?: string;
  beforePhotos?: string;
  afterPhotos?: string;
  scheduledStart?: string;
  scheduledEnd?: string;
}
