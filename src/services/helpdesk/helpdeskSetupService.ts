import { apiClient } from "../common/apiClient";

export interface SocietyCategory {
  id: number;
  name: string;
  baseCategory: string;
  department: string | null;
  active: boolean;
}

export interface EscalationLevel {
  afterMinutes: number;
  role: string;
}

export interface ClosureRow {
  group: string;
  raised: number;
  stillOpen: number;
  closed: number;
  averageHoursToClose: number | null;
  breachedSla: number;
}

const BASE = "/helpdesk-setup";

export const helpdeskSetupService = {
  categories: () => apiClient.get<SocietyCategory[]>(`${BASE}/categories`),
  allCategories: () => apiClient.get<SocietyCategory[]>(`${BASE}/categories/all`),
  saveCategory: (category: Omit<SocietyCategory, "id"> & { id?: number }) =>
    category.id
      ? apiClient.put<SocietyCategory>(`${BASE}/categories/${category.id}`, category)
      : apiClient.post<SocietyCategory>(`${BASE}/categories`, category),
  ladder: (category: string) => apiClient.get<EscalationLevel[]>(`${BASE}/escalation?category=${category}`),
  saveLadder: (category: string, levels: EscalationLevel[]) =>
    apiClient.put<EscalationLevel[]>(`${BASE}/escalation?category=${category}`, levels),
  closureReport: (groupBy: string) => apiClient.get<ClosureRow[]>(`${BASE}/closure-report?groupBy=${groupBy}`),
};
