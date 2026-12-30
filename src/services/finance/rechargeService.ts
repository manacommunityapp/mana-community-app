// rechargeService.ts — Mobile Recharge (Prepaid/Postpaid) for web app
import { apiClient } from "../common/apiClient";

export type RechargeType = "PREPAID" | "POSTPAID";
export type PlanCategory = "POPULAR" | "DATA" | "UNLIMITED" | "VALIDITY" | "TOPUP";

export interface MobileOperator {
  id: string;
  name: string;
  shortName: string;
  icon: string;
  logoColor: string;
}

export interface RechargePlan {
  id: string;
  operatorId: string;
  category: PlanCategory;
  price: number;
  validity: string;
  data: string;
  calls: string;
  sms: string;
  description: string;
  isBestSeller?: boolean;
  isRecommended?: boolean;
}

export interface RechargeResult {
  transactionId: string;
  status: string;
  upiIntentUrl: string | null;
  phonePeUrl: string | null;
  amount: number;
}

export const OPERATORS: MobileOperator[] = [
  { id: "JIO", name: "Reliance Jio", shortName: "Jio", icon: "🔵", logoColor: "#0066CC" },
  { id: "AIRTEL", name: "Bharti Airtel", shortName: "Airtel", icon: "🔴", logoColor: "#E40000" },
  { id: "VI", name: "Vi (Vodafone Idea)", shortName: "Vi", icon: "🟣", logoColor: "#EE0066" },
  { id: "BSNL", name: "BSNL", shortName: "BSNL", icon: "🟢", logoColor: "#1B6CA8" },
  { id: "MTNL", name: "MTNL", shortName: "MTNL", icon: "⚫", logoColor: "#333333" },
];

function detectOperatorId(mobile: string): string | null {
  const d = mobile.replace(/\D/g, "");
  if (d.length < 2) return null;
  const map: Record<string, string> = {
    "63": "JIO", "64": "JIO", "65": "JIO", "66": "JIO", "67": "JIO", "68": "JIO", "69": "JIO",
    "70": "BSNL", "71": "BSNL", "72": "VI", "73": "VI", "74": "VI",
    "75": "AIRTEL", "76": "AIRTEL", "77": "VI", "78": "AIRTEL", "79": "AIRTEL",
    "80": "VI", "81": "AIRTEL", "82": "AIRTEL", "83": "VI", "84": "VI",
    "85": "AIRTEL", "86": "AIRTEL", "87": "BSNL", "88": "AIRTEL", "89": "VI",
    "90": "AIRTEL", "91": "AIRTEL", "92": "AIRTEL", "93": "AIRTEL", "94": "AIRTEL",
    "95": "AIRTEL", "96": "JIO", "97": "AIRTEL", "98": "AIRTEL", "99": "AIRTEL",
  };
  return map[d.slice(0, 2)] ?? null;
}

export const rechargeService = {
  detectOperator(mobile: string): MobileOperator | null {
    const id = detectOperatorId(mobile);
    return id ? (OPERATORS.find(o => o.id === id) ?? null) : null;
  },

  async getPlans(operatorId: string): Promise<RechargePlan[]> {
    const data = await apiClient.get<RechargePlan[]>(`/v1/recharge/plans?operatorId=${encodeURIComponent(operatorId)}`);
    if (!Array.isArray(data)) {
      throw new Error("Could not load recharge plans.");
    }
    return data;
  },

  async initiateRecharge(mobileNumber: string, operatorId: string, plan: RechargePlan): Promise<RechargeResult> {
    const data = await apiClient.post<RechargeResult>("/v1/recharge/initiate", {
      mobileNumber,
      operatorId,
      planId: plan.id,
      amount: plan.price,
    });
    if (!data?.transactionId) {
      throw new Error("Mobile recharge could not be initiated. No payment was made.");
    }
    return {
      ...data,
      upiIntentUrl: data.upiIntentUrl ?? null,
      phonePeUrl: data.phonePeUrl ?? null,
    };
  },
};
