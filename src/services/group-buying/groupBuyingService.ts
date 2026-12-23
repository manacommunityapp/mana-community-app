import { apiClient } from "../common/apiClient";

export type DealStatus = "ACTIVE" | "FUNDED" | "FULFILLED" | "CANCELLED";
export type OrderStatus = "PENDING_PAYMENT" | "CONFIRMED" | "PROCESSING" | "PREPARING" | "OUT_FOR_DELIVERY" | "READY" | "READY_FOR_PICKUP" | "PICKED_UP" | "DELIVERED" | "CANCELLED" | "REFUNDED" | "DISPUTED";
export type DisputeStatus = "SUBMITTED" | "OPEN" | "UNDER_REVIEW" | "RESOLVED" | "ESCALATED" | "REJECTED";
export type FulfillmentType = "PICKUP" | "DELIVERY";
export type PaymentMethod = "UPI" | "ESCROW" | "CARD" | "WALLET";

export interface PriceTier {
  minQty: number;
  maxQty: number | null;
  pricePerUnit: number;
  label: string;
}

export interface GroupDeal {
  id: string;
  title: string;
  category: string;
  subCategory?: string;
  description: string;
  imageUrl?: string;
  imagePlaceholderColor?: string;
  currentParticipants: number;
  targetParticipants: number;
  tiers: PriceTier[];
  vendor: string;
  vendorId: string;
  vendorRating?: number;
  vendorVerified?: boolean;
  endDate: string;
  dealEndsAt?: string;
  status: DealStatus;
  deliveryDate?: string;
  pickupPoints: string[];
  pickupPoint?: string;
  tags?: string[];
  isFestival?: boolean;
  festivalName?: string;
  festivalStartDate?: string;
  festivalEndDate?: string;
  isAlmostUnlocked?: boolean;
  isTrending?: boolean;
  savings?: number;
  mrp?: number;
  currentTierPrice?: number;
  nextTierPrice?: number;
  nextTierUnitsNeeded?: number;
  committedQty?: number;
  targetQty?: number;
  daysLeft?: number;
}

export interface GroupOrder {
  id: string;
  commerceOrderId?: number;
  orderNumber?: string;
  dealId: string;
  dealTitle: string;
  title?: string;
  quantity: number;
  pricePerUnit: number;
  totalAmount: number;
  status: OrderStatus;
  orderedAt: string;
  qrCode: string;
  pickupDate?: string;
  fulfillment: FulfillmentType;
  paymentMethod: PaymentMethod;
  pickupPoint?: string;
  deliveryAddress?: string;
  vendorName?: string;
  reviewed?: boolean;
  collectorName?: string;
  collectorRelation?: string;
  collectorPin?: string;
}

export interface DemandItem {
  id: string;
  title: string;
  description: string;
  category: string;
  requestedBy: string;
  upvotes: number;
  targetUpvotes?: number;
  hasUpvoted?: boolean;
  createdAt: string;
  vendorOffers?: VendorOffer[];
  status?: "OPEN" | "MATCHED" | "CONVERTED";
  expectedQty?: number;
  preferredPriceMin?: number;
  preferredPriceMax?: number;
  preferredBrand?: string;
}

export interface VendorOffer {
  vendorId: string;
  vendorName: string;
  price: number;
  moq: number;
  rating: number;
  deliveryDays: number;
  score: number;
}

export interface VendorProfile {
  id: string;
  name: string;
  category: string;
  rating?: number;
  products: { dealId: string; name: string; price: number }[];
}

export interface MonthlyBasketItem {
  name: string;
  qty: string;
  price: number;
}

export interface MonthlyBasket {
  id: string;
  name: string;
  title?: string;
  description: string;
  items: MonthlyBasketItem[] | string[];
  totalPrice: number;
  regularPrice?: number;
  communityPrice?: number;
  subscribers: number;
  frequency: "WEEKLY" | "MONTHLY";
  nextDelivery: string;
  nextDeliveryDate?: string;
  vendor: string;
  vendorRating: number;
  targetFamilies?: number;
  enrolledFamilies?: number;
  savings?: number;
  isSubscribed?: boolean;
}

export interface FestivalCampaign {
  id: string;
  festivalName: string;
  tagline: string;
  color: string;
  startDate?: string;
  endDate?: string;
  deals: GroupDeal[];
}

