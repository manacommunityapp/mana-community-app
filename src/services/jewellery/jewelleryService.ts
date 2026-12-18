import { apiClient } from "../common/apiClient";

export type JewelleryCategory =
  | "EARRINGS"
  | "NECKLACE"
  | "RING"
  | "BANGLE"
  | "BRACELET"
  | "CHAIN"
  | "PENDANT"
  | "LOCKET"
  | "MAANG_TIKKA"
  | "HIP_BELT"
  | "ANKLET"
  | "NOSE_RING"
  | "OTHER";

export type JewelleryMaterial =
  | "GOLD"
  | "SILVER"
  | "DIAMOND"
  | "PLATINUM"
  | "PANCHALOHA"
  | "GOLD_PLATED"
  | "GERMAN_SILVER"
  | "GEMSTONE"
  | "IMITATION"
  | "ARTIFICIAL";

export type JewelleryStyle =
  | "ANTIQUE"
  | "NAKSHI"
  | "TEMPLE"
  | "VICTORIAN"
  | "FULL_STONE"
  | "KUNDAN_POLKI"
  | "BRIDAL"
  | "DAILY_WEAR"
  | "MINIMALIST";

export interface CatalogFilterOption {
  id: string;
  name: string;
  count: number;
}

export interface JewelleryCatalogFilters {
  totalProducts: number;
  materials: CatalogFilterOption[];
  categories: CatalogFilterOption[];
  styles: CatalogFilterOption[];
}

export type JewelleryStatus = "ACTIVE" | "OUT_OF_STOCK" | "ARCHIVED" | "DRAFT" | "DELETED";
export type JewelleryPriceType = "FIXED" | "ESTIMATED" | "ENQUIRY";
export type JewellerySort = "newest" | "price_asc" | "price_desc";
export type TryOnMode = "LIVE_AR" | "PHOTO";
export type AppointmentStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
export type EnquiryStatus = "OPEN" | "RESPONDED" | "CLOSED";

export interface JewelleryProduct {
  id: string;
  vendorId: string;
  vendorName: string;
  sku: string;
  name: string;
  category: JewelleryCategory;
  material: JewelleryMaterial;
  purity?: string;
  netWeightG?: number;
  description?: string;
  imageUrls: string[];
  tryOnAssetUrl?: string;
  goldRatePerGram?: number;
  makingCharges?: number;
  stoneCost?: number;
  totalPrice: number;
  priceType?: JewelleryPriceType;
  occasion?: string;
  style?: JewelleryStyle;
  madeToOrder?: boolean;
  gstPercent?: number;
  stockQuantity: number;
  status: JewelleryStatus;
  isWishlisted?: boolean;
  tags?: string[];
  huid?: string;
  stoneDetails?: Record<string, unknown>;
}

export interface JewelleryProductPage {
  items: JewelleryProduct[];
  totalElements: number;
  totalPages: number;
  page: number;
}

export interface JewelleryVendor {
  id: string;
  shopName: string;
  ownerName: string;
  rating: number;
  reviewCount: number;
  specialties: string[];
  address: string;
  distance?: string;
  isVerified: boolean;
  verificationStatus?: string;
  phoneNumber?: string;
  email?: string;
  imageUrl?: string;
  openNow?: boolean;
  openHours?: string;
  bisHallmarkLicense?: string;
  gstNumber?: string;
  serviceAreas?: string;
}

export interface JewelleryAppointment {
  id: string;
  vendorId: string;
  vendorName: string;
  shopAddress: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  date: string;
  time: string;
  purpose: string;
  status: AppointmentStatus;
  notes?: string;
}

export interface JewelleryWishlistItem {
  id: string;
  productId: string;
  product?: JewelleryProduct;
  savedAt: string;
}

export interface TryOnUploadSlot {
  sessionId: string;
  presignedUploadUrl: string;
  httpMethod: string;
  s3Key: string;
  contentType: string;
  expiresAt: string;
}

export interface TryOnSession {
  id: string;
  productId: string;
  provider?: string;
  mode: TryOnMode;
  platform: string;
  status: string;
  startedAt: string;
}

export interface JewelleryPhotoJob {
  id: string;
  status: "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED" | "DELETION_PENDING" | "EXPIRED";
  outputUrl?: string;
  createdAt?: string;
  completedAt?: string;
  errorCode?: string;
}

