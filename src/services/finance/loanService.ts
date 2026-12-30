// loanService.ts — Personal Loan service for web app
import { apiClient } from "../common/apiClient";

export interface LoanOffer {
  id: string; lender: string; lender_icon: string;
  type: "PERSONAL" | "HOME" | "VEHICLE" | "EDUCATION" | "GOLD";
  min_amount: number; max_amount: number;
  interest_rate_min: number; interest_rate_max: number;
  max_tenure_months: number; processing_fee_pct: number;
  disbursal_time: string; features: string[]; pre_approved: boolean;
}
export interface ActiveLoan {
  id: string; lender: string; loan_account: string;
  amount: number; emi: number; outstanding: number;
  interest_rate: number; emis_paid: number; emis_total: number;
  next_emi_date: string; status: string;
}
export interface LoanApplyResult {
  application_id: string; status: string; message: string; emi: number; total_payable: number;
}

export const loanService = {
  calcEMI(principal: number, annualRate: number, months: number): number {
    const r = annualRate / 1200;
    if (r === 0) return Math.round(principal / months);
    return Math.round(principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1));
  },
  async getOffers(): Promise<LoanOffer[]> {
    const d = await apiClient.get<any[]>("/v1/loans/offers");
    if (!Array.isArray(d)) {
      throw new Error("Loan offers could not be loaded.");
    }
    return d.map((o: any) => ({
      ...o,
      lender_icon: o.lenderIcon ?? o.lender_icon,
      min_amount: o.minAmount ?? o.min_amount,
      max_amount: o.maxAmount ?? o.max_amount,
      interest_rate_min: o.interestRateMin ?? o.interest_rate_min,
      interest_rate_max: o.interestRateMax ?? o.interest_rate_max,
      max_tenure_months: o.maxTenureMonths ?? o.max_tenure_months,
      processing_fee_pct: o.processingFeePct ?? o.processing_fee_pct,
      disbursal_time: o.disbursalTime ?? o.disbursal_time,
      pre_approved: o.preApproved ?? o.pre_approved,
    }));
  },
  async getMyLoans(): Promise<ActiveLoan[]> {
    const d = await apiClient.get<any[]>("/v1/loans/my-loans");
    if (!Array.isArray(d)) {
      throw new Error("Your loan accounts could not be loaded.");
    }
    return d.map((l: any) => ({
      ...l,
      loan_account: l.loanAccount ?? l.loan_account,
      interest_rate: l.interestRate ?? l.interest_rate,
      emis_paid: l.emisPaid ?? l.emis_paid,
      emis_total: l.emisTotal ?? l.emis_total,
      next_emi_date: l.nextEmiDate ?? l.next_emi_date,
    }));
  },
  async apply(payload: { offer_id: string; amount: number; tenure_months: number; rate: number }): Promise<LoanApplyResult> {
    const d = await apiClient.post<any>("/v1/loans/apply", {
      offerId: payload.offer_id,
      amount: payload.amount,
      tenureMonths: payload.tenure_months,
      rate: payload.rate,
    });
    const applicationId = d?.applicationId ?? d?.application_id;
    if (!applicationId) {
      throw new Error("Loan application could not be submitted. Please try again.");
    }
    return {
      application_id: applicationId,
      status: d.status,
      message: d.message,
      emi: d.emi,
      total_payable: d.totalPayable ?? d.total_payable,
    };
  },
};
