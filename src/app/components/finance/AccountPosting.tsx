import { useEffect, useState } from "react";
import {
  ACCOUNT_FIELDS,
  postingService,
  type PostingSettings,
  type PostingView,
  type UnreconciledReport,
} from "../../../services/finance/postingService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Where the office chooses which accounts the cash box and deposit registers are posted to. */
export function AccountPosting() {
  const [view, setView] = useState<PostingView | null>(null);
  const [form, setForm] = useState<PostingSettings | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    postingService
      .view()
      .then((v) => {
        setView(v);
        setForm(v.settings);
      })
      .catch((e) => setMessage(reason(e, "Could not load the accounts.")));
  }, []);

  const complete = form !== null && ACCOUNT_FIELDS.every(([key]) => form[key]);

  const save = async () => {
    if (!form) return;
    setBusy(true);
    try {
      const saved = await postingService.save(form);
      setForm(saved);
      setMessage(saved.enabled ? `Saved. Entries dated from ${saved.postsFrom} are posted to the accounts.` : "Saved. Posting is off.");
    } catch (e) {
      setMessage(reason(e, "Could not save."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Post petty cash and deposits to the accounts</h2>
      <p className="text-xs text-slate-500">
        When this is on, each new petty cash entry, flat deposit and fixed deposit also makes a journal entry, and so do
        voids, refunds and closures. Entries dated before you switch it on are left alone: include them in your opening
        balances. Cash put in the box is treated as taken from the bank account.
      </p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {view && form && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {ACCOUNT_FIELDS.map(([key, label, type]) => (
              <label key={key} className="flex flex-col gap-1 text-xs text-slate-600">
                {label}
                <select className={field} value={form[key] ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.value || null })}>
                  <option value="">Choose an {type.toLowerCase()} account</option>
                  {view.accounts.filter((a) => a.type === type).map((a) => (
                    <option key={a.code} value={a.code}>{a.code} · {a.name}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
            Post to the accounts
          </label>
          <button type="button" className={button} disabled={busy || (form.enabled && !complete)} onClick={save}>
            Save
          </button>
        </>
      )}
    </section>
  );
}

/** Everything still waiting to be matched up, oldest first. */
export function Unreconciled() {
  const [report, setReport] = useState<UnreconciledReport | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    postingService
      .unreconciled()
      .then(setReport)
      .catch((e) => setMessage(reason(e, "Could not load the report.")));
  }, []);

  return (
    <div className="space-y-4">
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {!report && !message && <p className="text-sm text-slate-500">Loading…</p>}
      {report && report.groups.length === 0 && <p className="text-sm text-slate-600">Nothing is waiting to be reconciled.</p>}
      {report?.groups.map((group) => (
        <section key={group.key} className={card}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold">{group.title} ({group.count})</h2>
            <span className="text-sm font-semibold">{rupees(group.total)}</span>
          </div>
          <p className="text-xs text-slate-500">{group.whatToDo}</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500">
                <tr>
                  <th className="py-1 pr-3">Date</th>
                  <th className="py-1 pr-3">What</th>
                  <th className="py-1 pr-3">Reference</th>
                  <th className="py-1 pr-3 text-right">Amount</th>
                  <th className="py-1 text-right">Days old</th>
                </tr>
              </thead>
              <tbody>
                {group.items.map((item, index) => (
                  <tr key={index} className="border-t border-slate-100">
                    <td className="py-1 pr-3">{item.date ?? "—"}</td>
                    <td className="py-1 pr-3">{item.description}</td>
                    <td className="py-1 pr-3">{item.reference ?? "—"}</td>
                    <td className="py-1 pr-3 text-right">{rupees(item.amount)}</td>
                    <td className="py-1 text-right">{item.daysOld}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {group.count > group.items.length && <p className="text-xs text-slate-500">Showing the {group.items.length} oldest.</p>}
        </section>
      ))}
    </div>
  );
}
