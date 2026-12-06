import { useCallback, useEffect, useState } from "react";
import { requisitionService, type Requisition } from "../../../services/finance/requisitionService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;
const emptyLine = { description: "", quantity: "1", unit: "", estimatedRate: "" };

export default function PurchaseRequisitions() {
  const [list, setList] = useState<Requisition[]>([]);
  const [head, setHead] = useState({ title: "", department: "", justification: "" });
  const [lines, setLines] = useState([emptyLine]);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () => requisitionService.list().then(setList).catch((e) => setMessage(e instanceof Error ? e.message : "Could not load requisitions.")),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const run = async (action: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await action();
      setMessage(done);
      await load();
      return true;
    } catch (e) {
      setMessage(e instanceof Error && e.message ? e.message : "That could not be done.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const complete = lines.every((l) => l.description.trim() && Number(l.quantity) >= 1 && Number(l.estimatedRate) > 0);
  const total = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.estimatedRate) || 0), 0);

  const submit = async () => {
    const saved = await run(
      () =>
        requisitionService.raise({
          title: head.title.trim(),
          department: head.department.trim() || undefined,
          justification: head.justification.trim() || undefined,
          items: lines.map((l) => ({ description: l.description.trim(), quantity: Number(l.quantity), unit: l.unit.trim() || undefined, estimatedRate: Number(l.estimatedRate) })),
        }),
      "Requisition raised.",
    );
    if (saved) {
      setHead({ title: "", department: "", justification: "" });
      setLines([emptyLine]);
    }
  };

  const setLine = (i: number, patch: Partial<typeof emptyLine>) => setLines((all) => all.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5 text-slate-800">
      <h2 className="text-xl font-bold text-slate-900">Purchase requisitions</h2>
      {message && <p role="status" className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-sm text-blue-900">{message}</p>}

      <section className={card}>
        <h3 className="font-bold text-slate-900">Ask to buy something</h3>
        <div className="grid sm:grid-cols-3 gap-2">
          <input aria-label="Title" placeholder="Title" maxLength={200} className={field} value={head.title} onChange={(e) => setHead((h) => ({ ...h, title: e.target.value }))} />
          <input aria-label="Department" placeholder="Department" maxLength={80} className={field} value={head.department} onChange={(e) => setHead((h) => ({ ...h, department: e.target.value }))} />
          <input aria-label="Why it is needed" placeholder="Why it is needed" maxLength={1000} className={field} value={head.justification} onChange={(e) => setHead((h) => ({ ...h, justification: e.target.value }))} />
        </div>
        {lines.map((line, i) => (
          <div key={i} className="flex flex-wrap gap-2">
            <input aria-label={`Item ${i + 1}`} placeholder="Item" className={`${field} flex-1`} value={line.description} onChange={(e) => setLine(i, { description: e.target.value })} />
            <input aria-label={`Quantity ${i + 1}`} type="number" min={1} className={`${field} w-20`} value={line.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })} />
            <input aria-label={`Unit ${i + 1}`} placeholder="Unit" className={`${field} w-20`} value={line.unit} onChange={(e) => setLine(i, { unit: e.target.value })} />
            <input aria-label={`Estimated rate ${i + 1}`} type="number" min={0} placeholder="Rate" className={`${field} w-28`} value={line.estimatedRate} onChange={(e) => setLine(i, { estimatedRate: e.target.value })} />
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="text-sm text-indigo-600 underline" onClick={() => setLines((all) => [...all, emptyLine])}>Add item</button>
          <span className="text-sm font-semibold">Estimate: {rupees(total)}</span>
          <button type="button" className={button} disabled={busy || !head.title.trim() || !complete} onClick={() => void submit()}>Raise requisition</button>
        </div>
      </section>

      {list.map((r) => (
        <section key={r.id} className={card}>
          <div className="flex flex-wrap justify-between gap-2">
            <h3 className="font-bold text-slate-900">#{r.id} {r.title}</h3>
            <span className="text-sm font-semibold">{rupees(r.estimatedAmount)} · {r.status.toLowerCase()}</span>
          </div>
          <p className="text-sm text-slate-500">
            {r.requestedByName} · {new Date(r.requestedAt).toLocaleDateString("en-IN")}
            {r.department ? ` · ${r.department}` : ""} · {r.decisions.filter((d) => d.approved).length} of {r.levelsRequired} approvals
          </p>
          <ul className="text-sm">
            {r.items.map((i, n) => <li key={n}>{i.quantity} {i.unit ?? ""} {i.description} at {rupees(i.estimatedRate)}</li>)}
          </ul>
          {r.decisions.map((d, n) => (
            <p key={n} className="text-sm text-slate-600">{d.approved ? "Approved" : "Rejected"} by {d.approverName}{d.comment ? `: ${d.comment}` : ""}</p>
          ))}
          {(r.status === "PENDING" || r.status === "APPROVED") && (
            <div className="flex flex-wrap gap-2">
              <input aria-label={r.status === "PENDING" ? `Comment on ${r.id}` : `Vendor for ${r.id}`} placeholder={r.status === "PENDING" ? "Comment (needed to reject)" : "Vendor name"} className={`${field} flex-1`} value={notes[r.id] ?? ""} onChange={(e) => setNotes((all) => ({ ...all, [r.id]: e.target.value }))} />
              {r.status === "PENDING" ? (
                <>
                  <button type="button" className={button} disabled={busy} onClick={() => void run(() => requisitionService.decide(r.id, true, notes[r.id]), "Approval recorded.")}>Approve</button>
                  <button type="button" className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-semibold text-red-700 disabled:opacity-50" disabled={busy || !notes[r.id]?.trim()} onClick={() => void run(() => requisitionService.decide(r.id, false, notes[r.id]), "Rejected.")}>Reject</button>
                </>
              ) : (
                <button type="button" className={button} disabled={busy || !notes[r.id]?.trim()} onClick={() => void run(() => requisitionService.order(r.id, notes[r.id]!.trim()), "Purchase order raised. It has not been sent to the vendor.")}>Raise purchase order</button>
              )}
            </div>
          )}
          {r.status === "ORDERED" && <p className="text-sm text-emerald-700">Purchase order #{r.purchaseOrderId} raised.</p>}
        </section>
      ))}
      {list.length === 0 && <p className="text-sm text-slate-500">No requisitions yet.</p>}
    </div>
  );
}
