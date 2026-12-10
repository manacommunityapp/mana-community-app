import { apiClient } from "../common/apiClient";

export const ACCOUNT_FIELDS = [
  ["bankCode", "Bank account", "ASSET"],
  ["pettyCashCode", "Cash box (petty cash)", "ASSET"],
  ["pettyExpenseCode", "Cash box expenses", "EXPENSE"],
  ["depositsHeldCode", "Deposits held for residents", "LIABILITY"],
  ["depositIncomeCode", "Money kept from deposits", "INCOME"],
  ["fixedDepositCode", "Fixed deposits", "ASSET"],
  ["interestIncomeCode", "Interest earned", "INCOME"],
] as const;

export type AccountField = (typeof ACCOUNT_FIELDS)[number][0];

export type PostingSettings = { enabled: boolean; postsFrom: string | null } & Record<AccountField, string | null>;

export interface PostingView {
  settings: PostingSettings;
  accounts: { code: string; name: string; type: string }[];
}

export interface UnreconciledItem {
  date: string | null;
  description: string;
  reference: string | null;
  amount: number;
  daysOld: number;
}

export interface UnreconciledReport {
  asOf: string;
  count: number;
  groups: { key: string; title: string; whatToDo: string; count: number; total: number; items: UnreconciledItem[] }[];
}

export const postingService = {
  view: () => apiClient.get<PostingView>("/finance/posting-accounts"),
  save: (settings: Omit<PostingSettings, "postsFrom">) => apiClient.post<PostingSettings>("/finance/posting-accounts", settings),
  unreconciled: () => apiClient.get<UnreconciledReport>("/finance/unreconciled"),
};
