import { apiClient } from "../common/apiClient";
import type {
  FreshFoodProduct,
  FreshFoodProductCategory,
  BreakfastCombo,
  DailyBasket,
  DailyBasketItem,
  VendorCapacity,
  FoodProductionBatch,
  CreateDailyBasketItemRequest,
  UpdateDailyBasketItemRequest,
  VacationPauseRequest,
  UpdateExecutionModeRequest,
  UpdateDeliveryDetailsRequest,
  UpdateVendorCapacityRequest,
  CreateBatchReleaseRequest,
  InstantBuyRequest,
  InstantBuyResponse,
  DeliveryPassDto,
  HandoverVerifyRequest,
} from "../../types/freshKitchen";

// ── In-Memory Realistic Fallback Mocks for Resilient UX ──

// Helper to recalculate basket estimates

// ── Fresh Kitchen Service API Methods ──

export const freshKitchenService = {
  // ── 1. Products ──

  async getProducts(category?: FreshFoodProductCategory, search?: string): Promise<FreshFoodProduct[]> {
    const params = new URLSearchParams();
    if (category && category !== 'ALL') params.append('category', category);
    if (search) params.append('search', search);
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    const res = await apiClient.get<FreshFoodProduct[]>(`/api/v1/fresh-kitchen/products${queryStr}`);
    return Array.isArray(res) ? res : [];
  },

  async getProductById(id: string): Promise<FreshFoodProduct | null> {
    const res = await apiClient.get<FreshFoodProduct>(`/api/v1/fresh-kitchen/products/${id}`);
    return res ?? null;
  },

  // ── 2. Breakfast Combos ──

  async getBreakfastCombos(): Promise<BreakfastCombo[]> {
    const res = await apiClient.get<BreakfastCombo[]>('/api/v1/fresh-kitchen/combos');
    return Array.isArray(res) ? res : [];
  },

  async getBreakfastComboById(id: string): Promise<BreakfastCombo | null> {
    const res = await apiClient.get<BreakfastCombo>(`/api/v1/fresh-kitchen/combos/${id}`);
    return res ?? null;
  },

  // ── 3. Instant Buy ──

  async createInstantBuy(request: InstantBuyRequest): Promise<InstantBuyResponse> {
    return await apiClient.post<InstantBuyResponse>('/api/v1/fresh-kitchen/instant-buy', request);
  },

  // ── 4. Daily Basket Management ──

  async getDailyBasket(): Promise<DailyBasket> {
    return await apiClient.get<DailyBasket>('/api/v1/daily-basket');
  },

  async addDailyBasketItem(item: CreateDailyBasketItemRequest): Promise<DailyBasket> {
    return await apiClient.post<DailyBasket>('/api/v1/daily-basket/items', item);
  },

  async updateDailyBasketItem(itemId: string, patch: UpdateDailyBasketItemRequest): Promise<DailyBasket> {
    return await apiClient.put<DailyBasket>(`/api/v1/daily-basket/items/${itemId}`, patch);
  },

  async deleteDailyBasketItem(itemId: string): Promise<DailyBasket> {
    return await apiClient.delete<DailyBasket>(`/api/v1/daily-basket/items/${itemId}`);
  },

  async updateExecutionMode(mode: UpdateExecutionModeRequest): Promise<DailyBasket> {
    return await apiClient.patch<DailyBasket>('/api/v1/daily-basket/execution-mode', mode);
  },

  async setVacationPause(pauseReq: VacationPauseRequest): Promise<DailyBasket> {
    return await apiClient.patch<DailyBasket>('/api/v1/daily-basket/vacation-pause', pauseReq);
  },

  async updateDeliveryDetails(details: UpdateDeliveryDetailsRequest): Promise<DailyBasket> {
    return await apiClient.put<DailyBasket>('/api/v1/daily-basket/delivery-details', details);
  },

  // ── 5. Vendor Capacity & QA Batch Release ──

  async getVendorCapacity(vendorId?: string, date?: string): Promise<VendorCapacity> {
    const params = new URLSearchParams();
    if (vendorId) params.append('vendorId', vendorId);
    if (date) params.append('date', date);
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    return await apiClient.get<VendorCapacity>(`/api/v1/vendor/production-capacity${queryStr}`);
  },

  async updateVendorCapacity(req: UpdateVendorCapacityRequest): Promise<VendorCapacity> {
    return await apiClient.put<VendorCapacity>('/api/v1/vendor/production-capacity', req);
  },

  async toggleVendorSoldOut(isSoldOut: boolean): Promise<VendorCapacity> {
    return await apiClient.post<VendorCapacity>('/api/v1/vendor/production-capacity/sold-out', { isSoldOut });
  },

  async getProductionBatches(vendorId?: string): Promise<FoodProductionBatch[]> {
    const path = vendorId ? `/api/v1/vendor/batches?vendorId=${vendorId}` : '/api/v1/vendor/batches';
    const res = await apiClient.get<FoodProductionBatch[]>(path);
    return Array.isArray(res) ? res : [];
  },

  async submitBatchQaRelease(batchReq: CreateBatchReleaseRequest): Promise<FoodProductionBatch> {
    return await apiClient.post<FoodProductionBatch>('/api/v1/vendor/batches', batchReq);
  },

  async exportDailyManifestCsv(vendorId: string, date?: string): Promise<string> {
    const qDate = date ? `&date=${date}` : '';
    return await apiClient.get<string>(`/api/v1/vendor/production-manifest/export?vendorId=${vendorId}${qDate}`);
  },

  async getTodayDeliveryPass(date?: string): Promise<DeliveryPassDto | null> {
    const q = date ? `?date=${date}` : '';
    const res = await apiClient.get<DeliveryPassDto>(`/api/v1/daily-basket/today-pass${q}`);
    return res ?? null;
  },

  async lookupDeliveryOrder(query: string): Promise<DeliveryPassDto> {
    return await apiClient.get<DeliveryPassDto>(`/api/v1/daily-basket/orders/lookup?query=${encodeURIComponent(query)}`);
  },

  async verifyDeliveryHandover(req: HandoverVerifyRequest): Promise<DeliveryPassDto> {
    return await apiClient.post<DeliveryPassDto>('/api/v1/daily-basket/handover/verify', req);
  },

  async skipNextDelivery(date?: string): Promise<DailyBasket> {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return apiClient.post<DailyBasket>(`/api/v1/daily-basket/skip-next${qs}`, {});
  },
};
