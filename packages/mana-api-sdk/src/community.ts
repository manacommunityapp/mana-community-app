import type {
  CommunityMemberSearch,
  CommunityMemberSummaryPage,
} from "@manacommunityapp/types";
import type { ApiClient } from "./http";

export interface CommunityAdminApi {
  getMembers(communityId: number, search?: CommunityMemberSearch): Promise<CommunityMemberSummaryPage>;
}

/** Community-scoped, read-only administration endpoints. Mutations stay in backend-owned workflows. */
export function createCommunityAdminApi(client: ApiClient): CommunityAdminApi {
  return {
    getMembers: (communityId, search = {}) => {
      const params = new URLSearchParams({
        page: String(search.page ?? 0),
        size: String(search.size ?? 20),
      });
      if (search.search?.trim()) params.set("search", search.search.trim());
      return client.get<CommunityMemberSummaryPage>(
        `/users/community/${communityId}/summary?${params.toString()}`,
      );
    },
  };
}
