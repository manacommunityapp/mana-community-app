import { useEffect, useState } from "react";
import { ledgerComparisonService, type LedgerComparison as Comparison } from "../../../services/finance/ledgerComparisonService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const differs = (value: number) => Math.abs(value) >= 0.005;

/** The old ledger, which the statements use, beside the newer one. Read only. */
export function LedgerComparison() {
  const today = new Date();
  const [from, setFrom] = useState(iso(new Date(today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1, 3, 1)));
  const [to, setTo] = useState(iso(today));
  const [onlyDifferences, setOnlyDifferences] = useState(true);
  const [report, setReport] = useState<Comparison | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let current = true;
    setReport(null);
    setMessage("");
    ledgerComparisonService
      .compare(from, to)
      .then((r) => current && setReport(r))
      .catch((e) => current && setMessage(e instanceof Error && e.message ? e.message : "Could not compare the ledgers."));
    return () => {
      current = false;
    };
  }, [from, to]);

  const shown = (report?.kinds ?? [])
    .map((k) => ({ ...k, accounts: onlyDifferences ? k.accounts.filter((a) => differs(a.difference)) : k.accounts }))
    .filter((k) => k.accounts.length > 0);

  return (
    <div className="space-y-4">
      <section className={card}>
        <h2 className="text-sm font-bold">Old and new ledger</h2>
        <p className="text-xs text-slate-500">
          Your statements are built from the old ledger. Much of the app records money in the new one, so some of it is
          missing from them. This shows both side by side and changes nothing. Go through the differences with your
          accountant before the statements are moved to the new ledger.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="From" type="date" className={field} value={from} onChange={(e) => setFrom(e.target.value)} />
          <input aria-label="To" type="date" className={field} value={to} onChange={(e) => setTo(e.target.value)} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyDifferences} onChange={(e) => setOnlyDifferences(e.target.checked)} />
            Only where they differ
          </label>
        </div>
        {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
        {!report && !message && <p className="text-sm text-slate-500">Loading…</p>}
        {report && (
          <p className="text-sm">
            {report.oldLines} lines in the old ledger, {report.newLines} in the new one.
            {!!report.linesWithNoSociety && (
              <span className="block text-amber-700">
                {report.linesWithNoSociety} lines in the new ledger don't say which society they belong to.
              </span>
            )}
          </p>
        )}
        {report && shown.length === 0 && (
          <p className="text-sm text-slate-500">
            {report.kinds.length === 0 ? "Neither ledger has anything for these dates." : "The two agree for these dates."}
          </p>
        )}
      </section>

      {shown.map((k) => (
        <section key={k.kind} className={card}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-bold">{k.kind}</h3>
            <span className="text-xs text-slate-600">
              Old {rupees(k.oldTotal)} · New {rupees(k.newTotal)} · Difference {rupees(k.difference)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500">
                <tr>
                  <th className="py-1 pr-3">Account</th>
                  <th className="py-1 pr-3 text-right">Old</th>
                  <th className="py-1 pr-3 text-right">New</th>
                  <th className="py-1 text-right">Difference</th>
                </tr>
              </thead>
              <tbody>
                {k.accounts.map((a) => (
                  <tr key={a.code} className="border-t border-slate-100">
                    <td className="py-1 pr-3">{a.code} · {a.name}</td>
                    <td className="py-1 pr-3 text-right">{rupees(a.oldAmount)}</td>
                    <td className="py-1 pr-3 text-right">{rupees(a.newAmount)}</td>
                    <td className={`py-1 text-right ${differs(a.difference) ? "font-semibold text-amber-700" : ""}`}>{rupees(a.difference)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
