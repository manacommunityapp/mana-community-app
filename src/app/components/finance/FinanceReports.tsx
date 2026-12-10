import { useCallback, useEffect, useState } from "react";
import { financialYear, reportsService, type BudgetReport, type ReportSchedules } from "../../../services/finance/reportsService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-50";
const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

const YEARS = [0, -1, -2].map((back) => {
  const today = new Date();
  return financialYear(new Date(today.getFullYear() + back, today.getMonth(), 1));
});

/** What was budgeted for each category against what has been spent. */
export function BudgetVsActual() {
  const [year, setYear] = useState(YEARS[0]);
  const [report, setReport] = useState<BudgetReport | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let current = true;
    setReport(null);
    setMessage("");
    reportsService
      .budget(year)
      .then((r) => current && setReport(r))
      .catch((e) => current && setMessage(reason(e, "Could not load the report.")));
    return () => {
      current = false;
    };
  }, [year]);

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold">Budget against actual spending</h2>
        <select aria-label="Financial year" className={field} value={year} onChange={(e) => setYear(e.target.value)}>
          {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      <p className="text-xs text-slate-500">
        Spending is every expense approved or paid, dated April to March. Budgets are set on the Budget page.
      </p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {!report && !message && <p className="text-sm text-slate-500">Loading…</p>}
      {report && report.lines.length === 0 && <p className="text-sm text-slate-500">No budget or spending for this year.</p>}
      {report && report.lines.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr>
                <th className="py-1 pr-3">Category</th>
                <th className="py-1 pr-3 text-right">Budget</th>
                <th className="py-1 pr-3 text-right">Spent</th>
                <th className="py-1 pr-3 text-right">Left</th>
                <th className="py-1 text-right">Used</th>
              </tr>
            </thead>
            <tbody>
              {report.lines.map((line) => (
                <tr key={line.category} className="border-t border-slate-100">
                  <td className="py-1 pr-3">{line.category}</td>
                  <td className="py-1 pr-3 text-right">{rupees(line.budget)}</td>
                  <td className="py-1 pr-3 text-right">{rupees(line.spent)}</td>
                  <td className={`py-1 pr-3 text-right ${line.left < 0 ? "font-semibold text-rose-600" : ""}`}>{rupees(line.left)}</td>
                  <td className="py-1 text-right">{line.percentUsed === null ? "No budget" : `${line.percentUsed}%`}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-300 font-bold">
                <td className="py-1 pr-3">Total</td>
                <td className="py-1 pr-3 text-right">{rupees(report.budget)}</td>
                <td className="py-1 pr-3 text-right">{rupees(report.spent)}</td>
                <td className={`py-1 pr-3 text-right ${report.left < 0 ? "text-rose-600" : ""}`}>{rupees(report.left)}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** Reports sent by email to people in the finance office. */
export function EmailReports() {
  const [data, setData] = useState<ReportSchedules | null>(null);
  const [report, setReport] = useState("");
  const [frequency, setFrequency] = useState("WEEKLY");
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () => reportsService.schedules().then(setData).catch((e) => setMessage(reason(e, "Could not load the scheduled reports."))),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      await load();
      setMessage(done);
    } catch (e) {
      setMessage(reason(e, "That could not be done."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Email reports</h2>
      <p className="text-xs text-slate-500">
        Weekly reports go on Monday morning, monthly ones on the 1st, with a spreadsheet attached. Only people in the
        finance office can receive them.
      </p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {data && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Report" className={field} value={report} onChange={(e) => setReport(e.target.value)}>
              <option value="">Choose a report</option>
              {data.reports.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
            </select>
            <select aria-label="How often" className={field} value={frequency} onChange={(e) => setFrequency(e.target.value)}>
              <option value="WEEKLY">Every week</option>
              <option value="MONTHLY">Every month</option>
            </select>
            <select aria-label="Send to" className={field} value={recipient} onChange={(e) => setRecipient(e.target.value)}>
              <option value="">Send to…</option>
              {data.people.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.email})</option>)}
            </select>
            <button type="button" className={button} disabled={busy || !report || !recipient}
              onClick={() => run(() => reportsService.addSchedule({ report, frequency, recipientId: Number(recipient) }), "Added.")}>
              Add
            </button>
          </div>
          {data.schedules.length === 0 && <p className="text-sm text-slate-500">No reports are being emailed.</p>}
          {data.schedules.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 text-sm">
              <span className="mr-auto">
                <strong>{s.reportName}</strong> · {s.frequency === "WEEKLY" ? "every week" : "every month"} · {s.recipient}
                <span className="block text-xs text-slate-500">
                  Next on {s.nextSendOn}{s.lastSentOn ? ` · last sent ${s.lastSentOn}` : ""}
                </span>
                {s.problem && <span className="block text-xs text-rose-600">Not sent: {s.problem}</span>}
              </span>
              <button type="button" className={quiet} disabled={busy} onClick={() => run(() => reportsService.sendNow(s.id), "Sent.")}>
                Send now
              </button>
              <button type="button" className={quiet} disabled={busy} onClick={() => run(() => reportsService.removeSchedule(s.id), "Removed.")}>
                Stop
              </button>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
