import { apiClient } from "../common/apiClient";

// ── Polls ──────────────────────────────────────────────────────────────────

export interface PollOption {
  id: string;
  label: string;
  votes?: number;
}

export interface Poll {
  id: number;
  communityId: number;
  title: string;
  description?: string;
  pollType: "OPINION" | "BINDING";
  options: PollOption[];
  startsAt: string;
  endsAt: string;
  status: "DRAFT" | "ACTIVE" | "CLOSED" | "CANCELLED";
  myVoteOptionId?: string;
  resultSummary?: PollResult;
  totalVotes?: number;
  quorumRequired?: number;
  linkedResolutionId?: number;
}

export interface PollResult {
  winner?: string;
  counts: Record<string, number>;
  totalVotes: number;
  quorumMet: boolean;
}

// ── Resolutions ────────────────────────────────────────────────────────────

export interface Resolution {
  id: number;
  communityId: number;
  title: string;
  description: string;
  resolutionType: "ORDINARY" | "SPECIAL" | "EMERGENCY";
  status: "PROPOSED" | "OPEN_FOR_VOTE" | "PASSED" | "REJECTED" | "WITHDRAWN";
  passedAt?: string;
  rejectedAt?: string;
  linkedPollId?: number;
  createdAt: string;
}

// ── NOC Requests ───────────────────────────────────────────────────────────

export type NocType =
  | "RENOVATION"
  | "PET"
  | "SUBLETTING"
  | "PARKING"
  | "EVENT"
  | "STRUCTURAL_CHANGE"
  | "OTHER";

export interface NocRequest {
  id: number;
  nocType: NocType;
  description: string;
  status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED";
  nocNumber?: string;
  validUntil?: string;
  rejectionReason?: string;
  createdAt: string;
  decidedAt?: string;
}

export type NocRequestInput = Pick<NocRequest, "nocType" | "description"> & { communityId?: number };

export interface CommunityBylawConfig {
  id?: number;
  communityId: number;
  defaultQuorumPct: number;
  agmNoticeDaysPrior: number;
  defaulterCutoffDays: number;
  amenityBlockOverdueDays?: number | null;
  helpdeskBlockOverdueDays?: number | null;
  maxProxiesPerHolder: number;
  defaultVotingMode: "ONE_FLAT_ONE_VOTE" | "UDS_WEIGHTED" | "SHARE_UNIT_WEIGHTED";
  ownersOnlyVoting: boolean;
  simpleMajorityPct: number;
  specialResolutionPct: number;
  committeeApprovalRequiredAbove: number;
  committeeMinApprovals: number;
  secretBallotRequiredForElections: boolean;
  nominationWindowDays: number;
  votingWindowDays: number;
  quietHoursStart: string;
  quietHoursEnd: string;
  petRules?: string;
  renovationRules?: string;
  parkingRules?: string;
  customRulesJson?: string;
  version?: number;
}

export interface CommitteeApprovalItem {
  approval: {
    id: number;
    communityId: number;
    requestType: string;
    referenceId?: string;
    title: string;
    description?: string;
    amount?: number;
    requestedBy: number;
    requiredApprovals: number;
    approvalsCount: number;
    rejectionsCount: number;
    status: "PENDING" | "APPROVED" | "REJECTED";
    decidedAt?: string;
    createdAt: string;
  };
  signoffs: {
    id: number;
    approvalId: number;
    memberUserId: number;
    decision: "APPROVE" | "REJECT";
    remarks?: string;
    signedAt: string;
  }[];
}

export interface GovernanceStats {
  upcomingMeetings: number;
  activeProposals: number;
  openVotes: number;
  passedResolutions: number;
  actionItemsOpen: number;
  myMeetingsAttended: number;
  myVotesRecorded: number;
}

export interface VaultDocument {
  id: string;
  title: string;
  category: string;
  fileSize?: string;
  fileFormat?: string;
  lastUpdated?: string;
  documentUrl: string;
  isConfidential: boolean;
  resolutionRef?: string;
  digitalSealVerified: boolean;
  sha256Hash?: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function unwrapList(res: any): any[] {
  if (Array.isArray(res)) return res;
  const nested = res?.data ?? res?.content ?? res?.items;
  if (Array.isArray(nested)) return nested;
  return [];
}

function unwrapOne(res: any): any {
  return res?.data ?? res;
}

export function modPow(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = 1n;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % mod;
    e >>= 1n;
    b = (b * b) % mod;
  }
  return result;
}

export function modInverse(a: bigint, m: bigint): bigint {
  let [oldR, r] = [((a % m) + m) % m, m];
  let [oldS, s] = [1n, 0n];
  while (r !== 0n) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
  }
  if (oldR !== 1n) throw new Error("Blinding factor is not coprime to RSA modulus");
  return ((oldS % m) + m) % m;
}

