import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { VIEW_ADMIN } from "../../../constants/permissions";
import { resourceBookingService } from "../../../services/bookings/bookingService";
import { amenityAccessService, type AmenityBlock, type BookingInvite, type InviteView } from "../../../services/bookings/amenityAccessService";
import { userService } from "../../../services/common/userService";
import type { ResourceBookingResponse, ResourceResponse } from "../../../types/booking";
import type { UserResponse } from "../../../types/api";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-50";

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Invitations to share a booking, and for the office the list of residents stopped from booking. */
export default function AmenityAccessPage() {
  const { user, hasPermission } = useAuth();
  const office = hasPermission(VIEW_ADMIN);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<InviteView[]>([]);
  const [bookings, setBookings] = useState<ResourceBookingResponse[]>([]);
  const [neighbours, setNeighbours] = useState<UserResponse[]>([]);
  const [resources, setResources] = useState<ResourceResponse[]>([]);
  const [blocks, setBlocks] = useState<AmenityBlock[]>([]);
  const [chosenBooking, setChosenBooking] = useState("");
  const [chosenPeople, setChosenPeople] = useState<number[]>([]);
  const [sent, setSent] = useState<BookingInvite[]>([]);
  const [form, setForm] = useState({ residentId: "", resourceId: "", reason: "", until: "", wholeFlat: false });

  const load = useCallback(async () => {
    try {
      setMine(await amenityAccessService.mine());
      const upcoming = (await resourceBookingService.getMyBookings()).filter(
        (b) => (b.status === "CONFIRMED" || b.status === "PENDING") && b.bookingDate >= new Date().toISOString().slice(0, 10),
      );
      setBookings(upcoming);
      const communityId = Number(user?.communityId);
      if (Number.isFinite(communityId) && communityId > 0) {
        setNeighbours((await userService.getCommunityUsers(communityId)).filter((u) => u.id !== Number(user?.userId)));
      }
      if (office) {
        setBlocks(await amenityAccessService.blocks());
        setResources(await resourceBookingService.getResources());
      }
    } catch (e) {
      setMessage(reason(e, "Could not load this page."));
    }
  }, [office, user?.communityId, user?.userId]);
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!chosenBooking) {
      setSent([]);
      return;
    }
    amenityAccessService.forBooking(Number(chosenBooking)).then(setSent).catch(() => setSent([]));
  }, [chosenBooking]);

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      setMessage(done);
      await load();
      return true;
    } catch (e) {
      setMessage(reason(e, "That could not be done."));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-6 max-w-3xl mx-auto">
      <h1 className="text-xl font-bold text-slate-900">Amenity invitations and access</h1>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}

      <section className={card}>
        <h2 className="text-sm font-bold">Invitations to you</h2>
        {mine.length === 0 && <p className="text-sm text-slate-500">Nobody has invited you to a booking.</p>}
        {mine.map(({ invite, amenity, bookingDate, startTime, endTime, host }) => (
          <div key={invite.id} className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 text-sm">
            <span className="mr-auto">
              <strong>{amenity}</strong> on {bookingDate}, {startTime.slice(0, 5)} to {endTime.slice(0, 5)}, hosted by {host}
              <span className="text-slate-500"> · {invite.status.toLowerCase()}</span>
            </span>
            {invite.status === "INVITED" && (
              <>
                <button type="button" className={button} disabled={busy} onClick={() => run(() => amenityAccessService.respond(invite.id, true), "You are going.")}>Accept</button>
                <button type="button" className={quiet} disabled={busy} onClick={() => run(() => amenityAccessService.respond(invite.id, false), "Declined.")}>Decline</button>
              </>
            )}
          </div>
        ))}
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">Invite neighbours to your booking</h2>
        {bookings.length === 0 ? <p className="text-sm text-slate-500">You have no upcoming bookings.</p> : (
          <>
            <select aria-label="Your booking" className={field} value={chosenBooking} onChange={(e) => setChosenBooking(e.target.value)}>
              <option value="">Choose a booking</option>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>{b.resourceName} · {b.bookingDate} · {b.startTime.slice(0, 5)}</option>
              ))}
            </select>
            {sent.length > 0 && (
              <p className="text-xs text-slate-600">
                Invited: {sent.map((i) => `${i.inviteeName} (${i.status.toLowerCase()})`).join(", ")}
              </p>
            )}
            {chosenBooking && (
              <>
                <div className="max-h-48 overflow-y-auto grid sm:grid-cols-2 gap-1">
                  {neighbours.map((n) => (
                    <label key={n.id} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={chosenPeople.includes(n.id)}
                        onChange={(e) => setChosenPeople(e.target.checked ? [...chosenPeople, n.id] : chosenPeople.filter((id) => id !== n.id))} />
                      {n.fullName}{n.flatNo ? ` · ${n.flatNo}` : ""}
                    </label>
                  ))}
                </div>
                <button type="button" className={button} disabled={busy || chosenPeople.length === 0}
                  onClick={async () => {
                    const ok = await run(() => amenityAccessService.invite(Number(chosenBooking), chosenPeople), "Invitations sent.");
                    if (ok) {
                      setChosenPeople([]);
                      amenityAccessService.forBooking(Number(chosenBooking)).then(setSent).catch(() => undefined);
                    }
                  }}>
                  Send invitations
                </button>
              </>
            )}
          </>
        )}
      </section>

      {office && (
        <section className={card}>
          <h2 className="text-sm font-bold">Residents blocked from booking</h2>
          <div className="flex flex-wrap gap-2">
            <select aria-label="Resident" className={field} value={form.residentId} onChange={(e) => setForm({ ...form, residentId: e.target.value })}>
              <option value="">Resident</option>
              {neighbours.map((n) => <option key={n.id} value={n.id}>{n.fullName}{n.flatNo ? ` · ${n.flatNo}` : ""}</option>)}
            </select>
            <select aria-label="Amenity" className={field} value={form.resourceId} onChange={(e) => setForm({ ...form, resourceId: e.target.value })}>
              <option value="">Every amenity</option>
              {resources.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <input aria-label="Until" type="date" className={field} value={form.until} onChange={(e) => setForm({ ...form, until: e.target.value })} />
            <input aria-label="Reason" className={`${field} flex-1 min-w-48`} placeholder="Reason (they are shown this)" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.wholeFlat} onChange={(e) => setForm({ ...form, wholeFlat: e.target.checked })} />
            Block everyone in the same flat
          </label>
          <button type="button" className={button} disabled={busy || !form.residentId || !form.reason.trim()}
            onClick={async () => {
              const ok = await run(() => amenityAccessService.block({
                residentId: Number(form.residentId), wholeFlat: form.wholeFlat, resourceId: form.resourceId ? Number(form.resourceId) : undefined,
                reason: form.reason.trim(), until: form.until || undefined,
              }), "Block added.");
              if (ok) setForm({ residentId: "", resourceId: "", reason: "", until: "", wholeFlat: false });
            }}>
            Block
          </button>
          {blocks.length === 0 && <p className="text-sm text-slate-500">Nobody is blocked.</p>}
          {blocks.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 text-sm">
              <span className="mr-auto">
                <strong>{b.residentName}</strong>{b.flatNo ? ` (${b.tower ? `${b.tower} ` : ""}${b.flatNo})` : ""}{b.wholeFlat ? ", whole flat" : ""} · {b.resourceName ?? "every amenity"}
                {b.blockedUntil ? ` · until ${b.blockedUntil}` : ""} · {b.reason}{b.liftedAt ? " · lifted" : ""}
              </span>
              {!b.liftedAt && <button type="button" className={quiet} disabled={busy} onClick={() => run(() => amenityAccessService.lift(b.id), "Block lifted.")}>Lift</button>}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
