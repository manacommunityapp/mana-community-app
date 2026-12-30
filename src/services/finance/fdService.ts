// fdService.ts — Fixed Deposit service for web app
import { apiClient } from "../common/apiClient";

export interface FDTenure { label: string; months: number; rate: number; }
export interface FDProduct {
  id: string; bank: string; bank_icon: string;
  category: "BANK" | "NBFC" | "POST_OFFICE";
  interest_rate: number; senior_rate: number;
  min_amount: number; max_amount: number;
  tenures: FDTenure[];
  is_tax_saver: boolean; rating: string;
}
export interface ActiveFD {
  id: string; bank: string; fd_number: string;
  principal: number; interest_rate: number;
  maturity_amount: number; interest_earned: number;
  tenure_label: string; open_date: string; maturity_date: string;
  status: string;
}
export interface BookFDResult {
  fd_number: string; upi_intent_url: string | null; phone_pe_url: string | null;
  transaction_ref: string; principal: number; maturity_amount: number; maturity_date: string;
}

export const fdService = {
  calcMaturity(principal: number, ratePercent: number, months: number): number {
    return Math.round(principal * Math.pow(1 + ratePercent / 400, months / 3));
  },
  async getProducts(): Promise<FDProduct[]> {
    const d = await apiClient.get<any[]>("/v1/fd/products");
    if (!Array.isArray(d)) {
      throw new Error("Fixed deposit products could not be loaded.");
    }
    return d.map((p: any) => ({
      ...p,
      bank_icon: p.bankIcon ?? p.bank_icon,
      interest_rate: p.interestRate ?? p.interest_rate,
      senior_rate: p.seniorRate ?? p.senior_rate,
      min_amount: p.minAmount ?? p.min_amount,
      max_amount: p.maxAmount ?? p.max_amount,
      is_tax_saver: p.isTaxSaver ?? p.is_tax_saver,
      tenures: Array.isArray(p.tenures) ? p.tenures.map((t: any) => ({ label: t.label, months: t.months, rate: t.rate })) : [],
    }));
  },
  async getMyFDs(): Promise<ActiveFD[]> {
    const d = await apiClient.get<any[]>("/v1/fd/my-fds");
    if (!Array.isArray(d)) {
      throw new Error("Your fixed deposits could not be loaded.");
    }
    return d.map((f: any) => ({
      ...f,
      fd_number: f.fdNumber ?? f.fd_number,
      interest_rate: f.interestRate ?? f.interest_rate,
      maturity_amount: f.maturityAmount ?? f.maturity_amount,
      interest_earned: f.interestEarned ?? f.interest_earned,
      tenure_label: f.tenureLabel ?? f.tenure_label,
      open_date: f.openDate ?? f.open_date,
      maturity_date: f.maturityDate ?? f.maturity_date,
    }));
  },
  async book(payload: { product_id: string; principal: number; tenure_months: number; rate: number }): Promise<BookFDResult> {
    const d = await apiClient.post<any>("/v1/fd/book", {
      productId: payload.product_id,
      principal: payload.principal,
      tenureMonths: payload.tenure_months,
      rate: payload.rate,
    });
    const fdNumber = d?.fdNumber ?? d?.fd_number;
    const transactionRef = d?.transactionRef ?? d?.transaction_ref;
    if (!fdNumber || !transactionRef) {
      throw new Error("Fixed deposit booking could not be started. No payment was initiated.");
    }
    return {
      fd_number: fdNumber,
      upi_intent_url: d.upiIntentUrl ?? d.upi_intent_url ?? null,
      phone_pe_url: d.phonePeUrl ?? d.phone_pe_url ?? null,
      transaction_ref: transactionRef,
      principal: d.principal ?? payload.principal,
      maturity_amount: d.maturityAmount ?? d.maturity_amount,
      maturity_date: d.maturityDate ?? d.maturity_date,
    };
  },
};