export interface FitProfile {
  faceShape: "round" | "oval" | "square" | "heart" | "oblong" | "unknown";
  widthRatio?: number;
  neckRatio?: number;
  confidence: number;
}

export interface RecommendationItem {
  productId: number;
  name: string;
  price: number;
  score: number;
  reason: string;
}

export interface JewelleryEnquiry {
  id: string;
  enquiryRef: string;
  productId: string;
  productName: string;
  productSku?: string;
  vendorId: string;
  vendorName: string;
  vendorPhone?: string;
  customerName: string;
  customerPhone?: string;
  message?: string;
  preferredChannel: string;
  status: EnquiryStatus;
  createdAt?: string;
}

export interface CreateEnquiryRequest {
  productId: string;
  customerName?: string;
  customerPhone?: string;
  message?: string;
  preferredChannel?: "WHATSAPP" | "CALL" | "IN_APP";
}

export interface RegisterVendorRequest {
  shopName: string;
  ownerName: string;
  phoneNumber: string;
  email?: string;
  address: string;
  openHours?: string;
  serviceAreas?: string;
  specialties?: string;
  gstNumber?: string;
  panNumber?: string;
  bisHallmarkLicense?: string;
}

export type UpdateVendorProfileRequest = RegisterVendorRequest;

export interface CreateJewelleryProductRequest {
  sku?: string;
  name: string;
  category: JewelleryCategory;
  material: JewelleryMaterial;
  purity?: string;
  netWeightG?: number;
  description?: string;
  huid?: string;
  tags?: string;
  imageUrls?: string[];
  tryOnAssetUrl?: string;
  goldRatePerGram?: number;
  makingCharges?: number;
  stoneCost?: number;
  totalPrice: number;
  priceType?: JewelleryPriceType;
  occasion?: string;
  style?: JewelleryStyle;
  madeToOrder?: boolean;
  gstPercent?: number;
  stockQuantity: number;
  status?: JewelleryStatus;
  dropLengthMm?: number;
  sizeMm?: number;
  necklaceLengthIn?: number;
}

// ── Normalizers ───────────────────────────────────────────────────────────────

export function unwrapPaginatedList<T = unknown>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object" && Array.isArray((data as any).content)) {
    return (data as any).content as T[];
  }
  return [];
}

function splitCommaOrArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

export function normalizeJewelleryVendor(raw: any): JewelleryVendor {
  return {
    id: String(raw?.id ?? ""),
    shopName: raw?.shopName ?? "",
    ownerName: raw?.ownerName ?? "",
    rating: raw?.rating != null ? Number(raw.rating) : 0,
    reviewCount: raw?.reviewCount != null ? Number(raw.reviewCount) : 0,
    specialties: splitCommaOrArray(raw?.specialties),
    address: raw?.address ?? "",
    distance: raw?.distance ?? undefined,
    isVerified: Boolean(raw?.isVerified),
    verificationStatus: raw?.verificationStatus ?? (raw?.isVerified ? "VERIFIED" : undefined),
    phoneNumber: raw?.phoneNumber ?? undefined,
    email: raw?.email ?? undefined,
    imageUrl: raw?.imageUrl ?? undefined,
    openNow: raw?.openNow != null ? Boolean(raw.openNow) : undefined,
    openHours: raw?.openHours ?? undefined,
    bisHallmarkLicense: raw?.bisHallmarkLicense ?? undefined,
    gstNumber: raw?.gstNumber ?? undefined,
    serviceAreas: raw?.serviceAreas ?? undefined,
  };
}

