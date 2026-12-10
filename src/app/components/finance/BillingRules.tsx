import { useCallback, useEffect, useState } from "react";
import {
  billingRulesService,
  type Advance,
  type CreditPreview,
  type GstRate,
  type GstRateInput,
  type ScheduledDiscount,
} from "../../../services/finance/billingRulesService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700";
const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Loads a list, and runs a change followed by a reload, keeping one message for both. */
function useList<T>(load: () => Promise<T[]>, failed: string) {
  const [rows, setRows] = useState<T[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setRows(await load());
    } catch (e) {
      setMessage(reason(e, failed));
    }
  }, [load, failed]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const change = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      await refresh();
      setMessage(done);
    } catch (e) {
      setMessage(reason(e, "Could not save."));
    } finally {
      setBusy(false);
    }
  };

  return { rows, message, busy, change };
}

const RATE_FIELDS = [
  ["maintenanceRate", "Maintenance"],
  ["sinkingFundRate", "Sinking fund"],
  ["parkingRate", "Parking"],
  ["waterRate", "Water"],
  ["otherRate", "Other charges"],
  ["penaltyRate", "Late penalty"],
] as const;

const STANDARD: GstRateInput = {
  effectiveFrom: "",
  exemptionLimit: 7500,
  maintenanceRate: 18,
  sinkingFundRate: 18,
  parkingRate: 18,
  waterRate: 0,
  otherRate: 18,
  penaltyRate: 0,
};

export function GstRates() {
  const { rows, message, busy, change } = useList<GstRate>(billingRulesService.gstRates, "Could not load the GST rates.");
  const [form, setForm] = useState<GstRateInput>(STANDARD);

  const number = (key: keyof GstRateInput, label: string) => (
    <label className="flex flex-col gap-1 text-xs text-slate-600">
      {label}
      <input
        aria-label={label}
        type="number"
        min={0}
        step="0.01"
        className={`${field} w-32`}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })}
      />
    </label>
  );

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">GST rates</h2>
      <p className="text-xs text-slate-500">
        Each charge has its own rate; 0 means no GST on it. A bill whose taxable charges come to no more than the exemption
        limit carries no GST. A new set applies to bills from its start date. Until you add one: 18% above ₹7,500, nothing on water.
      </p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Starts from
          <input aria-label="Starts from" type="date" className={field} value={form.effectiveFrom} onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })} />
        </label>
        {number("exemptionLimit", "Exemption limit (₹)")}
        {RATE_FIELDS.map(([key, label]) => <span key={key}>{number(key, `${label} %`)}</span>)}
        <button type="button" className={button} disabled={busy || !form.effectiveFrom} onClick={() => change(() => billingRulesService.saveGstRate(form), "Rates saved.")}>
          Save rates
        </button>
      </div>
      {rows.map((r) => (
        <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-sm">
          <span>
            <b>From {r.effectiveFrom}</b> · exempt up to {rupees(r.exemptionLimit)} ·{" "}
            {RATE_FIELDS.map(([key, label]) => `${label} ${r[key]}%`).join(", ")}
          </span>
          <span className="flex gap-2">
            <button type="button" className={quiet} onClick={() => setForm({ ...r })}>Edit</button>
            <button type="button" className={quiet} disabled={busy} onClick={() => change(() => billingRulesService.deleteGstRate(r.id), "Removed.")}>Remove</button>
          </span>
        </div>
      ))}
    </section>
  );
}

export function Discounts() {
  const { rows, message, busy, change } = useList<ScheduledDiscount>(billingRulesService.discounts, "Could not load the discounts.");
  const [month, setMonth] = useState("");
  const [type, setType] = useState<ScheduledDiscount["discountType"]>("PERCENT");
  const [value, setValue] = useState("");
  const [why, setWhy] = useState("");

  const add = () =>
    change(async () => {
      await billingRulesService.addDiscount({ billingMonth: month, discountType: type, discountValue: Number(value), reason: why });
      setValue("");
      setWhy("");
    }, "Discount scheduled.");

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Scheduled discounts</h2>
      <p className="text-xs text-slate-500">
        Taken off every flat's maintenance charge in that month's bill, before GST. Bills already raised do not change.
      </p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <div className="flex flex-wrap gap-2">
        <input aria-label="Month" type="month" className={field} value={month} onChange={(e) => setMonth(e.target.value)} />
        <select aria-label="Kind of discount" className={field} value={type} onChange={(e) => setType(e.target.value as ScheduledDiscount["discountType"])}>
          <option value="PERCENT">Percent off</option>
          <option value="FIXED">Rupees off</option>
        </select>
        <input aria-label="Discount" placeholder="Discount" type="number" min={0} className={`${field} w-28`} value={value} onChange={(e) => setValue(e.target.value)} />
        <input aria-label="Reason" placeholder="Reason" className={field} value={why} onChange={(e) => setWhy(e.target.value)} />
        <button type="button" className={button} disabled={busy || !month || !(Number(value) > 0) || !why.trim()} onClick={add}>Schedule</button>
      </div>
      {rows.length === 0 && <p className="text-sm text-slate-500">No discounts scheduled.</p>}
      {rows.map((d) => (
        <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-sm">
          <span className={d.cancelled ? "text-slate-400 line-through" : ""}>
            <b>{d.billingMonth}</b> · {d.discountType === "PERCENT" ? `${d.discountValue}% off` : `${rupees(d.discountValue)} off`} · {d.reason}
          </span>
          {!d.cancelled && (
            <button type="button" className={quiet} disabled={busy} onClick={() => change(() => billingRulesService.cancelDiscount(d.id), "Cancelled.")}>Cancel</button>
          )}
        </div>
      ))}
    </section>
  );
}