export interface FestivalCategory {
  id: string;
  festivalName: string;
  tagline: string;
  bannerImage: string;
  deals: GroupDeal[];
}

export interface BuyAgainItem {
  dealId: string;
  title: string;
  category: string;
  lastPurchasedAt?: string;
  lastOrderDate?: string;
  vendor?: string;
  daysAgo?: number;
  lastPrice: number;
  currentPrice?: number;
  isAvailable?: boolean;
}

export interface BuyingGroup {
  id: string;
  name: string;
  type: "TOWER" | "BLOCK" | "WING" | "FLOOR";
  members: number;
  maxMembers: number;
  admin: string;
  activeDealCount: number;
  totalSavings: number;
}

export interface CommunitySavings {
  totalSaved: number;
  totalSavedThisMonth?: number;
  ordersCompleted: number;
  totalOrders?: number;
  activeDeals: number;
  avgSavingsPercent: number;
  milestones: { label: string; target: number; current: number }[];
  towerLeaderboard: { tower: string; savings: number; orders: number }[];
  monthlyTrend: { month: string; savings: number }[];
  topCategories?: { category: string; saved: number }[];
}

export interface OrderReview {
  id: string;
  orderId: string;
  dealId: string;
  productRating: number;
  deliveryRating: number;
  comment: string;
  createdAt: string;
}

export type OrderReviewRequest = Pick<OrderReview, "orderId" | "dealId" | "productRating" | "deliveryRating" | "comment">;
export type DisputeResolution = "REFUND" | "REPLACEMENT" | "EXCHANGE" | "REPAIR" | "OTHER";

export interface OrderDisputeRequest {
  orderId: string;
  dealId: string;
  reason: string;
  description: string;
  requestedResolution: DisputeResolution;
}

export interface OrderDispute {
  id: string;
  orderId: string;
  dealId: string;
  dealTitle?: string;
  reason: string;
  description: string;
  status: DisputeStatus;
  requestedResolution?: DisputeResolution;
  vendorResponse?: string;
  createdAt: string;
}

export interface PickupPass {
  orderId: string;
  qrCode: string;
  dealTitle: string;
  quantity: number;
  pickupPoint: string;
  pickupDate: string;
  authorizedCollectors: { name: string; relation?: string; pin?: string }[];
  status: "PENDING" | "COLLECTED" | "EXPIRED";
}

export interface AIDemandMatch {
  query: string;
  matches: { deal: GroupDeal; confidence: number; reason: string }[];
  suggestions: string[];
}

// ── In-Memory Live State (Defaults empty) ──
let liveDeals: GroupDeal[] = [];
let liveDemands: DemandItem[] = [];
let liveSavings: CommunitySavings = {
  totalSaved: 0,
  totalSavedThisMonth: 0,
  ordersCompleted: 0,
  totalOrders: 0,
  activeDeals: 0,
  avgSavingsPercent: 0,
  milestones: [],
  towerLeaderboard: [],
  monthlyTrend: [],
  topCategories: [],
};
let liveBuyingGroups: BuyingGroup[] = [];

function getCurrentTierPrice(deal: GroupDeal): number {
  if (!deal.tiers || deal.tiers.length === 0) return deal.currentTierPrice || 0;
  const count = (deal.currentParticipants || 0) + 1;
  for (const tier of deal.tiers) {
    if (tier.maxQty === null || count <= tier.maxQty) return tier.pricePerUnit;
  }
  return deal.tiers[deal.tiers.length - 1].pricePerUnit;
}

