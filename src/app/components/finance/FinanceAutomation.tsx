import { useCallback, useEffect, useState } from "react";
import {
  officeService,
  type Aging,
  type BillingPlan,
  type Cheque,
  type CreditNote,
  type FlatStatement,
  type ChequeStatus,
  type DepositRegister,
  type Position,
} from "../../../services/finance/officeService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-50";
const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const iso = (date: Date) => date.toISOString().slice(0, 10);
const num = (value: string) => (value.trim() === "" ? undefined : Number(value));

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

function useRunner(reload: () => Promise<unknown>) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      setMessage(done);
      await reload();
    } catch (e) {
      setMessage(reason(e, "That could not be done."));
    } finally {
      setBusy(false);
    }
  };
  return { message, setMessage, busy, run };
}

/** Common ways societies bill. They set the name and clear the charges; the amounts are the society's own. */
const PLAN_TEMPLATES: { id: string; name: string; hint: string; fields: Record<string, string | boolean> }[] = [
  { id: "area", name: "Maintenance by area (₹ per sq ft) with sinking fund", hint: "Fill in the rate per sq ft and the sinking fund.",
    fields: { name: "Monthly maintenance (by area)", flatRate: "", waterCharges: "", parkingCharges: "", applyGst: false } },
  { id: "flat", name: "Flat-rate maintenance with sinking fund", hint: "Fill in the flat amount and the sinking fund.",
    fields: { name: "Monthly maintenance (flat rate)", ratePerSqft: "", waterCharges: "", parkingCharges: "", applyGst: false } },
  { id: "full", name: "Maintenance with water and parking", hint: "Fill in the maintenance, water and parking charges.",
    fields: { name: "Monthly maintenance, water and parking", applyGst: false } },
  { id: "gst", name: "Maintenance with GST (society above the GST limit)", hint: "Fill in the charges; GST is added on top.",
    fields: { name: "Monthly maintenance with GST", applyGst: true } },
];

