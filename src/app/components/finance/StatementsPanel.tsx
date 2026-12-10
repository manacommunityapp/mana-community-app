import { useEffect, useState } from "react";
import { statementsService } from "../../../services/finance/statementsService";
import { advancesTable, cashBookTable, cashFlowTable, collectionsTable, dayBookTable, figureTable, toCsv, type Table } from "./statementTables";

type Period = "year" | "month" | "range" | "none";

const REPORTS: { id: string; label: string; period: Period }[] = [
  { id: "income", label: "Income and expenditure", period: "year" },
  { id: "balance", label: "Balance sheet", period: "none" },
  { id: "flow", label: "Cash flow", period: "range" },
  { id: "gst", label: "GST and TDS", period: "month" },
  { id: "day", label: "Day book", period: "range" },
  { id: "cash", label: "Cash book", period: "range" },
  { id: "bank", label: "Bank book", period: "range" },
  { id: "collections", label: "Collections", period: "range" },
  { id: "advances", label: "Advances held", period: "none" },
];

const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const field = "rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800";

/** The financial year that contains today, written as 2026-27. */
function currentFinancialYear(today = new Date()) {
  const start = today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

export function StatementsPanel() {
  const now = new Date();
  const [report, setReport] = useState("income");
  const [year, setYear] = useState(currentFinancialYear);
  const [month, setMonth] = useState(iso(now).slice(0, 7));
  const [from, setFrom] = useState(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(iso(now));
  const [table, setTable] = useState<Table>();
  const [error, setError] = useState("");
  const period = REPORTS.find((r) => r.id === report)!.period;

  useEffect(() => {
    let cancelled = false;
    setTable(undefined);
    setError("");
    const load: Record<string, () => Promise<Table>> = {
      income: () => statementsService.incomeExpenditure(year).then(figureTable),
      balance: () => statementsService.balanceSheet().then(figureTable),
      flow: () => statementsService.cashFlow(from, to).then(cashFlowTable),
      gst: () => statementsService.gstSummary(month).then(figureTable),
      day: () => statementsService.dayBook(from, to).then(dayBookTable),
      cash: () => statementsService.cashBook(from, to).then(cashBookTable),
      bank: () => statementsService.bankBook(from, to).then(cashBookTable),
      collections: () => statementsService.collections(from, to).then(collectionsTable),
      advances: () => statementsService.advances().then(advancesTable),
    };
    load[report]()
      .then((found) => !cancelled && setTable(found))
      .catch((e) => !cancelled && setError(e instanceof Error && e.message ? e.message : "The report could not be loaded."));
    return () => {
      cancelled = true;
    };
  }, [report, year, month, from, to]);

  const download = () => {
    if (!table) return;
    const url = URL.createObjectURL(new Blob([`\uFEFF${toCsv(table)}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `mana-${report}-${iso(new Date())}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const money = (value: string | number) => (typeof value === "number" ? value.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : value);

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800">
      <h2 className="text-sm font-bold text-slate-900">Statements and registers</h2>
      <div className="flex flex-wrap items-end gap-2">
        <select aria-label="Report" className={field} value={report} onChange={(e) => setReport(e.target.value)}>
          {REPORTS.map((r) => (
            <option key={r.id} value={r.id}>{r.label}</option>
          ))}
        </select>
        {period === "year" && <input aria-label="Financial year" className={field} value={year} onChange={(e) => setYear(e.target.value)} />}
        {period === "month" && <input aria-label="Month" type="month" className={field} value={month} onChange={(e) => setMonth(e.target.value)} />}
        {period === "range" && (
          <>
            <input aria-label="From" type="date" className={field} value={from} onChange={(e) => setFrom(e.target.value)} />
            <input aria-label="To" type="date" className={field} value={to} onChange={(e) => setTo(e.target.value)} />
          </>
        )}
        <button type="button" onClick={download} disabled={!table?.rows.length} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">
          Download CSV
        </button>
      </div>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
      {!table && !error && <p className="text-xs text-slate-500">Loading…</p>}
      {table?.warning && <p role="alert" className="text-xs font-semibold text-amber-700">{table.warning}</p>}
      {table && table.totals.length > 0 && (
        <p className="text-xs font-bold">{table.totals.map(([label, value]) => `${label}: ₹${money(value)}`).join("   ")}</p>
      )}
      {table && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400">
              <tr>{table.columns.map((c) => <th key={c} className="py-1 pr-3">{c}</th>)}</tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i} className="border-t border-slate-100">
                  {row.map((value, j) => <td key={j} className="py-1.5 pr-3">{money(value)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          {table.rows.length === 0 && <p className="text-xs text-slate-500 py-2">Nothing recorded for this period.</p>}
        </div>
      )}
    </section>
  );
}
