import type { CommunityComplaintDetail, CommunityComplaintPage, CommunityComplaintSearch, CommunityComplaintWorkingStatus } from "@manacommunityapp/types";
import type { ApiClient } from "./http";

export interface CommunityComplaintsApi {
  /** Backend limits tickets to the authenticated user's active community. */
  getComplaints(search?: CommunityComplaintSearch): Promise<CommunityComplaintPage>;
  getComplaint(id: number): Promise<CommunityComplaintDetail>;
  updateComplaintStatus(id: number, status: CommunityComplaintWorkingStatus, remarks?: string): Promise<CommunityComplaintDetail>;
  addComplaintComment(id: number, message: string): Promise<CommunityComplaintDetail>;
}

export function createCommunityComplaintsApi(client: ApiClient): CommunityComplaintsApi {
  return {
    getComplaints: (search = {}) => {
      const params = new URLSearchParams({
        page: String(search.page ?? 0),
        size: String(search.size ?? 20),
      });
      if (search.status && search.status !== "ALL") params.set("status", search.status);
      return client.get<CommunityComplaintPage>(`/helpdesk?${params.toString()}`);
    },
    getComplaint: (id) => client.get(`/helpdesk/${id}`),
    updateComplaintStatus: (id, status, remarks) => client.patch(`/helpdesk/${id}/status`, { status, remarks }),
    addComplaintComment: (id, message) => client.post(`/helpdesk/${id}/comments`, { message }),
  };
}
