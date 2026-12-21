export interface ServiceProviderRequestSummary {
  id: number;
  requesterId?: number | null;
  requesterName?: string | null;
  categoryId?: number | null;
  categoryName?: string | null;
  domainName?: string | null;
  title: string;
  description?: string | null;
  preferredDate?: string | null;
  preferredTimeSlot?: string | null;
  address?: string | null;
  urgency?: string | null;
  status: string;
  assignedProviderId?: number | null;
  assignedProviderName?: string | null;
  estimatedCost?: number | string | null;
  actualCost?: number | string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ProviderWorkOrderSummary {
  id: number;
  serviceRequestId: number;
  providerId?: number | null;
  providerName?: string | null;
  status: string;
  scheduledStart?: string | null;
  scheduledEnd?: string | null;
  actualStart?: string | null;
  actualEnd?: string | null;
  notes?: string | null;
  checklistItems?: string | null;
  materialsUsed?: string | null;
  residentSignoff: boolean;
  providerSignoff: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ProviderWorkOrderStatusUpdate {
  status: string;
  notes?: string;
  checklistItems?: string;
  materialsUsed?: string;
}

export interface ProviderWorkOrderProgressUpdate {
  notes?: string;
  checklistItems?: string;
  materialsUsed?: string;
  scheduledStart?: string;
  scheduledEnd?: string;
}

export interface ServiceDomainSummary {
  id: number;
  name: string;
  active: boolean;
  categories?: ServiceCategorySummary[];
}

export interface ServiceCategorySummary {
  id: number;
  domainId: number;
  name: string;
  active: boolean;
  subCategories?: ServiceCategorySummary[];
}

export interface ProviderServiceOffering {
  id: number;
  providerId: number;
  categoryId: number;
  categoryName?: string | null;
  title: string;
  description?: string | null;
  basePrice: number | string;
  pricingUnit: string;
  estimatedDurationMinutes?: number | null;
  minOrderValue?: number | string | null;
  available: boolean;
  tags?: string | null;
}

export interface CreateProviderOfferingRequest {
  categoryId: number;
  title: string;
  description?: string;
  basePrice: number;
  pricingUnit: string;
  estimatedDurationMinutes?: number;
  minOrderValue?: number;
  tags?: string;
  communityId?: number;
}

export interface ServiceProviderProfile {
  id: number;
  userId: number;
  communityId?: number | null;
  communityName?: string | null;
  businessName?: string | null;
  providerType?: string;
  verificationStatus: string;
  offerings?: ProviderServiceOffering[];
}

export interface RegisterServiceProviderRequest {
  providerType: "INDIVIDUAL" | "COMPANY";
  businessName?: string;
  phone?: string;
  email?: string;
  bio?: string;
  serviceAreas?: string;
  certifications?: string;
  portfolio?: string;
  communityId?: number;
}