export function normalizeJewelleryProduct(raw: any): JewelleryProduct {
  const tags = splitCommaOrArray(raw?.tags);
  return {
    id: String(raw?.id ?? ""),
    vendorId: String(raw?.vendorId ?? ""),
    vendorName: raw?.vendorName ?? "",
    sku: raw?.sku ?? "",
    name: raw?.name ?? "",
    category: (raw?.category ?? "OTHER") as JewelleryCategory,
    material: (raw?.material ?? "GOLD") as JewelleryMaterial,
    purity: raw?.purity ?? undefined,
    netWeightG: raw?.netWeightG != null ? Number(raw.netWeightG) : undefined,
    description: raw?.description ?? undefined,
    imageUrls: Array.isArray(raw?.imageUrls) ? raw.imageUrls.filter(Boolean) : [],
    tryOnAssetUrl: raw?.tryOnAssetUrl ?? undefined,
    goldRatePerGram: raw?.goldRatePerGram != null ? Number(raw.goldRatePerGram) : undefined,
    makingCharges: raw?.makingCharges != null ? Number(raw.makingCharges) : undefined,
    stoneCost: raw?.stoneCost != null ? Number(raw.stoneCost) : undefined,
    totalPrice: Number(raw?.totalPrice ?? 0),
    priceType: (raw?.priceType ?? "FIXED") as JewelleryPriceType,
    occasion: raw?.occasion ?? undefined,
    style: raw?.style ?? undefined,
    madeToOrder: Boolean(raw?.madeToOrder),
    gstPercent: raw?.gstPercent != null ? Number(raw.gstPercent) : undefined,
    stockQuantity: Number(raw?.stockQuantity ?? 0),
    status: (raw?.status ?? "ACTIVE") as JewelleryStatus,
    isWishlisted: Boolean(raw?.isWishlisted),
    tags: tags.length > 0 ? tags : undefined,
    huid: raw?.huid ?? undefined,
    stoneDetails: raw?.stoneDetails ?? undefined,
  };
}

export function normalizeJewelleryAppointment(raw: any): JewelleryAppointment {
  return {
    id: String(raw?.id ?? ""),
    vendorId: String(raw?.vendorId ?? ""),
    vendorName: raw?.vendorName ?? "",
    shopAddress: raw?.shopAddress ?? "",
    customerId: raw?.customerId != null ? String(raw.customerId) : undefined,
    customerName: raw?.customerName ?? undefined,
    customerPhone: raw?.customerPhone ?? undefined,
    date: raw?.date ?? "",
    time: raw?.time ?? "",
    purpose: raw?.purpose ?? "BROWSE",
    status: (raw?.status ?? "PENDING") as AppointmentStatus,
    notes: raw?.notes ?? undefined,
  };
}

export function normalizeJewelleryWishlistItem(raw: any): JewelleryWishlistItem {
  return {
    id: String(raw?.id ?? ""),
    productId: String(raw?.productId ?? raw?.product?.id ?? ""),
    product: raw?.product ? normalizeJewelleryProduct(raw.product) : undefined,
    savedAt: raw?.savedAt ?? "",
  };
}

function buildProductQueryParams(params?: {
  category?: string;
  material?: string;
  purity?: string;
  occasion?: string;
  style?: string;
  maxPrice?: number;
  sort?: JewellerySort;
  vendorId?: string;
  search?: string;
  q?: string;
  page?: number;
  size?: number;
}) {
  if (!params) return undefined;
  const query = params.q ?? params.search;
  return {
    category: params.category && params.category !== "ALL" ? params.category : undefined,
    material: params.material && params.material !== "ALL" ? params.material : undefined,
    purity: params.purity && params.purity !== "ALL" ? params.purity : undefined,
    occasion: params.occasion && params.occasion !== "ALL" ? params.occasion : undefined,
    style: params.style && params.style !== "ALL" ? params.style : undefined,
    maxPrice: params.maxPrice && params.maxPrice > 0 ? params.maxPrice : undefined,
    sort: params.sort && params.sort !== "newest" ? params.sort : undefined,
    vendorId: params.vendorId || undefined,
    q: query || undefined,
    search: query || undefined,
    page: params.page,
    size: params.size,
  };
}

export function normalizeJewelleryEnquiry(raw: any): JewelleryEnquiry {
  return {
    id: String(raw?.id ?? ""),
    enquiryRef: raw?.enquiryRef ?? "",
    productId: String(raw?.productId ?? ""),
    productName: raw?.productName ?? "",
    productSku: raw?.productSku ?? undefined,
    vendorId: String(raw?.vendorId ?? ""),
    vendorName: raw?.vendorName ?? "",
    vendorPhone: raw?.vendorPhone ?? undefined,
    customerName: raw?.customerName ?? "",
    customerPhone: raw?.customerPhone ?? undefined,
    message: raw?.message ?? undefined,
    preferredChannel: raw?.preferredChannel ?? "WHATSAPP",
    status: (raw?.status ?? "OPEN") as EnquiryStatus,
    createdAt: raw?.createdAt ?? undefined,
  };
}

