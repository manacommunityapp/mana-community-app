/**
 * Mana Community AI Automation Service
 * Connects the Mana Community App with self-hosted n8n automation workflows
 */

// ─── Helpdesk Interfaces ──────────────────────────────────────────────────────

export interface TicketTriageRequest {
  ticketId: string | number;
  priority?: string;
  title: string;
  description: string;
  category?: string;
  location?: string;
}

export interface TicketTriageAnalysis {
  urgency: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  assignedDepartment: string;
  suggestedAction: string;
  estimatedResolutionHours: number;
  safetyHazard: boolean;
}

export interface TicketTriageResponse {
  status: 'success' | 'error';
  ticketId: string | number;
  triagedAt: string;
  analysis: TicketTriageAnalysis;
}

// ─── Finance / Receipt Interfaces ─────────────────────────────────────────────

export interface ReceiptParseRequest {
  expenseId: string | number;
  imageUrl?: string;
  base64Data?: string;
  mimeType?: string;
}

export interface ReceiptParsedData {
  merchantName: string;
  invoiceNumber?: string;
  date?: string;
  currency?: string;
  subtotal?: number;
  taxAmount?: number;
  totalAmount: number;
  category: string;
  confidenceScore: number;
  lineItems?: Array<{ description: string; quantity: number; amount: number }>;
}

export interface ReceiptParseResponse {
  status: 'success' | 'error';
  expenseId: string | number;
  extractedAt: string;
  data: ReceiptParsedData;
}

// ─── Sports Module Interfaces ─────────────────────────────────────────────────

export interface SportsMatchRecapRequest {
  matchId: string | number;
  sport: string;
  tournamentName?: string;
  teamA: string;
  teamB: string;
  result: string;
  scoreSummary?: Record<string, any>;
  topPerformers?: Array<{ playerName: string; stats: string; team?: string }>;
}

export interface SportsMatchRecapData {
  headline: string;
  recap: string;
  keyMoments: string[];
  mvp: {
    playerName: string;
    team: string;
    rationale: string;
  };
  badgeRecommendations: Array<{
    playerName: string;
    badgeName: string;
    reason: string;
  }>;
  socialBulletin: string;
}

export interface SportsMatchRecapResponse {
  status: 'success' | 'error';
  matchId: string | number;
  sport: string;
  tournamentName?: string;
  generatedAt: string;
  data: SportsMatchRecapData;
}

export interface SportsSchedulerRequest {
  tournamentName: string;
  sport: string;
  format?: 'KNOCKOUT' | 'ROUND_ROBIN' | 'LEAGUE';
  teams: string[];
  venues?: string[];
  startDate?: string;
  timeSlots?: string[];
}

export interface SportsSchedulerResponse {
  status: 'success' | 'error';
  tournamentName: string;
  sport: string;
  generatedAt: string;
  schedule: {
    tournamentSummary: string;
    totalMatches: number;
    fixtures: Array<{
      matchNumber: number;
      round: string;
      teamA: string;
      teamB: string;
      venue: string;
      date: string;
      timeSlot: string;
      notes?: string;
    }>;
    fairnessAudit: string;
  };
}

export interface RegistrationScreenRequest {
  registrationId?: string | number;
  playerName: string;
  flatNumber?: string;
  sport: string;
  category: string;
  age?: number;
  dateOfBirth?: string;
  gender?: string;
  rules?: string;
}

export interface RegistrationScreenResponse {
  status: 'success' | 'error';
  registrationId?: string | number;
  auditedAt: string;
  audit: {
    eligibilityStatus: 'APPROVED' | 'FLAGGED_FOR_REVIEW' | 'REJECTED';
    confidenceScore: number;
    auditNotes: string;
    adminChecklist: Array<{
      check: string;
      status: 'PASS' | 'FAIL' | 'MANUAL_REVIEW';
    }>;
    residentNotificationMessage: string;
  };
}

export interface SportsDisputeRequest {
  type: 'DISPUTE' | 'CONTENT_MODERATION' | 'RAIN_RULE';
  matchId?: string | number;
  tournamentName?: string;
  incidentDescription: string;
  parties?: string | string[];
}

export interface SportsDisputeResponse {
  status: 'success' | 'error';
  matchId?: string | number;
  incidentType: string;
  arbitratedAt: string;
  ruling: {
    actionTaken: string;
    toxicityScore: number;
    isHostile: boolean;
    officialRuling: string;
    penaltyDetails: {
      warningIssued: boolean;
      pointsDeducted: number;
      matchForfeitTo: string | null;
      suspensionPeriod: string | null;
    };
    revisedMatchConditions: {
      oversReducedTo: number | null;
      revisedTargetRuns: number | null;
      rescheduledDate: string | null;
    };
    residentMessage: string;
  };
}

export interface AuctionIntegrityRequest {
  auctionId?: string | number;
  tournamentName?: string;
  totalBudget?: number;
  minSquadSize?: number;
  maxSquadSize?: number;
  teams: any[];
  bidHistory?: any[];
}

export interface AuctionIntegrityResponse {
  status: 'success' | 'error';
  auctionId?: string | number;
  tournamentName?: string;
  auditedAt: string;
  audit: {
    integrityRating: 'PASSED' | 'PASSED_WITH_WARNINGS' | 'FLAGGED_FOR_AUDIT' | 'BREACH_DETECTED';
    fairnessScore: number;
    violations: Array<{
      severity: 'CRITICAL' | 'WARNING' | 'INFO';
      teamName: string;
      issue: string;
      remediation: string;
    }>;
    teamParityAnalysis: Array<{
      teamName: string;
      rosterCount: number;
      budgetUtilization: string;
      solvencyStatus: 'SOLVENT' | 'DEFICIT_WARNING' | 'INSOLVENT';
      strengthIndex: string;
    }>;
    commissionerStatement: string;
    whatsappBroadcastSummary: string;
  };
}

export interface ScoringAnomalyRequest {
  matchId?: string | number;
  sport?: string;
  tournamentName?: string;
  teamA?: string;
  teamB?: string;
  currentScore?: Record<string, any>;
  recentEvents?: any[];
  maxOvers?: number;
  maxOversPerBowler?: number;
}

export interface ScoringAnomalyResponse {
  status: 'success' | 'error';
  matchId?: string | number;
  sport?: string;
  tournamentName?: string;
  auditedAt: string;
  audit: {
    anomalyStatus: 'CLEAN' | 'SUSPICIOUS_ANOMALY' | 'SCORE_INTEGRITY_BREACH' | 'CRITICAL_TAMPERING';
    confidenceScore: number;
    requiresMatchHalt: boolean;
    detectedAnomalies: Array<{
      severity: 'CRITICAL' | 'WARNING' | 'MINOR';
      eventType: string;
      description: string;
      recommendedCorrection: string;
    }>;
    correctedScoreProposal: {
      runs: number | null;
      wickets: number | null;
      overs: string | null;
    };
    umpireAlertPrompt: string;
    auditLogNote: string;
  };
}

export interface ContingencyRescheduleRequest {
  tournamentName?: string;
  disruptionReason: string;
  remainingMatches: any[];
  availableVenues?: string[];
  availableHours?: number;
  reserveDayAvailable?: boolean;
  curfewTime?: string;
}

export interface ContingencyRescheduleResponse {
  status: 'success' | 'error';
  tournamentName?: string;
  disruptionReason?: string;
  plannedAt: string;
  contingencyPlan: {
    contingencyStrategy: 'COMPRESSED_FORMAT' | 'RESERVE_DAY_ACTIVATION' | 'VENUE_REALLOCATION' | 'SHARED_TROPHY_CONTINGENCY';
    revisedMatchDuration: string;
    rescheduledFixtures: Array<{
      matchId: string | number;
      matchName: string;
      revisedVenue: string;
      revisedTime: string;
      formatAdjustment: string;
    }>;
    tiebreakerRuling: string;
    directorOfficialStatement: string;
    emergencyWhatsAppBroadcast: string;
  };
}

// ─── User Authentication & Registration Interfaces ────────────────────────────

export interface UserRegistrationAuditRequest {
  userId?: string | number;
  registrationId?: string | number;
  fullName: string;
  email: string;
  phone?: string;
  communityCode?: string;
  communityName?: string;
  communityType?: 'GATED_APARTMENTS' | 'VILLA_COMMUNITY' | 'TOWNSHIP' | string;
  userType?: 'OWNER' | 'TENANT' | 'FAMILY_MEMBER' | 'COMMITTEE_MEMBER' | 'VENDOR' | string;
  block?: string;
  flatNo?: string;
  gender?: string;
  dob?: string;
  interests?: string[] | string;
  emergencyContact?: { name: string; phone: string; relation?: string };
  ipAddress?: string;
  userAgent?: string;
}

export interface UserRegistrationAuditResponse {
  status: 'success' | 'error';
  registrationId?: string | number;
  auditedAt: string;
  residentName?: string;
  flatIdentifier?: string;
  communityCode?: string;
  audit: {
    eligibilityStatus: 'APPROVED' | 'NEEDS_DOC_VERIFICATION' | 'FLAGGED_SUSPICIOUS' | 'REJECTED';
    confidenceScore: number;
    riskScore: number;
    auditSummary: string;
    adminChecklist: Array<{
      check: string;
      status: 'PASS' | 'FLAG' | 'FAIL';
      detail: string;
    }>;
    onboardingPack: {
      welcomeTitle: string;
      residentCategory: string;
      moveInPassRequired: boolean;
      documentsRequested: string[];
      amenityAccessRecommendations: string[];
      recommendedClubs: string[];
      societyGuidelines: string[];
    };
    whatsappWelcomeMessage: string;
    immediateActionForAdmin: string;
  };
}

export interface UserLoginSecurityAuditRequest {
  userId?: string | number;
  identifier: string;
  fullName?: string;
  flatIdentifier?: string;
  block?: string;
  flatNo?: string;
  loginTime?: string;
  ipAddress?: string;
  location?: { city?: string; region?: string; country?: string; isp?: string };
  device?: { browser?: string; os?: string; deviceType?: string; userAgent?: string };
  isNewDevice?: boolean;
  failedAttemptsPrior?: number;
  lastLoginTime?: string | null;
  lastLoginLocation?: { city?: string; country?: string };
  loginStatus?: 'SUCCESS' | 'FAILED_PASSWORD' | 'MFA_REQUIRED' | string;
}

export interface UserLoginSecurityAuditResponse {
  status: 'success' | 'error';
  userId?: string | number;
  identifier?: string;
  evaluatedAt: string;
  security: {
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    riskScore: number;
    isAnomalous: boolean;
    recommendedAction: 'ALLOW' | 'REQUIRE_STEP_UP_OTP' | 'RESTRICTED_SESSION' | 'BLOCK_AND_LOCKOUT';
    threatFactors: string[];
    telemetryAudit: {
      impossibleTravelDetected: boolean;
      newDeviceEncountered: boolean;
      bruteForceRisk: boolean;
      locationDiscrepancy: string;
    };
    securityAlertMessage: string | null;
    contextualGreeting: string;
    adminAuditNote: string;
  };
}

// ─── Feed & Dashboard Moderation Interfaces ───────────────────────────────────

export interface FeedModerationRequest {
  postId?: string | number;
  authorName?: string;
  flatNumber?: string;
  authorRole?: string;
  title?: string;
  content: string;
  type?: string;
}

export interface FeedModerationResponse {
  status: 'success' | 'error';
  postId?: string | number;
  moderatedAt: string;
  moderation: {
    moderationStatus: 'APPROVED' | 'NEEDS_REVISION' | 'FLAGGED_FOR_MANAGER' | 'REJECTED';
    toxicityScore: number;
    sentiment: 'POSITIVE' | 'NEUTRAL' | 'CONSTRUCTIVE_CRITIQUE' | 'HOSTILE';
    isDefamatory: boolean;
    isSpam: boolean;
    flaggedViolations: Array<{
      category: 'PROFANITY' | 'HARASSMENT' | 'SPAM' | 'DEFAMATION' | 'PANIC_RUMOR';
      excerpt: string;
      reason: string;
    }>;
    sanitizedContent: string | null;
    authorFeedback: string;
  };
}

// ─── Profile KYC & Family Safety Interfaces ───────────────────────────────────

export interface ProfileKycAuditRequest {
  userId?: string | number;
  fullName: string;
  email?: string;
  phone?: string;
  flatNumber?: string;
  occupancyType?: 'OWNER' | 'TENANT' | string;
  familyMembers?: Array<{
    name: string;
    relation: string;
    age?: number;
    emergencyContact?: boolean;
    bloodGroup?: string;
  }>;
  documents?: any[];
}

export interface ProfileKycAuditResponse {
  status: 'success' | 'error';
  userId?: string | number;
  fullName?: string;
  flatNumber?: string;
  auditedAt: string;
  kycAudit: {
    verificationStatus: 'VERIFIED' | 'PROVISIONAL_PASS' | 'ADDITIONAL_DOCS_REQUIRED' | 'FLAGGED_FRAUD';
    safetyPreparednessScore: number;
    confidenceScore: number;
    missingCriticalInfo: Array<{
      field: string;
      severity: 'CRITICAL' | 'RECOMMENDED';
      reason: string;
    }>;
    familyAudit: Array<{
      memberName: string;
      status: 'VERIFIED' | 'FLAGGED';
      remarks: string;
    }>;
    residentNextSteps: Array<{
      title: string;
      description: string;
      actionRequired: boolean;
    }>;
    residentWelcomeMessage: string;
  };
}

// ─── Admin Hub Automation Interfaces ──────────────────────────────────────────

export interface AdminKycVerifyRequest {
  applicationId: string | number;
  applicantName: string;
  applicantType?: 'RESIDENT' | 'TENANT' | 'VENDOR' | 'STAFF' | string;
  flatNo?: string;
  block?: string;
  idType?: string;
  idNumber?: string;
  phone?: string;
  email?: string;
  notes?: string;
  documents?: {
    idFrontUrl?: string;
    idBackUrl?: string;
    selfieUrl?: string;
    leaseAgreementUrl?: string;
  };
}

export interface AdminKycVerifyResponse {
  success: boolean;
  applicationId: string | number;
  applicantName: string;
  evaluatedAt: string;
  kycReview: {
    verificationVerdict: 'APPROVE_RECOMMENDED' | 'NEEDS_MANUAL_REVIEW' | 'REJECT_FRAUD_DETECTED';
    confidenceScore: number;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    checklist: Array<{ item: string; passed: boolean; comment: string }>;
    discrepancies: string[];
    residentNotification: string;
    adminNotes: string;
  };
}

export interface AdminBulkImportAuditRequest {
  batchId?: string;
  communityCode?: string;
  uploadedBy?: string;
  totalRows?: number;
  users: Array<{
    row: number;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    role: string;
    communityCode?: string;
    flatUnit?: string;
    idType?: string;
    idNumber?: string;
  }>;
}

export interface AdminBulkImportAuditResponse {
  success: boolean;
  batchId: string;
  totalRows: number;
  evaluatedAt: string;
  audit: {
    batchStatus: 'READY_TO_IMPORT' | 'REQUIRES_APPROVAL' | 'BLOCKED_HIGH_RISK';
    cleanRowsCount: number;
    flaggedRowsCount: number;
    escalationRisksDetected: Array<{
      row: number;
      user: string;
      assignedRole: string;
      reason: string;
    }>;
    flatCollisions: Array<{
      flatUnit: string;
      rows: number[];
      users: string[];
    }>;
    sanitizedSuggestions: Array<{
      row: number;
      field: string;
      original: string;
      suggested: string;
    }>;
    executiveSummary: string;
  };
}

export interface AdminAnnouncementOptimizeRequest {
  title: string;
  rawDraft: string;
  category?: 'MAINTENANCE' | 'SAFETY_SECURITY' | 'EVENT_FESTIVAL' | 'BILLING_DUES' | 'GENERAL_NOTICE' | 'RULE_CHANGE' | string;
  urgency?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT' | string;
  targetAudience?: 'ALL_RESIDENTS' | 'OWNERS_ONLY' | 'TENANTS_ONLY' | 'BLOCK_SPECIFIC' | string;
  affectedBlocks?: string[];
  scheduledDate?: string;
  contactPerson?: string;
}

export interface AdminAnnouncementOptimizeResponse {
  success: boolean;
  title: string;
  evaluatedAt: string;
  broadcastPlan: {
    optimizationScore: number;
    recommendedUrgency: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
    toneAnalysis: string;
    missingCriticalInfo: string[];
    channels: {
      whatsappBroadcast: string;
      smsSnippet: string;
      formalNoticeBoard: string;
      pushNotificationTitle: string;
      pushNotificationBody: string;
    };
  };
}

export interface AdminPlatformOpsAnalyzerRequest {
  telemetrySnapshot: {
    activeUsers?: number;
    databaseStatus?: 'CONNECTED' | 'DEGRADED' | 'DISCONNECTED' | string;
    dbPingLatencyMs?: number;
    failedRequestsCount?: number;
    recent5xxErrors?: Array<{ endpoint: string; status: number; error: string; count: number }>;
    queueLag?: { emailQueue: number; webhookQueue: number; pushQueue: number };
    uptimeSeconds?: number;
    activeWebsockets?: number;
    p95LatencyMs?: number;
    memoryUsagePercent?: number;
    cpuUsagePercent?: number;
  };
  recentAuditEvents?: Array<{
    timestamp: string;
    actor: string;
    actorRole: string;
    module: string;
    action: string;
    targetId?: string;
    ipAddress?: string;
  }>;
  recentAuditEventsCount?: number;
  privilegedActionsLogged?: number;
}

export interface AdminPlatformOpsAnalyzerResponse {
  success: boolean;
  evaluatedAt: string;
  incidentReport: {
    healthStatus: 'HEALTHY' | 'DEGRADED' | 'CRITICAL';
    severity: 'P1_CRITICAL' | 'P2_HIGH' | 'P3_MEDIUM' | 'P4_LOW' | 'NORMAL';
    rootCauseHypothesis: string;
    privilegedAuditAnomalies: Array<{
      event: string;
      riskReason: string;
      recommendation: string;
    }>;
    immediateActionRunbook: string[];
    managementBrief: string;
  };
}