/** Bills that go out on their own each month. */
export function BillingPlans() {
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [form, setForm] = useState({
    name: "Monthly maintenance", ratePerSqft: "", flatRate: "", sinkingFund: "", waterCharges: "", parkingCharges: "",
    billingDay: "1", dueDays: "15", applyGst: false, tower: "", occupancy: "", reference: "",
  });
  const [hint, setHint] = useState("");
  const applyTemplate = (id: string) => {
    const t = PLAN_TEMPLATES.find((x) => x.id === id);
    if (!t) { setHint(""); return; }
    setForm((f) => ({ ...f, ...t.fields }));
    setHint(t.hint);
  };
  const load = useCallback(() => officeService.billingPlans().then(setPlans), []);
  const { message, setMessage, busy, run } = useRunner(load);
  useEffect(() => {
    load().catch((e) => setMessage(reason(e, "Could not load plans.")));
  }, [load, setMessage]);

  return (
    <div className="space-y-4">
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <section className={card}>
        <h2 className="text-sm font-bold">Bill every month automatically</h2>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Start from a template" className={field} defaultValue="" onChange={(e) => applyTemplate(e.target.value)}>
            <option value="">Start from a template…</option>
            {PLAN_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          {hint && <span className="text-xs text-slate-600">{hint}</span>}
        </div>
        <p className="text-xs text-slate-500">
          On the chosen day each month, every flat is billed once from this charge sheet. A month already billed is never billed again.
        </p>
        <div className="flex flex-wrap gap-2">
          <input aria-label="Plan name" className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input aria-label="Rate per sq ft" type="number" min={0} step="0.01" className={`${field} w-28`} placeholder="₹ per sq ft" value={form.ratePerSqft} onChange={(e) => setForm({ ...form, ratePerSqft: e.target.value })} />
          <input aria-label="Flat rate" type="number" min={0} className={`${field} w-28`} placeholder="Flat ₹" value={form.flatRate} onChange={(e) => setForm({ ...form, flatRate: e.target.value })} />
          <input aria-label="Sinking fund" type="number" min={0} className={`${field} w-28`} placeholder="Sinking fund ₹" value={form.sinkingFund} onChange={(e) => setForm({ ...form, sinkingFund: e.target.value })} />
          <input aria-label="Water charges" type="number" min={0} className={`${field} w-28`} placeholder="Water ₹" value={form.waterCharges} onChange={(e) => setForm({ ...form, waterCharges: e.target.value })} />
          <input aria-label="Parking charges" type="number" min={0} className={`${field} w-28`} placeholder="Parking ₹" value={form.parkingCharges} onChange={(e) => setForm({ ...form, parkingCharges: e.target.value })} />
          <input aria-label="Billing day" type="number" min={1} max={28} className={`${field} w-24`} placeholder="Day (1-28)" value={form.billingDay} onChange={(e) => setForm({ ...form, billingDay: e.target.value })} />
          <input aria-label="Days to pay" type="number" min={1} max={90} className={`${field} w-24`} placeholder="Days to pay" value={form.dueDays} onChange={(e) => setForm({ ...form, dueDays: e.target.value })} />
          <input aria-label="Tower" className={`${field} w-28`} placeholder="Tower (optional)" value={form.tower} onChange={(e) => setForm({ ...form, tower: e.target.value })} />
          <select aria-label="Occupancy" className={field} value={form.occupancy} onChange={(e) => setForm({ ...form, occupancy: e.target.value })}>
            <option value="">Owners and tenants</option>
            <option value="OWNER">Owners only</option>
            <option value="TENANT">Tenants only</option>
          </select>
          <input aria-label="Reference" className={field} placeholder="Reference (needed for a tower)" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          <label className="flex items-center gap-1 text-sm">
            <input type="checkbox" checked={form.applyGst} onChange={(e) => setForm({ ...form, applyGst: e.target.checked })} /> Add GST
          </label>
          <button type="button" className={button} disabled={busy || !form.name.trim()}
            onClick={() => run(() => officeService.addBillingPlan({
              name: form.name, ratePerSqft: num(form.ratePerSqft), flatRate: num(form.flatRate), sinkingFund: num(form.sinkingFund),
              waterCharges: num(form.waterCharges), parkingCharges: num(form.parkingCharges), billingDay: num(form.billingDay),
              dueDays: num(form.dueDays), applyGst: form.applyGst, tower: form.tower || undefined,
              occupancy: form.occupancy || undefined, reference: form.reference || undefined,
            }), "Plan saved.")}>
            Save plan
          </button>
        </div>
      </section>
      <section className={card}>
        <h2 className="text-sm font-bold">Plans</h2>
        {plans.length === 0 && <p className="text-sm text-slate-500">No plans yet.</p>}
        {plans.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-sm">
            <div className="flex-1 min-w-48">
              <p className="font-semibold">{p.name}{p.reference ? ` · ${p.reference}` : ""}</p>
              <p className="text-xs text-slate-500">
                Bills go out on day {p.billingDay}; due in {p.dueDays} days{p.tower ? ` · ${p.tower}` : ""}{p.occupancy ? ` · ${p.occupancy.toLowerCase()}s` : ""}
              </p>
              {p.lastRunNote && <p className="text-xs text-slate-600">{p.lastRunNote}</p>}
            </div>
            <span className={p.active ? "text-emerald-700 font-semibold" : "text-slate-400"}>{p.active ? "On" : "Off"}</span>
            <button type="button" className={quiet} disabled={busy}
              onClick={() => run(() => officeService.setBillingPlanActive(p.id, !p.active), p.active ? "Plan switched off." : "Plan switched on.")}>
              {p.active ? "Switch off" : "Switch on"}
            </button>
            {p.active && (
              <button type="button" className={button} disabled={busy}
                onClick={() => run(() => officeService.runBillingPlan(p.id), "Billing run finished. See the note on the plan.")}>
                Bill this month now
              </button>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}

/** Deposits held for flats and the refunds. */
export function SocietyDeposits() {
  const [register, setRegister] = useState<DepositRegister>();
  const [form, setForm] = useState({ flatNumber: "", payerName: "", kind: "SECURITY", amount: "", receivedOn: iso(new Date()), payMode: "UPI", reference: "" });
  const [refund, setRefund] = useState<Record<number, { deductions: string; reason: string }>>({});
  const load = useCallback(() => officeService.societyDeposits().then(setRegister), []);
  const { message, setMessage, busy, run } = useRunner(load);
  useEffect(() => {
    load().catch((e) => setMessage(reason(e, "Could not load deposits.")));
  }, [load, setMessage]);

  return (
    <div className="space-y-4">
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {register && (
        <section className={card}>
          <p className="text-sm">
            Held <b>{rupees(register.held)}</b> in {register.heldCount} deposits · refunded {rupees(register.refunded)} · kept back {rupees(register.withheld)}
          </p>
        </section>
      )}
      <section className={card}>
        <h2 className="text-sm font-bold">Record a deposit</h2>
        <div className="flex flex-wrap gap-2">
          <input aria-label="Flat" className={`${field} w-24`} placeholder="Flat" value={form.flatNumber} onChange={(e) => setForm({ ...form, flatNumber: e.target.value })} />
          <input aria-label="Paid by" className={field} placeholder="Paid by" value={form.payerName} onChange={(e) => setForm({ ...form, payerName: e.target.value })} />
          <select aria-label="Kind" className={field} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
            <option value="SECURITY">Security deposit</option>
            <option value="MOVE_IN">Move-in deposit</option>
            <option value="RENOVATION">Renovation deposit</option>
            <option value="KEY">Key deposit</option>
          </select>
          <input aria-label="Amount" type="number" min={0} className={`${field} w-28`} placeholder="Amount ₹" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <input aria-label="Received on" type="date" className={field} value={form.receivedOn} onChange={(e) => setForm({ ...form, receivedOn: e.target.value })} />
          <select aria-label="Mode" className={field} value={form.payMode} onChange={(e) => setForm({ ...form, payMode: e.target.value })}>
            <option value="UPI">UPI</option><option value="CASH">Cash</option><option value="CHEQUE">Cheque</option><option value="EFT">Bank transfer</option>
          </select>
          <input aria-label="Reference" className={field} placeholder="Cheque / UTR" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          <button type="button" className={button} disabled={busy || !form.flatNumber.trim() || !(Number(form.amount) > 0)}
            onClick={() => run(() => officeService.recordDeposit({
              flatNumber: form.flatNumber, payerName: form.payerName || undefined, kind: form.kind, amount: Number(form.amount),
              receivedOn: form.receivedOn, payMode: form.payMode, reference: form.reference || undefined,
            }), "Deposit recorded.")}>
            Record
          </button>
        </div>
      </section>
      <section className={card}>
        <h2 className="text-sm font-bold">Register</h2>
        {register?.deposits.length === 0 && <p className="text-sm text-slate-500">No deposits yet.</p>}
        {register?.deposits.map((d) => {
          const entry = refund[d.id] ?? { deductions: "", reason: "" };
          return (
            <div key={d.id} className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-sm">
              <div className="flex-1 min-w-48">
                <p className="font-semibold">{d.flatNumber} · {d.kind.toLowerCase().replace("_", " ")} · {rupees(d.amount)}</p>
                <p className="text-xs text-slate-500">
                  {d.payerName ? `${d.payerName} · ` : ""}received {d.receivedOn}{d.reference ? ` · ${d.reference}` : ""}
                </p>
                {d.status === "REFUNDED" && (
                  <p className="text-xs text-slate-600">
                    Refunded {rupees(d.refundedAmount ?? 0)} on {d.refundedOn}{d.deductions > 0 ? `; kept ${rupees(d.deductions)} (${d.deductionReason})` : ""}
                  </p>
                )}
              </div>
              {d.status === "HELD" ? (
                <>
                  <input aria-label={`Deductions for ${d.flatNumber}`} type="number" min={0} className={`${field} w-28`} placeholder="Keep back ₹"
                    value={entry.deductions} onChange={(e) => setRefund({ ...refund, [d.id]: { ...entry, deductions: e.target.value } })} />
                  <input aria-label={`Reason for ${d.flatNumber}`} className={field} placeholder="Why"
                    value={entry.reason} onChange={(e) => setRefund({ ...refund, [d.id]: { ...entry, reason: e.target.value } })} />
                  <button type="button" className={button} disabled={busy}
                    onClick={() => run(() => officeService.refundDeposit(d.id, {
                      deductions: num(entry.deductions) ?? 0, deductionReason: entry.reason || undefined,
                    }), "Deposit refunded.")}>
                    Refund
                  </button>
                </>
              ) : (
                <span className="text-slate-400">Refunded</span>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}

/** What each flat owes, has paid in advance and has on deposit. */
export function PositionReport() {
  const [position, setPosition] = useState<Position>();
  const load = useCallback(() => officeService.position().then(setPosition), []);
  const { message, setMessage } = useRunner(load);
  useEffect(() => {
    load().catch((e) => setMessage(reason(e, "Could not load the report.")));
  }, [load, setMessage]);

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Dues, advances and deposits by flat</h2>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {position && (
        <>
          <p className="text-sm">
            Owed <b>{rupees(position.totalDues)}</b> · paid in advance {rupees(position.totalAdvance)} · deposits held {rupees(position.totalDeposits)}
          </p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="py-1">Flat</th><th>Owed</th><th>Advance</th><th>Deposits</th><th>Net owed</th>
              </tr>
            </thead>
            <tbody>
              {position.rows.map((r) => (
                <tr key={r.flat} className="border-t border-slate-100">
                  <td className="py-1 font-semibold">{r.flat}</td>
                  <td>{rupees(r.dues)}</td><td>{rupees(r.advance)}</td><td>{rupees(r.depositsHeld)}</td><td>{rupees(r.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {position.rows.length === 0 && <p className="text-sm text-slate-500">Nothing owed, advanced or held.</p>}
        </>
      )}
    </section>
  );
}

/** Defaulters: what is owed, grouped by how late it is. */
export function Defaulters() {
  const [aging, setAging] = useState<Aging>();
  const [onlyOverdue, setOnlyOverdue] = useState(true);
  const load = useCallback(() => officeService.aging(onlyOverdue).then(setAging), [onlyOverdue]);
  const { message, setMessage } = useRunner(load);
  useEffect(() => {
    load().catch((e) => setMessage(reason(e, "Could not load the report.")));
  }, [load, setMessage]);

  const csv = () => {
    if (!aging) return;
    const lines = [["Flat", "Resident", "Not due", "1-30 days", "31-60 days", "61-90 days", "Over 90 days", "Total", "Oldest due"].join(",")];
    for (const r of aging.rows) {
      lines.push([r.flat, `"${(r.resident ?? "").replace(/"/g, '""')}"`, r.notDue, r.days1to30, r.days31to60, r.days61to90, r.over90, r.total, r.oldestDue ?? ""].join(","));
    }
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `defaulters-${aging.asOn}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-sm font-bold flex-1">Defaulters by age of dues</h2>
        <label className="flex items-center gap-1 text-sm">
          <input type="checkbox" checked={onlyOverdue} onChange={(e) => setOnlyOverdue(e.target.checked)} /> Overdue only
        </label>
        <button type="button" className={quiet} disabled={!aging || aging.rows.length === 0} onClick={csv}>Download CSV</button>
      </div>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {aging && (
        <>
          <p className="text-sm">
            Owed <b>{rupees(aging.total)}</b> · 1–30 days {rupees(aging.days1to30)} · 31–60 {rupees(aging.days31to60)} · 61–90 {rupees(aging.days61to90)} · over 90 {rupees(aging.over90)}
          </p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="py-1">Flat</th><th>Resident</th><th>1–30</th><th>31–60</th><th>61–90</th><th>Over 90</th><th>Total</th><th>Oldest due</th>
              </tr>
            </thead>
            <tbody>
              {aging.rows.map((r) => (
                <tr key={r.flat} className="border-t border-slate-100">
                  <td className="py-1 font-semibold">{r.flat}</td>
                  <td>{r.resident ?? ""}</td>
                  <td>{rupees(r.days1to30)}</td><td>{rupees(r.days31to60)}</td><td>{rupees(r.days61to90)}</td><td>{rupees(r.over90)}</td>
                  <td className="font-semibold">{rupees(r.total)}</td><td>{r.oldestDue ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {aging.rows.length === 0 && <p className="text-sm text-slate-500">No one is behind on dues.</p>}
        </>
      )}
    </section>
  );
}

const CHEQUE_STATES: { id: ChequeStatus | ""; name: string }[] = [
  { id: "", name: "All" }, { id: "IN_HAND", name: "In hand" }, { id: "DEPOSITED", name: "Deposited" },
  { id: "CLEARED", name: "Cleared" }, { id: "BOUNCED", name: "Bounced" },
];

/** Cheques received for bills: in hand, deposited, cleared or bounced. */
export function ChequeRegister() {
  const [status, setStatus] = useState<ChequeStatus | "">("IN_HAND");
  const [cheques, setCheques] = useState<Cheque[]>([]);
  const [form, setForm] = useState({ flatNo: "", amount: "", chequeNumber: "", bankName: "", chequeDate: iso(new Date()), invoiceId: "" });
  const [why, setWhy] = useState<Record<number, string>>({});
  const load = useCallback(() => officeService.cheques(status || undefined).then(setCheques), [status]);
  const { message, setMessage, busy, run } = useRunner(load);
  useEffect(() => {
    load().catch((e) => setMessage(reason(e, "Could not load cheques.")));
  }, [load, setMessage]);

  return (
    <div className="space-y-4">
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <section className={card}>
        <h2 className="text-sm font-bold">Record a cheque</h2>
        <div className="flex flex-wrap gap-2">
          <input aria-label="Flat" className={`${field} w-24`} placeholder="Flat" value={form.flatNo} onChange={(e) => setForm({ ...form, flatNo: e.target.value })} />
          <input aria-label="Amount" type="number" min={0} className={`${field} w-28`} placeholder="Amount ₹" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <input aria-label="Cheque number" className={field} placeholder="Cheque no." value={form.chequeNumber} onChange={(e) => setForm({ ...form, chequeNumber: e.target.value })} />
          <input aria-label="Bank" className={field} placeholder="Bank" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
          <input aria-label="Cheque date" type="date" className={field} value={form.chequeDate} onChange={(e) => setForm({ ...form, chequeDate: e.target.value })} />
          <input aria-label="Invoice number (optional)" type="number" className={`${field} w-32`} placeholder="Invoice id" value={form.invoiceId} onChange={(e) => setForm({ ...form, invoiceId: e.target.value })} />
          <button type="button" className={button} disabled={busy || !form.flatNo.trim() || !form.chequeNumber.trim() || !(Number(form.amount) > 0)}
            onClick={() => run(() => officeService.recordCheque({
              flatNo: form.flatNo.trim(), amount: Number(form.amount), chequeNumber: form.chequeNumber.trim(),
              bankName: form.bankName || undefined, chequeDate: form.chequeDate, invoiceId: num(form.invoiceId),
            }), "Cheque recorded.")}>
            Record
          </button>
        </div>
      </section>
      <section className={card}>
        <div className="flex flex-wrap gap-2">
          {CHEQUE_STATES.map((c) => (
            <button key={c.id || "all"} type="button" className={status === c.id ? button : quiet} onClick={() => setStatus(c.id)}>{c.name}</button>
          ))}
        </div>
        {cheques.length === 0 && <p className="text-sm text-slate-500">No cheques here.</p>}
        {cheques.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-sm">
            <div className="flex-1 min-w-48">
              <p className="font-semibold">{c.flatNo} · {rupees(c.amount)} · no. {c.chequeNumber}</p>
              <p className="text-xs text-slate-500">
                {[c.bankName, c.chequeDate ? `dated ${c.chequeDate}` : null, c.depositedDate ? `deposited ${c.depositedDate}` : null, c.clearedDate ? `cleared ${c.clearedDate}` : null, c.remarks].filter(Boolean).join(" · ")}
              </p>
            </div>
            <span className={c.status === "BOUNCED" ? "text-rose-700 font-semibold" : c.status === "CLEARED" ? "text-emerald-700 font-semibold" : "text-slate-600"}>{c.status.replace("_", " ").toLowerCase()}</span>
            {c.status === "IN_HAND" && (
              <button type="button" className={button} disabled={busy}
                onClick={() => run(() => officeService.depositCheque(c.id), "Marked deposited.")}>Deposited</button>
            )}
            {c.status === "DEPOSITED" && (
              <>
                <button type="button" className={button} disabled={busy}
                  onClick={() => run(() => officeService.clearCheque(c.id), "Cleared. The bill is marked paid.")}>Cleared</button>
                <input aria-label={`Reason for cheque ${c.chequeNumber}`} className={field} placeholder="Why it bounced" value={why[c.id] ?? ""} onChange={(e) => setWhy({ ...why, [c.id]: e.target.value })} />
                <button type="button" className={quiet} disabled={busy}
                  onClick={() => run(() => officeService.bounceCheque(c.id, why[c.id] || undefined), "Marked bounced. The bill is overdue again.")}>Bounced</button>
              </>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}

function download(name: string, rows: (string | number | null)[][]) {
  const text = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Credit notes issued, by month and status, with the tax they carry. */
export function CreditNoteReport() {
  const [notes, setNotes] = useState<CreditNote[]>([]);
  const load = useCallback(() => officeService.creditNotes().then(setNotes), []);
  const { message, setMessage } = useRunner(load);
  useEffect(() => {
    load().catch((e) => setMessage(reason(e, "Could not load credit notes.")));
  }, [load, setMessage]);

  const byMonth = new Map<string, { count: number; total: number; tax: number }>();
  for (const n of notes) {
    const month = (n.docDate ?? "").slice(0, 7) || "No date";
    const row = byMonth.get(month) ?? { count: 0, total: 0, tax: 0 };
    row.count += 1;
    row.total += n.grandTotal ?? 0;
    row.tax += n.tax ?? 0;
    byMonth.set(month, row);
  }
  const months = [...byMonth.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  const total = notes.reduce((sum, n) => sum + (n.grandTotal ?? 0), 0);

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-sm font-bold flex-1">Credit notes</h2>
        <button type="button" className={quiet} disabled={notes.length === 0}
          onClick={() => download("credit-notes.csv", [["Number", "Date", "Resident", "Status", "Tax", "Total"], ...notes.map((n) => [n.code, n.docDate, n.customerName, n.status, n.tax, n.grandTotal])])}>
          Download CSV
        </button>
      </div>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <p className="text-sm">{notes.length} credit notes worth <b>{rupees(total)}</b></p>
      {months.length > 0 && (
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">Month</th><th>Notes</th><th>Tax</th><th>Total</th></tr></thead>
          <tbody>
            {months.map(([month, r]) => (
              <tr key={month} className="border-t border-slate-100"><td className="py-1 font-semibold">{month}</td><td>{r.count}</td><td>{rupees(r.tax)}</td><td>{rupees(r.total)}</td></tr>
            ))}
          </tbody>
        </table>
      )}
      {notes.slice(0, 50).map((n) => (
        <div key={n.id} className="flex flex-wrap gap-3 border-t border-slate-100 pt-2 text-sm">
          <span className="font-semibold">{n.code ?? `#${n.id}`}</span>
          <span className="flex-1">{n.customerName ?? ""}{n.notes ? ` · ${n.notes}` : ""}</span>
          <span>{n.docDate}</span><span className="text-slate-500">{n.status.toLowerCase()}</span><span className="font-semibold">{rupees(n.grandTotal ?? 0)}</span>
        </div>
      ))}
      {notes.length === 0 && <p className="text-sm text-slate-500">No credit notes yet.</p>}
    </section>
  );
}

/** One flat's account in date order: bills, payments and deposits. */
export function FlatStatementView() {
  const [flat, setFlat] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [statement, setStatement] = useState<FlatStatement>();
  const { message, busy, run } = useRunner(async () => undefined);

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Flat statement</h2>
      <div className="flex flex-wrap gap-2">
        <input aria-label="Flat" className={`${field} w-28`} placeholder="Flat" value={flat} onChange={(e) => setFlat(e.target.value)} />
        <input aria-label="From" type="date" className={field} value={from} onChange={(e) => setFrom(e.target.value)} />
        <input aria-label="To" type="date" className={field} value={to} onChange={(e) => setTo(e.target.value)} />
        <button type="button" className={button} disabled={busy || !flat.trim()}
          onClick={() => run(async () => setStatement(await officeService.flatStatement(flat, from || undefined, to || undefined)), "")}>
          Show
        </button>
        <button type="button" className={quiet} disabled={!statement || statement.lines.length === 0}
          onClick={() => statement && download(`statement-${statement.flat}.csv`, [["Date", "Entry", "Description", "Charged", "Paid", "Balance"], ...statement.lines.map((l) => [l.date, l.kind, l.description, l.charged, l.paid, l.balance])])}>
          Download CSV
        </button>
      </div>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {statement && (
        <>
          <p className="text-sm">
            Billed <b>{rupees(statement.billed)}</b> · received {rupees(statement.received)} · owed {rupees(statement.owed)} · advance {rupees(statement.advance)} · deposits held {rupees(statement.depositsHeld)}
          </p>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">Date</th><th>Entry</th><th>Charged</th><th>Paid</th><th>Balance</th></tr></thead>
            <tbody>
              {statement.lines.map((l, i) => (
                <tr key={`${l.date}-${i}`} className="border-t border-slate-100">
                  <td className="py-1">{l.date}</td><td>{l.description}</td>
                  <td>{l.charged ? rupees(l.charged) : ""}</td><td>{l.paid ? rupees(l.paid) : ""}</td><td>{rupees(l.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {statement.lines.length === 0 && <p className="text-sm text-slate-500">Nothing on this flat in that period.</p>}
        </>
      )}
    </section>
  );
}
