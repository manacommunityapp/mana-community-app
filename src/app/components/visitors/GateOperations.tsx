import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { VIEW_ADMIN, MANAGE_GATE } from "../../../constants/permissions";
import {
  gateOpsService,
  UTILITY_VEHICLE_TYPES,
  type MaterialPass,
  type PatrolCheckpointSetup,
  type UtilityVehicle,
  type UtilityVehicleLog,
} from "../../../services/security/gateOpsService";
import { AmenityDesk, GroupArrivals, TowerCheck } from "./GateDesk";
import { AttendanceZone, ParkingLimit } from "./AttendanceZone";

type Tab = "material" | "vehicles" | "checkpoints" | "groups" | "tower" | "amenity" | "zone";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-50";
const today = () => new Date().toISOString().slice(0, 10);
const label = (value: string) => value.replace(/_/g, " ").toLowerCase();

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function GateOperations() {
  const { hasPermission } = useAuth();
  const manager = hasPermission(VIEW_ADMIN);
  const staff = manager || hasPermission(MANAGE_GATE);
  const [tab, setTab] = useState<Tab>("material");
  const tabs: { id: Tab; name: string; show: boolean }[] = [
    { id: "material", name: "Goods in and out", show: true },
    { id: "groups", name: "Group arrivals", show: staff },
    { id: "tower", name: "Tower check", show: staff },
    { id: "amenity", name: "Amenity desk", show: staff },
    { id: "vehicles", name: "Service vehicles", show: staff },
    { id: "checkpoints", name: "Patrol checkpoints", show: manager },
    { id: "zone", name: "Zone & parking", show: manager },
  ];

  return (
    <div className="space-y-4 p-4 sm:p-6 max-w-5xl mx-auto">
      <h1 className="text-xl font-bold text-slate-900">Gate operations</h1>
      <div className="flex flex-wrap gap-2">
        {tabs.filter((t) => t.show).map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={tab === t.id ? button : quiet}>
            {t.name}
          </button>
        ))}
      </div>
      {tab === "material" && <MaterialPasses manager={manager} />}
      {tab === "groups" && staff && <GroupArrivals />}
      {tab === "tower" && staff && <TowerCheck />}
      {tab === "amenity" && staff && <AmenityDesk />}
      {tab === "vehicles" && staff && <ServiceVehicles />}
      {tab === "checkpoints" && manager && <Checkpoints />}
      {tab === "zone" && manager && (
        <div className="space-y-4">
          <AttendanceZone />
          <ParkingLimit />
        </div>
      )}
    </div>
  );
}

