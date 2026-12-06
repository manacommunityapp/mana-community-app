import { useCallback, useEffect, useState } from "react";
import {
  officeService,
  type BillingPlan,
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

/** Bills that go out on their own each month. */
export function BillingPlans() {
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [form, setForm] = useState({
    name: "Monthly maintenance", ratePerSqft: "", flatRate: "", sinkingFund: "", waterCharges: "", parkingCharges: "",
    billingDay: "1", dueDays: "15", applyGst: false, tower: "", occupancy: "", reference: "",
  });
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
