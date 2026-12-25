import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  QrCode,
  AlertCircle,
  X,
  Share2,
  Printer,
  ShieldCheck,
  Gift,
  RefreshCw,
} from 'lucide-react';
import { useEscapeKey } from '../../../hooks/useEscapeKey';
import { eventService } from '../../../services/events/eventService';

export interface GatePassRecord {
  id: string;
  category: string;
  eventTitle: string;
  primaryName: string;
  phone: string;
  email: string;
  city: string;
  gate: string;
  timeSlot: string;
  attendeesCount: number;
  qrCodeData: string;
  status: 'active' | 'scanned' | 'expired';
  scanTime?: string;
  prasadTokensCount?: number;
}

interface GatePassModalProps {
  isOpen: boolean;
  onClose: () => void;
  pass?: GatePassRecord;
  passes?: GatePassRecord[];
}

const EXCLUDED_REGISTRATION_STATUSES = new Set(['CANCELLED', 'REJECTED']);

export function mapRegistrationToGatePass(raw: any): GatePassRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const rawStatus = String(raw.status || '').toUpperCase();
  if (EXCLUDED_REGISTRATION_STATUSES.has(rawStatus)) return null;

  const id = String(raw.regCode || raw.passCode || raw.id || '').trim();
  if (!id) return null;

  const checkedIn = Boolean(raw.gateCheckedIn || raw.checkedIn || rawStatus === 'CHECKED_IN');
  const status: GatePassRecord['status'] = checkedIn
    ? 'scanned'
    : rawStatus === 'EXPIRED'
      ? 'expired'
      : 'active';

  const datePart = raw.eventDate || raw.poojaSlotDate || '';
  const timePart = raw.eventTime || raw.poojaSlotTime || raw.timeSlot || '';
  const timeSlot = [datePart, timePart].filter(Boolean).join(' • ') || 'Scheduled Event';

  return {
    id,
    category: String(raw.category || raw.activityType || raw.passType || 'event'),
    eventTitle: String(raw.activityTitle || raw.eventTitle || raw.eventName || 'Community Event'),
    primaryName: String(raw.participantName || raw.userName || raw.userFullName || 'Registered Attendee'),
    phone: String(raw.phone || raw.contactNumber || ''),
    email: String(raw.email || raw.userEmail || ''),
    city: String(raw.venue || raw.location || raw.city || ''),
    gate: String(raw.gate || raw.gateInfo || raw.venue || 'Check event desk at venue'),
    timeSlot,
    attendeesCount: Number(raw.devoteeCount ?? raw.membersCount ?? raw.attendeeCount ?? 1) || 1,
    qrCodeData: String(raw.qrCodeData || raw.encryptedToken || id),
    status,
    scanTime: raw.gateCheckedInAt || raw.checkedInAt || undefined,
    prasadTokensCount: raw.prasadTokensCount != null ? Number(raw.prasadTokensCount) : undefined,
  };
}

export function findGatePassMatch(passes: GatePassRecord[], rawQuery: string): GatePassRecord | null {
  const trimmed = rawQuery.trim().toLowerCase();
  if (!trimmed) return null;
  const compactQuery = trimmed.replaceAll(' ', '');
  return (
    passes.find(
      (p) =>
        p.id.toLowerCase().includes(trimmed) ||
        (p.phone && p.phone.toLowerCase().replaceAll(' ', '').includes(compactQuery)) ||
        p.primaryName.toLowerCase().includes(trimmed) ||
        p.eventTitle.toLowerCase().includes(trimmed)
    ) ?? null
  );
}

