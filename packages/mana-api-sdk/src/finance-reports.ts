import type { CommunityIncomeExpenseReport } from "@manacommunityapp/types";
import type { ApiClient } from "./http";

export interface CommunityFinanceReportsApi {
  getIncomeExpenseReport(financialYear?: string): Promise<CommunityIncomeExpenseReport>;
}

export function createCommunityFinanceReportsApi(client: ApiClient): CommunityFinanceReportsApi {
  return {
    getIncomeExpenseReport: (financialYear) => {
      const query = financialYear ? `?year=${encodeURIComponent(financialYear)}` : "";
      return client.get<CommunityIncomeExpenseReport>(`/finance/reports/income-expenditure${query}`);
    },
  };
}
