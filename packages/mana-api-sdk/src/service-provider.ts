import type {
  PageResponse,
  CreateProviderOfferingRequest,
  ProviderServiceOffering,
  RegisterServiceProviderRequest,
  ProviderWorkOrderProgressUpdate,
  ProviderWorkOrderStatusUpdate,
  ProviderWorkOrderSummary,
  ServiceProviderRequestSummary,
  ServiceDomainSummary,
  ServiceProviderProfile,
} from "@manacommunityapp/types";
import type { ApiClient } from "./http";

export interface ServiceProviderApi {
  getMyProfile(communityId?: number): Promise<ServiceProviderProfile>;
  getMyProfiles(): Promise<ServiceProviderProfile[]>;
  registerProfile(request: RegisterServiceProviderRequest): Promise<ServiceProviderProfile>;
  getMyRequests(page?: number, size?: number, communityId?: number): Promise<PageResponse<ServiceProviderRequestSummary>>;
  acceptRequest(id: number): Promise<ServiceProviderRequestSummary>;
  declineRequest(id: number): Promise<ServiceProviderRequestSummary>;
  getMyWorkOrders(page?: number, size?: number, communityId?: number): Promise<PageResponse<ProviderWorkOrderSummary>>;
  updateWorkOrderStatus(id: number, request: ProviderWorkOrderStatusUpdate): Promise<ProviderWorkOrderSummary>;
  updateWorkOrderProgress(id: number, request: ProviderWorkOrderProgressUpdate): Promise<ProviderWorkOrderSummary>;
  getServiceDomains(): Promise<ServiceDomainSummary[]>;
  getMyOfferings(communityId?: number): Promise<ProviderServiceOffering[]>;
  createOffering(request: CreateProviderOfferingRequest): Promise<ProviderServiceOffering>;
  updateOffering(id: number, request: CreateProviderOfferingRequest): Promise<ProviderServiceOffering>;
  deleteOffering(id: number): Promise<void>;
}

export function createServiceProviderApi(client: ApiClient): ServiceProviderApi {
  const root = "/service-platform/providers/me";
  return {
    getMyProfile: (communityId) => client.get(`${root}${communityId ? `?communityId=${communityId}` : ''}`),
    getMyProfiles: () => client.get<ServiceProviderProfile[]>(`${root}/profiles`),
    registerProfile: (request) => client.post<ServiceProviderProfile>("/service-platform/providers/register", request),
    getMyRequests: (page = 0, size = 20, communityId) => client.get<PageResponse<ServiceProviderRequestSummary>>(`${root}/requests`, { params: { page, size, communityId } }),
    acceptRequest: (id) => client.patch<ServiceProviderRequestSummary>(`${root}/requests/${id}/accept`),
    declineRequest: (id) => client.patch<ServiceProviderRequestSummary>(`${root}/requests/${id}/decline`),
    getMyWorkOrders: (page = 0, size = 20, communityId) => client.get<PageResponse<ProviderWorkOrderSummary>>(`${root}/work-orders`, { params: { page, size, communityId } }),
    updateWorkOrderStatus: (id, request) => client.patch<ProviderWorkOrderSummary>(`${root}/work-orders/${id}/status`, request),
    updateWorkOrderProgress: (id, request) => client.patch<ProviderWorkOrderSummary>(`${root}/work-orders/${id}/progress`, request),
    getServiceDomains: () => client.get<ServiceDomainSummary[]>("/service-platform/domains"),
    getMyOfferings: (communityId) => client.get<ProviderServiceOffering[]>(`${root}/offerings`, { params: { communityId } }),
    createOffering: (request) => client.post<ProviderServiceOffering>(`${root}/offerings`, request),
    updateOffering: (id, request) => client.put<ProviderServiceOffering>(`${root}/offerings/${id}`, request),
    deleteOffering: async (id) => { await client.delete<void>(`${root}/offerings/${id}`); },
  };
}