export function Advances() {
  const { rows, message, busy, change } = useList<Advance>(billingRulesService.advances, "Could not load the advances.");
  const [amounts, setAmounts] = useState<Record<number, string>>({});

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Advances held</h2>
      <p className="text-xs text-slate-500">
        Money marked for maintenance is used on maintenance bills first and cannot be spent on bookings or meter top-ups.
      </p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {rows.length === 0 && <p className="text-sm text-slate-500">No resident has an advance.</p>}
      {rows.map((a) => (
        <div key={a.residentId} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-sm">
          <span>
            <b>{a.name ?? `Resident ${a.residentId}`}</b>
            {a.flat ? ` · ${a.flat}` : ""} · {rupees(a.total)} held: {rupees(a.maintenance)} maintenance, {rupees(a.general)} general
          </span>
          <span className="flex gap-2">
            <input
              aria-label={`Maintenance amount for ${a.name ?? a.residentId}`}
              type="number"
              min={0}
              max={a.total}
              placeholder="For maintenance"
              className={`${field} w-36`}
              value={amounts[a.residentId] ?? ""}
              onChange={(e) => setAmounts({ ...amounts, [a.residentId]: e.target.value })}
            />
            <button
              type="button"
              className={quiet}
              disabled={busy || (amounts[a.residentId] ?? "") === ""}
              onClick={() => change(() => billingRulesService.keepForMaintenance(a.residentId, Number(amounts[a.residentId])), "Saved.")}
            >
              Set
            </button>
          </span>
        </div>
      ))}
    </section>
  );
}

export function BulkCredits() {
  const [csv, setCsv] = useState("");
  const [preview, setPreview] = useState<CreditPreview>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<void>, failed: string) => {
    setBusy(true);
    try {
      await work();
    } catch (e) {
      setMessage(reason(e, failed));
    } finally {
      setBusy(false);
    }
  };

  const pick = (file: File | undefined) => {
    if (!file) return;
    void run(async () => {
      const text = await file.text();
      setCsv(text);
      setPreview(await billingRulesService.previewCredits(text));
      setMessage("");
    }, "Could not read that file.");
  };

  const upload = () =>
    run(async () => {
      const done = await billingRulesService.uploadCredits(csv);
      setPreview(undefined);
      setMessage(`${done.valid} credit notes created, ${rupees(done.total)} in all. Apply each to a bill under Credit notes.`);
    }, "Could not upload.");

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Credit many flats at once</h2>
      <p className="text-xs text-slate-500">
        A CSV with three columns: flat, amount, reason. You see every row first; one credit note is created per row, or none if any row has a problem.
        Nothing owed changes until a note is applied to a bill.
      </p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <input aria-label="Credit file" type="file" accept=".csv,text/csv" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} />
      {preview && (
        <>
          <p className="text-sm">
            {preview.valid} ready, {preview.invalid} with problems · {rupees(preview.total)}
            {preview.alreadyUploaded && <b className="text-rose-600"> · This file was already uploaded.</b>}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500"><th>Row</th><th>Flat</th><th>Resident</th><th>Amount</th><th>Reason</th><th>Problem</th></tr>
              </thead>
              <tbody>
                {preview.rows.map((r) => (
                  <tr key={r.line} className="border-t border-slate-100">
                    <td className="py-1">{r.line}</td><td>{r.flat}</td><td>{r.name ?? "—"}</td>
                    <td>{r.amount === null ? "—" : rupees(r.amount)}</td><td>{r.reason}</td>
                    <td className="text-rose-600">{r.error ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" className={button} disabled={busy || preview.invalid > 0 || preview.alreadyUploaded} onClick={upload}>
            Create {preview.valid} credit notes
          </button>
        </>
      )}
    </section>
  );
}
