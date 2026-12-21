export interface CommunityFinanceAgingBucket {
  period: string;
  amount: number;
  count: number;
  percentage: number;
}

/** Read-only tenant dashboard summary from the shared community finance API. */
export interface CommunityFinanceSummary {
  communityId: number;
  period?: string | null;
  totalBilled: number;
  totalCollected: number;
  totalOutstanding: number;
  totalOverdue: number;
  collectionPercent: number;
  totalInvoices: number;
  paidInvoices: number;
  overdueInvoices: number;
  pendingInvoices: number;
  totalExpenses: number;
  approvedExpenses: number;
  pendingExpenses: number;
  totalPayments: number;
  totalPaymentsAmount: number;
  agingBuckets: CommunityFinanceAgingBucket[];
}
