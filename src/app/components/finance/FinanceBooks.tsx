import { useCallback, useEffect, useState } from "react";
import { officeService, type FixedDepositSummary, type PettyCashBook } from "../../../services/finance/officeService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-50";
const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const iso = (date: Date) => date.toISOString().slice(0, 10);

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function FixedDeposits() {
  const [summary, setSummary] = useState<FixedDepositSummary>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ bankName: "", accountRef: "", principal: "", interestRate: "", startDate: iso(new Date()), maturityDate: "", compounding: "QUARTERLY", purpose: "" });
  const [received, setReceived] = useState<Record<number, string>>({});

  const load = useCallback(
    () => officeService.fixedDeposits().then(setSummary).catch((e) => setMessage(reason(e, "Could not load deposits."))),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      setMessage(done);
      await load();
    } catch (e) {
      setMessage(reason(e, "That could not be done."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <section className={card}>
        <h2 className="text-sm font-bold">Add a fixed deposit</h2>
        <div className="flex flex-wrap gap-2">
          <input aria-label="Bank" className={field} placeholder="Bank" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
          <input aria-label="Receipt or account reference" className={field} placeholder="FD receipt no." value={form.accountRef} onChange={(e) => setForm({ ...form, accountRef: e.target.value })} />
          <input aria-label="Amount" type="number" min={0} className={`${field} w-32`} placeholder="Amount ₹" value={form.principal} onChange={(e) => setForm({ ...form, principal: e.target.value })} />
          <input aria-label="Interest rate" type="number" min={0} step="0.01" className={`${field} w-28`} placeholder="Rate % a year" value={form.interestRate} onChange={(e) => setForm({ ...form, interestRate: e.target.value })} />
          <input aria-label="Start date" type="date" className={field} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          <input aria-label="Maturity date" type="date" className={field} value={form.maturityDate} onChange={(e) => setForm({ ...form, maturityDate: e.target.value })} />
          <select aria-label="Interest paid" className={field} value={form.compounding} onChange={(e) => setForm({ ...form, compounding: e.target.value })}>
            <option value="QUARTERLY">Compounded quarterly</option>
            <option value="MONTHLY">Compounded monthly</option>
            <option value="HALF_YEARLY">Compounded half-yearly</option>
            <option value="YEARLY">Compounded yearly</option>
            <option value="SIMPLE">Simple interest</option>
          </select>
          <input aria-label="Purpose" className={field} placeholder="Purpose (e.g. sinking fund)" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
          <button type="button" className={button} disabled={busy || !form.bankName.trim() || !form.principal || !form.interestRate || !form.maturityDate}
            onClick={() => run(async () => {
              await officeService.addFixedDeposit({
                bankName: form.bankName.trim(), accountRef: form.accountRef.trim() || undefined, principal: Number(form.principal),
                interestRate: Number(form.interestRate), startDate: form.startDate, maturityDate: form.maturityDate,
                compounding: form.compounding, purpose: form.purpose.trim() || undefined,
              });
              setForm({ ...form, bankName: "", accountRef: "", principal: "", interestRate: "", maturityDate: "", purpose: "" });
            }, "Deposit added.")}>
            Add
          </button>
        </div>
        <p className="text-xs text-slate-500">This is a register: it does not post to the ledger. Enter the receipt number, never the full account number.</p>
      </section>

      {summary && (
        <section className={card}>
          <h2 className="text-sm font-bold">Deposits</h2>
          <p className="text-xs font-bold">
            Invested: {rupees(summary.principal)}   Interest so far: {rupees(summary.accruedInterest)}   Worth at maturity: {rupees(summary.maturityValue)}   Running: {summary.active}
          </p>
          {summary.deposits.length === 0 && <p className="text-sm text-slate-500">No fixed deposits recorded.</p>}
          {summary.deposits.map((v) => (
            <div key={v.deposit.id} className="border-t border-slate-100 pt-2 text-sm space-y-1">
              <p className="font-semibold">
                {v.deposit.bankName}{v.deposit.accountRef ? ` · ${v.deposit.accountRef}` : ""} · {rupees(v.deposit.principal)} at {v.deposit.interestRate}%
                <span className="font-normal text-slate-500"> · {v.deposit.status.toLowerCase()}</span>
              </p>
              <p className="text-slate-500">
                {v.deposit.startDate} to {v.deposit.maturityDate}
                {v.deposit.status !== "CLOSED" && (v.daysToMaturity >= 0 ? ` · ${v.daysToMaturity} days left` : ` · matured ${-v.daysToMaturity} days ago`)}
                {v.deposit.purpose ? ` · ${v.deposit.purpose}` : ""}
              </p>
              {v.deposit.status !== "CLOSED" ? (
                <>
                  <p>Interest so far {rupees(v.accruedInterest)} · worth {rupees(v.maturityValue)} at maturity</p>
                  <div className="flex gap-2">
                    <input aria-label="Amount received" type="number" min={0} className={`${field} w-36`} placeholder="Received ₹" value={received[v.deposit.id] ?? ""}
                      onChange={(e) => setReceived({ ...received, [v.deposit.id]: e.target.value })} />
                    <button type="button" className={quiet} disabled={busy || !received[v.deposit.id]}
                      onClick={() => run(() => officeService.closeFixedDeposit(v.deposit.id, iso(new Date()), Number(received[v.deposit.id])), "Deposit closed.")}>
                      Close today
                    </button>
                  </div>
                </>
              ) : (
                <p>Closed {v.deposit.closedOn} · received {rupees(v.deposit.closedAmount ?? 0)}</p>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

export function PettyCash() {
  const now = new Date();
  const [from, setFrom] = useState(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(iso(now));
  const [book, setBook] = useState<PettyCashBook>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ kind: "PAYMENT", amount: "", category: "", description: "", paidTo: "" });
  const [reasons, setReasons] = useState<Record<number, string>>({});

  const load = useCallback(
    () => officeService.pettyCash(from, to).then(setBook).catch((e) => setMessage(reason(e, "Could not load the cash book."))),
    [from, to],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      setMessage(done);
      await load();
    } catch (e) {
      setMessage(reason(e, "That could not be done."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <section className={card}>
        <h2 className="text-sm font-bold">Add an entry</h2>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Kind" className={field} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
            <option value="PAYMENT">Payment (cash out)</option>
            <option value="RECEIPT">Cash put in</option>
          </select>
          <input aria-label="Amount" type="number" min={0} className={`${field} w-28`} placeholder="Amount ₹" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <input aria-label="Category" className={field} placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <input aria-label="What for" className={`${field} flex-1 min-w-48`} placeholder="What it was for" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          {form.kind === "PAYMENT" && <input aria-label="Paid to" className={field} placeholder="Paid to" value={form.paidTo} onChange={(e) => setForm({ ...form, paidTo: e.target.value })} />}
          <button type="button" className={button} disabled={busy || !form.amount || !form.description.trim()}
            onClick={() => run(async () => {
              await officeService.addPettyCash({
                kind: form.kind as "RECEIPT" | "PAYMENT", amount: Number(form.amount), category: form.category.trim() || undefined,
                description: form.description.trim(), paidTo: form.paidTo.trim() || undefined,
              });
              setForm({ ...form, amount: "", description: "", paidTo: "" });
            }, "Entry added.")}>
            Add
          </button>
        </div>
      </section>

      <section className={card}>
        <div className="flex flex-wrap items-end gap-2">
          <h2 className="text-sm font-bold mr-auto">Cash book</h2>
          <input aria-label="From" type="date" className={field} value={from} onChange={(e) => setFrom(e.target.value)} />
          <input aria-label="To" type="date" className={field} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        {book && (
          <>
            <p className="text-xs font-bold">
              Opening {rupees(book.opening)}   Cash in {rupees(book.receipts)}   Paid out {rupees(book.payments)}   Closing {rupees(book.closing)}   In the box now {rupees(book.balanceNow)}
            </p>
            {book.rows.length === 0 && <p className="text-sm text-slate-500">No entries in this period.</p>}
            {book.rows.length > 0 && (
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400">
                  <tr><th className="py-1 pr-3">Date</th><th className="pr-3">Voucher</th><th className="pr-3">Details</th><th className="pr-3">In</th><th className="pr-3">Out</th><th className="pr-3">Balance</th><th /></tr>
                </thead>
                <tbody>
                  {book.rows.map(({ entry, balance }) => (
                    <tr key={entry.id} className={`border-t border-slate-100 ${entry.status === "VOID" ? "text-slate-400 line-through" : ""}`}>
                      <td className="py-1.5 pr-3">{entry.entryDate}</td>
                      <td className="pr-3">{entry.voucherNo}</td>
                      <td className="pr-3">{entry.description}{entry.paidTo ? ` · ${entry.paidTo}` : ""}{entry.category ? ` · ${entry.category}` : ""}</td>
                      <td className="pr-3">{entry.kind === "RECEIPT" ? rupees(entry.amount) : ""}</td>
                      <td className="pr-3">{entry.kind === "PAYMENT" ? rupees(entry.amount) : ""}</td>
                      <td className="pr-3">{rupees(balance)}</td>
                      <td>
                        {entry.status === "ACTIVE" ? (
                          <span className="flex gap-1">
                            <input aria-label="Reason to void" className={`${field} w-28 py-0.5 text-xs`} placeholder="Reason" value={reasons[entry.id] ?? ""}
                              onChange={(e) => setReasons({ ...reasons, [entry.id]: e.target.value })} />
                            <button type="button" className={`${quiet} py-0.5 text-xs`} disabled={busy || !(reasons[entry.id] ?? "").trim()}
                              onClick={() => run(() => officeService.voidPettyCash(entry.id, reasons[entry.id]), "Entry voided.")}>Void</button>
                          </span>
                        ) : (
                          <span className="text-slate-400">void: {entry.voidReason}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </section>
    </div>
  );
}