// ─── Event Module Interfaces ──────────────────────────────────────────────────

export interface EventProposalScreenerRequest {
  proposalId?: string | number;
  title: string;
  category?: string;
  venue?: string;
  venueName?: string;
  expectedAttendees?: number;
  capacity?: number;
  estimatedBudget?: number;
  budget?: number;
  fundingSource?: 'SOCIETY_FUND' | 'TICKET_SALES' | 'SPONSORSHIPS' | 'RESIDENT_CONTRIBUTIONS' | string;
  eventStart?: string;
  startDate?: string;
  eventEnd?: string;
  endDate?: string;
  soundLoudspeakersPlanned?: boolean;
  fireOrCookingPlanned?: boolean;
  organizer?: {
    name?: string;
    phone?: string;
    flatNo?: string;
  };
}

export interface EventProposalScreenerResponse {
  status: string;
  proposalId: string | number;
  eventTitle: string;
  evaluatedAt: string;
  evaluation: {
    screeningVerdict: 'APPROVED' | 'CONDITIONAL_APPROVAL' | 'REVISION_REQUIRED' | 'REJECTED';
    viabilityScore: number;
    budgetHealth: {
      feasibility: 'FEASIBLE' | 'UNDERBUDGETED' | 'RISKY';
      costPerHead: number;
      notes: string;
    };
    safetyCompliance: {
      curfewCompliant: boolean;
      fireClearanceRequired: boolean;
      crowdDensityRisk: 'LOW' | 'MODERATE' | 'HIGH';
      noiseAdvisory: string;
    };
    permitRequirements: string[];
    committeeRecommendation: string;
  };
}

export interface EventCrowdForecastRequest {
  eventId?: string | number;
  eventName: string;
  category?: string;
  totalRsvps?: number;
  passesCount?: number;
  totalDevoteesCount?: number;
  mealRegistrations?: {
    lunch?: number;
    dinner?: number;
    prasadamTakeaway?: number;
  };
  eventDay?: string;
  totalSocietyBasementParkingSlots?: number;
  historicalShowUpRate?: number;
}

export interface EventCrowdForecastResponse {
  status: string;
  eventId: string | number;
  eventName: string;
  forecastAt: string;
  forecast: {
    forecastedTurnout: number;
    turnoutConfidence: number;
    expectedShowUpRatePercent: number;
    peakWindow: string;
    mealBuffer: {
      recommendedPortions: number;
      bufferPercentage: number;
      wasteRisk: 'MINIMAL' | 'LOW' | 'MODERATE';
    };
    parkingForecast: {
      estimatedVehicles: number;
      overflowRisk: 'LOW' | 'MEDIUM' | 'CRITICAL';
      overflowVehiclesCount: number;
      mitigation: string;
    };
    gateStaffRecommendation: number;
    organizerAlert: string;
  };
}

export interface EventVolunteerAllocatorRequest {
  eventId?: string | number;
  eventName: string;
  departments?: Array<{
    name: string;
    head?: string;
    requiredCount: number;
  }>;
  shifts?: string[];
  volunteers?: Array<{
    id: string;
    name: string;
    phone?: string;
    flatNo?: string;
    preferredDepts?: string[];
    preferredShifts?: string[];
    skills?: string;
  }>;
}

export interface EventVolunteerAllocatorResponse {
  status: string;
  eventId: string | number;
  eventName: string;
  rosterAllocatedAt: string;
  roster: {
    totalAssigned: number;
    unassignedCount: number;
    assignments: Array<{
      volunteerId: string;
      name: string;
      department: string;
      shift: string;
      role: string;
      reason: string;
    }>;
    departmentDeficits: Array<{
      department: string;
      needed: number;
      assigned: number;
      deficit: number;
    }>;
    shiftBalanceScore: number;
    sampleVolunteerBroadcast: string;
  };
}

export interface EventPostRecapRequest {
  eventId?: string | number;
  eventName: string;
  eventDate?: string;
  metrics?: {
    registeredCount: number;
    actualAttendedCount: number;
    totalDonationsCollected?: number;
    mealsServed?: number;
    volunteersEngaged?: number;
  };
  attendeeFeedback?: Array<{
    rating: number;
    comment: string;
    category?: string;
  }>;
}

export interface EventPostRecapResponse {
  status: string;
  eventId: string | number;
  eventName: string;
  recapGeneratedAt: string;
  recap: {
    overallScore: number;
    sentiment: 'OUTSTANDING' | 'POSITIVE' | 'MIXED' | 'NEEDS_IMPROVEMENT';
    keyHighlights: string[];
    frictionPoints: string[];
    nextEventImprovements: string[];
    whatsappCommunityRecap: string;
    committeeExecutiveSummary: string;
  };
}

// ─── Marketplace Module Interfaces ────────────────────────────────────────────

export interface MarketplaceListingScreenRequest {
  listingId?: string | number;
  title: string;
  description?: string;
  category: string;
  condition?: 'NEW' | 'LIKE_NEW' | 'GOOD' | 'FAIR' | string;
  price: number;
  priceUnit?: string;
  seller?: {
    name?: string;
    flatNo?: string;
  };
  imageUrls?: string[];
}

export interface MarketplaceListingScreenResponse {
  status: string;
  listingId: string | number;
  itemTitle: string;
  evaluatedAt: string;
  audit: {
    verdict: 'APPROVED' | 'FLAGGED_FOR_REVISION' | 'REJECTED_POLICY_VIOLATION';
    confidenceScore: number;
    buyerAppealScore: number;
    policyCheck: {
      isProhibited: boolean;
      violationReason: string | null;
      safetyFlags: string[];
    };
    fairPriceBand: {
      low: number;
      suggested: number;
      high: number;
      priceVerdict: 'FAIR' | 'OVERPRICED' | 'UNDERPRICED' | 'ATTRACTIVE_DEAL';
    };
    suggestions: {
      optimizedTitle: string;
      suggestedTags: string[];
      sellerTips: string;
    };
  };
}

export interface MarketplaceOfferArbitrateRequest {
  listingId?: string | number;
  listingTitle: string;
  originalPrice?: number;
  listingPrice?: number;
  offerPrice?: number;
  proposedPrice?: number;
  buyerName?: string;
  buyerNote?: string;
  buyerMessage?: string;
  category?: string;
  condition?: string;
  daysActive?: number;
}

export interface MarketplaceOfferArbitrateResponse {
  status: string;
  listingId: string | number;
  itemTitle: string;
  analyzedAt: string;
  negotiation: {
    offerAssessment: 'FAIR_OFFER' | 'SLIGHT_LOWBALL' | 'SEVERE_LOWBALL';
    discountPercentage: number;
    recommendedAction: 'ACCEPT' | 'COUNTER' | 'DECLINE';
    recommendedCounterPrice: number;
    sellerAdvisory: string;
    suggestedNeighborReply: string;
    dealFairness?: string;
    justification?: string;
    suggestedNeighborMessage?: string;
  };
  dealFairness?: string;
  justification?: string;
  suggestedNeighborMessage?: string;
}

export interface MarketplaceDisputeArbitrateRequest {
  disputeId?: string | number;
  orderNumber?: string;
  itemTitle: string;
  transactionAmount: number;
  buyerName: string;
  sellerName: string;
  disputeReason?: string;
  buyerClaim: string;
  sellerResponse?: string;
  handoverMode?: string;
}

export interface MarketplaceDisputeArbitrateResponse {
  status: string;
  disputeId: string | number;
  orderNumber: string;
  arbitratedAt: string;
  resolution: {
    arbitrationVerdict: 'PARTIAL_REFUND_RECOMMENDED' | 'FULL_REFUND_AND_RETURN' | 'DISMISS_BUYER_CLAIM' | 'ESCALATE_TO_COMMITTEE';
    confidenceScore: number;
    recommendedRefundAmount: number;
    resolutionRationale: string;
    mutualAgreementTerms: string[];
    civilityAdvisory: string;
  };
}

export interface MarketplaceLostFoundMatchRequest {
  queryItemId?: string | number;
  type?: 'LOST' | 'FOUND';
  title?: string;
  description?: string;
  location?: string;
  dateOccurred?: string;
  existingItems?: Array<{
    id: string | number;
    type: 'LOST' | 'FOUND';
    title: string;
    location?: string;
    dateOccurred?: string;
    description?: string;
  }>;
  lostItem?: any;
  foundItem?: any;
  openLostList?: any;
  openFoundList?: any;
}

export interface MarketplaceLostFoundMatchResponse {
  status: string;
  queryItemId?: string | number;
  queryTitle?: string;
  searchedAt?: string;
  matchResult?: {
    isProbableMatch: boolean;
    matchConfidence: number;
    matchedItemId: string | number | null;
    matchEvidence: string[];
    ownershipVerificationQuestions: string[];
    reunionBroadcastAlert: string;
  };
  matchStatus?: string;
  confidenceScore?: number;
  suggestedAction?: string;
  matchReasons?: string[];
  ownershipChallengeQuestions?: string[];
  crossMatches?: Array<{ titleLost?: string; titleFound?: string; rationale?: string; confidence?: number }>;
}

// ─── Safety & Security Command Center Interfaces ──────────────────────────────

export interface SafetyEmergencySOSRequest {
  incidentId?: string | number;
  title: string;
  category?: 'SOS_PANIC' | 'FIRE_HAZARD' | 'THEFT' | 'PERIMETER_BREACH' | 'MEDICAL' | 'VANDALISM' | 'SUSPICIOUS_ACTIVITY' | string;
  severity?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | string;
  flatNumber?: string;
  tower?: string;
  location?: string;
  description: string;
  reportedByName?: string;
  callerPhone?: string;
  evidencePhotos?: string[];
}

export interface SafetyEmergencySOSResponse {
  status: 'success' | 'error';
  dispatchedAt: string;
  dispatchPlan: {
    incidentId: string;
    priority: 'P1_LIFE_SAFETY' | 'P2_PROPERTY_THREAT' | 'P3_URGENT_INVESTIGATION' | 'P4_ROUTINE';
    escalationLevel: 'RED_ALERT' | 'AMBER_ALERT' | 'YELLOW_MONITOR';
    externalServicesRequired: {
      callPolice: boolean;
      callAmbulance: boolean;
      callFireBrigade: boolean;
      justification: string;
    };
    guardDispatchRunbook: string[];
    residentBroadcastMessage: string;
    estimatedContainmentMinutes: number;
    incidentCommanderChecklist: string[];
  };
}

export interface SafetyVisitorScreeningRequest {
  visitorId?: string;
  visitorName: string;
  visitorType?: 'GUEST' | 'DELIVERY' | 'CAB' | 'SERVICE' | 'COURIER' | string;
  phone?: string;
  vehicleNumber?: string;
  flatNumber: string;
  tower: string;
  checkInTime?: string;
  currentDurationMinutes?: number;
  maxPermittedMinutes?: number;
  hostApproved?: boolean;
}

export interface SafetyVisitorScreeningResponse {
  status: 'success' | 'error';
  auditedAt: string;
  visitorSummary: {
    visitorName: string;
    flatNumber: string;
    visitorType: string;
  };
  auditResult: {
    clearanceStatus: 'APPROVED' | 'CONDITIONAL_ENTRY' | 'OVERSTAY_ALERT' | 'FLAGGED_SECURITY_CHECK' | 'DENIED';
    riskScore: number;
    isOverstay: boolean;
    overstayDurationMinutes: number;
    recommendedActions: string[];
    whatsappAlertToResident: string;
    gateSecurityInstructions: string;
  };
}

export interface SafetyANPRParkingRequest {
  licensePlate: string;
  gateId?: string;
  confidenceScore?: number;
  vehicleType?: 'TWO_WHEELER' | 'FOUR_WHEELER' | 'COMMERCIAL' | 'EMERGENCY' | string;
  matchedResident?: { name?: string; flat?: string; tower?: string } | null;
  assignedSlot?: string | null;
  detectedSlot?: string | null;
  isBlacklisted?: boolean;
  priorViolationsCount?: number;
}

export interface SafetyANPRParkingResponse {
  status: 'success' | 'error';
  evaluatedAt: string;
  vehicle: string;
  enforcementResult: {
    barrierDecision: 'OPEN_BARRIER' | 'HOLD_FOR_MANUAL_PASS' | 'DENY_ACCESS_AND_ALERT';
    isViolation: boolean;
    violationClassification: 'NONE' | 'UNAUTHORIZED_RESIDENT_SLOT' | 'CRITICAL_SAFETY_HAZARD' | 'NO_PARKING_CORRIDOR' | 'COMMERCIAL_OVERNIGHT';
    penaltyEnforcement: 'NONE' | 'FIRST_WARNING_SMS' | 'FINE_500_INR' | 'FINE_1000_INR_WHEEL_CLAMP' | 'TOWING_NOTICE';
    assignedSlot: string;
    guardAction: string;
    driverNotification: string;
  };
}

export interface SafetyStaffKYCAttendanceRequest {
  staffId: string;
  staffName: string;
  serviceType: string;
  phone?: string;
  kycStatus?: 'VERIFIED' | 'PENDING' | 'EXPIRED' | 'REJECTED' | string;
  policeVerificationDate?: string;
  checkInTimestamp?: string;
  authorizedWorkingHours?: string;
  associatedFlats?: string[];
}

export interface SafetyStaffKYCAttendanceResponse {
  status: 'success' | 'error';
  auditedAt: string;
  staffId: string;
  staffName: string;
  complianceAudit: {
    accessVerdict: 'PERMIT_ENTRY' | 'PROVISIONAL_ENTRY_WARNING' | 'DENIED_SECURITY_DESK';
    kycComplianceGrade: 'FULLY_COMPLIANT' | 'PROVISIONAL_GRACE' | 'CRITICAL_NON_COMPLIANT';
    curfewAnomaly: boolean;
    curfewNotes: string;
    renewalUrgency: 'NONE' | 'RENEW_WITHIN_7_DAYS' | 'IMMEDIATE_ACTION_REQUIRED';
    notificationToEmployerFlats: string;
    securitySupervisorInstruction: string;
  };
}

export interface SafetyIoTHardwareSentinelRequest {
  deviceId: string;
  deviceType: 'ANPR_CAMERA' | 'BOOM_BARRIER' | 'RFID_CONTROLLER' | 'TURNSTILE' | 'SMART_LOCK' | string;
  location: string;
  firmwareVersion?: string;
  lastHeartbeatTimestamp?: string;
  consecutiveMissedHeartbeats?: number;
  lensTamperDetected?: boolean;
  rssiSignalDbm?: number;
  batteryLevelPercent?: number | null;
}

export interface SafetyIoTHardwareSentinelResponse {
  status: 'success' | 'error';
  evaluatedAt: string;
  deviceCode: string;
  deviceName: string;
  diagnostics: {
    vulnerabilityRisk: 'NORMAL' | 'DEGRADED_PERFORMANCE' | 'CRITICAL_BREACH_WINDOW';
    tamperLikelihood: 'LOW' | 'MEDIUM' | 'HIGH';
    rootCauseHypothesis: string;
    immediateMitigationStep: string;
    createMaintenanceWorkOrder: boolean;
    recommendedTechnicianVendor: string;
    fieldTechnicianChecklist: string[];
  };
}

export interface SafetyTrustPrivacyAuditRequest {
  auditPeriod?: string;
  cctvStreamsCount?: number;
  unauthorizedCctvAccessAttempts?: number;
  activeGeofencePatrolTrackingCount?: number;
  staffConsentRecords?: {
    totalStaff: number;
    explicitConsentSigned: number;
    missingConsent: number;
  };
  visitorDataRetentionDays?: number;
  legalRetentionLimitDays?: number;
  anprLogCount?: number;
}

export interface SafetyTrustPrivacyAuditResponse {
  status: 'success' | 'error';
  auditedAt: string;
  scope: string;
  privacyAudit: {
    dpdpComplianceGrade: 'GRADE_A_COMPLIANT' | 'GRADE_B_MINOR_CORRECTIONS' | 'GRADE_C_NON_COMPLIANT';
    communityTrustScore: number;
    privacyRiskLevel: 'LOW' | 'MODERATE' | 'HIGH';
    locationConsentAudit: {
      isPurposeLimitationMaintained: boolean;
      actionableRemediation: string;
    };
    cctvSurveillancePolicy: {
      dataPurgeRecommended: boolean;
      overRetainedDays: number;
      purgeInstruction: string;
    };
    residentTransparencyReport: string;
    managementCommitteeActionPoints: string[];
  };
}


// ─── Governance Module Interfaces ─────────────────────────────────────────────

export interface AgmQuorumAuditRequest {
  meetingId?: string;
  title: string;
  meetingDate?: string;
  totalEligibleOwners: number;
  statutoryQuorumPercent?: number;
  confirmedPhysical: number;
  confirmedVirtual: number;
  proxyVotesReceived?: number;
  towerBreakdown?: Array<{ tower: string; confirmed: number; total: number }>;
}

export interface AgmQuorumAuditResponse {
  status: 'success' | 'error';
  meetingId?: string;
  title: string;
  auditedAt: string;
  evaluation: {
    quorumStatus: 'QUORUM_MET' | 'NEAR_QUORUM' | 'QUORUM_DEFICIT';
    quorumPercentageCurrent: number;
    statutoryQuorumRequired: number;
    attendeesCount: number;
    shortfall: number;
    adjournmentRisk: 'NONE' | 'LOW' | 'HIGH' | 'CRITICAL';
    towerOutreachTargets: Array<{
      tower: string;
      shortfallNotes: string;
      recommendedAction: string;
    }>;
    governanceVerdict: string;
    whatsappBroadcastBulletin: string;
  };
}

export interface GovernanceMomExtractRequest {
  meetingId?: string;
  title: string;
  meetingDate?: string;
  attendees?: string[];
  rawNotes: string;
}