export const jewelleryService = {
  // ── Products ────────────────────────────────────────────────────────────────
  async getCatalogFilters(): Promise<JewelleryCatalogFilters> {
    try {
      const res = await apiClient.get<any>("/jewellery/filters");
      const normalizeOptions = (list: unknown): CatalogFilterOption[] =>
        Array.isArray(list)
          ? list
              .map((item: any) => ({
                id: String(item?.id ?? ""),
                name: String(item?.name ?? item?.id ?? ""),
                count: Number(item?.count ?? 0),
              }))
              .filter((o) => o.id && o.count > 0)
          : [];
      return {
        totalProducts: Number(res?.totalProducts ?? 0),
        materials: normalizeOptions(res?.materials),
        categories: normalizeOptions(res?.categories),
        styles: normalizeOptions(res?.styles),
      };
    } catch {
      return { totalProducts: 0, materials: [], categories: [], styles: [] };
    }
  },

  async getProductsPage(params?: {
    category?: string;
    material?: string;
    purity?: string;
    occasion?: string;
    style?: string;
    maxPrice?: number;
    sort?: JewellerySort;
    vendorId?: string;
    search?: string;
    q?: string;
    page?: number;
    size?: number;
  }): Promise<JewelleryProductPage> {
    const res = await apiClient.get<any>("/jewellery/products", {
      params: buildProductQueryParams(params),
    });
    const items = unwrapPaginatedList(res).map(normalizeJewelleryProduct);
    return {
      items,
      totalElements: typeof res?.totalElements === "number" ? res.totalElements : items.length,
      totalPages: typeof res?.totalPages === "number" ? res.totalPages : 1,
      page: typeof res?.number === "number" ? res.number : params?.page ?? 0,
    };
  },

  async getProducts(params?: {
    category?: string;
    material?: string;
    purity?: string;
    occasion?: string;
    style?: string;
    maxPrice?: number;
    sort?: JewellerySort;
    vendorId?: string;
    search?: string;
    q?: string;
    page?: number;
    size?: number;
  }): Promise<JewelleryProduct[]> {
    try {
      const pageRes = await jewelleryService.getProductsPage(params);
      return pageRes.items;
    } catch {
      return [];
    }
  },

  async getFeaturedProducts(): Promise<JewelleryProduct[]> {
    try {
      const res = await apiClient.get<any>("/jewellery/products/featured");
      return unwrapPaginatedList(res).map(normalizeJewelleryProduct);
    } catch {
      return [];
    }
  },

  async getProductById(id: string): Promise<JewelleryProduct | null> {
    try {
      const res = await apiClient.get<any>(`/jewellery/products/${id}`);
      return res && typeof res === "object" ? normalizeJewelleryProduct(res) : null;
    } catch {
      return null;
    }
  },

  // ── Vendors ─────────────────────────────────────────────────────────────────
  async getNearbyVendors(area?: string): Promise<JewelleryVendor[]> {
    try {
      const res = await apiClient.get<any>("/jewellery/vendors/nearby", {
        params: area ? { area } : undefined,
      });
      return unwrapPaginatedList(res).map(normalizeJewelleryVendor);
    } catch {
      return [];
    }
  },

  async getVendorById(vendorId: string): Promise<JewelleryVendor | null> {
    try {
      const res = await apiClient.get<any>(`/jewellery/vendors/${vendorId}`);
      return res && typeof res === "object" ? normalizeJewelleryVendor(res) : null;
    } catch {
      return null;
    }
  },

  async getVendorProducts(vendorId: string, params?: { page?: number; size?: number }): Promise<JewelleryProduct[]> {
    try {
      const res = await apiClient.get<any>(`/jewellery/vendors/${vendorId}/products`, { params });
      return unwrapPaginatedList(res).map(normalizeJewelleryProduct);
    } catch {
      return [];
    }
  },

  // ── Admin Vendor Verification ───────────────────────────────────────────────
  async getAllVendors(status?: string): Promise<JewelleryVendor[]> {
    const res = await apiClient.get<any>("/jewellery/vendors", {
      params: status && status !== "ALL" ? { status } : undefined,
    });
    return unwrapPaginatedList(res).map(normalizeJewelleryVendor);
  },

  async verifyVendor(vendorId: string, verified: boolean): Promise<JewelleryVendor> {
    const res = await apiClient.patch<any>(`/jewellery/vendors/${vendorId}/verify`, { verified });
    return normalizeJewelleryVendor(res);
  },

  // ── Merchant Console ────────────────────────────────────────────────────────
  async getMyVendorProfile(): Promise<JewelleryVendor | null> {
    try {
      const res = await apiClient.get<any>("/jewellery/vendors/me");
      return res && typeof res === "object" ? normalizeJewelleryVendor(res) : null;
    } catch {
      return null;
    }
  },

  async registerVendor(req: RegisterVendorRequest): Promise<JewelleryVendor> {
    const res = await apiClient.post<any>("/jewellery/vendors/register", req);
    return normalizeJewelleryVendor(res);
  },

  async updateMyVendorProfile(req: UpdateVendorProfileRequest): Promise<JewelleryVendor> {
    const res = await apiClient.put<any>("/jewellery/vendors/me", req);
    return normalizeJewelleryVendor(res);
  },

  async createProduct(req: CreateJewelleryProductRequest): Promise<JewelleryProduct> {
    const res = await apiClient.post<any>("/jewellery/products", req);
    return normalizeJewelleryProduct(res);
  },

  async updateProduct(productId: string, req: CreateJewelleryProductRequest): Promise<JewelleryProduct> {
    const res = await apiClient.put<any>(`/jewellery/products/${productId}`, req);
    return normalizeJewelleryProduct(res);
  },

  async updateProductStatus(productId: string, status: JewelleryStatus): Promise<JewelleryProduct> {
    const res = await apiClient.patch<any>(`/jewellery/products/${productId}/status`, { status });
    return normalizeJewelleryProduct(res);
  },

  async deleteProduct(productId: string): Promise<void> {
    await apiClient.delete(`/jewellery/products/${productId}`);
  },

  async getVendorAppointments(): Promise<JewelleryAppointment[]> {
    try {
      const res = await apiClient.get<any>("/jewellery/vendor/appointments");
      return unwrapPaginatedList(res).map(normalizeJewelleryAppointment);
    } catch {
      return [];
    }
  },

  async updateAppointmentStatus(appointmentId: string, status: AppointmentStatus): Promise<void> {
    await apiClient.patch(`/jewellery/vendor/appointments/${appointmentId}/status`, { status });
  },

  // ── Appointments (Resident) ─────────────────────────────────────────────────
  async getAvailableSlots(vendorId: string, date?: string): Promise<string[]> {
    try {
      const res = await apiClient.get<any>(`/jewellery/vendors/${vendorId}/available-slots`, {
        params: date ? { date } : undefined,
      });
      return Array.isArray(res) ? res.map(String) : [];
    } catch {
      return [];
    }
  },

  async bookAppointment(req: {
    vendorId: string;
    date: string;
    time: string;
    purpose: string;
    notes?: string;
  }): Promise<JewelleryAppointment> {
    const res = await apiClient.post<any>("/jewellery/appointments", {
      ...req,
      vendorId: Number(req.vendorId),
    });
    return normalizeJewelleryAppointment(res);
  },

  async getMyAppointments(): Promise<JewelleryAppointment[]> {
    try {
      const res = await apiClient.get<any>("/jewellery/appointments");
      return unwrapPaginatedList(res).map(normalizeJewelleryAppointment);
    } catch {
      return [];
    }
  },

  async cancelAppointment(appointmentId: string, reason?: string): Promise<void> {
    await apiClient.patch(`/jewellery/appointments/${appointmentId}/cancel`, { reason });
  },

  // ── Virtual Try-On ──────────────────────────────────────────────────────────
  async requestPhotoUploadUrl(): Promise<TryOnUploadSlot> {
    return await apiClient.post<TryOnUploadSlot>("/jewellery/try-on/uploads");
  },

  async uploadPhotoToPresignedUrl(
    presignedUploadUrl: string,
    file: Blob,
    contentType = "image/jpeg"
  ): Promise<void> {
    const response = await fetch(presignedUploadUrl, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: file,
    });
    if (!response.ok) {
      throw new Error(`Photo upload failed with status ${response.status}`);
    }
  },

  async startTryOnSession(req: {
    productId: string;
    mode: TryOnMode;
    platform: string;
  }): Promise<TryOnSession> {
    const res = await apiClient.post<any>("/jewellery/try-on/sessions", {
      ...req,
      productId: Number(req.productId),
    });
    return {
      ...res,
      id: String(res?.id ?? ""),
      productId: String(res?.productId ?? req.productId),
    };
  },

  async submitPhotoJob(sessionId: string, sourceS3Key: string): Promise<JewelleryPhotoJob> {
    const res = await apiClient.post<any>(`/jewellery/try-on/sessions/${sessionId}/photo-jobs`, {
      sourceS3Key,
    });
    return { ...res, id: String(res?.id ?? "") };
  },

  async getPhotoJobStatus(jobId: string): Promise<JewelleryPhotoJob> {
    const res = await apiClient.get<any>(`/jewellery/try-on/photo-jobs/${jobId}`);
    return { ...res, id: String(res?.id ?? jobId) };
  },

  async deletePhoto(jobId: string): Promise<void> {
    await apiClient.delete(`/jewellery/try-on/photo-jobs/${jobId}`);
  },

  // ── Wishlist ────────────────────────────────────────────────────────────────
  async getWishlist(): Promise<JewelleryWishlistItem[]> {
    try {
      const res = await apiClient.get<any>("/jewellery/wishlist");
      return unwrapPaginatedList(res).map(normalizeJewelleryWishlistItem);
    } catch {
      return [];
    }
  },

  async addToWishlist(productId: string): Promise<void> {
    await apiClient.post(`/jewellery/wishlist/${productId}`);
  },

  async removeFromWishlist(productId: string): Promise<void> {
    await apiClient.delete(`/jewellery/wishlist/${productId}`);
  },

  async toggleWishlist(product: JewelleryProduct): Promise<boolean> {
    if (product.isWishlisted) {
      await jewelleryService.removeFromWishlist(product.id);
      return false;
    }
    await jewelleryService.addToWishlist(product.id);
    return true;
  },

  // ── Fit Profile & Recommendations ───────────────────────────────────────────
  async saveFitProfile(profile: FitProfile): Promise<void> {
    await apiClient.put("/jewellery/fit-profile", profile);
  },

  async getFitProfile(): Promise<FitProfile | null> {
    try {
      const res = await apiClient.get<any>("/jewellery/fit-profile");
      if (!res || typeof res !== "object" || !res.faceShape) return null;
      return {
        faceShape: res.faceShape ?? "unknown",
        widthRatio: res.widthRatio != null ? Number(res.widthRatio) : undefined,
        neckRatio: res.neckRatio != null ? Number(res.neckRatio) : undefined,
        confidence: Number(res.confidence ?? 0.9),
      };
    } catch {
      return null;
    }
  },

  async getRecommendations(category = "EARRINGS", limit = 6): Promise<RecommendationItem[]> {
    try {
      const res = await apiClient.get<any>("/jewellery/recommendations", {
        params: { category, limit },
      });
      return unwrapPaginatedList<any>(res).map((item) => ({
        productId: Number(item.productId),
        name: item.name ?? "",
        price: Number(item.price ?? 0),
        score: Number(item.score ?? 0),
        reason: item.reason ?? "",
      }));
    } catch {
      return [];
    }
  },

  async deleteFitProfile(): Promise<void> {
    await apiClient.delete("/jewellery/fit-profile");
  },

  // ── Enquiries ───────────────────────────────────────────────────────────────
  async createEnquiry(req: CreateEnquiryRequest): Promise<JewelleryEnquiry> {
    const res = await apiClient.post<any>("/jewellery/enquiries", {
      ...req,
      productId: Number(req.productId),
    });
    return normalizeJewelleryEnquiry(res);
  },

  async getMyEnquiries(): Promise<JewelleryEnquiry[]> {
    try {
      const res = await apiClient.get<any>("/jewellery/enquiries");
      return unwrapPaginatedList(res).map(normalizeJewelleryEnquiry);
    } catch {
      return [];
    }
  },

  async getVendorEnquiries(): Promise<JewelleryEnquiry[]> {
    try {
      const res = await apiClient.get<any>("/jewellery/vendor/enquiries");
      return unwrapPaginatedList(res).map(normalizeJewelleryEnquiry);
    } catch {
      return [];
    }
  },

  async updateEnquiryStatus(enquiryId: string, status: EnquiryStatus): Promise<void> {
    await apiClient.patch(`/jewellery/vendor/enquiries/${enquiryId}/status`, { status });
  },
};
