import type { BulkRow } from "../../../services/finance/officeService";

/** Splits one CSV line, keeping commas inside double quotes. */
function cells(line: string): string[] {
  const out: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { current += '"'; i++; }
      else if (ch === '"') quoted = false;
      else current += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { out.push(current.trim()); current = ""; }
    else current += ch;
  }
  out.push(current.trim());
  return out;
}

/**
 * Reads a CSV of: date, debit account code, credit account code, amount, narration.
 * A first line that starts with "date" is a header and is skipped. Blank lines are ignored.
 * A bad amount is kept as NaN so the server's check can point at that row.
 */
export function parseBulkRows(text: string): BulkRow[] {
  const rows: BulkRow[] = [];
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const c = cells(raw);
    if (rows.length === 0 && /^date$/i.test(c[0] ?? "")) continue;
    rows.push({
      date: c[0] ?? "",
      debitCode: c[1] ?? "",
      creditCode: c[2] ?? "",
      amount: Number((c[3] ?? "").replace(/[₹,\s]/g, "")),
      narration: c[4] || undefined,
    });
  }
  return rows;
}
