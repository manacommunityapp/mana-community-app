import type { StatutoryProfileUpdate } from "../types/hrm";

/** Saves a downloaded file in the browser. */
export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Summary of a bank advice CSV: rows ready to pay and rows the bank file must not pay yet. */
export function summariseBankAdvice(csv: string): { ready: number; missing: number } {
  const rows = csv.split(/\r?\n/).slice(1).filter((l) => l.trim().length > 0);
  const missing = rows.filter((l) => l.trimEnd().endsWith("MISSING_BANK_DETAILS")).length;
  return { ready: rows.length - missing, missing };
}

/** Financial year label (e.g. "2026-27") for a date: April starts a new year. */
export function financialYearOf(date: Date = new Date()): string {
  const start = date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

/** Indian states and union territories by the two-letter codes payroll uses. */
export const INDIAN_STATES: { code: string; name: string; ptSlabs: boolean }[] = [
  { code: "AP", name: "Andhra Pradesh", ptSlabs: true },
  { code: "AS", name: "Assam", ptSlabs: false },
  { code: "BR", name: "Bihar", ptSlabs: false },
  { code: "CG", name: "Chhattisgarh", ptSlabs: false },
  { code: "DL", name: "Delhi", ptSlabs: false },
  { code: "GA", name: "Goa", ptSlabs: false },
  { code: "GJ", name: "Gujarat", ptSlabs: true },
  { code: "HR", name: "Haryana", ptSlabs: false },
  { code: "JH", name: "Jharkhand", ptSlabs: false },
  { code: "KA", name: "Karnataka", ptSlabs: true },
  { code: "KL", name: "Kerala", ptSlabs: false },
  { code: "MP", name: "Madhya Pradesh", ptSlabs: false },
  { code: "MH", name: "Maharashtra", ptSlabs: true },
  { code: "OD", name: "Odisha", ptSlabs: false },
  { code: "PB", name: "Punjab", ptSlabs: false },
  { code: "RJ", name: "Rajasthan", ptSlabs: false },
  { code: "TN", name: "Tamil Nadu", ptSlabs: false },
  { code: "TG", name: "Telangana", ptSlabs: true },
  { code: "UP", name: "Uttar Pradesh", ptSlabs: false },
  { code: "UK", name: "Uttarakhand", ptSlabs: false },
  { code: "WB", name: "West Bengal", ptSlabs: true },
];

const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT = /^[0-9]{6,18}$/;

/** Checks the fields the server also checks, so HR sees the problem before saving. */
export function validateStatutoryUpdate(u: StatutoryProfileUpdate): string | null {
  if (u.panNumber && !PAN.test(u.panNumber.trim().toUpperCase())) return "PAN should look like ABCDE1234F.";
  if (u.bankIfsc && !IFSC.test(u.bankIfsc.trim().toUpperCase())) return "IFSC should be 11 characters with 0 as the fifth, e.g. HDFC0001234.";
  if (u.bankAccountNumber && !ACCOUNT.test(u.bankAccountNumber.replace(/\s/g, ""))) return "Account number should be 6 to 18 digits.";
  if (u.uanNumber && !/^[0-9]{12}$/.test(u.uanNumber.trim())) return "UAN should be 12 digits.";
  if (u.esicNumber && !/^([0-9]{10}|[0-9]{17})$/.test(u.esicNumber.trim())) return "ESIC number should be 10 or 17 digits.";
  return null;
}

