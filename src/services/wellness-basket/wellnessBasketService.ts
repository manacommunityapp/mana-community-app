import { apiClient } from "../common/apiClient";
import type {
  WellnessPlan,
  WellnessSubscriber,
  WellnessSubscribeRequest,
  WellnessPauseRequest,
  WellnessMenuWeek,
  WellnessSwapRequest,
  WellnessSwap,
  WellnessCluster,
  WellnessNutrition,
} from "../../types/wellnessBasket";

export const wellnessBasketService = {
  async getPlans(): Promise<WellnessPlan[]> {
    const response = await apiClient.get<WellnessPlan[]>("/wellness-basket/plans");
    return response;
  },

  async getSubscription(): Promise<WellnessSubscriber> {
    const response = await apiClient.get<WellnessSubscriber>("/wellness-basket/subscription");
    return response;
  },

  async subscribe(request: WellnessSubscribeRequest): Promise<WellnessSubscriber> {
    const response = await apiClient.post<WellnessSubscriber>("/wellness-basket/subscribe", request);
    return response;
  },

  async pauseSubscription(request: WellnessPauseRequest): Promise<WellnessSubscriber> {
    const response = await apiClient.post<WellnessSubscriber>("/wellness-basket/subscription/pause", request);
    return response;
  },

  async resumeSubscription(): Promise<WellnessSubscriber> {
    const response = await apiClient.post<WellnessSubscriber>("/wellness-basket/subscription/resume");
    return response;
  },

  async cancelSubscription(): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>("/wellness-basket/subscription");
    return response;
  },

  async getMenuForWeek(weekStartDate?: string): Promise<WellnessMenuWeek> {
    const url = weekStartDate
      ? `/wellness-basket/menu/week?weekStartDate=${encodeURIComponent(weekStartDate)}`
      : "/wellness-basket/menu/week";
    const response = await apiClient.get<WellnessMenuWeek>(url);
    return response;
  },

  async getSwapWindowStatus(): Promise<{ isOpen: boolean; message: string; window: string }> {
    const response = await apiClient.get<{ isOpen: boolean; message: string; window: string }>(
      "/wellness-basket/menu/swap-window"
    );
    return response;
  },

  async requestSwap(request: WellnessSwapRequest): Promise<WellnessSwap> {
    const response = await apiClient.post<WellnessSwap>("/wellness-basket/menu/swap", request);
    return response;
  },

  async getMySwaps(): Promise<WellnessSwap[]> {
    const response = await apiClient.get<WellnessSwap[]>("/wellness-basket/menu/swaps");
    return response;
  },

  async getClusters(): Promise<WellnessCluster[]> {
    const response = await apiClient.get<WellnessCluster[]>("/wellness-basket/clusters");
    return response;
  },

  async getClusterBySociety(societyName: string): Promise<WellnessCluster> {
    const response = await apiClient.get<WellnessCluster>(`/wellness-basket/cluster/${encodeURIComponent(societyName)}`);
    return response;
  },

  async getPendingSwaps(): Promise<WellnessSwap[]> {
    const response = await apiClient.get<WellnessSwap[]>("/wellness-basket/admin/swaps/pending");
    return response;
  },

  async approveSwap(swapId: number): Promise<WellnessSwap> {
    const response = await apiClient.patch<WellnessSwap>(`/wellness-basket/admin/swaps/${swapId}/approve`);
    return response;
  },

  async rejectSwap(swapId: number, reason: string): Promise<WellnessSwap> {
    const response = await apiClient.patch<WellnessSwap>(`/wellness-basket/admin/swaps/${swapId}/reject`, { reason });
    return response;
  },

  async updateClusterStatus(clusterId: number, status: string): Promise<WellnessCluster> {
    const response = await apiClient.patch<WellnessCluster>(`/wellness-basket/admin/clusters/${clusterId}/status?status=${status}`);
    return response;
  },

  async triggerDailyOrders(targetDate?: string): Promise<{ ordersGenerated: number; status: string; targetDate: string }> {
    const query = targetDate ? `?targetDate=${targetDate}` : "";
    const response = await apiClient.post<{ ordersGenerated: number; status: string; targetDate: string }>(
      `/wellness-basket/admin/trigger-daily-orders${query}`
    );
    return response;
  },
};
