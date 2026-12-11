import { apiClient } from "../common/apiClient";
import type {
  AcademyCategory,
  AcademyInstructor,
  AcademyProgram,
  AcademyEnrollment,
  AcademyAttendance,
  AcademyReview,
  AcademyCertificate,
  AcademyRosterItem,
  AcademyTeachingDashboard,
  AcademyAdminStats,
  LearningType,
} from "../../types/academy";

function unwrapArray<T>(res: unknown): T[] {
  if (Array.isArray(res)) return res as T[];
  if (res && typeof res === "object" && Array.isArray((res as { content?: unknown[] }).content)) {
    return (res as { content: T[] }).content;
  }
  return [];
}

export const academyApi = {
  // ── CATEGORIES ──
  async getCategories(): Promise<AcademyCategory[]> {
    const res = await apiClient.get<AcademyCategory[]>("/academy/categories");
    return unwrapArray<AcademyCategory>(res);
  },

  // ── PROGRAMS ──
  async getPrograms(categoryId?: string, type?: LearningType, status?: string): Promise<AcademyProgram[]> {
    const params = new URLSearchParams();
    if (categoryId) params.append("category", categoryId);
    if (type) params.append("learningType", type);
    if (status) params.append("status", status);
    const qs = params.toString();
    const res = await apiClient.get<AcademyProgram[]>(qs ? `/academy/programs?${qs}` : "/academy/programs");
    return unwrapArray<AcademyProgram>(res);
  },

  async getProgramById(id: string): Promise<AcademyProgram> {
    return apiClient.get<AcademyProgram>(`/academy/programs/${id}`);
  },

  async searchPrograms(query: string): Promise<AcademyProgram[]> {
    const res = await apiClient.get<AcademyProgram[]>(`/academy/programs/search?q=${encodeURIComponent(query)}`);
    return unwrapArray<AcademyProgram>(res);
  },

  async createProgram(payload: Partial<AcademyProgram>, isAdmin = false): Promise<AcademyProgram> {
    const endpoint = isAdmin ? "/academy/programs" : "/academy/teaching/workshops";
    return apiClient.post<AcademyProgram>(endpoint, payload);
  },

  async updateProgram(id: string, payload: Partial<AcademyProgram>): Promise<AcademyProgram> {
    return apiClient.put<AcademyProgram>(`/academy/programs/${id}`, payload);
  },

  // ── INSTRUCTORS & TEACHING ──
  async getInstructors(status?: string): Promise<AcademyInstructor[]> {
    const url = status ? `/academy/instructors?status=${encodeURIComponent(status)}` : "/academy/instructors";
    const res = await apiClient.get<AcademyInstructor[]>(url);
    return unwrapArray<AcademyInstructor>(res);
  },

  async getMyInstructorProfile(): Promise<AcademyInstructor | null> {
    try {
      return await apiClient.get<AcademyInstructor>("/academy/instructors/me");
    } catch {
      return null;
    }
  },

  async getInstructorByUserId(userId: string): Promise<AcademyInstructor | null> {
    try {
      return await apiClient.get<AcademyInstructor>(`/academy/instructors/user/${userId}`);
    } catch {
      return null;
    }
  },

  async applyAsInstructor(payload: Partial<AcademyInstructor>): Promise<AcademyInstructor> {
    return apiClient.post<AcademyInstructor>("/academy/instructors/apply", payload);
  },

  async getTeachingDashboard(): Promise<AcademyTeachingDashboard> {
    return apiClient.get<AcademyTeachingDashboard>("/academy/teaching/dashboard");
  },

  async getProgramRoster(programId: string, sessionId?: string): Promise<AcademyRosterItem[]> {
    const qs = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : "";
    const res = await apiClient.get<AcademyRosterItem[]>(`/academy/programs/${programId}/roster${qs}`);
    return unwrapArray<AcademyRosterItem>(res);
  },

  // ── ENROLLMENTS & SHARED CHECKOUT ──
  async getCheckoutOptions(): Promise<{
    primaryGateway: string;
    gatewayOptions: string[];
    cashfreeConfigured: boolean;
    razorpayConfigured: boolean;
    manualPaymentEnabled: boolean;
    manualPaymentModes: string[];
    paymentInstructions?: string;
  }> {
    return apiClient.get("/academy/checkout-options");
  },

  async createProgramPaymentOrder(
    programId: string,
    gatewayProvider?: string
  ): Promise<{
    programId: string;
    amount: number;
    provider: string;
    gatewayOrderId: string;
    paymentSessionId?: string | null;
    gatewayKeyId?: string | null;
    environment?: string;
  }> {
    return apiClient.post(`/academy/programs/${programId}/payment-order`, gatewayProvider ? { gatewayProvider } : {});
  },

  async getMyEnrollments(): Promise<AcademyEnrollment[]> {
    const res = await apiClient.get<AcademyEnrollment[]>("/academy/my-enrollments");
    return unwrapArray<AcademyEnrollment>(res);
  },

  async enrollInProgram(
    programId: string,
    payload: {
      userId?: string;
      userName?: string;
      tower?: string;
      flatNumber?: string;
      paymentRef?: string;
      gatewayProvider?: string;
      gatewayOrderId?: string;
      gatewayPaymentId?: string;
      gatewaySignature?: string;
    } = {}
  ): Promise<AcademyEnrollment> {
    return apiClient.post<AcademyEnrollment>(`/academy/programs/${programId}/enroll`, payload);
  },

  async cancelEnrollment(programId: string): Promise<void> {
    await apiClient.delete(`/academy/programs/${programId}/enroll`);
  },

  // ── ATTENDANCE ──
  async markSessionAttendance(
    sessionId: string,
    payload: { userId?: string; userName?: string; checkInMethod?: string; status?: string }
  ): Promise<AcademyAttendance> {
    return apiClient.post<AcademyAttendance>(`/academy/sessions/${sessionId}/attendance`, payload);
  },

  async toggleAttendeeAttendance(enrollmentId: string, sessionId?: string): Promise<AcademyRosterItem> {
    return apiClient.post<AcademyRosterItem>(
      `/academy/teaching/attendees/${enrollmentId}/toggle-attendance`,
      sessionId ? { sessionId } : {}
    );
  },

  async getEnrollmentQrToken(
    enrollmentId: string,
    sessionId?: string
  ): Promise<{ token: string; expiresAt: string; ttlSeconds: number; sessionId: string }> {
    const qs = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : "";
    return apiClient.get(`/academy/enrollments/${enrollmentId}/qr-token${qs}`);
  },

  async checkInWithToken(payload: { enrollmentId?: string; token: string; sessionId?: string }): Promise<AcademyAttendance & { success?: boolean; message?: string }> {
    return apiClient.post(`/academy/attendance/check-in`, payload);
  },

  // ── REVIEWS ──
  async getProgramReviews(programId: string): Promise<AcademyReview[]> {
    const res = await apiClient.get<AcademyReview[]>(`/academy/programs/${programId}/reviews`);
    return unwrapArray<AcademyReview>(res);
  },

  async submitReview(
    programId: string,
    payload: { userId?: string; userName?: string; overallRating: number; reviewComment?: string }
  ): Promise<AcademyReview> {
    return apiClient.post<AcademyReview>(`/academy/programs/${programId}/reviews`, payload);
  },

  // ── CERTIFICATES ──
  async getMyCertificates(): Promise<AcademyCertificate[]> {
    const res = await apiClient.get<AcademyCertificate[]>("/academy/certificates");
    return unwrapArray<AcademyCertificate>(res);
  },

  async issueProgramCertificates(programId: string): Promise<AcademyCertificate[]> {
    const res = await apiClient.post<AcademyCertificate[]>(`/academy/programs/${programId}/certificates/issue`, {});
    return unwrapArray<AcademyCertificate>(res);
  },

  async verifyCertificate(hashOrNumber: string): Promise<AcademyCertificate & { valid: boolean }> {
    return apiClient.get(`/academy/certificates/verify/${encodeURIComponent(hashOrNumber)}`);
  },

  // ── ADMIN GOVERNANCE ──
  async getAdminStats(): Promise<AcademyAdminStats> {
    return apiClient.get<AcademyAdminStats>("/academy/admin/stats");
  },

  async getPendingInstructors(): Promise<AcademyInstructor[]> {
    const res = await apiClient.get<AcademyInstructor[]>("/academy/admin/instructors/pending");
    return unwrapArray<AcademyInstructor>(res);
  },

  async updateInstructorStatus(id: string, status: "APPROVED" | "REJECTED", reason?: string): Promise<AcademyInstructor> {
    const action = status === "APPROVED" ? "approve" : "reject";
    return apiClient.post<AcademyInstructor>(`/academy/admin/instructors/${id}/${action}`, reason ? { reason } : {});
  },

  async getInstructorHistory(id: string): Promise<Array<{ id: number; previous_status?: string; new_status: string; reason?: string; changed_at: string }>> {
    const res = await apiClient.get(`/academy/admin/instructors/${id}/history`);
    return unwrapArray(res);
  },

  async getPendingPrograms(): Promise<AcademyProgram[]> {
    const res = await apiClient.get<AcademyProgram[]>("/academy/admin/programs/pending");
    return unwrapArray<AcademyProgram>(res);
  },

  async updateProgramApproval(id: string, approved: boolean): Promise<{ success: boolean; programId: number; status: string }> {
    const action = approved ? "approve" : "reject";
    return apiClient.post(`/academy/admin/programs/${id}/${action}`, {});
  },
};