function mapBackendDeal(d: any): GroupDeal {
  const currentParticipants = d.currentParticipants ?? d.committedQty ?? 0;
  const targetParticipants = d.targetParticipants ?? d.targetQty ?? 10;
  const tiers: PriceTier[] = Array.isArray(d.priceTiers) && d.priceTiers.length > 0
    ? d.priceTiers.map((t: any) => ({
        minQty: t.minQty ?? 1,
        maxQty: t.maxQty ?? null,
        pricePerUnit: Number(t.pricePerUnit ?? t.price ?? 0),
        label: t.label ?? "Tier",
      }))
    : [{ minQty: 1, maxQty: null, pricePerUnit: Number(d.currentPrice ?? d.standardPrice ?? 0), label: "Standard" }];

  const currentPrice = Number(d.currentTierPrice ?? d.currentPrice ?? tiers[0]?.pricePerUnit ?? 0);
  const nextTier = tiers.find(t => t.minQty > currentParticipants);

  return {
    id: String(d.id),
    title: d.title || "Group Deal",
    category: d.category || "General",
    subCategory: d.subCategory,
    description: d.description || "",
    imageUrl: d.imageUrl,
    imagePlaceholderColor: d.imagePlaceholderColor || "#10b981",
    currentParticipants,
    targetParticipants,
    tiers,
    vendor: d.vendor || d.vendorName || "Community Vendor",
    vendorId: d.vendorId ? String(d.vendorId) : "v-1",
    vendorRating: d.vendorRating === null || d.vendorRating === undefined ? undefined : Number(d.vendorRating),
    vendorVerified: d.vendorVerified ?? false,
    endDate: d.dealEndsAt || d.endDate || new Date(Date.now() + 7 * 86400000).toISOString(),
    status: (d.dealStatus || d.status || "ACTIVE") as DealStatus,
    deliveryDate: d.pickupDate || d.deliveryDate,
    pickupPoints: d.pickupPoint ? [d.pickupPoint] : ["Clubhouse"],
    pickupPoint: d.pickupPoint || "Clubhouse",
    tags: d.tags || [],
    isAlmostUnlocked: d.isAlmostUnlocked ?? (nextTier ? (nextTier.minQty - currentParticipants <= 5) : false),
    isTrending: d.isTrending ?? false,
    isFestival: d.isFestivalDeal ?? d.isFestival ?? false,
    festivalName: d.festivalName,
    festivalStartDate: d.festivalStartDate || d.campaignStartDate,
    festivalEndDate: d.festivalEndDate || d.campaignEndDate,
    mrp: Number(d.mrp || Math.round(currentPrice * 1.3)),
    currentTierPrice: currentPrice,
    nextTierPrice: d.nextTierPrice ? Number(d.nextTierPrice) : nextTier?.pricePerUnit,
    nextTierUnitsNeeded: d.nextTierUnitsNeeded ?? (nextTier ? Math.max(0, nextTier.minQty - currentParticipants) : 0),
    committedQty: currentParticipants,
    targetQty: targetParticipants,
    daysLeft: d.daysLeft ?? Math.max(1, Math.round(((new Date(d.dealEndsAt || d.endDate || Date.now()).getTime()) - Date.now()) / 86400000)),
  };
}

function mapBackendMonthlyBasket(basket: any): MonthlyBasket {
  const items = Array.isArray(basket.items) ? basket.items.map((item: any) => {
    if (typeof item === "string") return item;
    return {
      name: String(item.name || item.title || "Basket item"),
      qty: String(item.qty ?? item.quantity ?? "1"),
      price: Number(item.price ?? item.totalPrice ?? 0),
    };
  }) : [];
  const totalPrice = Number(basket.groupPrice ?? basket.totalPrice ?? 0);
  const regularPrice = Number(basket.mrpTotal ?? basket.regularPrice ?? 0);
  const subscribers = Number(basket.committedFamilies ?? basket.enrolledFamilies ?? basket.subscribers ?? 0);
  return {
    id: String(basket.id),
    name: basket.name || basket.title || "Community Basket",
    title: basket.title || basket.name,
    description: basket.description || basket.tagline || "",
    items,
    totalPrice,
    regularPrice,
    communityPrice: totalPrice,
    subscribers,
    frequency: "MONTHLY",
    nextDelivery: basket.deliveryDate || "",
    nextDeliveryDate: basket.deliveryDate,
    vendor: "Community basket",
    vendorRating: 0,
    targetFamilies: Number(basket.targetFamilies ?? 0),
    enrolledFamilies: Number(basket.enrolledFamilies ?? basket.committedFamilies ?? 0),
    savings: Number(basket.totalSavings ?? (regularPrice - totalPrice)),
    isSubscribed: Boolean(basket.isSubscribed),
  };
}

