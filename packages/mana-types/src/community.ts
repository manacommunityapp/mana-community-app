/** Privacy-minimized member projection returned by the community-scoped summary API. */
export interface CommunityMemberSummary {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  profilePicUrl?: string;
  avatarUrl?: string;
  gender?: string;
  dateOfBirth?: string;
  flatNo?: string;
  block?: string;
  communityId?: number;
}

export interface CommunityMemberSummaryPage {
  content: CommunityMemberSummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface CommunityMemberSearch {
  search?: string;
  page?: number;
  size?: number;
}
