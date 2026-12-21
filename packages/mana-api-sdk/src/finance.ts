import type { CommunityFinanceSummary } from "@manacommunityapp/types";
import type { ApiClient } from "./http";

export interface CommunityFinanceApi {
  getSummary(): Promise<CommunityFinanceSummary>;
}

export function createCommunityFinanceApi(client: ApiClient): CommunityFinanceApi {
  return {
    getSummary: () => client.get<CommunityFinanceSummary>("/cfbos/dashboard/summary"),
  };
}