function mapBackendGroupOrder(order: any): GroupOrder {
  return {
    id: String(order.orderNumber || order.id),
    commerceOrderId: order.commerceOrderId,
    orderNumber: order.orderNumber,
    dealId: String(order.dealId || ""),
    dealTitle: order.dealTitle || "Group Order",
    quantity: Number(order.quantity || order.qty || 1),
    pricePerUnit: Number(order.unitPrice ?? order.pricePerUnit ?? 0),
    totalAmount: Number(order.totalAmount ?? order.total ?? 0),
    status: (order.status || "CONFIRMED") as OrderStatus,
    orderedAt: order.createdAt || new Date().toISOString(),
    qrCode: String(order.qrToken || order.qrCode || ""),
    pickupDate: order.pickupDate,
    fulfillment: (order.fulfillmentType || "PICKUP") as FulfillmentType,
    paymentMethod: (order.paymentMethod || order.paymentType || "UPI") as PaymentMethod,
    pickupPoint: order.pickupPoint,
    vendorName: order.vendorName,
    reviewed: order.reviewed,
    collectorName: order.collectorName,
    collectorRelation: order.collectorRelation,
    collectorPin: order.collectorPin,
  };
}

function mapBackendDemand(d: any): DemandItem {
  return {
    id: String(d.id),
    title: d.title || "",
    description: d.description || "",
    category: d.category || "Groceries",
    requestedBy: d.requestedBy || "Resident",
    upvotes: Number(d.upvotes ?? d.interestedResidents ?? 0),
    targetUpvotes: Number(d.targetUpvotes ?? 25),
    hasUpvoted: Boolean(d.hasUpvoted),
    createdAt: d.createdAt || new Date().toISOString(),
    expectedQty: Number(d.expectedQty ?? 1),
    preferredPriceMin: d.preferredPriceMin ? Number(d.preferredPriceMin) : undefined,
    preferredPriceMax: d.preferredPriceMax ? Number(d.preferredPriceMax) : undefined,
    preferredBrand: d.preferredBrand,
    status: d.status || "OPEN",
    vendorOffers: Array.isArray(d.vendorOffers)
      ? d.vendorOffers.map((o: any) => ({
          vendorId: String(o.vendorId),
          vendorName: o.vendorName || "Vendor",
          price: Number(o.price ?? 0),
          moq: Number(o.moq ?? 1),
          rating: Number(o.rating ?? 4.5),
          deliveryDays: Number(o.deliveryDays ?? 3),
          score: Number(o.score ?? 80),
        }))
      : [],
  };
}

