import { apiClient } from "../common/apiClient";
import type { RegistrationOpenNotificationRequest, TournamentAnnouncementRequest } from "../../types/api";

export interface NotificationItem {
  id: number;
  type: string | null;
  category: string | null;
  title: string;
  body: string | null;
  icon: string | null;
  actionUrl: string | null;
  referenceType: string | null;
  referenceId: number | null;
  priority: string | null;
  read: boolean;
  readAt: string | null;
  metadata: string | null;
  createdAt: string;
}

export interface NotificationPage {
  content: NotificationItem[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface NotificationCount {
  count: number;
}

const SUMMARY_TTL_MS = 8_000;
const summaryCache = new Map<string, { data: NotificationPage; ts: number }>();
const summaryInFlight = new Map<string, Promise<NotificationPage>>();

export function clearNotificationSummaryCache(): void {
  summaryCache.clear();
  summaryInFlight.clear();
}

export const notificationService = {
  async sendRegistrationOpenNotification(
    tournamentId: number,
    config: RegistrationOpenNotificationRequest
  ): Promise<void> {
    return apiClient.post<void>(`/notifications/tournament/${tournamentId}/open`, config);
  },

  async sendTournamentAnnouncement(
    tournamentId: number,
    config: TournamentAnnouncementRequest
  ): Promise<{ sent: number }> {
    return apiClient.post<{ sent: number }>(`/tournaments/${tournamentId}/announce`, config);
  },

  async getNotifications(page = 0, size = 20): Promise<NotificationPage> {
    return apiClient.get<NotificationPage>(`/notifications?page=${page}&size=${size}`);
  },

  /** Dedicated lightweight retrieval endpoint for UI notification dropdowns and feed widgets */
  async getNotificationsSummary(page = 0, size = 20, forceRefresh = false): Promise<NotificationPage> {
    const key = `${page}:${size}`;
    const now = Date.now();
    if (!forceRefresh) {
      const cached = summaryCache.get(key);
      if (cached && now - cached.ts < SUMMARY_TTL_MS) {
        return cached.data;
      }
      const pending = summaryInFlight.get(key);
      if (pending) {
        return pending;
      }
    }
    const req = apiClient
      .get<NotificationPage>(`/notifications/summary?page=${page}&size=${size}`)
      .then((data) => {
        summaryCache.set(key, { data, ts: Date.now() });
        return data;
      })
      .finally(() => {
        summaryInFlight.delete(key);
      });
    summaryInFlight.set(key, req);
    return req;
  },

  async getUnreadCount(): Promise<NotificationCount> {
    return apiClient.get<NotificationCount>("/notifications/count");
  },

  async markAsRead(notificationIds: number[]): Promise<{ updated: number }> {
    clearNotificationSummaryCache();
    return apiClient.put<{ updated: number }>("/notifications/read", { notificationIds });
  },

  async markAllAsRead(): Promise<{ updated: number }> {
    clearNotificationSummaryCache();
    return apiClient.put<{ updated: number }>("/notifications/read-all", {});
  },

  async dismiss(notificationId: number): Promise<{ dismissed: number }> {
    clearNotificationSummaryCache();
    return apiClient.put<{ dismissed: number }>(`/notifications/${notificationId}/dismiss`, {});
  },

  async dismissAll(): Promise<{ dismissed: number }> {
    clearNotificationSummaryCache();
    return apiClient.put<{ dismissed: number }>("/notifications/dismiss-all", {});
  },
};
