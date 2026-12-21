import type { CreateResidentHelpdeskTicket, PageResponse, ResidentHelpdeskTicket } from '@manacommunityapp/types';
import type { ApiClient } from './http';

export interface ResidentHelpdeskApi {
  getMyTickets(page?: number, size?: number): Promise<PageResponse<ResidentHelpdeskTicket>>;
  createTicket(request: CreateResidentHelpdeskTicket): Promise<ResidentHelpdeskTicket>;
}

/** Resident ticket operations; identity and community come from the backend session. */
export function createResidentHelpdeskApi(client: ApiClient): ResidentHelpdeskApi {
  return {
    getMyTickets: (page = 0, size = 20) => client.get('/helpdesk/my', { params: { page, size } }),
    createTicket: (request) => client.post('/helpdesk', request),
  };
}
