import { useEffect, useState } from "react";
import {
  bankStatementService,
  type CsvMapping,
  type CsvPreview,
  type ImportResult,
} from "../../../services/finance/bankStatementService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Guesses which column is which from the bank's header words, so most banks need no choosing. */
export function guessColumns(headers: string[]): CsvMapping {
  const find = (...words: RegExp[]) => headers.find((h) => words.some((w) => w.test(h))) ?? "";
  return {
    dateColumn: find(/^txn\s*date$/i, /^transaction\s*date$/i, /^date$/i, /^post(ing)?\s*date$/i, /date/i),
    descriptionColumn: find(/narration/i, /description/i, /particulars/i, /remarks/i),
    referenceColumn: find(/chq/i, /ref/i, /utr/i, /cheque/i),
    debitColumn: find(/withdraw/i, /debit/i, /^dr$/i),
    creditColumn: find(/deposit/i, /credit/i, /^cr$/i),
    amountColumn: "",
    dateFormat: "",
  };
}

/** Importing the bank's own CSV statement. The columns are chosen once and remembered. */
export function BankStatementImport() {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<CsvPreview>();
  const [mapping, setMapping] = useState<CsvMapping>({ dateColumn: "" });
  const [saved, setSaved] = useState<CsvMapping | null>(null);
  const [result, setResult] = useState<ImportResult>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    bankStatementService.savedMapping().then(setSaved).catch(() => setSaved(null));
  }, []);

  const pick = async (chosen: File | undefined) => {
    setResult(undefined);
    setPreview(undefined);
    setFile(chosen);
    if (!chosen) return;
    setBusy(true);
    try {
      const read = await bankStatementService.preview(chosen);
      setPreview(read);
      const usable = saved && saved.dateColumn && read.headers.includes(saved.dateColumn) ? saved : guessColumns(read.headers);
      setMapping({ ...usable });
      setMessage(usable === saved ? "Columns from your last import are filled in." : "Check that each column is the right one.");
    } catch (e) {
      setMessage(reason(e, "Could not read that file."));
    } finally {
      setBusy(false);
    }
  };

  const importNow = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const done = await bankStatementService.import(file, mapping);
      setResult(done);
      setSaved(mapping);
      setMessage("Imported.");
    } catch (e) {
      setMessage(reason(e, "Could not import that statement."));
    } finally {
      setBusy(false);
    }
  };

  const choose = (label: string, key: keyof CsvMapping, optional = true) => (
    <label className="flex flex-col gap-1 text-xs text-slate-600">
      {label}{optional ? " (optional)" : ""}
      <select aria-label={label} className={field} value={mapping[key] ?? ""} onChange={(e) => setMapping({ ...mapping, [key]: e.target.value })}>
        <option value="">{optional ? "None" : "Choose…"}</option>
        {preview?.headers.filter((h) => h.trim()).map((h) => <option key={h} value={h}>{h}</option>)}
      </select>
    </label>
  );

  const hasMoney = Boolean(mapping.amountColumn || mapping.debitColumn || mapping.creditColumn);

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Import your bank's CSV statement</h2>
      <p className="text-xs text-slate-500">
        Download the statement from net banking as CSV, choose it here, and say which column is which. Payments are matched to bills by flat number, reference and amount. Lines imported before are skipped.
      </p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <input aria-label="Statement file" type="file" accept=".csv,text/csv" onChange={(e) => void pick(e.target.files?.[0])} />
      {preview && (
        <>
          <div className="flex flex-wrap gap-3">
            {choose("Date", "dateColumn", false)}
            {choose("Description", "descriptionColumn")}
            {choose("Reference or UTR", "referenceColumn")}
            {choose("Money out (debit)", "debitColumn")}
            {choose("Money in (credit)", "creditColumn")}
            {choose("One amount column", "amountColumn")}
            <label className="flex flex-col gap-1 text-xs text-slate-600">
              Date format (optional)
              <select aria-label="Date format" className={field} value={mapping.dateFormat ?? ""} onChange={(e) => setMapping({ ...mapping, dateFormat: e.target.value })}>
                <option value="">Work it out</option>
                <option value="dd/MM/yyyy">31/12/2026</option>
                <option value="dd-MM-yyyy">31-12-2026</option>
                <option value="yyyy-MM-dd">2026-12-31</option>
                <option value="dd MMM yyyy">31 Dec 2026</option>
                <option value="dd/MM/yy">31/12/26</option>
                <option value="MM/dd/yyyy">12/31/2026</option>
              </select>
            </label>
          </div>
          <div className="overflow-x-auto">
            <table className="text-xs">
              <thead><tr className="text-left text-slate-500">{preview.headers.map((h, i) => <th key={i} className="pr-4 py-1">{h}</th>)}</tr></thead>
              <tbody>
                {preview.sample.map((row, r) => (
                  <tr key={r} className="border-t border-slate-100">{preview.headers.map((_, c) => <td key={c} className="pr-4 py-1">{row[c] ?? ""}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" className={button} disabled={busy || !mapping.dateColumn || !hasMoney} onClick={importNow}>Import statement</button>
        </>
      )}
      {result && (
        <div className="text-sm space-y-1">
          <p><b>{result.totalParsed}</b> lines read · <b>{result.autoMatchedCount}</b> matched to bills · {result.unmatchedCount} left to match</p>
          <p>Money in {rupees(result.totalCreditAmount)} · money out {rupees(result.totalDebitAmount)}</p>
          {result.parsingNotes.map((n) => <p key={n} className="text-xs text-slate-500">{n}</p>)}
        </div>
      )}
    </section>
  );
}

/** A statement the bank gives in a standard format (MT940 text or CAMT.053 XML): no columns to choose. */
export function StandardStatementImport() {
  const [result, setResult] = useState<ImportResult>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setResult(undefined);
    try {
      setResult(await bankStatementService.importStandard(file));
      setMessage("Imported.");
    } catch (e) {
      setMessage(reason(e, "Could not import that statement."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Import a standard bank file</h2>
      <p className="text-xs text-slate-500">For banks that give an MT940 text file (.txt, .sta, .mt940) or a CAMT.053 XML file (.xml). Use the CSV import above if your bank gives a spreadsheet.</p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <input aria-label="Standard statement file" type="file" accept=".txt,.sta,.mt940,.xml" disabled={busy} onChange={(e) => void send(e.target.files?.[0])} />
      {result && (
        <p className="text-sm"><b>{result.totalParsed}</b> lines read · <b>{result.autoMatchedCount}</b> matched to bills · {result.unmatchedCount} left to match · money in {rupees(result.totalCreditAmount)} · out {rupees(result.totalDebitAmount)}</p>
      )}
    </section>
  );
}
