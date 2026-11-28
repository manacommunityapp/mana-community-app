import axios from 'axios';

const API_BASE = '/api/community-polls-test';

export interface AgmVotingTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; votingModel: string;
  totalEligibleFlats: number; quorumThresholdPercent: number; currentVoteCount: number;
  quorumMet: boolean; pollOpened: boolean;
  defaulterBlocked: boolean; defaulterDuesAmount: number;
  secretBallotAnonymous: boolean; voteTraceableToFlat: boolean;
  testResult: string; failureReason: string;
}

export interface DirectoryPrivacyTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; fieldName: string; configuredVisibility: string;
  visibleInNeighborSearch: boolean; visibleInMcDashboard: boolean; visibleInClubDirectory: boolean;
  leakedInJsonResponse: boolean; leakedEndpoint: string;
  testResult: string; failureReason: string;
}

export interface ClassifiedsModerationTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; geoScope: string; postTitle: string;
  imageUploaded: boolean; imageOriginalSizeBytes: number; imageCompressedSizeBytes: number; compressionRatio: number;
  profanityDetected: boolean; detectedProfanity: string;
  phishingLinkDetected: boolean; detectedLink: string;
  postBlocked: boolean; autoModerated: boolean;
  testResult: string; failureReason: string;
}

export interface PollsDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  votingTests: AgmVotingTest[];
  privacyTests: DirectoryPrivacyTest[];
  classifiedsTests: ClassifiedsModerationTest[];
}

export const communityPollsTestService = {
  getDashboard: () => axios.get<PollsDashboard>(`${API_BASE}/dashboard`).then(r => r.data),
  seedDemo: () => axios.post(`${API_BASE}/seed-demo`).then(r => r.data),
};