export const GatePassModal: React.FC<GatePassModalProps> = ({
  isOpen,
  onClose,
  pass,
  passes: providedPasses,
}) => {
  useEscapeKey(onClose, isOpen);
  const [query, setQuery] = useState<string>('');
  const [passes, setPasses] = useState<GatePassRecord[]>(() =>
    pass ? [pass] : providedPasses ?? []
  );
  const [activePass, setActivePass] = useState<GatePassRecord | null>(() =>
    pass ?? providedPasses?.[0] ?? null
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>('');
  const [searchError, setSearchError] = useState<string>('');

  const loadMyPasses = useCallback(async () => {
    if (pass) {
      setPasses([pass]);
      setActivePass(pass);
      setLoadError('');
      return;
    }
    if (providedPasses) {
      setPasses(providedPasses);
      setActivePass(providedPasses[0] ?? null);
      setLoadError('');
      return;
    }

    setLoading(true);
    setLoadError('');
    setSearchError('');
    try {
      const registrations = await eventService.getMyRegistrations();
      const mapped = (Array.isArray(registrations) ? registrations : [])
        .map(mapRegistrationToGatePass)
        .filter((item): item is GatePassRecord => item !== null);
      setPasses(mapped);
      setActivePass(mapped[0] ?? null);
    } catch (err) {
      setPasses([]);
      setActivePass(null);
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Unable to load your event gate passes. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [pass, providedPasses]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSearchError('');
      void loadMyPasses();
    }
  }, [isOpen, loadMyPasses]);

  if (!isOpen) return null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError('');
    if (!query.trim()) {
      setActivePass(passes[0] ?? null);
      return;
    }

    const found = findGatePassMatch(passes, query);
    if (found) {
      setActivePass(found);
    } else {
      setActivePass(null);
      setSearchError(`No registered gate pass found matching "${query.trim()}".`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-md animate-fadeIn overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Gate Entry E-Pass"
    >
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl border border-orange-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 my-auto">
        {/* Modal Top Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-orange-100 dark:bg-orange-950/60 text-[#EA580C]">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>Gate Entry E-Pass</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Present your verified event registration pass at the gate
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gate pass"
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pass Lookup within user's loaded registrations */}
        {passes.length > 0 && (
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Filter your passes by Pass ID, Event, Name or Phone..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-[#EA580C]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Find</span>
            </button>
          </form>
        )}

        {/* User's Real Registered Passes Selector */}
        {passes.length > 1 && (
          <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-bold">
            <span className="text-slate-400">Your Passes:</span>
            {passes.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setActivePass(p);
                  setSearchError('');
                  setQuery(p.id);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border cursor-pointer transition-all ${
                  activePass?.id === p.id
                    ? 'bg-orange-50 dark:bg-orange-950 text-[#EA580C] border-orange-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 hover:bg-slate-200'
                }`}
              >
                {p.id}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="py-10 text-center text-xs font-semibold text-slate-500">
            Loading your event gate passes...
          </div>
        )}

        {!loading && loadError && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadMyPasses()}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-bold text-red-700 border border-red-200 hover:bg-red-100 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {!loading && !loadError && searchError && (
          <div
            role="status"
            className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{searchError}</span>
          </div>
        )}

        {!loading && !loadError && !searchError && passes.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
            <QrCode className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              No active event gate passes found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Register for an event to receive a verified gate pass linked to your account.
            </p>
          </div>
        )}

        {/* Real E-Pass Display */}
        {!loading && !loadError && activePass && (
          <>
            <div className="relative rounded-2xl overflow-hidden border-2 border-orange-400/50 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-slate-900/90 dark:to-slate-950 p-4 sm:p-5 space-y-4 shadow-xl">
              <div className="flex items-start justify-between border-b border-orange-200/40 dark:border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#EA580C]">
                    {activePass.eventTitle}
                  </span>
                  <h4 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                    {activePass.primaryName}
                  </h4>
                  {(activePass.phone || activePass.city) && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {[activePass.phone, activePass.city].filter(Boolean).join(' • ')}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-xs font-mono font-black text-[#EA580C] bg-orange-100 dark:bg-orange-950/60 px-2.5 py-1 rounded-lg border border-orange-300 dark:border-orange-800 block">
                    {activePass.id}
                  </span>
                  <span
                    className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border mt-1.5 inline-flex items-center gap-1 ${
                      activePass.status === 'scanned'
                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-300'
                        : activePass.status === 'expired'
                          ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-300'
                          : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-300'
                    }`}
                  >
                    {activePass.status === 'scanned'
                      ? `✓ ENTERED${activePass.scanTime ? ` (${activePass.scanTime})` : ''}`
                      : activePass.status === 'expired'
                        ? 'EXPIRED PASS'
                        : '● VALID FOR GATE ENTRY'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div className="flex flex-col items-center justify-center p-3 bg-white rounded-xl border border-slate-200 shadow-sm sm:col-span-1 text-center">
                  <QrCode className="w-16 h-16 text-slate-900" />
                  <span className="text-[10px] font-mono font-bold text-slate-700 mt-2 break-all">
                    {activePass.qrCodeData}
                  </span>
                  <span className="text-[9px] text-slate-500 mt-1 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    Verified Registration ID
                  </span>
                </div>

                <div className="sm:col-span-2 space-y-2 text-xs">
                  <div className="bg-slate-100/90 dark:bg-slate-800/90 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      Gate / Venue:
                    </span>
                    <strong className="text-sm font-black text-[#EA580C]">{activePass.gate}</strong>
                  </div>

                  <div className="bg-slate-100/90 dark:bg-slate-800/90 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">
                        Schedule:
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {activePass.timeSlot}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">
                        Attendees:
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {activePass.attendeesCount}{' '}
                        {activePass.attendeesCount === 1 ? 'Person' : 'Persons'}
                      </span>
                    </div>
                  </div>

                  {activePass.prasadTokensCount != null && activePass.prasadTokensCount > 0 && (
                    <div className="flex items-center gap-2 text-[10.5px] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-2 rounded-lg border border-amber-200 dark:border-amber-900">
                      <Gift className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>Includes {activePass.prasadTokensCount}x Prasad / Event Token</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-bold pt-1">
              <button
                type="button"
                onClick={() => {
                  const text = `${activePass.eventTitle} Gate Pass ${activePass.id} for ${activePass.primaryName}. Gate: ${activePass.gate}, Schedule: ${activePass.timeSlot}`;
                  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
                }}
                className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer hover:bg-emerald-100"
              >
                <Share2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-blue-500" />
                <span>Print Badge</span>
              </button>
            </div>
          </>
        )}

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-xl cursor-pointer"
          >
            Close Gate Pass
          </button>
        </div>
      </div>
    </div>
  );
};
