import { useEffect, useState } from "react";
import { resourceBookingService, type ResourceSlotSetting } from "../../../../services/bookings/bookingService";
import type { ResourceResponse } from "../../../../types/booking";

const card = "bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-5 space-y-3";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-50";
const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

type Row = { dayOfWeek: string; startTime: string; endTime: string; label: string };

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Slots set by hand for one amenity, such as 6-7 am and 7-9 am. With none set, equal slots are made from opening to closing. */
export function ResourceSlotsAdmin() {
  const [resources, setResources] = useState<ResourceResponse[]>([]);
  const [resourceId, setResourceId] = useState<number>();
  const [rows, setRows] = useState<Row[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    resourceBookingService.getResources().then(setResources).catch((e) => setMessage(reason(e, "Could not load the amenities.")));
  }, []);

  const choose = async (id: number | undefined) => {
    setResourceId(id);
    setRows([]);
    if (!id) return;
    try {
      const existing = await resourceBookingService.getSlotSettings(id);
      setRows(existing.map((s) => ({ dayOfWeek: s.dayOfWeek ?? "", startTime: s.startTime.slice(0, 5), endTime: s.endTime.slice(0, 5), label: s.label ?? "" })));
      setMessage(existing.length === 0 ? "No hand-set slots: equal slots are made from opening to closing time." : "");
    } catch (e) {
      setMessage(reason(e, "Could not load the slots."));
    }
  };

  const update = (index: number, patch: Partial<Row>) => setRows((all) => all.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const save = async () => {
    if (!resourceId) return;
    setBusy(true);
    try {
      const saved = await resourceBookingService.setSlotSettings(resourceId, rows.map((r): Omit<ResourceSlotSetting, "id"> => ({
        dayOfWeek: r.dayOfWeek || null, startTime: r.startTime, endTime: r.endTime, label: r.label || null,
      })));
      setMessage(saved.length === 0 ? "Hand-set slots removed. Equal slots will be used." : `${saved.length} slots saved. Residents can now book only these.`);
    } catch (e) {
      setMessage(reason(e, "That could not be saved."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="text-base font-bold">Slots set by hand</h2>
      <p className="text-xs text-slate-500">Use this when slots are not all the same length, for example a gym with 6-7 am, 7-8 am and a long 6-9 pm slot. Once set, only these can be booked.</p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <select aria-label="Amenity" className={field} value={resourceId ?? ""} onChange={(e) => void choose(e.target.value ? Number(e.target.value) : undefined)}>
        <option value="">Choose an amenity…</option>
        {resources.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
      {resourceId && (
        <>
          {rows.map((r, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <select aria-label={`Day for slot ${i + 1}`} className={field} value={r.dayOfWeek} onChange={(e) => update(i, { dayOfWeek: e.target.value })}>
                <option value="">Every day</option>
                {DAYS.map((d) => <option key={d} value={d}>{d.charAt(0) + d.slice(1).toLowerCase()}</option>)}
              </select>
              <input aria-label={`Start of slot ${i + 1}`} type="time" className={field} value={r.startTime} onChange={(e) => update(i, { startTime: e.target.value })} />
              <input aria-label={`End of slot ${i + 1}`} type="time" className={field} value={r.endTime} onChange={(e) => update(i, { endTime: e.target.value })} />
              <input aria-label={`Name of slot ${i + 1}`} className={field} placeholder="Name (optional)" value={r.label} onChange={(e) => update(i, { label: e.target.value })} />
              <button type="button" className={quiet} onClick={() => setRows((all) => all.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
          <div className="flex gap-2">
            <button type="button" className={quiet} onClick={() => setRows((all) => [...all, { dayOfWeek: "", startTime: "06:00", endTime: "07:00", label: "" }])}>Add a slot</button>
            <button type="button" className={button} disabled={busy || rows.some((r) => !r.startTime || !r.endTime)} onClick={save}>Save slots</button>
          </div>
        </>
      )}
    </section>
  );
}
