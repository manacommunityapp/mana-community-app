/** Community fields exposed by the protected platform-admin directory API. */
export interface PlatformCommunitySummary {
  id: number;
  name: string;
  type?: string | null;
  city?: string | null;
  state?: string | null;
  area?: string | null;
  subtype?: string | null;
  active?: boolean | null;
  enabledModules?: string[] | null;
}

/** Scalar organisation directory projection; excludes nested communities and contacts. */
export interface PlatformOrganizationSummary {
  id: number;
  name: string;
  code?: string | null;
  tier?: string | null;
  active?: boolean | null;
}

/** Paged user projection returned by the protected platform directory. */
export interface PlatformUserSummary {
  id: number;
  fullName: string;
  email: string;
  role: string;
  kycStatus: string;
  active?: boolean | null;
}

export interface PlatformUserPage {
  content: PlatformUserSummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export type PlatformSubscriptionStatus = "ACTIVE" | "TRIALING" | "PAST_DUE" | "PAUSED" | "CANCELLED" | "EXPIRED";

/** Super Admin-managed community SaaS subscription. */
export interface PlatformSubscription {
  id: number;
  communityId: number;
  externalReference?: string | null;
  planCode: string;
  planName: string;
  recurringAmount: number;
  billingPeriodMonths: number;
  status: PlatformSubscriptionStatus;
  currentPeriodStart: string;
  currentPeriodEnd?: string | null;
}

export type PlatformSubscriptionRequest = Omit<PlatformSubscription, "id">;

/** Platform business metrics returned by the protected business revenue API. */
export interface PlatformBusinessRevenueSummary {
  transactions: { paymentsStarted: number; paymentsSucceeded: number; paymentsFailed: number };
  revenue: { gmv: number | null; commission: number | null; subscriptionMrr: number | null; subscribers: number | null };
  business: { activePayingCommunities: number | null; activeVendors: number; completedOrders: number; completedBookings: number; refundCount: number; refundedAmount: number | null; repeatBuyers: number; uniqueBuyers: number; averageSettlementDelayDays: number | null; overdueSettlements: number | null; settlementSlaDays: number | null };
  modules: Array<{ module: string; activeUsers: number; orderCount: number; grossPaymentVolume: number | null; estimatedDirectCost: number | null; actualCommissionRevenue: number | null; actualDirectCost: number | null; marginSource: string | null }>;
  costCalibration: { gatewayMdrRate: number; perTxnFixedCost: number; moduleHostingAllocation: number };
  unavailableMetrics: string[];
}

export interface PlatformAuditLogEntry {
  id: number;
  userId: number | null;
  action: string;
  module: string;
  entityName: string | null;
  entityId: string | null;
  oldValue: string | null;
  newValue: string | null;
  ipAddress: string | null;
  correlationId: string | null;
  createdAt: string;
}

export interface PlatformAuditLogPage {
  content: PlatformAuditLogEntry[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PlatformAuditLogStats {
  eventsToday: number;
  usersCreatedToday: number;
  auctionEventsToday: number;
  permissionChangesToday: number;
  bidsToday: number;
}