export interface GovernanceMomExtractResponse {
  status: 'success' | 'error';
  meetingId?: string;
  title: string;
  generatedAt: string;
  mom: {
    executiveSummary: string;
    resolutions: Array<{
      resId: string;
      title: string;
      verdict: 'PASSED_UNANIMOUSLY' | 'PASSED_MAJORITY' | 'REJECTED' | 'DEFERRED';
      details: string;
    }>;
    actionItems: Array<{
      task: string;
      assignedTo: string;
      deadline: string;
      priority: 'HIGH' | 'MEDIUM' | 'LOW';
    }>;
    deferredMatters: string[];
    formalMoMBulletin: string;
  };
}

export interface VotingIntegrityAuditRequest {
  voteId?: string;
  title: string;
  totalEligibleVoters: number;
  castVotes: Array<{
    flatNo: string;
    ownerName?: string;
    timestamp: string;
    choice: string;
    ipHash?: string;
  }>;
  disqualifiedFlats?: string[];
}

export interface VotingIntegrityAuditResponse {
  status: 'success' | 'error';
  voteId?: string;
  election: string;
  certifiedAt: string;
  audit: {
    auditStatus: 'VERIFIED_CLEAN' | 'IRREGULARITIES_DETECTED' | 'CONTESTED_BALLOT';
    integrityScore: number;
    totalCast: number;
    validVotesCount: number;
    invalidVotesCount: number;
    anomalies: Array<{
      flatNo: string;
      type: 'DUPLICATE_VOTE' | 'DISQUALIFIED_VOTER' | 'DEVICE_CLUSTERING';
      remedy: string;
    }>;
    officialCertifiedTally: Array<{
      option: string;
      validVotes: number;
      percentage: number;
    }>;
    commissionerCertification: string;
  };
}

export interface ResolutionLegalFormatRequest {
  title: string;
  resolutionType?: string;
  rawContent?: string;
  resolutionId?: string | number;
  proposedBy?: string;
  rawDescription?: string;
  category?: 'BYLAW_AMENDMENT' | 'CAPITAL_EXPENDITURE' | 'PENALTY_POLICY' | 'EASEMENT_RIGHT';
  bylawFramework?: string;
}

export interface ResolutionLegalFormatResponse {
  status: 'success' | 'error';
  legalDraft?: {
    title?: string;
    preamble?: string;
    resolutionBody?: string;
    statutoryReferences?: string[];
    legalCitations?: string[];
    clauses?: string[];
    refNumber?: string;
    resolutionClassification?: string;
    bylawComplianceStatus?: string;
    formalTitle?: string;
    votingRequirement?: string;
    operativeClauses?: string[];
    statutoryCitations?: string[];
  };
  title: string;
  formattedAt: string;
  legalReview: {
    legalViability: 'LEGALLY_SOUND' | 'MODIFICATIONS_REQUIRED' | 'STATUTORY_VIOLATION_RISK';
    complianceScore: number;
    statutoryMajorityRequired: 'SIMPLE_MAJORITY' | 'TWO_THIRDS_MAJORITY' | 'UNANIMOUS';
    legalRiskAnalysis: Array<{
      aspect: string;
      riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
      advice: string;
    }>;
    formalResolutionText: {
      whereasClauses: string[];
      resolvedClauses: string[];
      penaltyAndRemedyClause: string;
    };
    counselAdvisory: string;
  };
}

// ─── Amenities Module Interfaces ──────────────────────────────────────────────

export interface AmenityFairUsageAuditRequest {
  resourceId?: string;
  resourceName: string;
  targetDate?: string;
  recentBookingHistory: Array<{
    flatNo: string;
    bookingsInLast7Days?: number;
    peakHourBookings?: number;
    noShowCount?: number;
    requestedSlot?: string;
    isPeak?: boolean;
  }>;
}

export interface AmenityFairUsageAuditResponse {
  status: 'success' | 'error';
  resourceId?: string;
  resource: string;
  auditedAt: string;
  evaluation: {
    fairnessVerdict: 'APPROVED' | 'STANDBY_WAITLIST' | 'COOLDOWN_RESTRICTION';
    fairnessScore: number;
    quotaStatus: {
      weeklyUsed: number;
      weeklyAllowed: number;
      peakHourLimitReached: boolean;
    };
    hoardingRisk: 'LOW' | 'MODERATE' | 'HIGH';
    restrictionReason: string;
    recommendedAction: string;
    residentNotice: string;
  };
}

export interface AmenityBlackoutRescheduleRequest {
  facilityName: string;
  incidentType: string;
  blackoutStart: string;
  blackoutEnd: string;
  affectedBookings: Array<{
    bookingId: string;
    flatNo: string;
    residentName?: string;
    slot: string;
    feePaid?: number;
  }>;
}

export interface AmenityBlackoutRescheduleResponse {
  status: 'success' | 'error';
  facility: string;
  incident: string;
  processedAt: string;
  resolution: {
    totalAffectedBookings: number;
    totalRefundAmount: number;
    compensationPolicy: string;
    rescheduleOptions: Array<{
      bookingId: string;
      flatNo: string;
      suggestedAlternativeSlot: string;
    }>;
    residentBroadcastMessage: string;
  };
}

export interface AmenityDepositInspectionRequest {
  bookingId: string;
  facilityName: string;
  residentFlat: string;
  residentName?: string;
  securityDepositPaid: number;
  preInspectionStatus?: string;
  postInspectionNotes: string;
  photosCount?: number;
}

export interface AmenityDepositInspectionResponse {
  status: 'success' | 'error';
  bookingId: string;
  facility: string;
  flat: string;
  auditedAt: string;
  depositSettlement: {
    arbitrationVerdict: 'FULL_RELEASE' | 'PARTIAL_REFUND_WITH_DEDUCTIONS' | 'DEPOSIT_FORFEITED';
    securityDepositOriginal: number;
    totalDeductions: number;
    netRefundAmount: number;
    itemizedDeductions: Array<{
      category: 'CLEANING' | 'DAMAGE_REPAIR' | 'CURFEW_PENALTY';
      amount: number;
      description: string;
    }>;
    inspectorRemarks: string;
    residentSettlementLetter: string;
  };
}


// ─── Phase 2: Multi-Vendor B2C Commerce & CPOS Tenancy CRM ──────────────────

export interface KitchenPrepDelayAuditRequest {
  orderId: string;
  restaurantName: string;
  items?: Array<{ name: string; quantity: number; prepComplexity?: 'LOW' | 'MEDIUM' | 'HIGH' }>;
  activeKitchenQueueCount?: number;
  riderArrivalEtaMinutes?: number;
}

export interface KitchenPrepDelayAuditResponse {
  status: 'success' | 'fallback' | 'error';
  orderId: string;
  restaurantName: string;
  auditedAt: string;
  kitchenStatus: 'ON_TRACK' | 'MODERATE_DELAY' | 'BOTTLENECK_DETECTED';
  delayMinutes: number;
  originalEta: string;
  revisedEta: string;
  bottleneckReason: string;
  mitigationActions: string[];
  customerUpdateMessage: string;
}

export interface CateringPortionOptimizeRequest {
  eventTitle: string;
  totalGuests: number;
  dietarySplit?: { vegCount: number; nonVegCount: number; jainCount?: number };
  occasionType: string;
  servingStyle?: 'BUFFET' | 'SIT_DOWN_THALI' | 'HIGH_TEA';
}

export interface CateringPortionOptimizeResponse {
  status: 'success' | 'fallback' | 'error';
  eventTitle: string;
  auditedAt: string;
  totalGuests: number;
  dietarySplit: { vegCount: number; nonVegCount: number; jainCount: number };
  optimizedPortions: Array<{ item: string; totalKg?: number; totalPcs?: number; perHeadGrams?: number; perHeadPcs?: number }>;
  recommendedBufferPercentage: number;
  estimatedCostPerHead: number;
  totalEstimatedBudget: number;
  foodWasteMitigationTips: string;
}

export interface FoodFssaiAllergenAuditRequest {
  kitchenName: string;
  auditScope?: string;
  sampleDishes?: string[] | any[];
  fssaiLicense: string;
  speciality?: string;
  cuisineTypes?: string;
  dishes?: Array<{ name: string; ingredients: string; declaredAllergens?: string[] }>;
}

export interface FoodFssaiAllergenAuditResponse {
  status: 'success' | 'fallback' | 'error';
  kitchenName: string;
  complianceStatus?: string;
  riskLevel?: string;
  fssaiValidated?: boolean;
  detectedAllergens?: string[];
  recommendedLabels?: string[];
  requiredRemediations?: string[];
  auditedAt: string;
  fssaiLicense: string;
  complianceVerdict: 'APPROVED' | 'APPROVED_WITH_CAUTIONS' | 'ACTION_REQUIRED_REJECTED';
  fssaiStatus: 'VALID_FORMAT' | 'INVALID_SYNTAX' | 'EXPIRED_OR_SUSPECT';
  allergenAudit: Array<{ dish: string; allergensIdentified: string[]; warningSeverity: 'LOW' | 'MODERATE' | 'HIGH' }>;
  missingDisclosures: string[];
  foodSafetyAdvisory: string;
}

export interface DiningYieldAuditRequest {
  restaurantId?: string | number;
  reservationDate?: string;
  currentBookedCovers?: number;
  totalCapacity?: number;
  historicalNoShowRate?: number;
  restaurantName?: string;
  reservationId?: string;
  partySize: number;
  slotTime: string;
  specialRequests?: string;
}

export interface DiningYieldAuditResponse {
  status: 'success' | 'fallback' | 'error';
  restaurantName: string;
  actionRecommended?: string;
  expectedTurnaroundMinutes?: number;
  dynamicDepositRecommended?: number | boolean;
  tableReallocations?: Array<{ tableId?: string; currentCapacity?: number; suggestedCapacity?: number; reason?: string; targetTable?: string; capacity?: number; notes?: string }>;
  revenueMaximizationTip?: string;
  auditedAt: string;
  partySize: number;
  turnaroundEstimateMinutes: number;
  noShowRisk: 'LOW' | 'MODERATE' | 'HIGH';
  noShowProbability: number;
  tableAllocationRecommendation: string;
  waitlistAutoReleaseMinutes: number;
  yieldAdvice: string;
}

export interface CommercialTenantKycAuditRequest {
  tenantName: string;
  pan?: string;
  tradeName?: string;
  unitNumber?: string;
  cinNumber?: string;
  cin?: string;
  gstin?: string;
  tradeCategory?: string;
  proposedUsageDescription?: string;
  authorizedSignatory?: string;
  businessNature?: string;
  requestedUnitId?: string;
  proposedMonthlyRent?: number;
}

export interface CommercialTenantKycAuditResponse {
  status: 'success' | 'fallback' | 'error';
  tenantName: string;
  verificationStatus?: string;
  riskScore?: number;
  gstinStatus?: string;
  cinStatus?: string;
  litigationFlags?: string[];
  recommendations?: string[];
  auditedAt: string;
  unitNumber: string;
  cinNumber: string;
  gstin: string;
  kycVerdict: 'CLEARED' | 'CONDITIONAL_APPROVAL' | 'REJECTED_UNAUTHORIZED';
  riskRating: 'LOW_RISK' | 'MODERATE_RISK' | 'HIGH_RISK';
  tradeCategory: string;
  bylawZoningCompliance: 'PERMITTED_COMMERCIAL' | 'RESTRICTED_REQUIRING_NOC' | 'PROHIBITED';
  hazardFlags: string[];
  recommendedSecurityDepositMonths: number;
  committeeReviewSummary: string;
}

export interface LeaseRentEscalationRequest {
  leaseId?: string;
  unitId?: string;
  tenantName?: string;
  currentMonthlyRent?: number;
  currentBaseRent?: number;
  unitNumber?: string;
  escalationPercentage?: number;
  escalationRatePercent?: number;
  effectiveFrom?: string;
  effectiveDate?: string;
  securityDepositCurrent?: number;
  leaseTermYears?: number;
  camChargesPerSqFt?: number;
  unitAreaSqFt?: number;
  gstRatePercent?: number;
}

export interface LeaseRentEscalationResponse {
  status: 'success' | 'fallback' | 'error';
  leaseId: string;
  newBaseRent?: number;
  camChargesTotal?: number;
  gstAmount?: number;
  totalMonthlyPayable?: number;
  annualSchedule?: Array<{ year: number; baseRent?: number; cam?: number; camCharges?: number; gst?: number; totalMonthly?: number; totalPayable?: number; escalationPct?: number }>;
  auditedAt: string;
  unitId: string;
  currentMonthlyRent: number;
  escalationPercentage: number;
  escalatedMonthlyRent: number;
  effectiveFrom: string;
  taxBreakdown: {
    baseRent: number;
    gstRate: number;
    gstAmount: number;
    tdsRate: number;
    tdsDeduction: number;
    netPayableByTenant: number;
  };
  depositAdjustmentRequired: number;
  statutoryNotes: string;
}

export interface CommercialFitoutAuditRequest {
  unitNumber?: string;
  tenantName?: string;
  unitId?: string;
  applicantName?: string;
  sanctionedPowerKw?: number;
  requestedPowerKw?: number;
  structuralChangesDescription?: string;
  fitoutStage?: string;
  fireNocAttached?: boolean;
  checklistItems?: Array<{ item: string; status: string }>;
}

export interface CommercialFitoutAuditResponse {
  status: 'success' | 'fallback' | 'error';
  unitNumber: string;
  complianceScore?: number;
  nextInspectionDate?: string;
  fireSafetyApproved?: boolean;
  structuralClearance?: boolean;
  passedItems?: string[];
  auditedAt: string;
  applicantName: string;
  fitoutStatus: 'APPROVED' | 'APPROVED_WITH_CONDITIONS' | 'REVISE_AND_RESUBMIT';
  sanctionedPowerKw: number;
  requestedPowerKw: number;
  inspectionFindings: {
    structuralPartitions: string;
    fireSprinklers: string;
    exhaustDucting: string;
    facadeSignage: string;
  };
  safetyConditions: string[];
  fitoutPermitNumber: string;
}

export interface TenantChurnRenewalRequest {
  tenantId?: string;
  businessName?: string;
  tenantName?: string;
  leaseId?: string;
  unitNumber?: string;
  unitId?: string;
  leaseExpiryDate: string;
  monthlyFootfallTrend?: string;
  maintenancePaymentStatus?: string;
  paymentDelayHistoryDays?: number;
  maintenanceTicketCount?: number;
  footfallDropPercent?: number;
  currentRent?: number;
}

export interface TenantChurnRenewalResponse {
  status: 'success' | 'fallback' | 'error';
  tenantId: string;
  businessName: string;
  auditedAt: string;
  unitNumber: string;
  leaseExpiryDate: string;
  renewalProbability: number;
  churnRisk: 'LOW' | 'MODERATE' | 'LOW_TO_MODERATE' | 'HIGH';
  renewalLikelihoodPercent?: number;
  predictedVacancyLoss?: number;
  suggestedIncentives?: string[];
  recommendedAccountAction?: string;
  healthIndicators: {
    footfallTrend: string;
    paymentRegularity: string;
    utilityEfficiency: string;
  };
  retentionIncentiveProposal: string;
  executiveRecommendation: string;
}


// ─── Phase 3: Smart Infrastructure & Personal Fintech Interfaces ─────────────

export interface GeneratorFuelAnomalyRequest {
  generatorId?: string;
  generatorName?: string;
  fuelCapacityLiters?: number;
  currentFuelLevelLiters?: number;
  previousFuelLevelLiters?: number;
  runHoursSinceLastRefill?: number;
  totalRunHours?: number;
  lastServiceHours?: number;
  loadPercentage?: number;
}

export interface GeneratorFuelAnomalyResponse {
  status?: 'success' | 'fallback' | 'error';
  generatorId: string;
  anomalySeverity: 'NORMAL' | 'SUSPECTED_PILFERAGE' | 'SENSOR_ANOMALY' | 'CRITICAL_OVERCONSUMPTION';
  fuelConsumptionLitersPerHour: number;
  expectedBurnRateRange: string;
  theftOrLeakageRisk: 'LOW' | 'MODERATE' | 'HIGH';
  hoursRemainingToBCheck: number;
  projectedBCheckDate: string;
  alerts: string[];
  maintenanceDirectives: string[];
}

export interface WaterLeakSentinelRequest {
  sumpCapacityLiters?: number;
  currentSumpLevelLiters?: number;
  overheadTankLevelLiters?: number;
  inflowFromMetersLiters?: number;
  tankerReceiptsTodayLiters?: number;
  testedTds?: number;
  testedPh?: number;
  monitoredHours?: number;
}

export interface WaterLeakSentinelResponse {
  status?: 'success' | 'fallback' | 'error';
  leakStatus: 'SECURE' | 'MINOR_TRANSMISSION_LOSS' | 'PIPE_BURST_PROBABLE' | 'CRITICAL_SUMP_DRAIN';
  transmissionLossPercentage: number;
  estimatedLossLitersPerHour: number;
  tankerQualityVerdict: 'COMPLIANT' | 'HIGH_TDS_REJECT' | 'ACIDIC_REJECT' | 'SUSPICIOUS_SOURCE';
  measuredTds: number;
  measuredPh: number;
  suspectedLeakZones: string[];
  actionPlan: string[];
}

export interface EvChargingLoadArbitrateRequest {
  stationId?: string;
  transformerCapacityKw?: number;
  gridSanctionedKw?: number;
  solarOutputKw?: number;
  currentBaseloadKw?: number;
  currentCommunityBaselineLoadKw?: number;
  activeEvSessionsCount?: number;
  requestedChargingSlots?: Array<{ bayId: string; vehicleType: string; currentSocPct: number; targetSocPct: number; departureTime: string }>;
  isPeakTariffHour?: boolean;
  chargers?: Array<{
    chargerId?: string;
    bayId?: string;
    vehicleModel?: string;
    currentDrawKw?: number;
    currentDemandKw?: number;
    requestedKwh?: number;
    batteryLevelPct?: number;
    priorityScore?: number;
    status?: string;
    [key: string]: any;
  }>;
}