export const groupBuyingService = {
  getCategories(): string[] {
    return ["All", "Groceries", "Electronics", "Household", "Food & Festive", "Education", "Appliances", "Energy"];
  },

  async fetchDeals(category?: string, search?: string): Promise<GroupDeal[]> {
    try {
      const data = await apiClient.get<any[]>("/group-buying/deals");
      if (Array.isArray(data)) {
        liveDeals = data.map(mapBackendDeal);
      }
    } catch {
      // Backend returned error or unavailable
    }
    return this.getDeals(category, search);
  },

  getDeals(category?: string, search?: string): GroupDeal[] {
    let deals = liveDeals.map(d => {
      const currentPrice = getCurrentTierPrice(d);
      const nextTier = d.tiers.find(t => t.minQty > d.currentParticipants);
      return {
        ...d,
        currentTierPrice: currentPrice,
        nextTierPrice: nextTier?.pricePerUnit,
        nextTierUnitsNeeded: nextTier ? Math.max(0, nextTier.minQty - d.currentParticipants) : 0,
        committedQty: d.currentParticipants,
        targetQty: d.targetParticipants,
        daysLeft: Math.max(1, Math.round((new Date(d.endDate).getTime() - Date.now()) / 86400000)),
        isAlmostUnlocked: nextTier ? (nextTier.minQty - d.currentParticipants <= 5) : false,
        pickupPoint: d.pickupPoints[0] || "Clubhouse",
        mrp: d.mrp || Math.round(currentPrice * 1.3),
      };
    });
    if (category && category !== "All") deals = deals.filter(d => d.category === category);
    if (search) {
      const q = search.toLowerCase();
      deals = deals.filter(d => d.title.toLowerCase().includes(q) || d.description.toLowerCase().includes(q) || d.vendor.toLowerCase().includes(q));
    }
    return deals;
  },

  async fetchDealById(id: string): Promise<GroupDeal | undefined> {
    try {
      const d = await apiClient.get<any>(`/group-buying/deals/${id}`);
      if (d) {
        const mapped = mapBackendDeal(d);
        const idx = liveDeals.findIndex(x => x.id === mapped.id);
        if (idx >= 0) liveDeals[idx] = mapped;
        else liveDeals.push(mapped);
        return mapped;
      }
    } catch {}
    return this.getDealById(id);
  },

  getDealById(id: string): GroupDeal | undefined {
    return liveDeals.find(d => d.id === id);
  },

  getAlmostUnlockedDeals(): GroupDeal[] {
    return liveDeals.filter(d => {
      if (d.status !== "ACTIVE") return false;
      const nextTier = d.tiers.find(t => t.minQty > d.currentParticipants);
      if (!nextTier) return false;
      return (nextTier.minQty - d.currentParticipants) <= 5;
    });
  },

  getTrendingDeals(): GroupDeal[] {
    return [...liveDeals].sort((a, b) => b.currentParticipants - a.currentParticipants).slice(0, 4);
  },

  getEndingSoonDeals(): GroupDeal[] {
    return liveDeals.filter(d => d.status === "ACTIVE")
      .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime())
      .slice(0, 4);
  },

  async joinDeal(
    dealId: string,
    quantity: number,
    userId?: string,
    fulfillment: FulfillmentType = "PICKUP",
    paymentMethod: PaymentMethod = "UPI",
    pickupPoint?: string,
    deliveryAddress?: string
  ): Promise<GroupOrder> {
    const deal = liveDeals.find(d => d.id === dealId);
    const price = deal ? getCurrentTierPrice(deal) : 0;
    
    const resp = await apiClient.post<any>(`/group-buying/deals/${dealId}/join`, {
      quantity,
      fulfillmentType: fulfillment,
      paymentType: paymentMethod,
      pickupPoint: pickupPoint || deal?.pickupPoints[0] || "Clubhouse",
      deliveryAddress,
    });

    const order: GroupOrder = {
      id: String(resp.orderNumber || resp.id || `ord-${Date.now()}`),
      commerceOrderId: resp.commerceOrderId,
      orderNumber: resp.orderNumber,
      dealId: String(resp.dealId || dealId),
      dealTitle: resp.dealTitle || deal?.title || "Group Buy Order",
      quantity: resp.quantity || quantity,
      pricePerUnit: resp.unitPrice || resp.pricePerUnit || price,
      totalAmount: resp.totalAmount || (price * quantity),
      status: (resp.status || "PENDING_PAYMENT") as OrderStatus,
      orderedAt: resp.createdAt || new Date().toISOString(),
      qrCode: resp.qrToken || resp.qrCode || "",
      fulfillment,
      paymentMethod,
      pickupPoint: pickupPoint || deal?.pickupPoints[0] || "Clubhouse",
      deliveryAddress,
      vendorName: deal?.vendor || "Community Vendor",
    };
    return order;
  },

  async fetchVendorDeals(): Promise<GroupDeal[]> {
    try {
      const data = await apiClient.get<any[]>("/group-buying/vendor/deals");
      if (Array.isArray(data)) {
        return data.map(mapBackendDeal);
      }
    } catch {}
    return [];
  },

  async createVendorDeal(deal: {
    title: string;
    category: string;
    description: string;
    mrp: number;
    standardPrice: number;
    currentPrice: number;
    targetQty: number;
    dealEndsAt?: string;
    pickupPoint?: string;
    imageUrl?: string;
  }): Promise<GroupDeal> {
    const resp = await apiClient.post<any>("/group-buying/vendor/deals", deal);
    const mapped = mapBackendDeal(resp);
    liveDeals.unshift(mapped);
    return mapped;
  },

  async fetchMyOrders(_userId?: string): Promise<GroupOrder[]> {
    const data = await apiClient.get<Parameters<typeof mapBackendGroupOrder>[0][]>("/group-buying/my-orders", { bypassCache: true });
    if (!Array.isArray(data)) throw new Error("Invalid group order response. Please try again.");
    return data.map(mapBackendGroupOrder);
  },

  async fetchMyOrder(orderId: string): Promise<GroupOrder | undefined> {
    const orders = await this.fetchMyOrders();
    return orders.find((order) => order.id === orderId || order.orderNumber === orderId);
  },

  async fetchDemandBoard(): Promise<DemandItem[]> {
    try {
      const data = await apiClient.get<any[]>("/group-buying/demand");
      if (Array.isArray(data)) {
        liveDemands = data.map(mapBackendDemand);
      }
    } catch {}
    return this.getDemandBoard();
  },

  getDemandBoard(): DemandItem[] {
    return liveDemands;
  },

  getDemandById(id: string): DemandItem | undefined {
    return liveDemands.find(d => d.id === id);
  },

  async upvoteDemand(id: string): Promise<void> {
    const item = liveDemands.find(d => d.id === id);
    if (item) {
      item.upvotes += 1;
      item.hasUpvoted = true;
    }
    try {
      await apiClient.post(`/group-buying/demand/${id}/upvote`);
    } catch {}
  },

  async acceptVendorOffer(demandId: string, vendorId: string): Promise<GroupDeal | undefined> {
    const demand = liveDemands.find(d => d.id === demandId);
    const offer = demand?.vendorOffers?.find(v => v.vendorId === vendorId);
    if (!demand || !offer) return undefined;
    demand.status = "CONVERTED";
    try {
      await apiClient.post(`/group-buying/demand/${demandId}/offers/${vendorId}/accept`);
    } catch {}
    const deal: GroupDeal = {
      id: `deal-${Date.now()}`,
      title: demand.title,
      category: demand.category,
      description: demand.description,
      imagePlaceholderColor: "#10b981",
      currentParticipants: demand.upvotes,
      targetParticipants: offer.moq,
      tiers: [{ minQty: 1, maxQty: null, pricePerUnit: offer.price, label: "Group" }],
      vendor: offer.vendorName,
      vendorId: offer.vendorId,
      vendorRating: offer.rating,
      endDate: new Date(Date.now() + 14 * 86400000).toISOString(),
      status: "ACTIVE",
      deliveryDate: new Date(Date.now() + (14 + offer.deliveryDays) * 86400000).toISOString(),
      pickupPoints: ["Clubhouse", "Tower A Lobby"],
    };
    liveDeals.unshift(deal);
    return deal;
  },

  getVendorProfile(id: string): VendorProfile | undefined {
    const deals = liveDeals.filter((deal) => deal.vendorId === id && deal.status === "ACTIVE");
    if (deals.length === 0) return undefined;
    const ratings = deals.map((deal) => deal.vendorRating).filter((rating): rating is number => rating !== undefined && Number.isFinite(rating) && rating > 0);
    const categories = [...new Set(deals.map((deal) => deal.category).filter(Boolean))];
    return {
      id,
      name: deals[0].vendor,
      category: categories.join(" · ") || "Community vendor",
      rating: ratings.length > 0 ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : undefined,
      products: deals.map((deal) => ({
        dealId: deal.id,
        name: deal.title,
        price: getCurrentTierPrice(deal),
      })),
    };
  },

  async createDemand(demand: Partial<DemandItem>): Promise<DemandItem> {
    try {
      const resp = await apiClient.post<any>("/group-buying/demand", {
        title: demand.title,
        description: demand.description,
        category: demand.category,
        expectedQty: demand.expectedQty,
        preferredPriceMin: demand.preferredPriceMin,
        preferredPriceMax: demand.preferredPriceMax,
        preferredBrand: demand.preferredBrand,
      });
      if (resp) {
        const mapped = mapBackendDemand(resp);
        liveDemands.unshift(mapped);
        return mapped;
      }
    } catch {}

    const item: DemandItem = {
      id: `d-${Date.now()}`,
      title: demand.title || "",
      description: demand.description || "",
      category: demand.category || "Groceries",
      requestedBy: demand.requestedBy || "Resident",
      upvotes: 1,
      targetUpvotes: 25,
      hasUpvoted: false,
      createdAt: new Date().toISOString(),
      expectedQty: demand.expectedQty || 1,
      preferredPriceMin: demand.preferredPriceMin,
      preferredPriceMax: demand.preferredPriceMax,
      status: "OPEN",
    };
    liveDemands.unshift(item);
    return item;
  },

  getFestivalCategories(): FestivalCategory[] {
    return [];
  },

  getFeaturedDeals(): GroupDeal[] {
    return liveDeals.slice(0, 3);
  },

  async getMonthlyBaskets(): Promise<MonthlyBasket[]> {
    const data = await apiClient.get<any[]>("/group-buying/baskets");
    return Array.isArray(data) ? data.map(mapBackendMonthlyBasket) : [];
  },

  async joinMonthlyBasket(basketId: string): Promise<MonthlyBasket> {
    const response = await apiClient.post<any>(`/group-buying/baskets/${encodeURIComponent(basketId)}/join`);
    return mapBackendMonthlyBasket(response);
  },

  getFestivalCampaigns(): FestivalCampaign[] {
    const festivals = new Map<string, GroupDeal[]>();
    for (const deal of liveDeals) {
      if (!deal.isFestival) continue;
      const name = deal.festivalName?.trim() || "Festival Offers";
      const group = festivals.get(name) ?? [];
      group.push(deal);
      festivals.set(name, group);
    }

    return Array.from(festivals.entries()).map(([festivalName, deals]) => {
      const startDates = deals.map((deal) => deal.festivalStartDate).filter((date): date is string => Boolean(date));
      const endDates = deals.map((deal) => deal.festivalEndDate || deal.endDate).filter(Boolean);
      const byDate = (a: string, b: string) => Date.parse(a) - Date.parse(b);
      const validStarts = startDates.filter((date) => Number.isFinite(Date.parse(date))).sort(byDate);
      const validEnds = endDates.filter((date) => Number.isFinite(Date.parse(date))).sort(byDate);
      const id = festivalName.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      return {
        id: id || "festival-offers",
        festivalName,
        tagline: `${deals.length} community group deal${deals.length === 1 ? "" : "s"}`,
        color: "#ef4444",
        startDate: validStarts[0],
        endDate: validEnds[validEnds.length - 1],
        deals,
      };
    });
  },

  getBuyAgainSuggestions(orders: GroupOrder[] = [], deals: GroupDeal[] = liveDeals): BuyAgainItem[] {
    const mostRecentOrderByDeal = new Map<string, GroupOrder>();
    for (const order of orders) {
      if (!order.dealId || order.status === "CANCELLED") continue;
      const previous = mostRecentOrderByDeal.get(order.dealId);
      if (!previous || Date.parse(order.orderedAt) > Date.parse(previous.orderedAt)) {
        mostRecentOrderByDeal.set(order.dealId, order);
      }
    }

    return [...mostRecentOrderByDeal.values()].flatMap((order) => {
      const deal = deals.find((candidate) => candidate.id === order.dealId && candidate.status === "ACTIVE");
      const lastPrice = Number(order.pricePerUnit);
      if (!deal || !Number.isFinite(lastPrice) || lastPrice <= 0) return [];
      const currentPrice = getCurrentTierPrice(deal);
      if (!Number.isFinite(currentPrice) || currentPrice <= 0) return [];
      return [{
        dealId: deal.id,
        title: deal.title,
        category: deal.category,
        lastPurchasedAt: order.orderedAt,
        lastOrderDate: order.orderedAt,
        vendor: deal.vendor,
        lastPrice,
        currentPrice,
        isAvailable: true,
      }];
    }).sort((a, b) => Date.parse(b.lastOrderDate || "") - Date.parse(a.lastOrderDate || ""));
  },

  async fetchBuyingGroups(): Promise<BuyingGroup[]> {
    try {
      const data = await apiClient.get<any[]>("/group-buying/tower-groups");
      if (Array.isArray(data)) {
        liveBuyingGroups = data.map((g: any) => ({
          id: String(g.id || g.groupCode),
          name: g.groupName || g.name || "Buying Group",
          type: g.type || "TOWER",
          members: Number(g.memberCount || g.members || 0),
          maxMembers: Number(g.maxMembers || 50),
          admin: g.adminName || g.admin || "Lead",
          activeDealCount: Number(g.activeDealCount || 0),
          totalSavings: Number(g.totalSavings || 0),
        }));
      }
    } catch {}
    return this.getBuyingGroups();
  },

  getBuyingGroups(): BuyingGroup[] {
    return liveBuyingGroups;
  },

  async fetchCommunitySavings(): Promise<CommunitySavings> {
    try {
      const s = await apiClient.get<any>("/group-buying/community-savings");
      if (s) {
        liveSavings = {
          totalSaved: Number(s.totalSavedAllTime ?? s.totalSaved ?? s.totalSavedThisMonth ?? 0),
          totalSavedThisMonth: Number(s.totalSavedThisMonth ?? 0),
          ordersCompleted: Number(s.totalOrders ?? s.ordersCompleted ?? 0),
          totalOrders: Number(s.totalOrders ?? s.ordersCompleted ?? 0),
          activeDeals: Number(s.activeDeals ?? 0),
          avgSavingsPercent: Number(s.collectiveDiscountPercent ?? s.avgSavingsPercent ?? 0),
          milestones: [],
          towerLeaderboard: Array.isArray(s.towerLeaderboard)
            ? s.towerLeaderboard.map((t: any) => ({
                tower: t.tower || "Tower",
                savings: Number(t.totalSaved ?? t.savings ?? 0),
                orders: Number(t.orders ?? 0),
              }))
            : [],
          monthlyTrend: [],
          topCategories: s.topCategory ? [{ category: s.topCategory, saved: 0 }] : [],
        };
      }
    } catch {}
    return this.getCommunitySavings();
  },

  getCommunitySavings(): CommunitySavings {
    return liveSavings;
  },

  async fetchPickupPass(orderId: string): Promise<PickupPass | undefined> {
    const orders = await apiClient.get<any[]>("/group-buying/my-orders");
    const rawOrder = Array.isArray(orders) ? orders.find((order) => String(order.orderNumber || order.id) === orderId) : undefined;
    const order = rawOrder ? mapBackendGroupOrder(rawOrder) : undefined;
    if (!order) return undefined;
    return {
      orderId: order.id,
      qrCode: order.qrCode,
      dealTitle: order.dealTitle,
      quantity: order.quantity,
      pickupPoint: order.pickupPoint || "Pickup point to be confirmed",
      pickupDate: order.pickupDate || "",
      authorizedCollectors: order.collectorName ? [{ name: order.collectorName, relation: order.collectorRelation, pin: order.collectorPin }] : [],
      status: order.status === "DELIVERED" || order.status === "PICKED_UP" ? "COLLECTED" : "PENDING",
    };
  },

  async authorizePickupCollector(orderId: string, name: string, relation?: string): Promise<PickupPass["authorizedCollectors"][number]> {
    const result = await apiClient.post<any>(`/group-buying/orders/${encodeURIComponent(orderId)}/authorize-collector`, { name, relation });
    return { name: result.collectorName || name, relation: result.collectorRelation || relation, pin: result.collectorPin || result.pin };
  },

  async verifyPickupToken(token: string, collectorPin?: string): Promise<{ valid: boolean; message?: string; orderDetails?: GroupOrder }> {
    const result = await apiClient.post<any>("/group-buying/orders/verify-pickup", { qrToken: token, collectorPin });
    return {
      valid: Boolean(result.valid),
      message: result.message,
      orderDetails: result.order ? mapBackendGroupOrder(result.order) : undefined,
    };
  },

  async submitReview(review: OrderReviewRequest): Promise<OrderReview> {
    const response = await apiClient.post<OrderReview>("/group-buying/reviews", review);
    if (!response?.id || response.orderId !== review.orderId || response.dealId !== review.dealId) {
      throw new Error("The server did not confirm this review. Reload the order before trying again.");
    }
    return response;
  },

  async fetchDealReviews(dealId: string): Promise<OrderReview[]> {
    const reviews = await apiClient.get<OrderReview[]>(`/group-buying/reviews/deal/${encodeURIComponent(dealId)}`, { bypassCache: true });
    if (!Array.isArray(reviews)) throw new Error("Could not load reviews. Please try again.");
    return reviews;
  },

  async raiseDispute(dispute: OrderDisputeRequest): Promise<OrderDispute> {
    const response = await apiClient.post<OrderDispute>("/group-buying/disputes", dispute);
    if (!response?.id || response.orderId !== dispute.orderId || response.dealId !== dispute.dealId || !response.status) {
      throw new Error("The server did not confirm this dispute. Check your order history before trying again.");
    }
    return response;
  },

  async fetchMyDisputes(): Promise<OrderDispute[]> {
    const disputes = await apiClient.get<OrderDispute[]>("/group-buying/disputes", { bypassCache: true });
    if (!Array.isArray(disputes)) throw new Error("Could not load disputes. Please try again.");
    return disputes;
  },

  askCommunityAI(query: string): AIDemandMatch {
    const q = query.toLowerCase();
    const matches = liveDeals
      .filter(d => d.title.toLowerCase().includes(q) || d.category.toLowerCase().includes(q) || d.description.toLowerCase().includes(q))
      .map(d => ({ deal: d, confidence: 85, reason: `Matches "${query}" in ${d.category}` }));
    return {
      query,
      matches: matches.slice(0, 3),
      suggestions: matches.length === 0
        ? ["Post on Demand Board", "Check active categories"]
        : ["Join now for best price", "Share with neighbours"],
    };
  },
};
