/** Income and expenditure statement returned for the authenticated community. */
export interface CommunityIncomeExpenseReport {
  financialYear?: string | null;
  period: string;
  totalIncome: number;
  totalExpenditure: number;
  netSurplusDeficit: number;
  maintenanceCollections: number;
  amenityBookings: number;
  interestEarned: number;
  otherIncome: number;
  securityExpenses: number;
  housekeepingExpenses: number;
  electricityPowerExpenses: number;
  repairsMaintenanceExpenses: number;
  administrativeExpenses: number;
}