export interface EvChargingLoadArbitrateResponse {
  status?: 'success' | 'fallback' | 'error';
  gridLoadStatus: 'OPTIMAL' | 'APPROACHING_THRESHOLD' | 'PEAK_THROTTLED' | 'EMERGENCY_SHEDDING';
  gridStatus?: string;
  totalDemandKw?: number;
  headroomKw?: number;
  estimatedCostSavingsInr?: number;
  peakTariffAvoided?: boolean;
  arbitrationStrategy?: string;
  actionableDirectives?: Array<any>;
  currentTransformerUtilizationPercent: number;
  activeSessionsCount: number;
  throttledBaysCount: number;
  estimatedCostSavingsRupees: number;
  recommendedChargingQueue: Array<{
    bayId: string;
    allocatedKw: number;
    priority: string;
    status: string;
  }>;
  peakLoadDirectives: string;
}

export interface IotSubmeterTamperAuditRequest {
  meterId?: string;
  historicalAvgDailyUnits?: number;
  flatNumber?: string;
  meterType?: 'ELECTRICITY' | 'WATER' | 'GAS';
  masterBoundaryMeterReading?: number;
  submeterReadingsSum?: number;
  unmeteredCommonAreaEstimated?: number;
  monitoredPeriodDays?: number;
  suspiciousFlatUnits?: Array<{ unitId: string; averageDailyConsumption: number; reportedDailyConsumption: number }>;
  currentCycleReadings?: Array<{
    date?: string;
    readingDate?: string;
    kwh?: number;
    unitsKwhOrLiters?: number;
    peakKw?: number;
    reversePowerDetected?: boolean;
    magnetTamperAlert?: boolean;
    [key: string]: any;
  }>;
  rssiSignalStrengthDbm?: number;
}

export interface IotSubmeterTamperAuditResponse {
  status?: 'success' | 'fallback' | 'error';
  tamperRiskScore?: number;
  anomalyClassification?: string;
  tamperConfidencePct?: number;
  revenueLeakageEstimatedInr?: number;
  evidencePoints?: string[];
  dispatchTechnician?: boolean;
  recommendedAction?: string;
  tamperRiskLevel: 'LOW' | 'MODERATE_ANOMALY' | 'SUSPECTED_TAMPER' | 'IMMEDIATE_INVESTIGATION';
  discrepancyPercentage: number;
  masterMeterConsumptionKwh: number;
  submeterAggregatedKwh: number;
  unmeteredCommonAreaKwh: number;
  flaggedMeters: Array<{ unitId: string; reason: string; severity: string }>;
  auditObservations: string;
  recommendedInspectionOrders: string[];
}

export interface SplitDebtSimplifyRequest {
  groupId: string;
  rawTransactions?: any[];
  members?: any[];
  groupName?: string;
  membersCount?: number;
  expenses?: Array<{ paidBy: string; amount: number; splitBetween: string[] }>;
}

export interface SplitDebtSimplifyResponse {
  status?: 'success' | 'fallback' | 'error';
  groupId: string;
  originalTransferCount?: number;
  optimizedTransferCount?: number;
  cashFlowVolumeSavedInr?: number;
  settlementRationale?: string;
  simplifiedTransfers?: Array<{ from: string; to: string; amount: number }>;
  originalTransactionCount: number;
  minimizedTransactionCount: number;
  totalVolumeRupees: number;
  settlementPlan: Array<{
    fromResident: string;
    toResident: string;
    amount: number;
    upiId: string;
    purpose: string;
  }>;
  efficiencySavingsSummary: string;
}

export interface HouseholdBudgetDriftRequest {
  householdId?: string;
  flatNumber?: string;
  currentMonthSpend?: number;
  pastThreeMonthsAverage?: number;
  categoryBreakdown?: Array<{ category: string; amount: number; budgetLimit?: number }>;
}

export interface HouseholdBudgetDriftResponse {
  status?: 'success' | 'fallback' | 'error';
  householdId: string;
  monthlyTotalExpense: number;
  trailingThreeMonthAverage: number;
  budgetDriftPercentage: number;
  driftSeverity: 'WITHIN_BUDGET' | 'MINOR_VARIANCE' | 'MODERATE_SURGE' | 'CRITICAL_OVERSPEND';
  highestSurgeCategories: Array<{
    category: string;
    currentSpend: number;
    averageSpend: number;
    surgePct: number;
  }>;
  actionableTips: string[];
}

export interface MicroKhataDuesAuditRequest {
  residentId?: string;
  ledgerEntries?: any[];
  storeName?: string;
  storeOrResidentId?: string;
  flatNumber?: string;
  entries?: Array<{ counterpartyFlat: string; counterpartyName: string; amount: number; direction: 'GIVEN' | 'TAKEN'; daysPending: number; notes: string }>;
}

export interface MicroKhataDuesAuditResponse {
  status?: 'success' | 'fallback' | 'error';
  residentId: string;
  totalOutstandingInr?: number;
  highRiskOverdueInr?: number;
  recommendedWriteOffsInr?: number;
  actionableFollowupStrategy?: string;
  debtorRiskAnalysis?: Array<{ debtorId: string; name: string; amount: number; overdueDays: number; riskRating: string; debtorName?: string; debtorFlat?: string; daysOverdue?: number; outstandingAmountInr?: number; riskTier?: string; customReminderMessage?: string }>;
  totalOutstandingReceivable: number;
  totalOutstandingPayable: number;
  netBalance: number;
  communityRepaymentTrustScore: number;
  agingBreakdown: {
    zeroToFifteenDays: number;
    sixteenToThirtyDays: number;
    thirtyOneToSixtyDays: number;
    overSixtyDays: number;
  };
  friendlyReminderDigest: string;
}

export interface SplitReceiptDuplicateDetectRequest {
  merchantName?: string;
  candidateBill?: any;
  recentCommunityBills?: any[];
  invoiceNumber?: string;
  billDate?: string;
  totalAmount?: number;
  receiptImageData?: string;
  existingReceiptNumbers?: string[];
}

export interface SplitReceiptDuplicateDetectResponse {
  status?: 'success' | 'fallback' | 'error';
  receiptVerificationStatus: 'VERIFIED_GENUINE' | 'SUSPECTED_DUPLICATE' | 'MISMATCHED_METADATA' | 'DOCTORED_RECEIPT_FLAG';
  fraudAnomalyRisk?: string;
  isDuplicateSuspected?: boolean;
  duplicateConfidencePct?: number;
  riskExplanation?: string;
  potentialMatches?: any[];
  duplicateDetected: boolean;
  confidenceScore: number;
  merchantName: string;
  invoiceNumber: string;
  billDate: string;
  totalAmount: number;
  itemCount: number;
  gstinMatched: boolean;
  fraudRiskFlags: string[];
  auditorNotes: string;
}


// ─── Phase 4: Vehicle Care, Mobility, Notices & DPDP Privacy Interfaces ───────

export interface WashSlotWaterAuditRequest {
  bookingId?: string;
  vehicleType?: 'HATCHBACK' | 'SEDAN' | 'SUV' | 'TWO_WHEELER' | 'LUXURY_SUV';
  vehicleNumber?: string;
  parkingSlot?: string;
  washType?: 'WATERLESS_ECO_FOAM' | 'PRESSURE_RINSE' | 'INTERIOR_DEEP_CLEAN';
  preferredTimeSlot?: string;
  allocatedBasementBay?: string;
}

export interface WashSlotWaterAuditResponse {
  status?: 'success' | 'fallback' | 'error';
  slotApproved: boolean;
  waterComplianceStatus: 'COMPLIANT_ECO_FOAM' | 'NON_COMPLIANT_RUNOFF' | 'WATER_QUOTA_EXCEEDED';
  allocatedLitersRecycled: number;
  allocatedFreshwaterLiters: number;
  basementDrainageClearance: boolean;
  slotTimeRecommended: string;
  ecoCertificationTag: string;
  waterSavedVsTraditionalWashLiters: number;
  recommendations: string[];
  auditTimestamp: string;
}

export interface WashBreakdownTriageRequest {
  incidentId?: string;
  residentId?: string;
  vehicleNumber?: string;
  parkingSlot?: string;
  issueType?: 'BATTERY_JUMPSTART' | 'FLAT_TYRE_PUNCTURE' | 'KEY_LOCKOUT' | 'COOLANT_LEAK';
  isUrgent?: boolean;
  notes?: string;
}

export interface WashBreakdownTriageResponse {
  status?: 'success' | 'fallback' | 'error';
  triagePriority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  breakdownCategory: string;
  technicianAssignedName: string;
  estimatedArrivalMinutes: number;
  requiredToolKit: string[];
  safetyPrecautions: string[];
  estimatedCostInr: number;
  coveredUnderSubscription: boolean;
  auditTimestamp: string;
}

export interface WashSubscriptionReconcileRequest {
  subscriptionId?: string;
  vendorId?: string;
  vendorName?: string;
  residentFlat?: string;
  vehicleNumber?: string;
  scheduledWashes?: number;
  completedWashes?: number;
  residentRatingAvg?: number;
  reportedMissedDates?: string[];
}

export interface WashSubscriptionReconcileResponse {
  status?: 'success' | 'fallback' | 'error';
  subscriptionId: string;
  scheduledWashes: number;
  completedWashes: number;
  missedWashesVendorFault: number;
  qualityRatingAvg: number;
  compensatoryCreditInr: number;
  streakBonusEligible: boolean;
  reconciliationVerdict: 'AUTO_RECONCILED' | 'MANUAL_INSPECTION_REQUIRED' | 'DISPUTED';
  auditSummary: string;
  auditTimestamp: string;
}

export interface CarpoolRouteOptimizeRequest {
  corridorName?: string;
  departureTime?: string;
  originCommunity?: string;
  destinationTechPark?: string;
  availableSeats?: number;
  poolers?: Array<{
    riderId: string;
    riderName: string;
    flatNumber: string;
    officeDestination: string;
    preferredTime: string;
  }>;
}

export interface CarpoolRouteOptimizeResponse {
  status?: 'success' | 'fallback' | 'error';
  corridorName: string;
  optimalRouteOrder: string[];
  totalRouteKm: number;
  estimatedTimeMinutes: number;
  fairFuelSplitPerRiderInr: number;
  carbonEmissionSavedKg: number;
  pickupSchedule: Array<{
    riderName: string;
    flatNumber: string;
    pickupTime: string;
  }>;
  routingRationale: string;
  auditTimestamp: string;
}

export interface ShuttleDispatchForecastRequest {
  shuttleRouteId?: string;
  routeName?: string;
  currentHour?: number;
  activeReservationsCount?: number;
  shuttleCapacity?: number;
  historicalDemandFactor?: number;
  weatherCondition?: string;
}

export interface ShuttleDispatchForecastResponse {
  status?: 'success' | 'fallback' | 'error';
  shuttleRouteId: string;
  routeName: string;
  projectedOccupancyPct: number;
  capacityRisk: 'LOW' | 'MODERATE' | 'HIGH_SURGE_RISK';
  recommendedFrequencyMinutes: number;
  deployBackupShuttle: boolean;
  optimalDepartureWindow: string;
  passengerSafetyDirectives: string[];
  auditTimestamp: string;
}

export interface NoticeStatutoryFormatRequest {
  draftTitle?: string;
  rawNoticeContent?: string;
  issuingAuthority?: 'MANAGEMENT_COMMITTEE' | 'ESTATE_MANAGER' | 'FACILITY_ADMIN' | 'SUB_COMMITTEE';
  applicableBylawSubject?: string;
  urgencyLevel?: 'ROUTINE' | 'IMPORTANT' | 'STATUTORY_COMPLIANCE';
}

export interface NoticeStatutoryFormatResponse {
  status?: 'success' | 'fallback' | 'error';
  statutoryCompliance: 'COMPLIANT_WITH_BYLAWS' | 'AMENDMENT_RECOMMENDED' | 'NON_COMPLIANT';
  sentimentToneScore: number;
  revisedEnglishNotice: string;
  hindiTranslation: string;
  regionalTranslation: string;
  bylawCitation: string;
  recommendedCategory: string;
  auditTimestamp: string;
}

export interface NoticeEmergencySanitizeRequest {
  incidentType?: 'POWER_OUTAGE' | 'LIFT_ENTRAPMENT' | 'WATER_SUPPLY_LOSS' | 'FIRE_ALARM' | 'STORM_ALERT';
  headline?: string;
  details?: string;
  affectedBlocks?: string[];
  reportedTime?: string;
}

export interface NoticeEmergencySanitizeResponse {
  status?: 'success' | 'fallback' | 'error';
  severityLevel: 'MEDIUM' | 'HIGH' | 'CRITICAL';
  urgencyClassification: string;
  emergencyHeadline: string;
  sanitizedBroadcastMessage: string;
  actionableDos: string[];
  actionableDonts: string[];
  expectedResolutionEtaMinutes: number;
  escalationHelpline: string;
  auditTimestamp: string;
}

export interface CctvRedactionAuditRequest {
  requestId?: string;
  requestType?: 'RIGHT_TO_ERASURE' | 'RIGHT_TO_ACCESS' | 'ACCIDENT_DISPUTE_REVIEW';
  applicantFlat?: string;
  applicantRole?: 'OWNER' | 'TENANT' | 'VISITOR';
  cameraZone?: string;
  incidentTimestamp?: string;
  logRetentionAgeDays?: number;
}

export interface CctvRedactionAuditResponse {
  status?: 'success' | 'fallback' | 'error';
  erasureEligible: boolean;
  statutoryRetentionPeriodDays: number;
  retentionExpiryDate: string;
  anonymizationRequired: boolean;
  redactionProtocol: string[];
  legalHoldActive: boolean;
  complianceCertificateId: string;
  rejectionReason: string | null;
  auditTimestamp: string;
}


// ─── Batch 2: Community Services (Pet, IoT, Group Buying, Jobs, Inventory) ────

export interface PetRegistryAssistRequest {
  petId?: string;
  petName: string;
  species: 'DOG' | 'CAT' | 'BIRD' | 'OTHER' | string;
  breed?: string;
  ownerFlat: string;
  ownerName: string;
  vaccinationStatus?: 'UP_TO_DATE' | 'EXPIRING_SOON' | 'OVERDUE';
  rabiesVaccineExpiry?: string;
  microchipId?: string;
}

export interface PetRegistryAssistResponse {
  status?: 'success' | 'fallback' | 'error';
  petId: string;
  complianceVerdict: 'COMPLIANT' | 'VACCINATION_PENDING' | 'ACTION_REQUIRED';
  societyPassportNumber: string;
  healthAssessment: {
    vaccinationValid: boolean;
    daysUntilExpiry: number;
    recommendedDewormingDate: string;
  };
  communityGuidelines: string[];
  auditedAt: string;
}

export interface LostPetAlertRequest {
  petName: string;
  species: string;
  breed?: string;
  colorAndMarkings?: string;
  lastSeenLocation: string;
  lastSeenTimestamp?: string;
  ownerFlat: string;
  contactMaskedPhone?: string;
  rewardOfferedInr?: number;
}

export interface LostPetAlertResponse {
  status?: 'success' | 'fallback' | 'error';
  alertId: string;
  broadcastHeadline: string;
  urgencyLevel: 'HIGH' | 'CRITICAL';
  sanitizedSearchPoster: {
    description: string;
    keySearchLocations: string[];
    guardInstruction: string;
    whatsappShareText: string;
  };
  generatedAt: string;
}

export interface PetServicesMatchRequest {
  serviceType: 'VET_CLINIC' | 'GROOMING' | 'PET_BOARDING' | 'TRAINER' | 'DOG_WALKER';
  preferredRadiusKm?: number;
  urgency?: 'ROUTINE' | 'EMERGENCY';
  petSpecies?: string;
}

export interface PetServicesMatchResponse {
  status?: 'success' | 'fallback' | 'error';
  recommendedProviders: Array<{
    name: string;
    type: string;
    rating: number;
    distanceKm: number;
    phone: string;
    verifiedCommunityPartner: boolean;
  }>;
  matchedAt: string;
}

export interface IotMeterHealthSummaryRequest {
  communityId?: string;
  meters: Array<{
    meterSerialNumber: string;
    meterType: 'WATER' | 'ELECTRICITY' | 'GAS' | string;
    unitNumber: string;
    blockName: string;
    protocol?: string;
    status: 'ACTIVE' | 'OFFLINE' | 'FAULT' | 'TAMPERED';
    lastReading: number;
    lastTelemetryTime?: string;
    batteryLevel?: number | null;
    leakDetected?: boolean;
  }>;
}

export interface IotMeterHealthSummaryResponse {
  status?: 'success' | 'fallback' | 'error';
  communityId: string | null;
  generatedAt: string;
  counts: {
    total: number;
    active: number;
    offline: number;
    fault: number;
    tampered: number;
    leakAlerts: number;
    lowBattery: number;
  };
  summary: {
    fleetStatus: 'HEALTHY' | 'ATTENTION' | 'DEGRADED' | 'INSUFFICIENT_DATA';
    summary: string;
    priorityMeters: Array<{
      serial: string;
      issue: string;
      priority: 'HIGH' | 'MEDIUM' | 'LOW';
      recommendedCheck: string;
    }>;
    dataQualityNotes: string[];
    nextChecks: string[];
  };
}

export interface IotMeterTelemetryReviewRequest {
  meterId: string;
  unitNumber: string;
  meterType: string;
  readings: Array<{
    timestamp: string;
    reading: number;
    flowRateOrDemandKw?: number;
    batteryLevel?: number;
  }>;
}

export interface IotMeterTelemetryReviewResponse {
  status?: 'success' | 'fallback' | 'error';
  meterId: string;
  anomalyDetected: boolean;
  classification: 'NORMAL' | 'BURST_LEAK' | 'CONTINUOUS_SEEPAGE' | 'TELEMETRY_DROP' | 'REVERSE_FLOW';
  confidenceScore: number;
  estimatedWasteVolumeOrKwh: number;
  recommendedTechnicianAction: string;
  residentAdvisory: string;
  auditedAt: string;
}