function MaterialPasses({ manager }: { manager: boolean }) {
  const [passes, setPasses] = useState<MaterialPass[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ direction: "OUT", description: "", items: "", vehicleNumber: "", carrierName: "", carrierPhone: "", expectedDate: today() });

  const load = useCallback(
    () => gateOpsService.materialPasses().then(setPasses).catch((e) => setMessage(reason(e, "Could not load gate passes."))),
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
        <h2 className="text-sm font-bold">Ask for a gate pass</h2>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Direction" className={field} value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value })}>
            <option value="OUT">Going out</option>
            <option value="IN">Coming in</option>
          </select>
          <input aria-label="Date" type="date" min={today()} className={field} value={form.expectedDate} onChange={(e) => setForm({ ...form, expectedDate: e.target.value })} />
          <input aria-label="What is it" className={`${field} flex-1 min-w-48`} placeholder="What is being moved" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <textarea aria-label="Items" className={`${field} w-full`} rows={2} placeholder="Items, one per line (optional)" value={form.items} onChange={(e) => setForm({ ...form, items: e.target.value })} />
        <div className="flex flex-wrap gap-2">
          <input aria-label="Vehicle number" className={field} placeholder="Vehicle number" value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} />
          <input aria-label="Carrier name" className={field} placeholder="Carrier name" value={form.carrierName} onChange={(e) => setForm({ ...form, carrierName: e.target.value })} />
          <input aria-label="Carrier phone" className={field} placeholder="Carrier phone" value={form.carrierPhone} onChange={(e) => setForm({ ...form, carrierPhone: e.target.value })} />
        </div>
        <button type="button" className={button} disabled={busy || !form.description.trim()}
          onClick={() => run(async () => {
            await gateOpsService.requestMaterialPass({
              direction: form.direction as "IN" | "OUT", description: form.description.trim(), items: form.items.trim() || undefined,
              vehicleNumber: form.vehicleNumber.trim() || undefined, carrierName: form.carrierName.trim() || undefined,
              carrierPhone: form.carrierPhone.trim() || undefined, expectedDate: form.expectedDate,
            });
            setForm({ ...form, description: "", items: "", vehicleNumber: "", carrierName: "", carrierPhone: "" });
          }, "Pass requested.")}>
          Ask for pass
        </button>
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">Gate passes</h2>
        {passes.length === 0 && <p className="text-sm text-slate-500">No gate passes yet.</p>}
        {passes.map((p) => (
          <div key={p.id} className="border-t border-slate-100 pt-3 text-sm space-y-1">
            <p className="font-semibold">
              {p.direction === "OUT" ? "Out" : "In"} · {p.description} <span className="text-slate-500 font-normal">· {p.expectedDate} · {label(p.status)}</span>
            </p>
            <p className="text-slate-500">{[p.requestedByName, p.flatNumber && `Flat ${p.flatNumber}`, p.vehicleNumber, p.carrierName].filter(Boolean).join(" · ")}</p>
            {p.items && <p className="whitespace-pre-line text-slate-600">{p.items}</p>}
            {p.passCode && p.status === "APPROVED" && <p>Show this code at the gate: <strong className="font-mono tracking-widest">{p.passCode}</strong></p>}
            {p.decisionNote && <p className="text-slate-500">Note: {p.decisionNote}</p>}
            {p.status === "CLEARED" && <p className="text-emerald-700">Let through by {p.clearedBy}{p.gate ? ` at ${p.gate}` : ""}.</p>}
            <div className="flex gap-2 pt-1">
              {manager && p.status === "REQUESTED" && (
                <>
                  <button type="button" className={button} disabled={busy} onClick={() => run(() => gateOpsService.decideMaterialPass(p.id, true), "Approved.")}>Approve</button>
                  <button type="button" className={quiet} disabled={busy} onClick={() => run(() => gateOpsService.decideMaterialPass(p.id, false), "Rejected.")}>Reject</button>
                </>
              )}
              {(p.status === "REQUESTED" || p.status === "APPROVED") && (
                <button type="button" className={quiet} disabled={busy} onClick={() => run(() => gateOpsService.cancelMaterialPass(p.id), "Cancelled.")}>Cancel</button>
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function ServiceVehicles() {
  const [inside, setInside] = useState<UtilityVehicle[]>([]);
  const [log, setLog] = useState<UtilityVehicleLog>({ entries: [], totals: [] });
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ vehicleType: "WATER_TANKER", vehicleNumber: "", driverName: "", quantity: "", unit: "" });

  const load = useCallback(async () => {
    try {
      const [now, history] = await Promise.all([gateOpsService.vehiclesInside(), gateOpsService.vehicleLog(from, to)]);
      setInside(now);
      setLog(history);
    } catch (e) {
      setMessage(reason(e, "Could not load the vehicle log."));
    }
  }, [from, to]);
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
        <h2 className="text-sm font-bold">Log a vehicle in</h2>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Vehicle type" className={field} value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}>
            {UTILITY_VEHICLE_TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}
          </select>
          <input aria-label="Vehicle number" className={field} placeholder="Vehicle number" value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} />
          <input aria-label="Driver" className={field} placeholder="Driver" value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} />
          <input aria-label="Quantity" type="number" min={0} className={`${field} w-28`} placeholder="Quantity" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          <input aria-label="Unit" className={`${field} w-28`} placeholder="Unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          <button type="button" className={button} disabled={busy || !form.vehicleNumber.trim()}
            onClick={() => run(async () => {
              await gateOpsService.logVehicleEntry({
                vehicleType: form.vehicleType, vehicleNumber: form.vehicleNumber.trim(), driverName: form.driverName.trim() || undefined,
                quantity: form.quantity ? Number(form.quantity) : undefined, unit: form.unit.trim() || undefined,
              });
              setForm({ ...form, vehicleNumber: "", driverName: "", quantity: "", unit: "" });
            }, "Vehicle logged in.")}>
            Log in
          </button>
        </div>
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">Inside now</h2>
        {inside.length === 0 && <p className="text-sm text-slate-500">No service vehicles inside.</p>}
        {inside.map((v) => (
          <div key={v.id} className="flex items-center justify-between border-t border-slate-100 pt-2 text-sm">
            <span><strong>{v.vehicleNumber}</strong> · {label(v.vehicleType)}{v.driverName ? ` · ${v.driverName}` : ""} · since {new Date(v.enteredAt).toLocaleTimeString()}</span>
            <button type="button" className={quiet} disabled={busy} onClick={() => run(() => gateOpsService.logVehicleExit(v.id), "Vehicle logged out.")}>Log out</button>
          </div>
        ))}
      </section>

      <section className={card}>
        <div className="flex flex-wrap items-end gap-2">
          <h2 className="text-sm font-bold mr-auto">Log</h2>
          <input aria-label="From" type="date" className={field} value={from} onChange={(e) => setFrom(e.target.value)} />
          <input aria-label="To" type="date" className={field} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        {log.totals.length > 0 && (
          <p className="text-xs font-semibold">
            {log.totals.map((t) => `${label(t.vehicleType)}: ${t.visits} visit${t.visits === 1 ? "" : "s"}${t.quantity ? `, ${t.quantity}` : ""}`).join("   ")}
          </p>
        )}
        {log.entries.length === 0 ? <p className="text-sm text-slate-500">Nothing logged for this period.</p> : (
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400"><tr><th className="py-1 pr-3">In</th><th className="pr-3">Out</th><th className="pr-3">Vehicle</th><th className="pr-3">Type</th><th className="pr-3">Driver</th><th>Quantity</th></tr></thead>
            <tbody>
              {log.entries.map((v) => (
                <tr key={v.id} className="border-t border-slate-100">
                  <td className="py-1.5 pr-3">{new Date(v.enteredAt).toLocaleString()}</td>
                  <td className="pr-3">{v.exitedAt ? new Date(v.exitedAt).toLocaleTimeString() : "inside"}</td>
                  <td className="pr-3">{v.vehicleNumber}</td>
                  <td className="pr-3">{label(v.vehicleType)}</td>
                  <td className="pr-3">{v.driverName ?? ""}</td>
                  <td>{v.quantity ?? ""} {v.unit ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function Checkpoints() {
  const [list, setList] = useState<PatrolCheckpointSetup[]>([]);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () => gateOpsService.checkpoints().then(setList).catch((e) => setMessage(reason(e, "Could not load checkpoints."))),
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
        <h2 className="text-sm font-bold">Add a checkpoint</h2>
        <div className="flex flex-wrap gap-2">
          <input aria-label="Checkpoint name" className={field} placeholder="Name, e.g. Tower A lobby" value={name} onChange={(e) => setName(e.target.value)} />
          <input aria-label="Checkpoint location" className={field} placeholder="Where (optional)" value={location} onChange={(e) => setLocation(e.target.value)} />
          <button type="button" className={button} disabled={busy || !name.trim()}
            onClick={() => run(async () => { await gateOpsService.addCheckpoint(name.trim(), location.trim()); setName(""); setLocation(""); }, "Checkpoint added.")}>
            Add
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Each checkpoint gets a tag code. Put it on a QR label or write it to an NFC tag; a guard checks in by scanning it in the Mana app.
          A new tag code makes the old label useless.
        </p>
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">Checkpoints</h2>
        {list.length === 0 && <p className="text-sm text-slate-500">No checkpoints yet.</p>}
        {list.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-sm">
            <span>
              <strong>{c.name}</strong>{c.location ? ` · ${c.location}` : ""}{!c.active ? " · switched off" : ""}
              <br /><span className="font-mono text-xs text-slate-500">{c.qrCode}</span>
            </span>
            <span className="flex gap-2">
              <button type="button" className={quiet} disabled={busy} onClick={() => run(() => gateOpsService.setCheckpointActive(c.id, !c.active), c.active ? "Switched off." : "Switched on.")}>
                {c.active ? "Switch off" : "Switch on"}
              </button>
              <button type="button" className={quiet} disabled={busy} onClick={() => run(() => gateOpsService.renewCheckpointTag(c.id), "New tag code made. Reprint the label.")}>New tag code</button>
              <button type="button" className={quiet} disabled={busy}
                onClick={() => run(async () => {
                  const url = await gateOpsService.checkpointLabelUrl(c.id);
                  const sheet = window.open("", "_blank", "width=480,height=620");
                  if (!sheet) throw new Error("Allow pop-ups to print the label.");
                  const safe = (text: string) => text.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
                  sheet.document.write(`<title>${safe(c.name)}</title><body style="font-family:sans-serif;text-align:center"><h2>${safe(c.name)}</h2><p>${safe(c.location ?? "")}</p><img src="${url}" width="360" height="360" alt="Checkpoint tag"></body>`);
                  sheet.document.close();
                  const tag = sheet.document.querySelector("img");
                  if (tag?.complete) sheet.print();
                  else tag?.addEventListener("load", () => sheet.print(), { once: true });
                }, "Label opened. Print it and fix it at the checkpoint.")}>Print label</button>
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
