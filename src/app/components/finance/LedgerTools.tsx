import { useEffect, useState } from "react";
import {
  officeService,
  type BulkResult,
  type BulkRow,
  type CashBankAccount,
  type CashCountOverview,
  type DuesByHead,
  type OpenBills,
} from "../../../services/finance/officeService";
import { parseBulkRows } from "./bulkRows";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-50";
const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const iso = (date: Date) => date.toISOString().slice(0, 10);

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Moving money between the society's cash and bank accounts. */
export function ContraTransfer() {
  const [accounts, setAccounts] = useState<CashBankAccount[]>([]);
  const [form, setForm] = useState({ fromCode: "", toCode: "", amount: "", date: iso(new Date()), narration: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    officeService.cashAndBank().then(setAccounts).catch((e) => setMessage(reason(e, "Could not load the accounts.")));
  }, []);

  const move = async () => {
    setBusy(true);
    try {
      const done = await officeService.contra({
        fromCode: form.fromCode, toCode: form.toCode, amount: Number(form.amount),
        date: form.date, narration: form.narration || undefined,
      });
      setMessage(`Transfer booked as ${done.entryNumber}.`);
      setForm({ ...form, amount: "", narration: "" });
    } catch (e) {
      setMessage(reason(e, "That could not be booked."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Move money between cash and bank</h2>
      <p className="text-xs text-slate-500">For cash deposited into the bank, cash drawn out, or a transfer between two bank accounts.</p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <div className="flex flex-wrap gap-2">
        <select aria-label="From account" className={field} value={form.fromCode} onChange={(e) => setForm({ ...form, fromCode: e.target.value })}>
          <option value="">From…</option>
          {accounts.map((a) => <option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}
        </select>
        <select aria-label="To account" className={field} value={form.toCode} onChange={(e) => setForm({ ...form, toCode: e.target.value })}>
          <option value="">To…</option>
          {accounts.filter((a) => a.code !== form.fromCode).map((a) => <option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}
        </select>
        <input aria-label="Amount" type="number" min={0} className={`${field} w-32`} placeholder="Amount ₹" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        <input aria-label="Date" type="date" max={iso(new Date())} className={field} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        <input aria-label="Note" className={field} placeholder="Note (optional)" value={form.narration} onChange={(e) => setForm({ ...form, narration: e.target.value })} />
        <button type="button" className={button} disabled={busy || !form.fromCode || !form.toCode || !(Number(form.amount) > 0)} onClick={move}>Book transfer</button>
      </div>
      {accounts.length === 0 && <p className="text-sm text-slate-500">No cash or bank accounts were found in the chart of accounts.</p>}
    </section>
  );
}

/** Many simple entries at once, from a CSV. Check first; nothing is booked until every row is right. */
export function BulkUpload() {
  const [rows, setRows] = useState<BulkRow[]>([]);
  const [checked, setChecked] = useState<BulkResult>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const pick = async (file: File | undefined) => {
    setChecked(undefined);
    if (!file) return;
    const parsed = parseBulkRows(await file.text());
    setRows(parsed);
    setMessage(parsed.length === 0 ? "No rows found in that file." : `${parsed.length} rows read. Check them before booking.`);
  };

  const send = async (commit: boolean) => {
    setBusy(true);
    try {
      const result = await officeService.bulkEntries(rows, commit);
      setChecked(result);
      setMessage(result.committed ? `${result.rows} entries booked.` : result.failed > 0
        ? `${result.failed} of ${result.rows} rows need fixing. Nothing was booked.` : "Every row is fine. You can book them now.");
      if (result.committed) setRows([]);
    } catch (e) {
      setMessage(reason(e, "That could not be done."));
    } finally {
      setBusy(false);
    }
  };

  const template = () => {
    const url = URL.createObjectURL(new Blob(["Date,Debit account code,Credit account code,Amount,Narration\n2026-12-01,1001,4001,300,Hall rent\n"], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "bulk-entries-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const clean = checked && !checked.committed && checked.failed === 0;

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Upload entries from a CSV</h2>
      <p className="text-xs text-slate-500">
        Each row is one entry: date, the account to debit, the account to credit, the amount and a note. Up to 500 rows. Either every row is booked or none is.
      </p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <input aria-label="CSV file" type="file" accept=".csv,text/csv" onChange={(e) => void pick(e.target.files?.[0])} />
        <button type="button" className={quiet} onClick={template}>Download template</button>
        <button type="button" className={quiet} disabled={busy || rows.length === 0} onClick={() => send(false)}>Check rows</button>
        <button type="button" className={button} disabled={busy || !clean} onClick={() => send(true)}>Book all {rows.length} entries</button>
      </div>
      {rows.length > 0 && (
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">#</th><th>Date</th><th>Debit</th><th>Credit</th><th>Amount</th><th>Note</th><th>Check</th></tr></thead>
          <tbody>
            {rows.slice(0, 200).map((r, i) => {
              const result = checked?.results[i];
              return (
                <tr key={i} className="border-t border-slate-100">
                  <td className="py-1">{i + 1}</td><td>{r.date}</td><td>{r.debitCode}</td><td>{r.creditCode}</td>
                  <td>{Number.isFinite(r.amount) ? rupees(r.amount) : "?"}</td><td>{r.narration}</td>
                  <td className={result?.error ? "text-rose-700" : "text-emerald-700"}>{result ? (result.error ?? "OK") : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

/** What is still owed, or what was collected, by what it was charged for. */
export function DuesByHeadView() {
  const now = new Date();
  const [mode, setMode] = useState<"owed" | "collected">("owed");
  const [from, setFrom] = useState(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(iso(now));
  const [report, setReport] = useState<DuesByHead>();
  const [message, setMessage] = useState("");

  useEffect(() => {
    const load = mode === "owed" ? officeService.duesByHead() : officeService.collectionsByHead(from, to);
    load.then((r) => { setReport(r); setMessage(""); }).catch((e) => setMessage(reason(e, "Could not load the report.")));
  }, [mode, from, to]);

  const heads = report ? Object.keys(report.byHead).filter((h) => report.byHead[h] !== 0) : [];

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-bold flex-1">{mode === "owed" ? "Dues by charge head" : "Collections by charge head"}</h2>
        <button type="button" className={mode === "owed" ? button : quiet} onClick={() => setMode("owed")}>Owed</button>
        <button type="button" className={mode === "collected" ? button : quiet} onClick={() => setMode("collected")}>Collected</button>
        {mode === "collected" && (
          <>
            <input aria-label="From" type="date" className={field} value={from} onChange={(e) => setFrom(e.target.value)} />
            <input aria-label="To" type="date" className={field} value={to} onChange={(e) => setTo(e.target.value)} />
          </>
        )}
      </div>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {report && (
        <>
          <p className="text-sm">{mode === "owed" ? "Owed" : "Collected"} <b>{rupees(report.total)}</b></p>
          <div className="flex flex-wrap gap-4 text-sm">
            {heads.map((h) => <span key={h}>{h}: <b>{rupees(report.byHead[h])}</b></span>)}
          </div>
          {heads.includes("No breakdown") && (
            <p className="text-xs text-slate-500">"No breakdown" is money on older bills that were raised before charge heads were kept.</p>
          )}
          {report.flats.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500"><th className="py-1">Flat</th>{heads.map((h) => <th key={h}>{h}</th>)}<th>Total</th></tr>
              </thead>
              <tbody>
                {report.flats.map((f) => (
                  <tr key={f.flat} className="border-t border-slate-100">
                    <td className="py-1 font-semibold">{f.flat}</td>
                    {heads.map((h) => <td key={h}>{f.heads[h] ? rupees(f.heads[h]) : ""}</td>)}
                    <td className="font-semibold">{rupees(f.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {report.flats.length === 0 && <p className="text-sm text-slate-500">{mode === "owed" ? "Nothing is owed." : "Nothing was collected in that period."}</p>}
        </>
      )}
    </section>
  );
}

/** Counting the cash in the box against the books. */
export function CashCountView() {
  const [overview, setOverview] = useState<CashCountOverview>();
  const [counted, setCounted] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => officeService.cashCounts().then(setOverview).catch((e) => setMessage(reason(e, "Could not load.")));
  useEffect(() => {
    void load();
  }, []);

  const record = async () => {
    setBusy(true);
    try {
      const saved = await officeService.recordCashCount(Number(counted), note || undefined);
      setMessage(saved.difference === 0 ? "Cash matches the books." : `Recorded. Cash is ${saved.difference < 0 ? "short" : "extra"} by ${rupees(Math.abs(saved.difference))}.`);
      setCounted("");
      setNote("");
      await load();
    } catch (e) {
      setMessage(reason(e, "That could not be saved."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Cash in hand</h2>
      {overview && <p className="text-sm">The books say <b>{rupees(overview.bookBalance)}</b> should be in the cash box.</p>}
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <div className="flex flex-wrap gap-2">
        <input aria-label="Cash counted" type="number" min={0} className={`${field} w-36`} placeholder="Cash counted ₹" value={counted} onChange={(e) => setCounted(e.target.value)} />
        <input aria-label="Reason if different" className={field} placeholder="Reason, if it differs" value={note} onChange={(e) => setNote(e.target.value)} />
        <button type="button" className={button} disabled={busy || counted === "" || Number(counted) < 0} onClick={record}>Record count</button>
      </div>
      {overview?.counts.map((c) => (
        <div key={c.id} className="flex flex-wrap gap-3 border-t border-slate-100 pt-2 text-sm">
          <span>{c.countedAt.slice(0, 16).replace("T", " ")}</span>
          <span>counted {rupees(c.counted)}</span>
          <span className={c.difference === 0 ? "text-emerald-700" : "text-rose-700"}>
            {c.difference === 0 ? "matched" : `${c.difference < 0 ? "short" : "extra"} ${rupees(Math.abs(c.difference))}`}
          </span>
          <span className="flex-1 text-slate-500">{[c.note, c.countedBy].filter(Boolean).join(" · ")}</span>
        </div>
      ))}
    </section>
  );
}

/** Every unpaid bill, one per line. */
export function OpenBillsView() {
  const [month, setMonth] = useState("");
  const [data, setData] = useState<OpenBills>();
  const [message, setMessage] = useState("");

  useEffect(() => {
    officeService.openBills(month || undefined).then((d) => { setData(d); setMessage(""); })
      .catch((e) => setMessage(reason(e, "Could not load the bills.")));
  }, [month]);

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-bold flex-1">Unpaid bills</h2>
        <label className="flex items-center gap-1 text-sm">Due in
          <input aria-label="Due in month" type="month" className={field} value={month} onChange={(e) => setMonth(e.target.value)} />
        </label>
        {month && <button type="button" className={quiet} onClick={() => setMonth("")}>All months</button>}
      </div>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {data && (
        <>
          <p className="text-sm">{data.count} bills · <b>{rupees(data.totalOwed)}</b> owed</p>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">Bill</th><th>Flat</th><th>Resident</th><th>Due</th><th>Late</th><th>Bill total</th><th>Paid</th><th>Owed</th></tr></thead>
            <tbody>
              {data.bills.map((b) => (
                <tr key={b.id} className="border-t border-slate-100">
                  <td className="py-1">{b.invoiceNumber ?? `#${b.id}`}</td><td className="font-semibold">{b.flat}</td><td>{b.resident ?? ""}</td>
                  <td>{b.dueDate ?? ""}</td><td className={b.daysLate > 0 ? "text-rose-700" : ""}>{b.daysLate > 0 ? `${b.daysLate} days` : ""}</td>
                  <td>{rupees(b.total)}</td><td>{b.paid ? rupees(b.paid) : ""}</td><td className="font-semibold">{rupees(b.owed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.bills.length === 0 && <p className="text-sm text-slate-500">No unpaid bills.</p>}
        </>
      )}
    </section>
  );
}