export interface IotMonthEndBillingReviewRequest {
  billingPeriod: string;
  societyId?: string;
  totalMetersCount: number;
  totalUnitsConsumed: number;
  baseTariffPerUnit: number;
  unmeteredLossPct: number;
}

export interface IotMonthEndBillingReviewResponse {
  status?: 'success' | 'fallback' | 'error';
  billingCycle: string;
  totalBilledAmountInr: number;
  lineLossLossAmountInr: number;
  reconciliationAudit: {
    discrepancyRisk: 'LOW' | 'MEDIUM' | 'HIGH';
    highConsumptionFlatsCount: number;
    zeroConsumptionFlatsCount: number;
    auditPassed: boolean;
  };
  cfbosInvoiceRecommendation: string;
  certifiedAt: string;
}

export interface GroupBuyingDealAuditRequest {
  deal: {
    id?: string;
    title: string;
    category?: string;
    description: string;
    mrp: number;
    savings?: number;
    tiers: Array<{
      minQty: number;
      maxQty?: number | null;
      pricePerUnit: number;
      label?: string;
    }>;
  };
}

export interface GroupBuyingDealAuditResponse {
  status?: 'success' | 'fallback' | 'error';
  dealId: string;
  auditedAt: string;
  audit: {
    decision: 'READY_FOR_REVIEW' | 'NEEDS_CHANGES' | 'INSUFFICIENT_INFORMATION';
    riskFlags: string[];
    tierAssessment: string;
    savingsAssessment: string;
    missingInformation: string[];
    recommendedEdits: string[];
    residentDisclosure: string;
  };
}

export interface GroupBuyingDemandMatchRequest {
  demandId?: string;
  itemName: string;
  requestedQuantity: number;
  preferredPriceTargetInr?: number;
  communityFlatsInterested: number;
}

export interface GroupBuyingDemandMatchResponse {
  status?: 'success' | 'fallback' | 'error';
  demandId: string;
  crowdFundingViability: 'READY_TO_LAUNCH' | 'AGGREGATING_DEMAND' | 'BELOW_MOQ';
  recommendedVendorCategories: string[];
  projectedCollectiveSavingsInr: number;
  targetLaunchDate: string;
}

export interface GroupBuyingDisputeTriageRequest {
  orderId: string;
  dealTitle: string;
  buyerFlat: string;
  issueType: 'MISSING_ITEM' | 'DAMAGED_GOODS' | 'PRICE_DISCREPANCY' | 'LATE_DELIVERY';
  description: string;
  amountInr: number;
}

export interface GroupBuyingDisputeTriageResponse {
  status?: 'success' | 'fallback' | 'error';
  orderId: string;
  triageVerdict: 'REFUND_APPROVED' | 'REPLACEMENT_DISPATCH' | 'VENDOR_INVESTIGATION';
  settlementAmountInr: number;
  vendorPenaltyInr: number;
  customerMessage: string;
  triagedAt: string;
}

export interface JobApplicationAssistRequest {
  applicantName: string;
  jobRole: string;
  experienceYears?: number;
  skills?: string[];
  rawDraftPitch?: string;
}

export interface JobApplicationAssistResponse {
  status?: 'success' | 'fallback' | 'error';
  applicationFitScore: number;
  tailoredCoverNote: string;
  recommendedResumeHighlights: string[];
  interviewPrepFocusAreas: string[];
  generatedAt: string;
}

export interface JobPostingQualityReviewRequest {
  jobTitle: string;
  companyOrReferrer: string;
  location: string;
  experienceRequired: string;
  rawJobDescription: string;
  salaryRange?: string;
}

export interface JobPostingQualityReviewResponse {
  status?: 'success' | 'fallback' | 'error';
  qualityRating: 'EXCELLENT' | 'NEEDS_COMPENSATION_CLARITY' | 'UNVERIFIED_LISTING';
  safetyAuditScore: number;
  suggestions: string[];
  formattedPostPreview: string;
  auditedAt: string;
}

export interface JobReferralMatchRequest {
  candidateId: string;
  skills: string[];
  targetCompanies: string[];
  targetRoles: string[];
}

export interface JobReferralMatchResponse {
  status?: 'success' | 'fallback' | 'error';
  matchedResidents: Array<{
    residentName: string;
    flatNumber: string;
    company: string;
    designation: string;
    mutualMatchScore: number;
  }>;
  introductionPrompt: string;
  matchedAt: string;
}

export interface InventoryDashboardAuditRequest {
  societyId?: string;
  criticalStockThreshold?: number;
  categories: string[];
}

export interface InventoryDashboardAuditResponse {
  status?: 'success' | 'fallback' | 'error';
  overallStockHealth: 'OPTIMAL' | 'REORDER_REQUIRED' | 'CRITICAL_STOCKOUT_RISK';
  criticalItems: Array<{
    itemName: string;
    currentQuantity: number;
    minimumThreshold: number;
    unit: string;
    urgency: 'HIGH' | 'MEDIUM';
  }>;
  recommendedReorderBudgetInr: number;
  auditedAt: string;
}

export interface InventoryStockManagementRequest {
  itemCode: string;
  itemName: string;
  currentStock: number;
  consumptionVelocityPerWeek: number;
  leadTimeDays: number;
}

export interface InventoryStockManagementResponse {
  status?: 'success' | 'fallback' | 'error';
  itemCode: string;
  reorderPoint: number;
  recommendedOrderQuantity: number;
  daysOfStockRemaining: number;
  supplierRecommendation: string;
  calculatedAt: string;
}


// ─── Batch 3: Extended Enterprise Modules (Finance, Insurance, CPN, Home Services, Academy) ──

export interface MaintenanceDuesAuditRequest {
  invoices: Array<{
    invoiceNumber: string;
    totalAmount: number;
    status: 'PAID' | 'OPEN' | 'OVERDUE' | string;
    dueDate?: string;
    flatNumber?: string;
  }>;
  asOfDate?: string;
}

export interface MaintenanceDuesAuditResponse {
  status?: 'success' | 'fallback' | 'error';
  summary: {
    asOfDate: string;
    count: number;
    paidCount: number;
    openCount: number;
    overdueCount: number;
    openBalance: number;
  };
  observations: string[];
  dataQualityFlags: string[];
  suggestedHumanChecks: string[];
  auditedAt: string;
}

export interface UtilityBillAutopayRequest {
  utilityType: 'BESCOM_POWER' | 'BWSSB_WATER' | 'PIPED_GAS' | 'DG_BACKUP';
  consumerNumber: string;
  billedAmountInr: number;
  dueByDate: string;
  autopayEnabled?: boolean;
}

export interface UtilityBillAutopayResponse {
  status?: 'success' | 'fallback' | 'error';
  utilityType: string;
  tariffAuditStatus: 'VERIFIED_CORRECT' | 'ABNORMAL_SURCHARGE_DETECTED' | 'RATE_HIKE_FLAG';
  recommendedPaymentMode: 'UPI_AUTOPAY' | 'MANUAL_VERIFICATION';
  estimatedLatePenaltyInr: number;
  dueDateReminderText: string;
}

export interface InsuranceClaimAssistRequest {
  policyNumber: string;
  insuredPerson: string;
  hospitalName?: string;
  admissionDate?: string;
  estimatedClaimAmountInr: number;
  treatmentType: string;
}

export interface InsuranceClaimAssistResponse {
  status?: 'success' | 'fallback' | 'error';
  policyNumber: string;
  cashlessEligibility: 'PRE_APPROVED_NETWORK_HOSPITAL' | 'REIMBURSEMENT_REQUIRED';
  requiredChecklistDocuments: string[];
  claimTimelineSlaHours: number;
  advisoryNote: string;
}

export interface ProfessionalNetworkMatchRequest {
  memberId: string;
  industry: string;
  interests: string[];
  seekingRole?: string;
  mentorshipInterest?: boolean;
}

export interface ProfessionalNetworkMatchResponse {
  status?: 'success' | 'fallback' | 'error';
  suggestedConnections: Array<{
    name: string;
    flat: string;
    company: string;
    title: string;
    sharedInterests: string[];
    matchScore: number;
  }>;
  suggestedMasterminds: string[];
}

export interface HomeHelpMatchRequest {
  requiredRole: 'COOK' | 'MAID' | 'NANNY' | 'ELDERCARE' | 'DRIVER';
  preferredTimeSlot: string;
  tower: string;
  languagesPreferred?: string[];
}

export interface HomeHelpMatchResponse {
  status?: 'success' | 'fallback' | 'error';
  verifiedHelpers: Array<{
    name: string;
    role: string;
    rating: number;
    experienceYears: number;
    currentlyWorkingTowers: string[];
    policeVerified: boolean;
  }>;
  suggestedMarketHourlyRateInr: number;
}

export interface AcademyDashboardAuditRequest {
  communityId?: string;
  activeProgramsCount?: number;
  registeredLearnersCount?: number;
}

export interface AcademyDashboardAuditResponse {
  status?: 'success' | 'fallback' | 'error';
  curriculumHealthScore: number;
  trendingCourses: string[];
  volunteerInstructorsRecognized: number;
  suggestedUpcomingWorkshops: string[];
}


// ─── Phase 7: Complete Functional Domain Workflows (Parking, Insurance, Academy, Community, etc.) ───

export interface SmartParkingAnprReviewRequest {
  vehicleNumber?: string;
  entryTime?: string;
  slotNumber?: string;
  gateId?: string;
  isAuthorized?: boolean;
}

export interface SmartParkingAnprReviewResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    matchConfidence: number;
    parkingSlotAssigned: string;
    accessDecision: 'PERMITTED' | 'FLAGGED' | 'MANUAL_INSPECTION';
    gateAction: string;
    notes: string;
  };
}

export interface SmartParkingEvChargingRequest {
  slotId?: string;
  vehicleNumber?: string;
  batteryPercent?: number;
  requestedKwh?: number;
  maxDurationHours?: number;
}

export interface SmartParkingEvChargingResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    chargingStatus: 'SCHEDULED' | 'CHARGING' | 'COMPLETED' | 'GRID_THROTTLED';
    allocatedPowerKw: number;
    estimatedCompletionTime: string;
    tariffInrPerKwh: number;
    loadRecommendation: string;
  };
}

export interface SmartParkingOperationsRequest {
  zone?: string;
  totalSlots?: number;
  occupiedSlots?: number;
  reservedSlots?: number;
  queryTime?: string;
}

export interface SmartParkingOperationsResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    occupancyRatePercent: number;
    availableVisitorSlots: number;
    availableResidentSlots: number;
    trafficCongestionLevel: 'LOW' | 'MODERATE' | 'HIGH';
    marshalingAdvice: string;
  };
}

export interface PetCareGuideRequest {
  petType?: string;
  breed?: string;
  ageYears?: number;
  query?: string;
  symptomsOrNeeds?: string;
}

export interface PetCareGuideResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    dietaryAdvice: string;
    exerciseRecommendations: string;
    vaccinationReminders: string[];
    emergencyContacts: string[];
    localVetServices: string[];
  };
}

export interface JobsBoardAssistantRequest {
  query?: string;
  residentSkills?: string[];
  preferredJobType?: 'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'FREELANCE';
  experienceYears?: number;
}

export interface JobsBoardAssistantResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    recommendedJobs: Array<{
      jobId: string;
      title: string;
      company: string;
      matchScore: number;
      location: string;
    }>;
    resumeTips: string[];
    communityReferralAdvice: string;
  };
}

export interface MyJobsOrganizerRequest {
  applicantId?: string;
  appliedJobs?: Array<{
    jobId: string;
    role: string;
    company: string;
    status: string;
    appliedDate?: string;
  }>;
}

export interface MyJobsOrganizerResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    upcomingInterviews: string[];
    pendingFollowUps: string[];
    applicationFunnelHealth: string;
    preparationChecklist: string[];
  };
}

export interface ProcurementDashboardRequest {
  department?: string;
  purchaseRequests?: Array<{
    requestId: string;
    item: string;
    estimatedCost: number;
    urgency: string;
  }>;
}

export interface ProcurementDashboardResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    activeOrdersCount: number;
    pendingApprovalsCount: number;
    budgetVariancePercent: number;
    vendorRatingsSummary: string;
    riskAlerts: string[];
  };
}

export interface PersonalFinanceEducationRequest {
  budgetCategories?: Array<{ category: string; planned?: number; actual?: number }>;
  holdings?: Array<{ assetType: string; allocationPercent?: number }>;
  query?: string;
}

export interface PersonalFinanceEducationResponse {
  status: 'education_ready' | 'fallback' | 'error';
  cashflow?: { totalPlanned: number; totalActual: number; surplus: number };
  budgetCategories?: Array<{ category: string; planned: number; actual: number }>;
  holdingsSummary?: Array<{ assetType: string; allocationPercent: number }>;
  education: {
    portfolioHealth: string;
    diversificationAdvice: string;
    keyPrinciples: string[];
    learningResources: string[];
  };
  financialAdvice: boolean;
  transactionsExecuted: boolean;
}

export interface UpiWalletTransactionReviewRequest {
  transactions?: Array<{
    referenceId?: string;
    transactionId?: string;
    amount: number;
    payee?: string;
    timestamp?: string;
    category?: string;
  }>;
}

export interface UpiWalletTransactionReviewResponse {
  status: 'review_ready' | 'fallback' | 'error';
  records?: any[];
  aiReview: {
    fraudRiskScore: number;
    anomalyCount: number;
    suspiciousPatterns: string[];
    spendingHighlights: string[];
  };
  requiresHumanApproval: boolean;
  walletActionsTaken: string[];
}

export interface InsuranceCatalogueGuideRequest {
  userQuery?: string;
  familyMemberCount?: number;
  preferredCategories?: string[];
}

export interface InsuranceCatalogueGuideResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    recommendedCategories: string[];
    highlightedPlans: Array<{ planId: string; name: string; keyBenefit: string; coverageInr: number }>;
    navigationGuidance: string;
  };
}

export interface InsuranceConsentReviewRequest {
  residentId?: string;
  policyId?: string;
  consentItems?: Array<{ scope: string; granted: boolean; expiryDate?: string }>;
}

export interface InsuranceConsentReviewResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    consentHealthScore: number;
    expiredConsentsCount: number;
    privacyImpactLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    actionItems: string[];
  };
}

export interface InsuranceGroupCoverRequest {
  residentFlat?: string;
  memberCount?: number;
  baseCoverageAmount?: number;
  includeSuperTopup?: boolean;
}

export interface InsuranceGroupCoverResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    eligibilityVerdict: 'ELIGIBLE' | 'REQUIRES_DOCUMENTATION';
    groupPremiumEstimateInr: number;
    corporatePartnerSavingsPercent: number;
    networkHospitalCount: number;
    keyTermsSummary: string;
  };
}

export interface InsurancePlanComparisonRequest {
  plansToCompare?: Array<{
    planName: string;
    insurer: string;
    premiumAnnual: number;
    sumInsured: number;
    copayPercent?: number;
  }>;
}

export interface InsurancePlanComparisonResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    bestValuePlan: string;
    comparisonTable: Array<{ planName: string; costPerLakh: number; waitingPeriodMonths: number; pros: string[]; cons: string[] }>;
    recommendationRationale: string;
  };
}

export interface InsurancePolicyReviewRequest {
  policyNumber?: string;
  insurerName?: string;
  currentCoverage?: number;
  renewalDate?: string;
  claimHistoryCount?: number;
}

export interface InsurancePolicyReviewResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    policyStatus: 'ACTIVE' | 'RENEWAL_DUE' | 'LAPSED';
    coverageSufficiency: string;
    upcomingDeadlines: string[];
    exclusionHighlights: string[];
    claimChecklist: string[];
  };
}

export interface AcademyAdminAuditRequest {
  term?: string;
  totalCourses?: number;
  pendingSubmissions?: number;
  flaggedReviews?: number;
}

export interface AcademyAdminAuditResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    moderationQueueCount: number;
    submissionApprovalRate: number;
    instructorComplianceScore: number;
    qualityAlerts: string[];
  };
}

export interface MyLearningAssistantRequest {
  residentId?: string;
  enrolledCourses?: Array<{
    courseId: string;
    title: string;
    progressPercent: number;
    nextLesson?: string;
  }>;
}

export interface MyLearningAssistantResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    studyStreakDays: number;
    recommendedNextLesson: string;
    weeklyGoalCompletionPercent: number;
    motivationalQuote: string;
  };
}

export interface TeachingHubAssistantRequest {
  instructorId?: string;
  courseTitle?: string;
  proposedOutline?: string[];
  targetAudience?: string;
}

export interface TeachingHubAssistantResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    curriculumStrengthScore: number;
    recommendedPrerequisites: string[];
    engagingActivities: string[];
    accessibilityTips: string[];
  };
}

export interface CommunityBylawsGuideRequest {
  question: string;
  category?: string;
  documents?: Array<{ title?: string; text?: string }>;
}

export interface CommunityBylawsGuideResponse {
  status: 'success' | 'fallback' | 'error';
  answeredAt?: string;
  answer?: {
    summary: string;
    relevantRules: string[];
    citedBylawClauses: string[];
    residentGuidance: string;
    disclaimer?: string;
  };
}

export interface PollGovernanceSummaryRequest {
  poll: {
    id?: string;
    question: string;
    options: Array<{ text: string; voteCount: number }>;
    totalVotes?: number;
  };
}

export interface PollGovernanceSummaryResponse {
  status: 'success' | 'fallback' | 'error';
  pollId?: string;
  question?: string;
  totalVotes?: number;
  summarizedAt?: string;
  summary?: {
    winningOption: string;
    majorityMarginPercent: number;
    voterTurnoutAssessment: string;
    nextGovernanceAction: string;
    committeeBrief: string;
  };
}

export interface ExperiencesRecommendationRequest {
  residentInterests?: string[];
  durationHours?: number;
  groupType?: 'FAMILY' | 'SOLO' | 'COUPLE' | 'KIDS';
  catalog?: any[];
}

