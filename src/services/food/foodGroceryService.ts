import { apiClient } from "../common/apiClient";
import type {
  GroceryStore, GroceryProduct, GroceryCategory, GroceryOrder, GroceryOrderRequest, FoodPageResponse,
} from "../../types/food";

export const foodGroceryService = {
  // ── Stores ──
  async getStores(page = 0, size = 20): Promise<FoodPageResponse<GroceryStore>> {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    return apiClient.get<FoodPageResponse<GroceryStore>>(`/v1/food/grocery/stores?${params}`);
  },
  async getStoreById(id: number): Promise<GroceryStore> {
    return apiClient.get<GroceryStore>(`/v1/food/grocery/stores/${id}`);
  },
  async createStore(data: Partial<GroceryStore>): Promise<GroceryStore> {
    return apiClient.post<GroceryStore>("/v1/food/grocery/stores", data);
  },
  async updateStore(id: number, data: Partial<GroceryStore>): Promise<GroceryStore> {
    return apiClient.put<GroceryStore>(`/v1/food/grocery/stores/${id}`, data);
  },

  // ── Categories ──
  async getCategories(storeId: number): Promise<GroceryCategory[]> {
    return apiClient.get<GroceryCategory[]>(`/v1/food/grocery/stores/${storeId}/categories`);
  },

  // ── Products ──
  async getProducts(storeId: number, page = 0, size = 20, categoryId?: number, search?: string): Promise<FoodPageResponse<GroceryProduct>> {
    const params = new URLSearchParams({ storeId: String(storeId), page: String(page), size: String(size) });
    if (categoryId) params.set("categoryId", String(categoryId));
    if (search) params.set("search", search);
    return apiClient.get<FoodPageResponse<GroceryProduct>>(`/v1/food/grocery/products?${params}`);
  },
  async getProductById(_storeId: number, productId: number): Promise<GroceryProduct> {
    return apiClient.get<GroceryProduct>(`/v1/food/grocery/products/${productId}`);
  },
  async createProduct(storeId: number, data: Partial<GroceryProduct>): Promise<GroceryProduct> {
    return apiClient.post<GroceryProduct>(`/v1/food/grocery/stores/${storeId}/products`, data);
  },
  async updateProduct(storeId: number, productId: number, data: Partial<GroceryProduct>): Promise<GroceryProduct> {
    return apiClient.put<GroceryProduct>(`/v1/food/grocery/stores/${storeId}/products/${productId}`, data);
  },

  // ── Orders ──
  async placeGroceryOrder(data: GroceryOrderRequest): Promise<GroceryOrder> {
    return apiClient.post<GroceryOrder>("/v1/food/grocery/orders", data);
  },
  async getGroceryOrders(page = 0, size = 20): Promise<FoodPageResponse<GroceryOrder>> {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    return apiClient.get<FoodPageResponse<GroceryOrder>>(`/v1/food/grocery/orders/mine?${params}`);
  },
  async getGroceryOrderById(id: number): Promise<GroceryOrder> {
    return apiClient.get<GroceryOrder>(`/v1/food/grocery/orders/${id}`);
  },
  async updateGroceryOrderStatus(id: number, status: string): Promise<GroceryOrder> {
    return apiClient.patch<GroceryOrder>(`/v1/food/grocery/orders/${id}/status`, { status });
  },
  async getVendorGroceryOrders(page = 0, size = 20): Promise<FoodPageResponse<GroceryOrder>> {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    return apiClient.get<FoodPageResponse<GroceryOrder>>(`/v1/food/grocery/vendor/orders?${params}`);
  },
  async updateVendorGroceryOrderStatus(id: number, status: string): Promise<GroceryOrder> {
    return apiClient.patch<GroceryOrder>(`/v1/food/grocery/vendor/orders/${id}/status`, { status });
  },

  // ── Delivery Slots ──
  async getDeliverySlots(storeId: number, date: string): Promise<unknown[]> {
    const params = new URLSearchParams({ storeId: String(storeId), date });
    return apiClient.get<unknown[]>(`/v1/food/grocery/delivery-slots?${params}`);
  },

  // ── Wishlist ──
  async addToWishlist(productId: number): Promise<void> {
    await apiClient.post<void>(`/v1/food/grocery/wishlist/${productId}`);
  },
  async removeFromWishlist(productId: number): Promise<void> {
    await apiClient.delete<void>(`/v1/food/grocery/wishlist/${productId}`);
  },
};
