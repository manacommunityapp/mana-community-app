import { apiClient } from './common/apiClient';

export interface CpnMemberProfile {
  id: number;
  userId: number;
  communityId: number;
  alumniOfCommunityId?: number | null;
  isAlumni: boolean;
  fullName: string;
  flatLabel?: string | null;
  headline?: string | null;
  company?: string | null;
  roleTitle?: string | null;
  domain?: string | null;
  skills?: string | null;
  yearsExperience: number;
  mentorshipAvailable: boolean;
  openToReferrals: boolean;
  verifiedTenureMonths: number;
  reputationScore: number;
  active: boolean;
}

export interface UpsertCpnProfilePayload {
  headline?: string;
  company?: string;
  roleTitle?: string;
  domain?: string;
  skills?: string;
  yearsExperience?: number;
  mentorshipAvailable?: boolean;
  openToReferrals?: boolean;
  isAlumni?: boolean;
  alumniOfCommunityId?: number | null;
}

export interface CpnJobReferral {
  id: number;
  communityId: number;
  postedByUserId: number;
  postedByName?: string | null;
  title: string;
  company: string;
  location?: string | null;
  jobType: string;
  domain?: string | null;
  description?: string | null;
  applyUrl?: string | null;
  referralCount: number;
  createdAt: string;
}

export interface CreateCpnJobPayload {
  title: string;
  company: string;
  location?: string;
  jobType?: string;
  domain?: string;
  description?: string;
  applyUrl?: string;
}

export interface CpnMentorshipBooking {
  id: number;
  mentorProfileId: number;
  mentorUserId: number;
  menteeUserId: number;
  communityId: number;
  topic: string;
  preferredSlot?: string | null;
  notes?: string | null;
  status: 'REQUESTED' | 'ACCEPTED' | 'COMPLETED' | 'DECLINED' | 'CANCELLED' | string;
  createdAt: string;
}

export interface CpnAiCoachInsight {
  userId: number;
  reputationScore: number;
  verifiedTenureMonths: number;
  openReferralsInNetwork: number;
  matchingMentorsInNetwork: number;
  recommendations: string[];
  summary: string;
}

export const cpnService = {
  getDirectory: (params?: {
    communityId?: number;
    domain?: string;
    alumniOnly?: boolean;
  }): Promise<CpnMemberProfile[]> => {
    const query = new URLSearchParams();
    if (params?.communityId != null) query.set('communityId', String(params.communityId));
    if (params?.domain) query.set('domain', params.domain);
    if (params?.alumniOnly) query.set('alumniOnly', 'true');
    const qs = query.toString();
    return apiClient.get<CpnMemberProfile[]>(`/cpn/directory${qs ? `?${qs}` : ''}`);
  },
  getMyProfile: (): Promise<CpnMemberProfile> =>
    apiClient.get<CpnMemberProfile>('/cpn/profile/me'),
  upsertMyProfile: (payload: UpsertCpnProfilePayload): Promise<CpnMemberProfile> =>
    apiClient.put<CpnMemberProfile>('/cpn/profile/me', payload),
  getJobs: (params?: { communityId?: number; domain?: string }): Promise<CpnJobReferral[]> => {
    const query = new URLSearchParams();
    if (params?.communityId != null) query.set('communityId', String(params.communityId));
    if (params?.domain) query.set('domain', params.domain);
    const qs = query.toString();
    return apiClient.get<CpnJobReferral[]>(`/cpn/jobs${qs ? `?${qs}` : ''}`);
  },
  createJob: (payload: CreateCpnJobPayload): Promise<CpnJobReferral> =>
    apiClient.post<CpnJobReferral>('/cpn/jobs', payload),
  referJob: (jobId: number): Promise<CpnJobReferral> =>
    apiClient.post<CpnJobReferral>(`/cpn/jobs/${jobId}/referral`, {}),
  getMentors: (params?: { communityId?: number; domain?: string }): Promise<CpnMemberProfile[]> => {
    const query = new URLSearchParams();
    if (params?.communityId != null) query.set('communityId', String(params.communityId));
    if (params?.domain) query.set('domain', params.domain);
    const qs = query.toString();
    return apiClient.get<CpnMemberProfile[]>(`/cpn/mentors${qs ? `?${qs}` : ''}`);
  },
  bookMentor: (
    mentorId: number,
    payload: { topic: string; preferredSlot?: string; notes?: string },
  ): Promise<CpnMentorshipBooking> =>
    apiClient.post<CpnMentorshipBooking>(`/cpn/mentors/${mentorId}/book`, payload),
  getMyMentorships: (): Promise<CpnMentorshipBooking[]> =>
    apiClient.get<CpnMentorshipBooking[]>('/cpn/mentorships/my'),
  updateMentorshipStatus: (bookingId: number, status: string): Promise<CpnMentorshipBooking> =>
    apiClient.put<CpnMentorshipBooking>(`/cpn/mentorships/${bookingId}/status`, { status }),
  getAiCoachInsights: (userId?: number): Promise<CpnAiCoachInsight> =>
    apiClient.get<CpnAiCoachInsight>(`/cpn/ai-coach${userId != null ? `?userId=${userId}` : ''}`),
};