export interface ExperiencesRecommendationResponse {
  status: 'suggestions_ready' | 'fallback' | 'error';
  result?: {
    suggestedItinerary: Array<{ time: string; activity: string; venue: string; description: string }>;
    highlights: string[];
    safetyAdvice: string;
  };
  bookingCreated: boolean;
  requiresUserConfirmation: boolean;
}

export interface MobilityCarpoolMatchRequest {
  originArea?: string;
  destinationArea?: string;
  departureTime?: string;
  preferredGender?: string;
  rides?: any[];
}

export interface MobilityCarpoolMatchResponse {
  status: 'matches_ready' | 'fallback' | 'error';
  result?: {
    matchedRides: Array<{
      rideId: string;
      route: string;
      departure: string;
      availableSeats: number;
      estimatedContributionInr: number;
      ecoScore: number;
    }>;
    carbonSavedKg: number;
    safetyGuidelines: string[];
  };
  bookingCreated: boolean;
  requiresUserConfirmation: boolean;
}

export interface AuthAnomalyAndLockoutRequest {
  identifier: string;
  failedAttemptsCount: number;
  ipAddress?: string;
  userAgent?: string;
  recentLocations?: string[];
}

export interface AuthAnomalyAndLockoutResponse {
  status: 'success' | 'fallback' | 'error';
  identifier?: string;
  evaluatedAt?: string;
  securityAudit?: {
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    lockoutRecommended: boolean;
    lockoutDurationMinutes: number;
    triggerReason: string;
    mitigationSteps: string[];
  };
}

export interface CposPropertyPortfolioReviewRequest {
  properties?: Array<{
    ref?: string;
    name?: string;
    status?: string;
    occupancy?: number;
    capacity?: number;
    monthlyRent?: number;
  }>;
}

export interface CposPropertyPortfolioReviewResponse {
  status: 'review_ready' | 'fallback' | 'error';
  totals?: {
    totalUnits: number;
    overallOccupancyRate: number;
    projectedAnnualRentInr: number;
  };
  review?: {
    portfolioHealthScore: number;
    highRiskTenancies: string[];
    vacancyActionPlan: string;
    yieldOptimizationOpportunities: string[];
  };
  requiresHumanReview: boolean;
  recordsChanged: boolean;
}

export interface AdminArchitectureChangeReviewRequest {
  title: string;
  changeSummary: string;
  affectedComponents: string[];
  dataClassification?: string;
  rollbackPlan?: string;
}

export interface AdminArchitectureChangeReviewResponse {
  status: 'review_ready' | 'fallback' | 'error';
  title?: string;
  review?: {
    architectureRiskScore: number;
    securityRiskRating: 'LOW' | 'MODERATE' | 'HIGH';
    rollbackCompleteness: 'ACCEPTABLE' | 'DEFICIENT';
    advisoryFindings: string[];
  };
  approvalGranted: boolean;
  deploymentTriggered: boolean;
}

export interface CourtBookingAssistantRequest {
  facilityName?: string;
  desiredDate?: string;
  desiredSlot?: string;
  residentFlat?: string;
}

export interface CourtBookingAssistantResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    availabilityStatus: 'AVAILABLE' | 'WAITLISTED' | 'MAINTENANCE_BLOCKED';
    confirmedSlot?: string;
    rulesSummary: string;
    equipmentRentalAvailable: boolean;
    lightingChargesInr: number;
  };
}

export interface SmartTurnstileAccessReviewRequest {
  communityId?: string;
  logs: Array<{
    turnstileId?: string;
    turnstileName?: string;
    personType?: string;
    status?: string;
    timestamp?: string;
  }>;
}

export interface SmartTurnstileAccessReviewResponse {
  status: 'success' | 'fallback' | 'error';
  communityId?: string;
  reviewedWindow?: string;
  counts?: {
    totalPassages: number;
    tailgatingSuspected: number;
    deniedCount: number;
  };
  reviewedAt?: string;
  review?: {
    securityRiskVerdict: 'NORMAL' | 'ELEVATED' | 'BREACH_ALERT';
    tailgatingIncidents: number;
    guardInstructions: string[];
  };
}

export interface HelpdeskAiClassificationRequest {
  subject: string;
  description: string;
  flatNo?: string;
  categoryHint?: string;
}

export interface HelpdeskAiClassificationResponse {
  status: 'success' | 'fallback' | 'error';
  ticketId?: string;
  classifiedAt?: string;
  classification?: {
    assignedCategory: 'ELECTRICAL' | 'PLUMBING' | 'CARPENTRY' | 'CIVIL' | 'SECURITY' | 'BILLING';
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'EMERGENCY';
    estimatedResolutionHours: number;
    suggestedAssigneeTeam: string;
    initialDiagnosis: string;
  };
}

export interface HelpdeskResponseDrafterRequest {
  ticketSubject: string;
  residentName?: string;
  residentMessage: string;
  currentTicketStatus?: string;
}

export interface HelpdeskResponseDrafterResponse {
  status: 'success' | 'fallback' | 'error';
  workflow?: string;
  data?: {
    politeSalutation: string;
    empheticResponseText: string;
    technicianDispatchTimeline: string;
    customerAssuranceSummary: string;
  };
}

export interface HelpdeskSlaBacklogReviewRequest {
  asOf?: string;
  tickets: Array<{
    ticketId: string;
    createdDate: string;
    priority: string;
    status: string;
    category?: string;
  }>;
}

export interface HelpdeskSlaBacklogReviewResponse {
  status: 'success' | 'fallback' | 'error';
  asOf?: string;
  counts?: {
    totalOpen: number;
    breachedCount: number;
    withinSlaCount: number;
  };
  review?: {
    complianceRatePercent: number;
    worstAgingTicketId?: string;
    staffingRecommendation: string;
    bottlenecksIdentified: string[];
  };
}


// ─── Extended Workflows Parity Interfaces ──────────────────────────────────

export interface CommunityWeeklyDigestRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface CommunityWeeklyDigestResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface CateringPlatformRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface CateringPlatformResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface DiningReservationsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface DiningReservationsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface FoodAnalyticsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface FoodAnalyticsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface FoodDashboardRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface FoodDashboardResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface FoodEventsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface FoodEventsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface FoodOrdersRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface FoodOrdersResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface FoodProfileRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface FoodProfileResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface GroceryMarketplaceRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface GroceryMarketplaceResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HomeChefsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HomeChefsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface MealSubscriptionsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface MealSubscriptionsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface NutritionTrackerRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface NutritionTrackerResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface RecipePlatformRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface RecipePlatformResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface RestaurantBrowseRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface RestaurantBrowseResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface RestaurantDetailRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface RestaurantDetailResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface SmartPantryRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface SmartPantryResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthAbhaHealthIdRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthAbhaHealthIdResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthAiSymptomGuideRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthAiSymptomGuideResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthAmbulanceRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthAmbulanceResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthAppointmentsCareJourneyRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthAppointmentsCareJourneyResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthBenefitsWalletRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthBenefitsWalletResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthCampsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthCampsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthCancerCareRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthCancerCareResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthCareJourneyRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthCareJourneyResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthCommunityEmergencyRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthCommunityEmergencyResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthDashboardRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthDashboardResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthDentalCareRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthDentalCareResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthDoctorsClinicsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthDoctorsClinicsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthFamilyHealthHubRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthFamilyHealthHubResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthHospitalFinderRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthHospitalFinderResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthIpdAdmissionRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthIpdAdmissionResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthLabPackagesRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthLabPackagesResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthManaGoldRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthManaGoldResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthMentalHealthRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthMentalHealthResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthPharmacyRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthPharmacyResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthPreventiveWellnessRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthPreventiveWellnessResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthPrivateHealthVaultRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthPrivateHealthVaultResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthProviderOperationsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthProviderOperationsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HealthSurgeryCareRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HealthSurgeryCareResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface HomeServicesDashboardRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface HomeServicesDashboardResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface InstahelpRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface InstahelpResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface MyHomeHelpRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface MyHomeHelpResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface ServiceAdminRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface ServiceAdminResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface ServiceBookingsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface ServiceBookingsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface ServiceReportsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface ServiceReportsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface ServiceRequirementsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface ServiceRequirementsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface ServiceReviewsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface ServiceReviewsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface WorkerLeavesRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface WorkerLeavesResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface WorkerPackagesRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface WorkerPackagesResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface WorkerPaymentsRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface WorkerPaymentsResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface WorkerScheduleRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface WorkerScheduleResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface ProfessionalDirectoryRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface ProfessionalDirectoryResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface ProfessionalEntrepreneurshipRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface ProfessionalEntrepreneurshipResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface ProfessionalFeedRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface ProfessionalFeedResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface ProfessionalLearningRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface ProfessionalLearningResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface ProfessionalMentorshipRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface ProfessionalMentorshipResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface ProfessionalProfileRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface ProfessionalProfileResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface WellnessCommunityChallengesRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface WellnessCommunityChallengesResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface WellnessDashboardCoachRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface WellnessDashboardCoachResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface WellnessFoodJournalRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface WellnessFoodJournalResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface WellnessMealLoggerRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface WellnessMealLoggerResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface WellnessProfileRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface WellnessProfileResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface WellnessProvidersRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface WellnessProvidersResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

export interface WellnessWaterTrackerRequest {
  communityId?: string | number;
  userId?: string | number;
  residentId?: string;
  metadata?: Record<string, any>;
  notes?: string;
  payload?: any;
  [key: string]: any;
}

export interface WellnessWaterTrackerResponse {
  status: 'success' | 'fallback' | 'error';
  workflowId: string;
  executedAt: string;
  data: Record<string, any>;
  message?: string;
  [key: string]: any;
}

// ─── Client Service ───────────────────────────────────────────────────────────

const AUTOMATION_WEBHOOK_BASE =
  (import.meta as any).env?.VITE_AUTOMATION_WEBHOOK_URL || 'http://localhost:5678/webhook';

