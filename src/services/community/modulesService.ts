import { apiClient } from "../common/apiClient";

// ── Pet health ───────────────────────────────────────────────────────────────

export interface PetVaccination {
  id: number;
  petId: number;
  vaccineName: string;
  givenOn: string;
  nextDueOn: string | null;
  vetName: string | null;
  certificateUrl: string | null;
}

export interface PetVaccinationInput {
  vaccineName: string;
  givenOn: string;
  nextDueOn?: string;
  vetName?: string;
  certificateUrl?: string;
}

export interface PetVaccinationOverview {
  totalPets: number;
  upToDate: number;
  dueSoon: number;
  overdue: number;
  noRecord: number;
  needingAttention: {
    petId: number;
    petName: string;
    species: string;
    ownerName: string | null;
    ownerFlat: string | null;
    vaccineExpiryDate: string | null;
    state: "OVERDUE" | "DUE_SOON" | "NO_RECORD";
  }[];
}

export const petHealthService = {
  history: (petId: number) => apiClient.get<PetVaccination[]>(`/pets/${petId}/vaccinations`),
  add: (petId: number, input: PetVaccinationInput) => apiClient.post<PetVaccination>(`/pets/${petId}/vaccinations`, input),
  remove: (petId: number, vaccinationId: number) => apiClient.delete(`/pets/${petId}/vaccinations/${vaccinationId}`),
  overview: () => apiClient.get<PetVaccinationOverview>("/pets/vaccination-overview"),
};

// ── Surveys ──────────────────────────────────────────────────────────────────

export type QuestionType = "SINGLE" | "MULTI" | "TEXT" | "RATING";

export interface SurveyQuestionView {
  id: number;
  position: number;
  prompt: string;
  type: QuestionType;
  options: string[];
  required: boolean;
}

export interface SurveyView {
  survey: {
    id: number;
    title: string;
    description: string | null;
    anonymous: boolean;
    tower: string | null;
    closesOn: string | null;
    status: "OPEN" | "CLOSED";
    createdBy: string | null;
  };
  questions: SurveyQuestionView[];
  answered: boolean;
  responses: number | null;
}

export interface SurveyInput {
  title: string;
  description?: string;
  anonymous: boolean;
  tower?: string;
  closesOn?: string;
  questions: { prompt: string; type: QuestionType; options?: string[]; required: boolean }[];
}

export interface SurveyResults {
  survey: SurveyView["survey"];
  responses: number;
  questions: {
    questionId: number;
    prompt: string;
    type: QuestionType;
    counts: Record<string, number>;
    average: number | null;
    texts: string[];
  }[];
}

export const surveyService = {
  list: () => apiClient.get<SurveyView[]>("/surveys"),
  create: (input: SurveyInput) => apiClient.post<SurveyView>("/surveys", input),
  respond: (id: number, responses: Record<number, string[]>) => apiClient.post(`/surveys/${id}/responses`, { responses }),
  close: (id: number) => apiClient.put(`/surveys/${id}/close`, {}),
  results: (id: number) => apiClient.get<SurveyResults>(`/surveys/${id}/results`),
};

// ── Property listings ────────────────────────────────────────────────────────

export type ListingKind = "RENT" | "SALE" | "PG";

export interface PropertyListing {
  id: number;
  ownerId: number;
  ownerName: string | null;
  flatLabel: string | null;
  kind: ListingKind;
  title: string;
  description: string | null;
  price: number;
  deposit: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSqft: number | null;
  furnishing: string | null;
  availableFrom: string | null;
  imageUrls: string | null;
  status: "ACTIVE" | "CLOSED";
}

export interface ListingInput {
  kind: ListingKind;
  title: string;
  description?: string;
  price: number;
  deposit?: number;
  bedrooms?: number;
  bathrooms?: number;
  areaSqft?: number;
  furnishing?: string;
  availableFrom?: string;
  imageUrls?: string[];
}

export interface ListingFilter {
  kind?: string;
  minPrice?: string;
  maxPrice?: string;
  minBedrooms?: string;
  furnishing?: string;
  q?: string;
}

export const propertyListingService = {
  search: (filter: ListingFilter) => {
    const params = new URLSearchParams();
    Object.entries(filter).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const query = params.toString();
    return apiClient.get<PropertyListing[]>(`/property-listings${query ? `?${query}` : ""}`);
  },
  mine: () => apiClient.get<PropertyListing[]>("/property-listings/mine"),
  create: (input: ListingInput) => apiClient.post<PropertyListing>("/property-listings", input),
  close: (id: number) => apiClient.put<PropertyListing>(`/property-listings/${id}/close`, {}),
};

// ── Ready-made roles ─────────────────────────────────────────────────────────

export interface RolePreset {
  name: string;
  description: string;
  permissionCount: number;
}

export const rolePresetService = {
  list: () => apiClient.get<RolePreset[]>("/roles/presets"),
  install: (name: string) => apiClient.post<{ name: string; permissions: string[] }>(`/roles/presets/${name}/install`, {}),
};
