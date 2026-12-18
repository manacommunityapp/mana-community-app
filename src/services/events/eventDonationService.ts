import { apiClient } from "../common/apiClient";

export interface EventDonationResponse {
  id: number;
  eventId: number;
  eventTitle: string;
  donorName: string;
  donorEmail: string | null;
  donorPhone: string | null;
  flatNumber: string | null;
  amount: number;
  paymentMethod: string;
  transactionRef: string | null;
  note: string | null;
  anonymous: boolean;
  recordedByName: string;
  createdAt: string;
}

export interface EventDonationRequest {
  eventId?: number;
  donorName: string;
  donorEmail?: string;
  donorPhone?: string;
  flatNumber?: string;
  amount: number;
  paymentMethod?: string;
  transactionRef?: string;
  note?: string;
  anonymous?: boolean;
}

export const eventDonationService = {
  async getAll(eventId?: number): Promise<EventDonationResponse[]> {
    const qs = eventId ? `?eventId=${eventId}` : "";
    return apiClient.get<EventDonationResponse[]>(`/events/donations${qs}`);
  },

  async create(data: EventDonationRequest): Promise<EventDonationResponse> {
    return apiClient.post<EventDonationResponse>("/events/donations", data);
  },

  async update(id: number, data: EventDonationRequest): Promise<EventDonationResponse> {
    return apiClient.put<EventDonationResponse>(`/events/donations/${id}`, data);
  },

  async deleteDonation(id: number): Promise<void> {
    await apiClient.delete<void>(`/events/donations/${id}`);
  },

  async downloadTemplate(): Promise<void> {
    const blob = await apiClient.getBlob("/events/donations/bulk-upload/template");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "donation_upload_template.xlsx";
    a.click();
    URL.revokeObjectURL(url);
  },

  async bulkUpload(file: File): Promise<{ total: number; saved: number; failed: number; blob: Blob }> {
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      throw new Error("Invalid file type. Only Excel (.xlsx) files are accepted. Please use the provided template.");
    }

    const formData = new FormData();
    formData.append("file", file);
    const { blob, headers } = await apiClient.postBlobWithHeaders(
      "/events/donations/bulk-upload",
      formData,
    );
    const total  = parseInt(headers["x-total-rows"] ?? "0", 10);
    const saved  = parseInt(headers["x-saved-count"] ?? "0", 10);
    const failed = parseInt(headers["x-failed-count"] ?? "0", 10);
    return { total, saved, failed, blob };
  },
};