export const automationService = {
  /**
   * Check if the self-hosted n8n engine is currently accessible
   */
  isAvailable: async (): Promise<boolean> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/healthz`, {
        method: 'GET',
        signal: AbortSignal.timeout(2000),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  /**
   * Dispatches a maintenance ticket to the AI Triage workflow
   */
  triageTicket: async (ticket: TicketTriageRequest): Promise<TicketTriageResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/ticket-triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ticket),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Dispatches an uploaded receipt/invoice image for multimodal AI OCR parsing
   */
  parseReceipt: async (receipt: ReceiptParseRequest): Promise<ReceiptParseResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/receipt-parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(receipt),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Generates thrilling AI match recap, highlights, MVP analysis, and badge recommendations
   */
  generateMatchRecap: async (
    req: SportsMatchRecapRequest
  ): Promise<SportsMatchRecapResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/sports-match-recap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Generates optimal, conflict-free tournament fixtures and schedule
   */
  generateTournamentSchedule: async (
    req: SportsSchedulerRequest
  ): Promise<SportsSchedulerResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/sports-fixture-scheduler`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Automatically screens a sports registration for age, gender, and rule compliance
   */
  screenRegistration: async (
    req: RegistrationScreenRequest
  ): Promise<RegistrationScreenResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/sports-registration-screener`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Arbitrates match disputes (walkovers, rain adjustments) and moderates toxic review content
   */
  resolveDisputeOrModerate: async (
    req: SportsDisputeRequest
  ): Promise<SportsDisputeResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/sports-dispute-and-moderation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Audits player auction for collusion, budget insolvency, and squad parity
   */
  auditAuctionIntegrity: async (
    req: AuctionIntegrityRequest
  ): Promise<AuctionIntegrityResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/sports-auction-integrity-auditor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Inspects live match scorecard for scoring anomalies, over-length errors, and scorer bias
   */
  detectScoringAnomaly: async (
    req: ScoringAnomalyRequest
  ): Promise<ScoringAnomalyResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/sports-scoring-anomaly-detector`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Generates emergency tournament contingency plan during weather cancellations or curfew
   */
  rescheduleTournamentContingency: async (
    req: ContingencyRescheduleRequest
  ): Promise<ContingencyRescheduleResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/sports-contingency-rescheduler`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Audits new user registration for fraud, address realism, and builds personalized onboarding
   */
  auditUserRegistration: async (
    req: UserRegistrationAuditRequest
  ): Promise<UserRegistrationAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/user-registration-screener`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Real-time security telemetry audit during user login for anomaly detection and account defense
   */
  auditUserLogin: async (
    req: UserLoginSecurityAuditRequest
  ): Promise<UserLoginSecurityAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/user-login-security-audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Moderates community feed post or announcement for civility, toxicity, and spam
   */
  moderateFeedContent: async (
    req: FeedModerationRequest
  ): Promise<FeedModerationResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/community-feed-moderator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Audits resident profile, family roster coherence, emergency readiness, and KYC documents
   */
  auditProfileKyc: async (
    req: ProfileKycAuditRequest
  ): Promise<ProfileKycAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/profile-kyc-fraud-detector`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Verifies resident or vendor KYC application dossier against tampering, forgery & tenancy rules
   */
  verifyAdminKyc: async (
    req: AdminKycVerifyRequest
  ): Promise<AdminKycVerifyResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/admin-kyc-verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Audits bulk resident/member upload CSV before database commit for privilege escalations & flat collisions
   */
  auditAdminBulkImport: async (
    req: AdminBulkImportAuditRequest
  ): Promise<AdminBulkImportAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/admin-bulk-import-audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Optimizes society circulars and notices for multi-channel broadcasts (WhatsApp, SMS, Notice Board)
   */
  optimizeAdminAnnouncement: async (
    req: AdminAnnouncementOptimizeRequest
  ): Promise<AdminAnnouncementOptimizeResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/admin-announcement-optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Analyzes platform operational telemetry, service error clusters, and privileged audit logs
   */
  analyzeAdminPlatformOps: async (
    req: AdminPlatformOpsAnalyzerRequest
  ): Promise<AdminPlatformOpsAnalyzerResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/admin-platform-ops-analyzer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Event Module: Audits event proposals, budget viability, curfew & safety compliance
   */
  screenEventProposal: async (
    req: EventProposalScreenerRequest
  ): Promise<EventProposalScreenerResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/event-proposal-screener`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Event Module: Forecasts crowd attendance, meal/prasadam buffer portions, and parking load
   */
  forecastEventCrowd: async (
    req: EventCrowdForecastRequest
  ): Promise<EventCrowdForecastResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/event-crowd-forecaster`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Event Module: AI Seva & Volunteer auto-roster and shift optimizer
   */
  allocateEventVolunteers: async (
    req: EventVolunteerAllocatorRequest
  ): Promise<EventVolunteerAllocatorResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/event-volunteer-allocator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Event Module: Post-event recap, feedback sentiment analysis, and community broadcast
   */
  generateEventPostRecap: async (
    req: EventPostRecapRequest
  ): Promise<EventPostRecapResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/event-post-recap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Marketplace Module: Screens product/food listing for prohibited items, allergens & fair valuation
   */
  screenMarketplaceListing: async (
    req: MarketplaceListingScreenRequest
  ): Promise<MarketplaceListingScreenResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/marketplace-listing-screener`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Marketplace Module: AI negotiator advising sellers on buyer price offers & counter-bargaining
   */
  arbitrateMarketplaceOffer: async (
    req: MarketplaceOfferArbitrateRequest
  ): Promise<MarketplaceOfferArbitrateResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/marketplace-offer-arbitrator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Marketplace Module: Mediates resident buyer/seller disputes, defect claims & escrow payouts
   */
  arbitrateMarketplaceDispute: async (
    req: MarketplaceDisputeArbitrateRequest
  ): Promise<MarketplaceDisputeArbitrateResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/marketplace-dispute-arbitrator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Marketplace Module: Correlates Lost & Found items and generates ownership verification questions
   */
  matchMarketplaceLostAndFound: async (
    req: MarketplaceLostFoundMatchRequest
  ): Promise<MarketplaceLostFoundMatchResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/marketplace-lost-found-matcher`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Safety Module: Dispatches P1 SOS Panic and emergency incidents to guards & external services
   */
  dispatchSafetyEmergencySOS: async (
    req: SafetyEmergencySOSRequest
  ): Promise<SafetyEmergencySOSResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/safety-emergency-sos-dispatcher`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Safety Module: Screens visitors, couriers, cabs and identifies overstay duration risks
   */
  screenVisitorAndAuditOverstay: async (
    req: SafetyVisitorScreeningRequest
  ): Promise<SafetyVisitorScreeningResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/safety-visitor-screening-auditor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Safety Module: ANPR automatic license plate recognition, boom barrier & parking enforcement
   */
  enforceANPRAndParking: async (
    req: SafetyANPRParkingRequest
  ): Promise<SafetyANPRParkingResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/safety-anpr-parking-enforcer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Safety Module: Verifies domestic staff KYC police status & checks off-hour curfew attendance anomalies
   */
  auditStaffKYCAndAttendance: async (
    req: SafetyStaffKYCAttendanceRequest
  ): Promise<SafetyStaffKYCAttendanceResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/safety-staff-kyc-attendance-guardian`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Safety Module: IoT hardware sentinel monitoring camera heartbeats, tamper detection & maintenance
   */
  diagnoseIoTHardwareAndTamper: async (
    req: SafetyIoTHardwareSentinelRequest
  ): Promise<SafetyIoTHardwareSentinelResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/safety-iot-hardware-sentinel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Safety Module: Audits DPDP location tracking consent, CCTV retention rules, and society trust score
   */
  auditTrustAndPrivacyCompliance: async (
    req: SafetyTrustPrivacyAuditRequest
  ): Promise<SafetyTrustPrivacyAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/safety-trust-privacy-auditor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (!res.ok) {
        throw new Error(`Automation responded with status ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Governance: Audits Annual General Body (AGM) Quorum, shortfall by tower, and adjournment risk
   */
  auditAgmQuorum: async (req: AgmQuorumAuditRequest): Promise<AgmQuorumAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/governance-agm-quorum-sentinel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!res.ok) throw new Error(`Automation responded with status ${res.status}`);
      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Governance: Transcribes rough notes into structured Minutes of Meeting (MoM) & Action Item table
   */
  extractMeetingMinutesAndActions: async (req: GovernanceMomExtractRequest): Promise<GovernanceMomExtractResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/governance-mom-extractor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!res.ok) throw new Error(`Automation responded with status ${res.status}`);
      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Governance: Audits secret ballot records for duplicate votes, dues disqualification, and election fairness
   */
  auditVotingIntegrity: async (req: VotingIntegrityAuditRequest): Promise<VotingIntegrityAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/governance-secret-ballot-auditor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!res.ok) throw new Error(`Automation responded with status ${res.status}`);
      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Governance: Analyzes proposed resolutions against Apartment Ownership bylaws and formats legal text
   */
  formatGovernanceResolution: async (req: ResolutionLegalFormatRequest): Promise<ResolutionLegalFormatResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/governance-resolution-legal-formatter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!res.ok) throw new Error(`Automation responded with status ${res.status}`);
      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Amenities: Audits prime-time booking requests for repeat slot hoarding, quotas, and fair access
   */
  auditAmenityFairUsage: async (req: AmenityFairUsageAuditRequest): Promise<AmenityFairUsageAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/amenity-fair-usage-enforcer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!res.ok) throw new Error(`Automation responded with status ${res.status}`);
      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Amenities: Manages emergency facility blackout, automatic refunds, and priority rescheduling options
   */
  rescheduleAmenityBlackout: async (req: AmenityBlackoutRescheduleRequest): Promise<AmenityBlackoutRescheduleResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/amenity-blackout-rescheduler`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!res.ok) throw new Error(`Automation responded with status ${res.status}`);
      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Amenities: Inspects post-event party hall/facility handover for damage deductions & deposit release
   */
  inspectAmenityDepositRelease: async (req: AmenityDepositInspectionRequest): Promise<AmenityDepositInspectionResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/amenity-deposit-arbitrator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!res.ok) throw new Error(`Automation responded with status ${res.status}`);
      return await res.json();
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Kitchen Order Bottleneck & Prep Delay Sentinel (POST /webhook/food-kitchen-prep-delay-sentinel)
   */
  auditKitchenPrepDelay: async (req: KitchenPrepDelayAuditRequest): Promise<KitchenPrepDelayAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/food-kitchen-prep-delay-sentinel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Catering Portion & Food Waste Optimizer (POST /webhook/food-catering-portion-optimizer)
   */
  optimizeCateringPortions: async (req: CateringPortionOptimizeRequest): Promise<CateringPortionOptimizeResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/food-catering-portion-optimizer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * FSSAI & Allergen Compliance Screener (POST /webhook/food-fssai-allergen-compliance-screener)
   */
  screenFoodAllergenCompliance: async (req: FoodFssaiAllergenAuditRequest): Promise<FoodFssaiAllergenAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/food-fssai-allergen-compliance-screener`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Dining Reservation Yield & No-Show Maximizer (POST /webhook/food-dining-reservation-yield-maximizer)
   */
  maximizeDiningReservationYield: async (req: DiningYieldAuditRequest): Promise<DiningYieldAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/food-dining-reservation-yield-maximizer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Commercial Tenant KYC & Lease Compliance Screener (POST /webhook/cpos-tenant-kyc-compliance-screener)
   */
  screenCommercialTenantKyc: async (req: CommercialTenantKycAuditRequest): Promise<CommercialTenantKycAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/cpos-tenant-kyc-compliance-screener`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Commercial Rent Escalation & Statutory GST Calculator (POST /webhook/cpos-lease-rent-escalation-calculator)
   */
  calculateLeaseRentEscalation: async (req: LeaseRentEscalationRequest): Promise<LeaseRentEscalationResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/cpos-lease-rent-escalation-calculator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Commercial Unit Fitout & Handover Inspector (POST /webhook/cpos-commercial-unit-fitout-inspector)
   */
  inspectCommercialFitout: async (req: CommercialFitoutAuditRequest): Promise<CommercialFitoutAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/cpos-commercial-unit-fitout-inspector`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Commercial Tenant Churn Risk & Lease Renewal Predictor (POST /webhook/cpos-tenant-churn-renewal-predictor)
   */
  predictTenantChurnRenewal: async (req: TenantChurnRenewalRequest): Promise<TenantChurnRenewalResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/cpos-tenant-churn-renewal-predictor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 3: DG Generator Fuel Anomaly & Maintenance Predictor (POST /webhook/infra-generator-fuel-anomaly)
   */
  auditGeneratorFuelAnomaly: async (req: GeneratorFuelAnomalyRequest): Promise<GeneratorFuelAnomalyResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/infra-generator-fuel-anomaly`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 3: Water Tanker Quality & Flow Leak Sentinel (POST /webhook/infra-water-leak-sentinel)
   */
  auditWaterLeaksAndTankers: async (req: WaterLeakSentinelRequest): Promise<WaterLeakSentinelResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/infra-water-leak-sentinel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 3: EV Charging Station Load Arbitrator (POST /webhook/infra-ev-charging-load-arbitrator)
   */
  arbitrateEvChargingLoad: async (req: EvChargingLoadArbitrateRequest): Promise<EvChargingLoadArbitrateResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/infra-ev-charging-load-arbitrator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 3: IoT Smart Meter Tamper & Submeter Discrepancy Auditor (POST /webhook/infra-iot-submeter-tamper-auditor)
   */
  auditIotSubmeterTamper: async (req: IotSubmeterTamperAuditRequest): Promise<IotSubmeterTamperAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/infra-iot-submeter-tamper-auditor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 3: Mana Split Debt Simplifier (POST /webhook/finance-split-debt-simplifier)
   */
  simplifySplitDebts: async (req: SplitDebtSimplifyRequest): Promise<SplitDebtSimplifyResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/finance-split-debt-simplifier`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 3: Household Budget Drift Detector (POST /webhook/finance-household-budget-drift)
   */
  detectHouseholdBudgetDrift: async (req: HouseholdBudgetDriftRequest): Promise<HouseholdBudgetDriftResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/finance-household-budget-drift`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 3: Resident Micro-Khata Dues Aging Auditor (POST /webhook/finance-micro-khata-dues-auditor)
   */
  auditMicroKhataDues: async (req: MicroKhataDuesAuditRequest): Promise<MicroKhataDuesAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/finance-micro-khata-dues-auditor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 3: Bill Receipt Duplicate & Expense Fraud Detector (POST /webhook/finance-split-receipt-duplicate-detector)
   */
  detectSplitReceiptDuplicates: async (req: SplitReceiptDuplicateDetectRequest): Promise<SplitReceiptDuplicateDetectResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/finance-split-receipt-duplicate-detector`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 4: Doorstep Vehicle Wash Slot & Water Recycling Quota Auditor (POST /webhook/wash-slot-water-auditor)
   */
  auditWashSlotWaterRecycling: async (req: WashSlotWaterAuditRequest): Promise<WashSlotWaterAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/wash-slot-water-auditor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 4: Vehicle Basement Breakdown & Emergency Technician Assist (POST /webhook/wash-breakdown-triage)
   */
  triageVehicleBreakdown: async (req: WashBreakdownTriageRequest): Promise<WashBreakdownTriageResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/wash-breakdown-triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 4: Washcaro Monthly Subscription Attendance & QC Reconciler (POST /webhook/wash-subscription-reconciler)
   */
  reconcileWashSubscription: async (req: WashSubscriptionReconcileRequest): Promise<WashSubscriptionReconcileResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/wash-subscription-reconciler`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 4: Carpool Corridor Matching & Route Optimizer (POST /webhook/mobility-carpool-route-optimizer)
   */
  optimizeCarpoolRoute: async (req: CarpoolRouteOptimizeRequest): Promise<CarpoolRouteOptimizeResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/mobility-carpool-route-optimizer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 4: Metro Feeder Shuttle Capacity & Frequency Arbitrator (POST /webhook/mobility-shuttle-dispatcher)
   */
  forecastShuttleDispatch: async (req: ShuttleDispatchForecastRequest): Promise<ShuttleDispatchForecastResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/mobility-shuttle-dispatcher`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 4: Society Notice Statutory Review & Multilingual Formatter (POST /webhook/notice-statutory-formatter)
   */
  formatStatutoryNotice: async (req: NoticeStatutoryFormatRequest): Promise<NoticeStatutoryFormatResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/notice-statutory-formatter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 4: Emergency Flash Broadcast Sanitizer & Action Generator (POST /webhook/notice-emergency-sanitizer)
   */
  sanitizeEmergencyNotice: async (req: NoticeEmergencySanitizeRequest): Promise<NoticeEmergencySanitizeResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/notice-emergency-sanitizer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Phase 4: Right to Erasure & CCTV Footage Redaction Auditor (POST /webhook/privacy-cctv-redaction-auditor)
   */
  auditCctvRedactionErasure: async (req: CctvRedactionAuditRequest): Promise<CctvRedactionAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/privacy-cctv-redaction-auditor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },


  // ─── Batch 2 Client Methods ──────────────────────────────────────────────────

  /**
   * Pet Registry: AI Pet Passport & Vaccination Compliance Assistant (POST /webhook/pet-registry-assistant)
   */
  auditPetRegistry: async (req: PetRegistryAssistRequest): Promise<PetRegistryAssistResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/pet-registry-assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Pet Registry: AI Lost Pet Notice & Sightings Broadcaster (POST /webhook/lost-pet-community-alert)
   */
  broadcastLostPetAlert: async (req: LostPetAlertRequest): Promise<LostPetAlertResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/lost-pet-community-alert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Pet Registry: AI Verified Pet Clinics, Groomers & Walkers Matcher (POST /webhook/pet-services-matcher)
   */
  matchPetServices: async (req: PetServicesMatchRequest): Promise<PetServicesMatchResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/pet-services-matcher`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Smart IoT: Fleet Health & Telemetry Summary Sentinel (POST /webhook/iot-meter-health-summary)
   */
  summarizeIotMeterHealth: async (req: IotMeterHealthSummaryRequest): Promise<IotMeterHealthSummaryResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/iot-meter-health-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Smart IoT: Anomaly & Continuous Leakage Sentinel (POST /webhook/iot-meter-telemetry-review)
   */
  reviewIotMeterTelemetry: async (req: IotMeterTelemetryReviewRequest): Promise<IotMeterTelemetryReviewResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/iot-meter-telemetry-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Smart IoT: Month-End CFBOS Submeter Billing Auditor (POST /webhook/iot-month-end-billing-review)
   */
  reviewIotMonthEndBilling: async (req: IotMonthEndBillingReviewRequest): Promise<IotMonthEndBillingReviewResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/iot-month-end-billing-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Group Buying: Deal Quality, Tier Pricing & Savings Auditor (POST /webhook/group-buying-deal-audit)
   */
  auditGroupBuyingDeal: async (req: GroupBuyingDealAuditRequest): Promise<GroupBuyingDealAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/group-buying-deal-audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Group Buying: Demand Pool Matching & Collective Bargaining Engine (POST /webhook/group-buying-demand-match)
   */
  matchGroupBuyingDemand: async (req: GroupBuyingDemandMatchRequest): Promise<GroupBuyingDemandMatchResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/group-buying-demand-match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Group Buying: Order Dispute & Vendor SLA Penalty Triage (POST /webhook/group-buying-dispute-triage)
   */
  triageGroupBuyingDispute: async (req: GroupBuyingDisputeTriageRequest): Promise<GroupBuyingDisputeTriageResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/group-buying-dispute-triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Campus Jobs: AI Job Application & Pitch Drafter (POST /webhook/job-application-assistant)
   */
  assistJobApplication: async (req: JobApplicationAssistRequest): Promise<JobApplicationAssistResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/job-application-assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Campus Jobs: AI Job Posting Quality & Compensation Screener (POST /webhook/job-posting-quality-review)
   */
  reviewJobPostingQuality: async (req: JobPostingQualityReviewRequest): Promise<JobPostingQualityReviewResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/job-posting-quality-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Campus Jobs: AI Mutual Resident Referral Matcher (POST /webhook/referral-match-assistant)
   */
  matchJobReferrals: async (req: JobReferralMatchRequest): Promise<JobReferralMatchResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/referral-match-assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Procurement & Inventory: AI Society Asset & Stockout Sentinel (POST /webhook/inventory-dashboard)
   */
  auditInventoryDashboard: async (req: InventoryDashboardAuditRequest): Promise<InventoryDashboardAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/inventory-dashboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Procurement & Inventory: AI Economic Reorder Quantity & Supplier Forecaster (POST /webhook/inventory-management)
   */
  manageInventoryStock: async (req: InventoryStockManagementRequest): Promise<InventoryStockManagementResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/inventory-management`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  // ─── Batch 3 Client Methods ──────────────────────────────────────────────────

  /**
   * Finance: Maintenance Dues Audit & Aging Sentinel (POST /webhook/maintenance-dues-reconciliation)
   */
  auditMaintenanceDues: async (req: MaintenanceDuesAuditRequest): Promise<MaintenanceDuesAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/maintenance-dues-reconciliation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Finance: Utility Bill & Autopay Rate Spike Sentinel (POST /webhook/utility-bill-autopay-review)
   */
  reviewUtilityBillAutopay: async (req: UtilityBillAutopayRequest): Promise<UtilityBillAutopayResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/utility-bill-autopay-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Insurance: Group Health Policy & Claims Assistant (POST /webhook/claims-assistant)
   */
  assistInsuranceClaims: async (req: InsuranceClaimAssistRequest): Promise<InsuranceClaimAssistResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/claims-assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * CPN: Professional Network & Peer Matcher (POST /webhook/professional-network)
   */
  matchProfessionalNetwork: async (req: ProfessionalNetworkMatchRequest): Promise<ProfessionalNetworkMatchResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/professional-network`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Home Services: AI Verified Daily Help & Maid Matcher (POST /webhook/find-home-help)
   */
  matchHomeHelp: async (req: HomeHelpMatchRequest): Promise<HomeHelpMatchResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/find-home-help`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Academy: Society Learning & Instructor Hub Audit (POST /webhook/academy-dashboard)
   */
  auditAcademyDashboard: async (req: AcademyDashboardAuditRequest): Promise<AcademyDashboardAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/academy-dashboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Parking: Smart ANPR Vehicle Access Review (POST /webhook/smart-parking-anpr-review)
   */
  reviewSmartParkingAnpr: async (req: SmartParkingAnprReviewRequest): Promise<SmartParkingAnprReviewResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/smart-parking-anpr-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Parking: EV Charging Load & Reservation Review (POST /webhook/smart-parking-ev-charging)
   */
  reviewSmartParkingEvCharging: async (req: SmartParkingEvChargingRequest): Promise<SmartParkingEvChargingResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/smart-parking-ev-charging`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Parking: Operations & Congestion Management (POST /webhook/smart-parking-operations)
   */
  reviewSmartParkingOperations: async (req: SmartParkingOperationsRequest): Promise<SmartParkingOperationsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/smart-parking-operations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Pet Care: Wellness & Health Guide (POST /webhook/pet-care-guide)
   */
  guidePetCare: async (req: PetCareGuideRequest): Promise<PetCareGuideResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/pet-care-guide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Jobs: Jobs Board AI Search & Application Assistant (POST /webhook/jobs-board-assistant)
   */
  assistJobsBoard: async (req: JobsBoardAssistantRequest): Promise<JobsBoardAssistantResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/jobs-board-assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Jobs: My Jobs Funnel Organizer & Interview Tracker (POST /webhook/my-jobs-organizer)
   */
  organizeMyJobs: async (req: MyJobsOrganizerRequest): Promise<MyJobsOrganizerResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/my-jobs-organizer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Procurement & Inventory: Procurement Operations Dashboard (POST /webhook/procurement-dashboard)
   */
  auditProcurementDashboard: async (req: ProcurementDashboardRequest): Promise<ProcurementDashboardResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/procurement-dashboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Finance: Personal Finance & Investment Education (POST /webhook/personal-finance-investment-education)
   */
  educatePersonalFinance: async (req: PersonalFinanceEducationRequest): Promise<PersonalFinanceEducationResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/personal-finance-investment-education`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'education_ready', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Finance: UPI & Society Wallet Transaction Audit (POST /webhook/upi-wallet-transaction-review)
   */
  reviewUpiTransactions: async (req: UpiWalletTransactionReviewRequest): Promise<UpiWalletTransactionReviewResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/upi-wallet-transaction-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'review_ready', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Insurance: Policy Catalogue & Navigator (POST /webhook/catalogue-guide)
   */
  guideInsuranceCatalogue: async (req: InsuranceCatalogueGuideRequest): Promise<InsuranceCatalogueGuideResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/catalogue-guide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Insurance: Consent & Data Sharing Review (POST /webhook/consent-review)
   */
  reviewInsuranceConsent: async (req: InsuranceConsentReviewRequest): Promise<InsuranceConsentReviewResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/consent-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Insurance: Group Cover & Eligibility Verifier (POST /webhook/group-cover)
   */
  reviewInsuranceGroupCover: async (req: InsuranceGroupCoverRequest): Promise<InsuranceGroupCoverResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/group-cover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Insurance: Plan Comparison & Exclusion Auditor (POST /webhook/plan-comparison)
   */
  compareInsurancePlans: async (req: InsurancePlanComparisonRequest): Promise<InsurancePlanComparisonResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/plan-comparison`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Insurance: Policy Health & Renewal Due Review (POST /webhook/policy-review)
   */
  reviewInsurancePolicy: async (req: InsurancePolicyReviewRequest): Promise<InsurancePolicyReviewResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/policy-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Academy: Admin Submissions & Course Moderation (POST /webhook/academy-admin)
   */
  auditAcademyAdmin: async (req: AcademyAdminAuditRequest): Promise<AcademyAdminAuditResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/academy-admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Academy: My Learning Journey & Progress Tracker (POST /webhook/my-learning)
   */
  assistMyLearning: async (req: MyLearningAssistantRequest): Promise<MyLearningAssistantResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/my-learning`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Academy: Teaching Hub & Course Creator Assistant (POST /webhook/teaching-hub)
   */
  assistTeachingHub: async (req: TeachingHubAssistantRequest): Promise<TeachingHubAssistantResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/teaching-hub`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Community: Bylaws & Society Rules AI Guide (POST /webhook/community-bylaws-info-guide)
   */
  guideCommunityBylaws: async (req: CommunityBylawsGuideRequest): Promise<CommunityBylawsGuideResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/community-bylaws-info-guide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Community: Poll & Governance Decision Summarizer (POST /webhook/poll-governance-decision-summary)
   */
  summarizePollDecision: async (req: PollGovernanceSummaryRequest): Promise<PollGovernanceSummaryResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/poll-governance-decision-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Experiences: AI Curated Recommendations & Itinerary Builder (POST /webhook/experiences-recommendation-itinerary)
   */
  recommendExperiencesItinerary: async (req: ExperiencesRecommendationRequest): Promise<ExperiencesRecommendationResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/experiences-recommendation-itinerary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'suggestions_ready', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mobility: Smart Resident Carpool Matcher (POST /webhook/mobility-carpool-match)
   */
  matchMobilityCarpool: async (req: MobilityCarpoolMatchRequest): Promise<MobilityCarpoolMatchResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/mobility-carpool-match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'matches_ready', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Auth: Identity Anomaly & Lockout Audit (POST /webhook/auth-anomaly-and-lockout)
   */
  auditAuthAnomalyAndLockout: async (req: AuthAnomalyAndLockoutRequest): Promise<AuthAnomalyAndLockoutResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/auth-anomaly-and-lockout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * CPOS: Commercial Property Portfolio Audit (POST /webhook/cpos-property-portfolio-review)
   */
  reviewCposPortfolio: async (req: CposPropertyPortfolioReviewRequest): Promise<CposPropertyPortfolioReviewResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/cpos-property-portfolio-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'review_ready', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Admin: Architectural Change & Schema Proposal Review (POST /webhook/admin-architecture-change-review)
   */
  reviewAdminArchitectureChange: async (req: AdminArchitectureChangeReviewRequest): Promise<AdminArchitectureChangeReviewResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/admin-architecture-change-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'review_ready', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Amenities: Court Booking & Schedule Assistant (POST /webhook/court-booking-assistant)
   */
  assistCourtBooking: async (req: CourtBookingAssistantRequest): Promise<CourtBookingAssistantResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/court-booking-assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Safety: Smart Turnstile Security & Tailgating Review (POST /webhook/smart-turnstile-access-review)
   */
  reviewTurnstileAccess: async (req: SmartTurnstileAccessReviewRequest): Promise<SmartTurnstileAccessReviewResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/smart-turnstile-access-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Helpdesk: AI Ticket Category & Priority Classifier (POST /webhook/helpdesk-ai-classification)
   */
  classifyHelpdeskTicket: async (req: HelpdeskAiClassificationRequest): Promise<HelpdeskAiClassificationResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/helpdesk-ai-classification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Helpdesk: AI Empathetic Response Drafter (POST /webhook/helpdesk-response-drafter)
   */
  draftHelpdeskResponse: async (req: HelpdeskResponseDrafterRequest): Promise<HelpdeskResponseDrafterResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/helpdesk-response-drafter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Helpdesk: SLA Compliance & Queue Backlog Review (POST /webhook/helpdesk-sla-backlog-review)
   */
  reviewHelpdeskSlaBacklog: async (req: HelpdeskSlaBacklogReviewRequest): Promise<HelpdeskSlaBacklogReviewResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/helpdesk-sla-backlog-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  // ─── Extended Workflows Parity Methods ────────────────────────────────────
  /**
   * Mana Weekly Community Digest Generator (POST /webhook/community-weekly-digest)
   */
  communityWeeklyDigest: async (req: CommunityWeeklyDigestRequest): Promise<CommunityWeeklyDigestResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/community-weekly-digest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'community-weekly-digest', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Catering (POST /webhook/catering-platform)
   */
  cateringPlatform: async (req: CateringPlatformRequest): Promise<CateringPlatformResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/catering-platform`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'catering-platform', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Dining Reservations (POST /webhook/dining-reservations)
   */
  diningReservations: async (req: DiningReservationsRequest): Promise<DiningReservationsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/dining-reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'dining-reservations', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Food Analytics (POST /webhook/food-analytics)
   */
  foodAnalytics: async (req: FoodAnalyticsRequest): Promise<FoodAnalyticsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/food-analytics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'food-analytics', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Food Dashboard (POST /webhook/food-dashboard)
   */
  foodDashboard: async (req: FoodDashboardRequest): Promise<FoodDashboardResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/food-dashboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'food-dashboard', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Food Events (POST /webhook/food-events)
   */
  foodEvents: async (req: FoodEventsRequest): Promise<FoodEventsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/food-events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'food-events', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Food Orders (POST /webhook/food-orders)
   */
  foodOrders: async (req: FoodOrdersRequest): Promise<FoodOrdersResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/food-orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'food-orders', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Food Profile (POST /webhook/food-profile)
   */
  foodProfile: async (req: FoodProfileRequest): Promise<FoodProfileResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/food-profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'food-profile', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Grocery Marketplace (POST /webhook/grocery-marketplace)
   */
  groceryMarketplace: async (req: GroceryMarketplaceRequest): Promise<GroceryMarketplaceResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/grocery-marketplace`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'grocery-marketplace', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Home Chefs (POST /webhook/home-chefs)
   */
  homeChefs: async (req: HomeChefsRequest): Promise<HomeChefsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/home-chefs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'home-chefs', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Meal Subscriptions (POST /webhook/meal-subscriptions)
   */
  mealSubscriptions: async (req: MealSubscriptionsRequest): Promise<MealSubscriptionsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/meal-subscriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'meal-subscriptions', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Nutrition Tracker (POST /webhook/nutrition-tracker)
   */
  nutritionTracker: async (req: NutritionTrackerRequest): Promise<NutritionTrackerResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/nutrition-tracker`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'nutrition-tracker', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Recipes (POST /webhook/recipe-platform)
   */
  recipePlatform: async (req: RecipePlatformRequest): Promise<RecipePlatformResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/recipe-platform`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'recipe-platform', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Restaurant Browse (POST /webhook/restaurant-browse)
   */
  restaurantBrowse: async (req: RestaurantBrowseRequest): Promise<RestaurantBrowseResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/restaurant-browse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'restaurant-browse', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Restaurant Detail (POST /webhook/restaurant-detail)
   */
  restaurantDetail: async (req: RestaurantDetailRequest): Promise<RestaurantDetailResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/restaurant-detail`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'restaurant-detail', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Food AI - Smart Pantry (POST /webhook/smart-pantry)
   */
  smartPantry: async (req: SmartPantryRequest): Promise<SmartPantryResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/smart-pantry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'smart-pantry', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - ABHA Health ID (POST /webhook/health-abha-health-id)
   */
  healthAbhaHealthId: async (req: HealthAbhaHealthIdRequest): Promise<HealthAbhaHealthIdResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-abha-health-id`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-abha-health-id', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - AI Symptom Guide (POST /webhook/health-ai-symptom-guide)
   */
  healthAiSymptomGuide: async (req: HealthAiSymptomGuideRequest): Promise<HealthAiSymptomGuideResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-ai-symptom-guide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-ai-symptom-guide', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Ambulance (POST /webhook/health-ambulance)
   */
  healthAmbulance: async (req: HealthAmbulanceRequest): Promise<HealthAmbulanceResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-ambulance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-ambulance', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Appointments & Journey (POST /webhook/health-appointments-care-journey)
   */
  healthAppointmentsCareJourney: async (req: HealthAppointmentsCareJourneyRequest): Promise<HealthAppointmentsCareJourneyResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-appointments-care-journey`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-appointments-care-journey', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Benefits & Wallet (POST /webhook/health-benefits-wallet)
   */
  healthBenefitsWallet: async (req: HealthBenefitsWalletRequest): Promise<HealthBenefitsWalletResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-benefits-wallet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-benefits-wallet', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Health Camps (POST /webhook/health-camps)
   */
  healthCamps: async (req: HealthCampsRequest): Promise<HealthCampsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-camps`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-camps', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Cancer Care (POST /webhook/health-cancer-care)
   */
  healthCancerCare: async (req: HealthCancerCareRequest): Promise<HealthCancerCareResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-cancer-care`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-cancer-care', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Care Journey (POST /webhook/health-care-journey)
   */
  healthCareJourney: async (req: HealthCareJourneyRequest): Promise<HealthCareJourneyResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-care-journey`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-care-journey', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Health Immediate Emergency Guidance (POST /webhook/health-community-emergency)
   */
  healthCommunityEmergency: async (req: HealthCommunityEmergencyRequest): Promise<HealthCommunityEmergencyResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-community-emergency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-community-emergency', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Health Dashboard (POST /webhook/health-dashboard)
   */
  healthDashboard: async (req: HealthDashboardRequest): Promise<HealthDashboardResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-dashboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-dashboard', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Dental Care (POST /webhook/health-dental-care)
   */
  healthDentalCare: async (req: HealthDentalCareRequest): Promise<HealthDentalCareResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-dental-care`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-dental-care', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Doctors & Clinics (POST /webhook/health-doctors-clinics)
   */
  healthDoctorsClinics: async (req: HealthDoctorsClinicsRequest): Promise<HealthDoctorsClinicsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-doctors-clinics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-doctors-clinics', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Family Health Hub (POST /webhook/health-family-health-hub)
   */
  healthFamilyHealthHub: async (req: HealthFamilyHealthHubRequest): Promise<HealthFamilyHealthHubResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-family-health-hub`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-family-health-hub', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Hospital Finder (POST /webhook/health-hospital-finder)
   */
  healthHospitalFinder: async (req: HealthHospitalFinderRequest): Promise<HealthHospitalFinderResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-hospital-finder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-hospital-finder', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - IPD Admission (POST /webhook/health-ipd-admission)
   */
  healthIpdAdmission: async (req: HealthIpdAdmissionRequest): Promise<HealthIpdAdmissionResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-ipd-admission`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-ipd-admission', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Lab Packages (POST /webhook/health-lab-packages)
   */
  healthLabPackages: async (req: HealthLabPackagesRequest): Promise<HealthLabPackagesResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-lab-packages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-lab-packages', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Mana Gold Health Membership (POST /webhook/health-mana-gold)
   */
  healthManaGold: async (req: HealthManaGoldRequest): Promise<HealthManaGoldResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-mana-gold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-mana-gold', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Mental Health (POST /webhook/health-mental-health)
   */
  healthMentalHealth: async (req: HealthMentalHealthRequest): Promise<HealthMentalHealthResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-mental-health`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-mental-health', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Pharmacy (POST /webhook/health-pharmacy)
   */
  healthPharmacy: async (req: HealthPharmacyRequest): Promise<HealthPharmacyResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-pharmacy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-pharmacy', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Preventive & Wellness (POST /webhook/health-preventive-wellness)
   */
  healthPreventiveWellness: async (req: HealthPreventiveWellnessRequest): Promise<HealthPreventiveWellnessResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-preventive-wellness`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-preventive-wellness', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Private Health Vault (POST /webhook/health-private-health-vault)
   */
  healthPrivateHealthVault: async (req: HealthPrivateHealthVaultRequest): Promise<HealthPrivateHealthVaultResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-private-health-vault`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-private-health-vault', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Provider Operations (POST /webhook/health-provider-operations)
   */
  healthProviderOperations: async (req: HealthProviderOperationsRequest): Promise<HealthProviderOperationsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-provider-operations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-provider-operations', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana health AI - Surgery Care (POST /webhook/health-surgery-care)
   */
  healthSurgeryCare: async (req: HealthSurgeryCareRequest): Promise<HealthSurgeryCareResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/health-surgery-care`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'health-surgery-care', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Home Services AI - Home Services Dashboard (POST /webhook/home-services-dashboard)
   */
  homeServicesDashboard: async (req: HomeServicesDashboardRequest): Promise<HomeServicesDashboardResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/home-services-dashboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'home-services-dashboard', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Home Services AI - InstaHelp (POST /webhook/instahelp)
   */
  instahelp: async (req: InstahelpRequest): Promise<InstahelpResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/instahelp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'instahelp', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Home Services AI - My Home Help (POST /webhook/my-home-help)
   */
  myHomeHelp: async (req: MyHomeHelpRequest): Promise<MyHomeHelpResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/my-home-help`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'my-home-help', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Home Services AI - Service Admin (POST /webhook/service-admin)
   */
  serviceAdmin: async (req: ServiceAdminRequest): Promise<ServiceAdminResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/service-admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'service-admin', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Home Services AI - Service Bookings (POST /webhook/service-bookings)
   */
  serviceBookings: async (req: ServiceBookingsRequest): Promise<ServiceBookingsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/service-bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'service-bookings', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Home Services AI - Service Reports (POST /webhook/service-reports)
   */
  serviceReports: async (req: ServiceReportsRequest): Promise<ServiceReportsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/service-reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'service-reports', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Home Services AI - Service Requirements (POST /webhook/service-requirements)
   */
  serviceRequirements: async (req: ServiceRequirementsRequest): Promise<ServiceRequirementsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/service-requirements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'service-requirements', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Home Services AI - Service Reviews (POST /webhook/service-reviews)
   */
  serviceReviews: async (req: ServiceReviewsRequest): Promise<ServiceReviewsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/service-reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'service-reviews', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Home Services AI - Worker Leaves (POST /webhook/worker-leaves)
   */
  workerLeaves: async (req: WorkerLeavesRequest): Promise<WorkerLeavesResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/worker-leaves`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'worker-leaves', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Home Services AI - Worker Packages (POST /webhook/worker-packages)
   */
  workerPackages: async (req: WorkerPackagesRequest): Promise<WorkerPackagesResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/worker-packages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'worker-packages', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Home Services AI - Worker Payments (POST /webhook/worker-payments)
   */
  workerPayments: async (req: WorkerPaymentsRequest): Promise<WorkerPaymentsResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/worker-payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'worker-payments', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Home Services AI - Worker Schedule (POST /webhook/worker-schedule)
   */
  workerSchedule: async (req: WorkerScheduleRequest): Promise<WorkerScheduleResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/worker-schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'worker-schedule', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Professional Network AI - Professional Directory (POST /webhook/professional-directory)
   */
  professionalDirectory: async (req: ProfessionalDirectoryRequest): Promise<ProfessionalDirectoryResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/professional-directory`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'professional-directory', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Professional Network AI - Startup & Collaboration (POST /webhook/professional-entrepreneurship)
   */
  professionalEntrepreneurship: async (req: ProfessionalEntrepreneurshipRequest): Promise<ProfessionalEntrepreneurshipResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/professional-entrepreneurship`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'professional-entrepreneurship', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Professional Network AI - Professional Feed (POST /webhook/professional-feed)
   */
  professionalFeed: async (req: ProfessionalFeedRequest): Promise<ProfessionalFeedResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/professional-feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'professional-feed', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Professional Network AI - Learning & Skills (POST /webhook/professional-learning)
   */
  professionalLearning: async (req: ProfessionalLearningRequest): Promise<ProfessionalLearningResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/professional-learning`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'professional-learning', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Professional Network AI - Mentorship (POST /webhook/professional-mentorship)
   */
  professionalMentorship: async (req: ProfessionalMentorshipRequest): Promise<ProfessionalMentorshipResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/professional-mentorship`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'professional-mentorship', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana Professional Network AI - Professional Profile (POST /webhook/professional-profile)
   */
  professionalProfile: async (req: ProfessionalProfileRequest): Promise<ProfessionalProfileResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/professional-profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'professional-profile', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana wellness AI - Community Challenges (POST /webhook/wellness-community-challenges)
   */
  wellnessCommunityChallenges: async (req: WellnessCommunityChallengesRequest): Promise<WellnessCommunityChallengesResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/wellness-community-challenges`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'wellness-community-challenges', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana wellness AI - Wellness Dashboard (POST /webhook/wellness-dashboard-coach)
   */
  wellnessDashboardCoach: async (req: WellnessDashboardCoachRequest): Promise<WellnessDashboardCoachResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/wellness-dashboard-coach`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'wellness-dashboard-coach', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana wellness AI - Food Journal (POST /webhook/wellness-food-journal)
   */
  wellnessFoodJournal: async (req: WellnessFoodJournalRequest): Promise<WellnessFoodJournalResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/wellness-food-journal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'wellness-food-journal', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana wellness AI - Meal Logger (POST /webhook/wellness-meal-logger)
   */
  wellnessMealLogger: async (req: WellnessMealLoggerRequest): Promise<WellnessMealLoggerResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/wellness-meal-logger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'wellness-meal-logger', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana wellness AI - Wellness Profile (POST /webhook/wellness-profile)
   */
  wellnessProfile: async (req: WellnessProfileRequest): Promise<WellnessProfileResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/wellness-profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'wellness-profile', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana wellness AI - Wellness Providers (POST /webhook/wellness-providers)
   */
  wellnessProviders: async (req: WellnessProvidersRequest): Promise<WellnessProvidersResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/wellness-providers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'wellness-providers', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },

  /**
   * Mana wellness AI - Water Tracker (POST /webhook/wellness-water-tracker)
   */
  wellnessWaterTracker: async (req: WellnessWaterTrackerRequest): Promise<WellnessWaterTrackerResponse> => {
    try {
      const res = await fetch(`${AUTOMATION_WEBHOOK_BASE}/wellness-water-tracker`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: 'success', workflowId: 'wellness-water-tracker', executedAt: new Date().toISOString(), data, ...data };
      }
      throw new Error(`n8n returned ${res.status}`);
    } catch (err) {
      throw err instanceof Error ? err : new Error('Automation workflow request failed');
    }
  },
};
