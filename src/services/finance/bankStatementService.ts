import { authenticatedFetch } from "../common/apiClient";

const BASE = "/api/finance/treasury/reconciliation";

export interface CsvPreview {
  headers: string[];
  sample: string[][];
}

export interface CsvMapping {
  dateColumn: string;
  descriptionColumn?: string;
  referenceColumn?: string;
  debitColumn?: string;
  creditColumn?: string;
  amountColumn?: string;
  dateFormat?: string;
}

export interface ImportResult {
  totalParsed: number;
  autoMatchedCount: number;
  unmatchedCount: number;
  totalCreditAmount: number;
  totalDebitAmount: number;
  parsingNotes: string[];
}

async function read<T>(res: Response, fallback: string): Promise<T> {
  if (!res.ok) {
    let message = fallback;
    try {
      const body = await res.json();
      message = body?.message || body?.error || fallback;
    } catch {
      // keep the fallback
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

/** Importing a bank's CSV statement by the columns the office points at. */
export const bankStatementService = {
  async preview(file: File): Promise<CsvPreview> {
    const body = new FormData();
    body.append("file", file);
    return read(await authenticatedFetch(`${BASE}/csv/preview`, { method: "POST", body }), "Could not read that file.");
  },

  /** A standard bank file: MT940 text, or CAMT.053 XML. */
  async importStandard(file: File): Promise<ImportResult> {
    const body = new FormData();
    body.append("file", file);
    return read(await authenticatedFetch(`${BASE}/upload`, { method: "POST", body }), "Could not import that statement.");
  },

  async savedMapping(): Promise<CsvMapping | null> {
    const res = await authenticatedFetch(`${BASE}/csv/mapping`);
    if (res.status === 204 || res.status === 404) return null;
    return read(res, "Could not load the saved columns.");
  },

  async import(file: File, mapping: CsvMapping): Promise<ImportResult> {
    const body = new FormData();
    body.append("file", file);
    for (const [key, value] of Object.entries(mapping)) {
      if (value) body.append(key, value);
    }
    return read(await authenticatedFetch(`${BASE}/csv/upload`, { method: "POST", body }), "Could not import that statement.");
  },
};