export function blindMessageHex(
  messageHex: string,
  blindingFactorHex: string,
  publicExponentHex: string,
  modulusHex: string
): string {
  const m = BigInt("0x" + messageHex);
  const r = BigInt("0x" + blindingFactorHex);
  const e = BigInt("0x" + publicExponentHex);
  const n = BigInt("0x" + modulusHex);
  return ((m * modPow(r, e, n)) % n).toString(16);
}

export function unblindSignatureHex(
  blindSignatureHex: string,
  blindingFactorHex: string,
  modulusHex: string
): string {
  const sPrime = BigInt("0x" + blindSignatureHex);
  const r = BigInt("0x" + blindingFactorHex);
  const n = BigInt("0x" + modulusHex);
  return ((sPrime * modInverse(r, n)) % n).toString(16);
}

// ── Service ────────────────────────────────────────────────────────────────

export const governanceService = {
  // Polls (backed by /api/polls PollController)
  async getActivePolls(_communityId: number): Promise<Poll[]> {
    try {
      const res = await apiClient.get<any>(`/polls`);
      return unwrapList(res);
    } catch {
      return [];
    }
  },

  async getAllPolls(_communityId: number): Promise<Poll[]> {
    try {
      const res = await apiClient.get<any>(`/polls/all`);
      return unwrapList(res);
    } catch {
      return [];
    }
  },

  async castVote(pollId: number, optionId: string): Promise<void> {
    await apiClient.post<void>(`/polls/${pollId}/vote`, { optionIds: [Number(optionId)] });
  },

  async getPollResult(pollId: number): Promise<PollResult> {
    const res = await apiClient.get<any>(`/polls/${pollId}`);
    return unwrapOne(res);
  },

  // Resolutions
  async getResolutions(communityId: number, status?: string): Promise<Resolution[]> {
    try {
      const params = new URLSearchParams({ communityId: String(communityId) });
      if (status) params.set("status", status);
      const res = await apiClient.get<any>(`/governance/resolutions?${params}`);
      return unwrapList(res);
    } catch {
      return [];
    }
  },

  // NOC Requests (backed by /api/governance/noc NocController)
  async submitNocRequest(data: NocRequestInput): Promise<NocRequest> {
    const res = await apiClient.post<any>("/governance/noc", data);
    return unwrapOne(res);
  },

  async getMyNocRequests(): Promise<NocRequest[]> {
    try {
      const res = await apiClient.get<any>("/governance/noc/my");
      return unwrapList(res);
    } catch {
      return [];
    }
  },

  // Tamper-Evident Secret Ballot
  async getElectionPublicKey(electionId: number): Promise<{ electionId: number; modulusHex: string; publicExponentHex: string }> {
    const res = await apiClient.get<any>(`/governance/elections/${electionId}/public-key`);
    return unwrapOne(res);
  },

  async requestBlindToken(electionId: number, flatId: number, blindedMessageHex: string): Promise<any> {
    const res = await apiClient.post<any>(`/governance/elections/${electionId}/blind-token`, {
      flatId,
      blindedMessageHex,
    });
    return unwrapOne(res);
  },

  async castSecretBallot(
    electionId: number,
    nominationId: number,
    tokenHex: string,
    unblindedSignatureHex: string
  ): Promise<{ accepted: boolean; receiptCode: string; ballotHash: string }> {
    const res = await apiClient.post<any>(`/governance/elections/${electionId}/secret-ballot`, {
      nominationId,
      tokenHex,
      unblindedSignatureHex,
    });
    return unwrapOne(res);
  },

  async auditElectionBallots(electionId: number, receiptCode?: string): Promise<any> {
    const qs = receiptCode ? `?receiptCode=${encodeURIComponent(receiptCode)}` : "";
    const res = await apiClient.get<any>(`/governance/elections/${electionId}/audit${qs}`);
    return unwrapOne(res);
  },

  // Live Hybrid AGM Quorum & Proxy Tracking
  async registerAgmProxy(meetingId: number, flatId: number, proxyHolderUserId: number): Promise<any> {
    return apiClient.post<any>(`/governance/meetings/${meetingId}/register-proxy`, {
      flatId,
      proxyHolderUserId,
    });
  },

  async checkInAgm(
    meetingId: number,
    flatId: number,
    attendeeRole: "OWNER" | "CO_OWNER" | "PROXY" = "OWNER",
    attendanceMode: "IN_PERSON_QR" | "ONLINE_WS" = "IN_PERSON_QR"
  ): Promise<any> {
    return apiClient.post<any>(`/governance/meetings/${meetingId}/checkin`, {
      flatId,
      attendeeRole,
      attendanceMode,
    });
  },

  async revokeAgmProxy(meetingId: number, flatId: number): Promise<any> {
    return apiClient.post<any>(`/governance/meetings/${meetingId}/revoke-proxy`, { flatId });
  },

  async getLiveAgmQuorum(meetingId: number): Promise<any> {
    return apiClient.get<any>(`/governance/meetings/${meetingId}/quorum`);
  },

  async openResolutionVoting(resolutionId: number, meetingId: number): Promise<any> {
    return apiClient.post<any>(`/governance/resolutions/${resolutionId}/open-voting`, { meetingId });
  },

  async createResolution(payload: { resolutionNumber: string; title: string; summary?: string; resolutionType?: string }): Promise<any> {
    const res = await apiClient.post<any>("/governance/resolutions", payload);
    return unwrapOne(res);
  },

  async voteOnResolution(resolutionId: number, flatId: number, choice: "FOR" | "AGAINST" | "ABSTAIN"): Promise<any> {
    const res = await apiClient.post<any>(`/governance/resolutions/${resolutionId}/vote`, { flatId, choice });
    return unwrapOne(res);
  },

  async finalizeResolution(resolutionId: number): Promise<any> {
    const res = await apiClient.post<any>(`/governance/resolutions/${resolutionId}/finalize`, {});
    return unwrapOne(res);
  },

  // Governance Stats & Meetings
  async getStats(): Promise<GovernanceStats> {
    const res = await apiClient.get<any>("/governance/stats");
    return unwrapOne(res);
  },

  async getMeetings(type?: string): Promise<any[]> {
    try {
      const qs = type && type !== "PAST" ? `?type=${encodeURIComponent(type)}` : "";
      const res = await apiClient.get<any>(`/governance/meetings${qs}`);
      return unwrapList(res);
    } catch {
      return [];
    }
  },

  async rsvpMeeting(meetingId: number | string, mode: string): Promise<any> {
    const res = await apiClient.post<any>(`/governance/meetings/${meetingId}/rsvp`, { mode });
    return unwrapOne(res);
  },

  // Committee Positions & Elections
  async getPositions(): Promise<any[]> {
    try {
      const res = await apiClient.get<any>("/governance/positions");
      return unwrapList(res);
    } catch {
      return [];
    }
  },

  async getElections(status?: string): Promise<any[]> {
    try {
      const qs = status ? `?status=${encodeURIComponent(status)}` : "";
      const res = await apiClient.get<any>(`/governance/elections${qs}`);
      return unwrapList(res);
    } catch {
      return [];
    }
  },

  async getElectionDetail(electionId: number): Promise<any> {
    const res = await apiClient.get<any>(`/governance/elections/${electionId}`);
    return unwrapOne(res);
  },

  async castElectionVote(electionId: number, voterId: number, nominationId: number): Promise<any> {
    const res = await apiClient.post<any>(`/governance/elections/${electionId}/vote`, { voterId, nominationId });
    return unwrapOne(res);
  },

  // Digital Vault
  async getVaultDocuments(category?: string): Promise<VaultDocument[]> {
    try {
      const qs = category && category !== "ALL" ? `?category=${encodeURIComponent(category)}` : "";
      const res = await apiClient.get<any>(`/governance/vault${qs}`);
      return unwrapList(res);
    } catch {
      return [];
    }
  },

  async uploadVaultDocument(doc: {
    title: string;
    category: string;
    documentUrl: string;
    fileType?: string;
    fileSizeKb?: number;
    isConfidential?: boolean;
    resolutionRef?: string;
  }): Promise<VaultDocument> {
    const res = await apiClient.post<any>("/governance/vault", doc);
    return unwrapOne(res);
  },

  async verifyVaultDocument(id: string | number): Promise<{ id: number; title: string; sha256Hash: string; digitalSealVerified: boolean }> {
    const res = await apiClient.get<any>(`/governance/vault/${id}/verify`);
    return unwrapOne(res);
  },

  // Community Bylaws & Configurable Rules
  async getBylaws(communityId?: number): Promise<CommunityBylawConfig> {
    const qs = communityId ? `?communityId=${communityId}` : "";
    const res = await apiClient.get<any>(`/governance/bylaws${qs}`);
    return unwrapOne(res);
  },

  async updateBylaws(patch: Partial<CommunityBylawConfig>, communityId?: number): Promise<CommunityBylawConfig> {
    const qs = communityId ? `?communityId=${communityId}` : "";
    const res = await apiClient.put<any>(`/governance/bylaws${qs}`, patch);
    return unwrapOne(res);
  },

  // Multi-Member Committee Approvals
  async getApprovals(status?: string): Promise<CommitteeApprovalItem[]> {
    try {
      const qs = status ? `?status=${encodeURIComponent(status)}` : "";
      const res = await apiClient.get<any>(`/governance/approvals${qs}`);
      return unwrapList(res);
    } catch {
      return [];
    }
  },

  async createApproval(req: {
    requestType: string;
    title: string;
    description?: string;
    amount?: number;
    requiredApprovals?: number;
  }): Promise<any> {
    const res = await apiClient.post<any>("/governance/approvals", req);
    return unwrapOne(res);
  },

  async signoffApproval(id: number, decision: "APPROVE" | "REJECT", remarks?: string): Promise<any> {
    const res = await apiClient.post<any>(`/governance/approvals/${id}/signoff`, { decision, remarks });
    return unwrapOne(res);
  },
};
