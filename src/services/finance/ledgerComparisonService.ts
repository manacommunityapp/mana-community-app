import { apiClient } from "../common/apiClient";

export interface ComparedAccount {
  code: string;
  name: string;
  oldAmount: number;
  newAmount: number;
  difference: number;
}

export interface ComparedKind {
  kind: string;
  oldTotal: number;
  newTotal: number;
  difference: number;
  accounts: ComparedAccount[];
}

export interface LedgerComparison {
  from: string;
  to: string;
  oldLines: number;
  newLines: number;
  linesWithNoSociety: number | null;
  kinds: ComparedKind[];
}

export const ledgerComparisonService = {
  compare: (from: string, to: string) =>
    apiClient.get<LedgerComparison>(`/finance/ledger-comparison?from=${from}&to=${to}`),
};
