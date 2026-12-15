import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Loader2, RefreshCw, Sparkles, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { sportsEventService } from "../../../services/sports/sportsEventService";
import type { PartnerPoolEntry, PartnerRequest } from "../../../types/api";
import type { RegistrationListItem } from "../../../services/sports/sportsScheduleService";

interface SportsPartnerHubProps {
  registrations: RegistrationListItem[];
  currentUserId?: number | null;
  onChanged?: () => void;
}

const isDoubles = (format?: string | null) =>
  !!format && /(DOUBLES?|PAIRS?|2\s*V\s*2)/i.test(format);

const statusTone = (status: PartnerRequest["status"]) =>
  status === "ACCEPTED"
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : status === "DECLINED" || status === "EXPIRED"
    ? "bg-rose-50 text-rose-700 border-rose-200"
    : status === "CANCELLED"
    ? "bg-slate-50 text-slate-600 border-slate-200"
    : "bg-amber-50 text-amber-700 border-amber-200";

/**
 * Player-facing open partner pool: opt solo doubles entries in and out,
 * browse who else is looking, and accept/decline/cancel pairing requests.
 */
export function SportsPartnerHub({ registrations, currentUserId, onChanged }: SportsPartnerHubProps) {
  const [requests, setRequests] = useState<PartnerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [expandedEventId, setExpandedEventId] = useState<number | null>(null);
  const [poolByEvent, setPoolByEvent] = useState<Record<number, PartnerPoolEntry[]>>({});
  const [poolLoading, setPoolLoading] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<number, string>>({});

  const doublesEntries = useMemo(
    () =>
      registrations.filter(
        (reg) =>
          isDoubles(reg.matchType || reg.format?.join(" ")) &&
          reg.eventId != null &&
          !reg.partnerUserId &&
          !reg.partnerName &&
          ["PENDING", "REGISTERED", "CONFIRMED"].includes(String(reg.status)),
      ),
    [registrations],
  );

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await sportsEventService.getMyPartnerRequests();
      setRequests(Array.isArray(rows) ? rows : []);
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const loadPool = useCallback(async (eventId: number) => {
    setPoolLoading(eventId);
    try {
      const rows = await sportsEventService.getOpenPartnerPool(eventId);
      setPoolByEvent((prev) => ({ ...prev, [eventId]: Array.isArray(rows) ? rows : [] }));
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Could not load the partner pool");
    } finally {
      setPoolLoading(null);
    }
  }, []);

  const togglePool = async (eventId: number) => {
    if (expandedEventId === eventId) {
      setExpandedEventId(null);
      return;
    }
    setExpandedEventId(eventId);
    await loadPool(eventId);
  };

  const refresh = async (eventId?: number) => {
    await loadRequests();
    if (eventId != null) await loadPool(eventId);
    onChanged?.();
    window.dispatchEvent(new CustomEvent("mana_registrations_updated"));
  };

  const setLooking = async (registration: RegistrationListItem, value: boolean) => {
    setBusyKey(`looking-${registration.id}`);
    try {
      await sportsEventService.setLookingForPartner(registration.id, value);
      toast.success(value ? "You're in the open partner pool." : "Removed from the open partner pool.");
      await refresh(registration.eventId ?? undefined);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Could not update partner search");
    } finally {
      setBusyKey(null);
    }
  };

  const askToPartner = async (entry: PartnerPoolEntry) => {
    setBusyKey(`ask-${entry.registrationId}`);
    try {
      await sportsEventService.createPartnerRequest({
        targetRegistrationId: entry.registrationId,
        message: drafts[entry.eventId ?? 0]?.trim() || undefined,
      });
      toast.success(`Partner request sent to ${entry.playerName}.`);
      if (entry.eventId != null) await refresh(entry.eventId);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Could not send partner request");
    } finally {
      setBusyKey(null);
    }
  };

  const respond = async (request: PartnerRequest, accept: boolean) => {
    let reason: string | undefined;
    if (!accept) {
      const entered = window.prompt("Optional reason for declining this partner request:");
      if (entered === null) return;
      reason = entered || undefined;
    }
    setBusyKey(`respond-${request.id}`);
    try {
      await sportsEventService.respondToPartnerRequest(request.id, accept, reason);
      toast.success(accept ? "Partner request accepted — you're paired!" : "Partner request declined");
      await refresh(request.eventId ?? undefined);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Could not respond to the request");
    } finally {
      setBusyKey(null);
    }
  };

  const cancel = async (request: PartnerRequest) => {
    setBusyKey(`cancel-${request.id}`);
    try {
      await sportsEventService.cancelPartnerRequest(request.id);
      toast.success("Partner request withdrawn");
      await refresh(request.eventId ?? undefined);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Could not cancel the request");
    } finally {
      setBusyKey(null);
    }
  };

  const incoming = requests.filter((request) => request.canRespond);
  const outgoing = requests.filter((request) => request.outgoing && request.status === "REQUESTED");

  if (doublesEntries.length === 0 && requests.length === 0) return null;

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-100 shadow-sm p-3 sm:p-4 space-y-3 text-left">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-indigo-600 text-white shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 m-0">Partner matching</h3>
            <p className="text-[11px] text-slate-500 m-0">Join the open pool, find another solo player, and manage requests.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => refresh(expandedEventId ?? undefined)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-50 transition cursor-pointer shrink-0"
          title="Refresh partner requests"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {incoming.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wide text-amber-700 m-0">
            Requests to partner with you ({incoming.length})
          </p>
          {incoming.map((request) => (
            <div key={request.id} className="rounded-xl border border-amber-200 bg-amber-50/60 p-2.5 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 m-0 truncate">
                    {request.requesterName}
                    {request.requesterFlatNumber ? <span className="text-slate-500 font-medium"> · {request.requesterFlatNumber}</span> : null}
                  </p>
                  <p className="text-[11px] text-slate-600 m-0 truncate">
                    {request.eventName}
                    {request.requesterGender ? ` · ${request.requesterGender}` : ""}
                  </p>
                  {request.message && <p className="text-[11px] text-slate-500 m-0 italic">"{request.message}"</p>}
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-bold shrink-0 ${statusTone(request.status)}`}>
                  {request.status}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyKey === `respond-${request.id}`}
                  onClick={() => respond(request, true)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 transition disabled:opacity-50 cursor-pointer"
                >
                  {busyKey === `respond-${request.id}` ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                  Accept
                </button>
                <button
                  type="button"
                  disabled={busyKey === `respond-${request.id}`}
                  onClick={() => respond(request, false)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-bold inline-flex items-center justify-center gap-1 transition disabled:opacity-50 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  Decline
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {outgoing.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500 m-0">
            Requests you sent ({outgoing.length})
          </p>
          {outgoing.map((request) => (
            <div key={request.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 m-0 truncate">{request.targetPlayerName}</p>
                <p className="text-[11px] text-slate-500 m-0 truncate">{request.eventName}</p>
              </div>
              <button
                type="button"
                disabled={busyKey === `cancel-${request.id}`}
                onClick={() => cancel(request)}
                className="text-[11px] font-bold text-rose-600 hover:text-rose-700 px-2 py-1 rounded-lg hover:bg-rose-50 transition disabled:opacity-50 cursor-pointer shrink-0"
              >
                {busyKey === `cancel-${request.id}` ? <Loader2 className="w-3 h-3 animate-spin" /> : "Withdraw"}
              </button>
            </div>
          ))}
        </div>
      )}

      {doublesEntries.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500 m-0">Your doubles entries</p>
          {doublesEntries.map((reg) => {
            const eventId = Number(reg.eventId);
            const isOpen = expandedEventId === eventId;
            const pool = poolByEvent[eventId] ?? [];
            const draft = drafts[eventId] ?? "";
            const looking = Boolean(reg.lookingForPartner);
            return (
              <div key={reg.id} className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-slate-50/60">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 m-0 truncate">{reg.eventName || "Doubles event"}</p>
                    <p className="text-[11px] text-slate-500 m-0 truncate">
                      {reg.categoryName || reg.sportName || "Doubles"}
                      {looking ? " · In the open pool" : " · No partner yet"}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey === `looking-${reg.id}`}
                    onClick={() => setLooking(reg, !looking)}
                    className={`shrink-0 text-[11px] font-bold px-2 py-1 rounded-lg border transition disabled:opacity-50 cursor-pointer ${
                      looking
                        ? "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100"
                        : "bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                    }`}
                  >
                    {busyKey === `looking-${reg.id}` ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : looking ? (
                      "Leave pool"
                    ) : (
                      "Look for partner"
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => togglePool(eventId)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {isOpen ? "Hide players looking" : "See players looking for a partner"}
                  </span>
                  <span className="text-slate-400">{isOpen ? "–" : "+"}</span>
                </button>

                {isOpen && (
                  <div className="px-2.5 pb-2.5 space-y-2">
                    {poolLoading === eventId ? (
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 py-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading players…
                      </div>
                    ) : pool.filter((entry) => entry.registrationId !== reg.id).length === 0 ? (
                      <p className="text-[11px] text-slate-500 m-0 py-1">
                        No other players are looking yet. Check back soon or invite someone directly.
                      </p>
                    ) : (
                      <>
                        <input
                          type="text"
                          value={draft}
                          onChange={(event) =>
                            setDrafts((prev) => ({ ...prev, [eventId]: event.target.value }))
                          }
                          placeholder="Optional message to include with your request"
                          className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-800 focus:border-indigo-500 outline-none"
                        />
                        {pool
                          .filter((entry) => entry.registrationId !== reg.id)
                          .map((entry) => (
                            <div
                              key={entry.registrationId}
                              className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-white px-2.5 py-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 m-0 truncate">
                                  {entry.playerName}
                                  {entry.flatNumber ? <span className="text-slate-500 font-medium"> · {entry.flatNumber}</span> : null}
                                </p>
                                <p className="text-[11px] text-slate-500 m-0 truncate">
                                  {[entry.categoryName, entry.gender, entry.age ? `${entry.age}y` : null]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={busyKey === `ask-${entry.registrationId}` || entry.requestSent}
                                onClick={() => askToPartner({ ...entry, eventId })}
                                className="shrink-0 px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition disabled:opacity-50 cursor-pointer"
                              >
                                {busyKey === `ask-${entry.registrationId}` ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <UserPlus className="w-3 h-3" />
                                )}
                                {entry.requestSent ? "Requested" : "Ask to partner"}
                              </button>
                            </div>
                          ))}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
