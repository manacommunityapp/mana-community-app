import { apiClient } from "../common/apiClient";

export type Money = number;

export interface DayBook {
  from: string;
  to: string;
  totalDebit: Money;
  totalCredit: Money;
  entries: { date: string; voucherNumber: string | null; accountCode: string | null; accountName: string | null; description: string | null; debit: Money; credit: Money }[];
}

export interface Collections {
  from: string;
  to: string;
  total: Money;
  receipts: { date: string; flatNumber: string | null; residentName: string | null; invoiceNumber: string | null; method: string; amount: Money }[];
}

export interface Advances {
  total: Money;
  accounts: { residentId: number; residentName: string | null; flatNumber: string | null; balance: Money }[];
}

export interface CashBook {
  fromDate: string;
  toDate: string;
  totalReceipts: Money;
  totalPayments: Money;
  closingBalance: Money;
  entries: { date: string; voucherNumber: string | null; accountName: string | null; description: string | null; receipt: Money; payment: Money; runningBalance: Money }[];
}

export interface CashFlow {
  from: string;
  to: string;
  opening: Money;
  netChange: Money;
  closing: Money;
  sections: { name: string; total: Money; lines: { account: string; amount: Money }[] }[];
}

export type Figures = Record<string, string | number | null>;

const range = (from: string, to: string) => `from=${from}&to=${to}`;

export const statementsService = {
  incomeExpenditure: (year: string) => apiClient.get<Figures>(`/finance/reports/income-expenditure?year=${encodeURIComponent(year)}`),
  balanceSheet: () => apiClient.get<Figures>("/finance/reports/balance-sheet"),
  cashFlow: (from: string, to: string) => apiClient.get<CashFlow>(`/finance/reports/cash-flow?${range(from, to)}`),
  gstSummary: (month: string) => apiClient.get<Figures>(`/finance/reports/gst-summary?month=${month}`),
  cashBook: (from: string, to: string) => apiClient.get<CashBook>(`/finance/reports/cash-book?${range(from, to)}`),
  bankBook: (from: string, to: string) => apiClient.get<CashBook>(`/finance/reports/bank-book?${range(from, to)}`),
  dayBook: (from: string, to: string) => apiClient.get<DayBook>(`/finance/registers/day-book?${range(from, to)}`),
  collections: (from: string, to: string) => apiClient.get<Collections>(`/finance/registers/collections?${range(from, to)}`),
  advances: () => apiClient.get<Advances>("/finance/registers/advances"),
};
