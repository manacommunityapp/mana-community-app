import { useCallback, useEffect, useState } from "react";
import {
  gateOpsService,
  type AmenityEntry,
  type GroupEntry,
  type InsideVisitor,
} from "../../../services/security/gateOpsService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-50";

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

function useRunner() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    setMessage("");
    try {
      await work();
      if (done) setMessage(done);
    } catch (e) {
      setMessage(reason(e, "That could not be done."));
    } finally {
      setBusy(false);
    }
  };
  return { message, setMessage, busy, run };
}

/** A group of guests who arrive together: the guard looks the group up by its code and lets each person in. */
export function GroupArrivals() {
  const [code, setCode] = useState("");
  const [group, setGroup] = useState<GroupEntry>();
  const { message, busy, run } = useRunner();

  return (
    <div className="space-y-4">
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <section className={card}>
        <h2 className="text-sm font-bold">Look up a group</h2>
        <div className="flex gap-2">
          <input aria-label="Group code" className={field} placeholder="Group code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          <button type="button" className={button} disabled={busy || !code.trim()}
            onClick={() => run(async () => setGroup(await gateOpsService.lookupGroup(code)))}>
            Look up
          </button>
        </div>
      </section>
      {group && (
        <section className={card}>
          <h2 className="text-sm font-bold">{group.title}</h2>
          <p className="text-sm text-slate-600">
            {[group.hostName, group.flatNumber].filter(Boolean).join(" · ")} · {group.checkedInCount} of {group.totalGuests} arrived
            {group.eventDate ? ` · ${group.eventDate}` : ""}
          </p>
          {group.guests.map((guest) => (
            <div key={guest.id} className="flex items-center gap-3 border-t border-slate-100 pt-3 text-sm">
              <div className="flex-1">
                <p className="font-semibold">{guest.name}</p>
                {guest.vehicleNumber && <p className="text-xs text-slate-500">{guest.vehicleNumber}</p>}
              </div>
              {guest.checkedIn ? (
                <span className="text-emerald-700 font-semibold">Inside</span>
              ) : (
                <button type="button" className={button} disabled={busy || group.status !== "ACTIVE"}
                  onClick={() => run(async () => setGroup(await gateOpsService.admitGroupGuest(group.inviteId, guest.id)), "Guest let in.")}>
                  Let in
                </button>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

/** Visitors who passed the main gate and are now confirmed at the tower lobby. */
export function TowerCheck() {
  const [waiting, setWaiting] = useState<InsideVisitor[]>([]);
  const [filter, setFilter] = useState("");
  const { message, setMessage, busy, run } = useRunner();
  const load = useCallback(
    (flat?: string) => gateOpsService.awaitingTower(flat).then(setWaiting),
    [],
  );
  useEffect(() => {
    load().catch((e) => setMessage(reason(e, "Could not load visitors.")));
  }, [load, setMessage]);

  return (
    <div className="space-y-4">
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <section className={card}>
        <div className="flex flex-wrap gap-2">
          <input aria-label="Flat or tower" className={field} placeholder="Flat or tower, for example A-" value={filter} onChange={(e) => setFilter(e.target.value)} />
          <button type="button" className={quiet} disabled={busy} onClick={() => run(() => load(filter))}>Refresh</button>
        </div>
        {waiting.length === 0 && <p className="text-sm text-slate-500">Nobody is waiting for the tower check.</p>}
        {waiting.map((v) => (
          <div key={v.id} className="flex items-center gap-3 border-t border-slate-100 pt-3 text-sm">
            <div className="flex-1">
              <p className="font-semibold">{v.visitorName}</p>
              <p className="text-xs text-slate-500">{[v.flatNumber, v.vehicleNumber].filter(Boolean).join(" · ")}</p>
            </div>
            <button type="button" className={button} disabled={busy}
              onClick={() => run(async () => { await gateOpsService.confirmAtTower(v.id); await load(filter); }, "Visitor confirmed at the tower.")}>
              Arrived
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}

/** The guard at an amenity: today's bookings, with entry and exit by booking number. */
export function AmenityDesk() {
  const [bookings, setBookings] = useState<AmenityEntry[]>([]);
  const [code, setCode] = useState("");
  const { message, setMessage, busy, run } = useRunner();
  const load = useCallback(() => gateOpsService.amenityToday().then(setBookings), []);
  useEffect(() => {
    load().catch((e) => setMessage(reason(e, "Could not load bookings.")));
  }, [load, setMessage]);

  return (
    <div className="space-y-4">
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <section className={card}>
        <h2 className="text-sm font-bold">Find a booking</h2>
        <div className="flex gap-2">
          <input aria-label="Booking number" className={field} placeholder="Booking number" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          <button type="button" className={button} disabled={busy || !code.trim()}
            onClick={() => run(async () => {
              const found = await gateOpsService.amenityLookup(code);
              setBookings((list) => [found, ...list.filter((b) => b.id !== found.id)]);
            })}>
            Look up
          </button>
        </div>
      </section>
      <section className={card}>
        <h2 className="text-sm font-bold">Today</h2>
        {bookings.length === 0 && <p className="text-sm text-slate-500">No bookings today.</p>}
        {bookings.map((b) => (
          <div key={b.id} className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-sm">
            <div className="flex-1 min-w-48">
              <p className="font-semibold">{b.resourceName} · {b.startTime.slice(0, 5)}–{b.endTime.slice(0, 5)}</p>
              <p className="text-xs text-slate-500">
                {[b.bookedBy, b.flatNumber, b.guests ? `${b.guests} people` : null, b.bookingNumber].filter(Boolean).join(" · ")}
              </p>
              {b.holdReason && <p className="text-xs font-semibold text-amber-700">{b.holdReason}</p>}
            </div>
            {b.status === "CHECKED_IN" ? (
              <button type="button" className={quiet} disabled={busy}
                onClick={() => run(async () => { await gateOpsService.amenityCheckOut(b.bookingNumber); await load(); }, "Checked out.")}>
                Check out
              </button>
            ) : (
              <button type="button" className={button} disabled={busy || !b.mayEnter}
                onClick={() => run(async () => { await gateOpsService.amenityCheckIn(b.bookingNumber); await load(); }, "Let in.")}>
                Let in
              </button>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
