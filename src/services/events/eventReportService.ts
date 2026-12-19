import { apiClient } from "../common/apiClient";

export interface EventReportResponse {
  eventId: number;
  eventTitle: string;
  totalRegistrations: number;
  generalRegistrationsCount?: number;
  poojaRegistrationsCount?: number;
  activityRegistrationsCount?: number;
  bookingRegistrationsCount?: number;
  mealRegistrationsCount?: number;
  totalVolunteers: number;
  totalDonations: number;
  totalSponsorships: number;
  totalExpenses: number;
  poojaRevenue?: number;
  totalRevenue?: number;
  netRevenue: number;
  totalGalleryItems: number;
  totalTasks: number;
  completedTasks: number;
  totalPrograms: number;
  totalDevoteesHeadcount?: number;
  totalCheckedIn?: number;
}

export interface EventRegistrationReportRow {
  id: string;
  regCode: string;
  category: string;
  activityTitle: string;
  participantName: string;
  email?: string;
  phone?: string;
  gotram?: string;
  devoteeCount: number;
  attendingDevotees?: string;
  eventDate?: string;
  eventTime?: string;
  venue?: string;
  mandap?: string;
  panditName?: string;
  bookingFee?: number;
  paymentStatus?: string;
  paymentMethod?: string;
  transactionId?: string;
  status: string;
  checkedIn?: boolean;
  checkedInAt?: string;
  prasadamMode?: string;
  notes?: string;
  registeredAt?: string;
}

export const eventReportService = {
  async getEventReport(eventId: number): Promise<EventReportResponse> {
    return apiClient.get<EventReportResponse>(`/events/${eventId}/report`);
  },

  async getRegistrationReport(eventId: number, category: string = "all"): Promise<EventRegistrationReportRow[]> {
    return apiClient.get<EventRegistrationReportRow[]>(`/events/${eventId}/report/registrations?category=${encodeURIComponent(category)}`);
  },

  async exportRegistrationReportCsv(eventId: number, category: string = "all"): Promise<Blob> {
    return apiClient.getBlob(
      `/events/${eventId}/report/registrations/export?category=${encodeURIComponent(category)}`,
    );
  },

  /** POST /api/events/{eventId}/report/registrations/export-async — queue heavy CSV export via SQS */
  async exportRegistrationReportCsvAsync(
    eventId: number,
    category: string = "all"
  ): Promise<{ status: string; jobId: string; eventId: number }> {
    return apiClient.post<{ status: string; jobId: string; eventId: number }>(
      `/events/${eventId}/report/registrations/export-async?category=${encodeURIComponent(category)}`
    );
  },

  /** GET /api/events/reports/jobs/{jobId} — download cached async CSV export when ready */
  async downloadAsyncReport(jobId: string): Promise<Blob> {
    return apiClient.getBlob(`/events/reports/jobs/${encodeURIComponent(jobId)}`);
  },
};

