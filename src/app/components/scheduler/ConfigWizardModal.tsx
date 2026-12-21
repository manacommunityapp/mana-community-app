import React, { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Layers, Loader2, Sliders, Trophy, X } from "lucide-react";
import type { EventInfo, TournamentTypeInfo } from "../../../services/sports/tournamentService";
import type { Venue } from "../../../types/api";
import { isSetBasedSportName } from "../sports/utils/setScoringHelpers";

export interface ConfigWizardModalProps {
  isOpen: boolean;
  editingId: number | null;
  saving: boolean;
  onClose: () => void;
  onSave: () => void;
  // Form values & setters
  tournamentOptions: { id: string; name: string }[];
  hasStandaloneEvents: boolean;
  filteredEvents: EventInfo[];
  types: TournamentTypeInfo[];
  venueList: Venue[];
  fTournamentId: string;
  onTournamentChange: (tId: string) => void;
  fEvent: string;
  onEventChange: (eventId: string) => void;
  fName: string;
  setFName: (v: string) => void;
  fType: string;
  setFType: (v: string) => void;
  fTeams: string;
  setFTeams: (v: string) => void;
  fStartDate: string;
  setFStartDate: (v: string) => void;
  fEndDate: string;
  setFEndDate: (v: string) => void;
  fGroups: string;
  setFGroups: (v: string) => void;
  fAdvancing: string;
  setFAdvancing: (v: string) => void;
  fSwissRounds: string;
  setFSwissRounds: (v: string) => void;
  fDuration: string;
  setFDuration: (v: string) => void;
  fBreak: string;
  setFBreak: (v: string) => void;
  fVenueId: number | null;
  setFVenueId: (v: number | null) => void;
  fPtsWin: string;
  setFPtsWin: (v: string) => void;
  fPtsDraw: string;
  setFPtsDraw: (v: string) => void;
  fPtsLoss: string;
  setFPtsLoss: (v: string) => void;
  fThirdPlace: boolean;
  setFThirdPlace: (v: boolean) => void;
  fSeeding: boolean;
  setFSeeding: (v: boolean) => void;
  fSportName: string;
  fOversPerInnings: string;
  setFOversPerInnings: (v: string) => void;
  fMaxOversPerBowler: string;
  setFMaxOversPerBowler: (v: string) => void;
  fPeriodsCount: string;
  setFPeriodsCount: (v: string) => void;
  setFPeriodsToWin: (v: string) => void;
  fPointsToWinPeriod: string;
  setFPointsToWinPeriod: (v: string) => void;
  fMustWinByTwo: boolean;
  setFMustWinByTwo: (v: boolean) => void;
  fPeriodDurationMinutes: string;
  setFPeriodDurationMinutes: (v: string) => void;
  fHasOvertime: boolean;
  setFHasOvertime: (v: boolean) => void;
  fHasPenaltyShootout: boolean;
  setFHasPenaltyShootout: (v: boolean) => void;
  fTargetScore: string;
  setFTargetScore: (v: string) => void;
}

const STEPS = [
  { id: 1 as const, label: "Event & Basics", short: "Basics", icon: Trophy },
  { id: 2 as const, label: "Format & Schedule", short: "Format", icon: Layers },
  { id: 3 as const, label: "Scoring & Draw", short: "Scoring", icon: Sliders },
];

export function ConfigWizardModal({
  isOpen,
  editingId,
  saving,
  onClose,
  onSave,
  tournamentOptions,
  hasStandaloneEvents,
  filteredEvents,
  types,
  venueList,
  fTournamentId,
  onTournamentChange,
  fEvent,
  onEventChange,
  fName,
  setFName,
  fType,
  setFType,
  fTeams,
  setFTeams,
  fStartDate,
  setFStartDate,
  fEndDate,
  setFEndDate,
  fGroups,
  setFGroups,
  fAdvancing,
  setFAdvancing,
  fSwissRounds,
  setFSwissRounds,
  fDuration,
  setFDuration,
  fBreak,
  setFBreak,
  fVenueId,
  setFVenueId,
  fPtsWin,
  setFPtsWin,
  fPtsDraw,
  setFPtsDraw,
  fPtsLoss,
  setFPtsLoss,
  fThirdPlace,
  setFThirdPlace,
  fSeeding,
  setFSeeding,
  fSportName,
  fOversPerInnings,
  setFOversPerInnings,
  fMaxOversPerBowler,
  setFMaxOversPerBowler,
  fPeriodsCount,
  setFPeriodsCount,
  setFPeriodsToWin,
  fPointsToWinPeriod,
  setFPointsToWinPeriod,
  fMustWinByTwo,
  setFMustWinByTwo,
  fPeriodDurationMinutes,
  setFPeriodDurationMinutes,
  fHasOvertime,
  setFHasOvertime,
  fHasPenaltyShootout,
  setFHasPenaltyShootout,
  fTargetScore,
  setFTargetScore,
}: ConfigWizardModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  if (!isOpen) return null;

  const selectedTypeObj = types.find((t) => t.id === fType);
  const selectedVenue = venueList.find((v) => v.id === fVenueId);
  const step1Valid = Boolean(fName.trim());
  const step2Valid = Boolean(fType);

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10";
  const labelCls = "block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="config-wizard-title"
        className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]"
      >
        {/* Sticky Header + 3-Step Indicator */}
        <div className="shrink-0 border-b border-slate-200 bg-gradient-to-r from-indigo-50/80 via-white to-slate-50 px-4 py-3.5 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="config-wizard-title" className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                {editingId ? "Edit Tournament Configuration" : "New Tournament Configuration"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Complete the 3 quick steps to configure tournament rules and match defaults.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close configuration"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Clickable 3-Step Progress Bar */}
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const isCurrent = step === s.id;
              const isDone =
                (s.id === 1 && step > 1 && step1Valid) ||
                (s.id === 2 && step > 2 && step2Valid);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                    isCurrent
                      ? "border-indigo-500 bg-indigo-600 text-white shadow-xs"
                      : isDone
                        ? "border-emerald-200 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100/70"
                        : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/40"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold ${
                      isCurrent
                        ? "bg-white/20 text-white"
                        : isDone
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <div className={`text-[10px] font-bold uppercase tracking-wider ${isCurrent ? "text-indigo-100" : "text-slate-400"}`}>
                      Step {s.id}
                    </div>
                    <div className="truncate text-xs font-bold">
                      <span className="hidden sm:inline">{s.label}</span>
                      <span className="sm:hidden">{s.short}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Step Content */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Tournament *</label>
                  <select
                    value={fTournamentId}
                    onChange={(e) => onTournamentChange(e.target.value)}
                    className={`${inputCls} cursor-pointer`}
                  >
                    <option value="">— Select Tournament —</option>
                    {tournamentOptions.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                    {hasStandaloneEvents && <option value="standalone">— Standalone / Individual Events —</option>}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Sport Event / Category *</label>
                  <select
                    value={fEvent}
                    onChange={(e) => onEventChange(e.target.value)}
                    disabled={!fTournamentId}
                    className={`${inputCls} disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer`}
                  >
                    <option value="">
                      {!fTournamentId
                        ? "— Select Tournament First —"
                        : filteredEvents.length === 0
                          ? "— No events under this tournament —"
                          : "— Select Sport Event / Category —"}
                    </option>
                    {filteredEvents.map((e) => {
                      const rawFmt = e.formats || e.format;
                      const fmtList = Array.isArray(rawFmt) ? rawFmt : rawFmt ? [rawFmt] : [];
                      const fmt = fmtList
                        .map((f) =>
                          String(f).toUpperCase() === "SINGLES"
                            ? "Singles"
                            : String(f).toUpperCase() === "DOUBLES"
                              ? "Doubles"
                              : String(f).toUpperCase().includes("MIXED")
                                ? "Mixed Doubles"
                                : String(f).toUpperCase() === "TEAM"
                                  ? "Team"
                                  : f
                        )
                        .join(" / ");
                      const fmtPart = fmt && !e.name.toLowerCase().includes(fmt.toLowerCase()) ? ` — ${fmt}` : "";
                      return (
                        <option key={e.id} value={e.id}>
                          {e.name}
                          {fmtPart} {e.sportName ? `(${e.sportName})` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelCls}>Configuration Title / Schedule Name *</label>
                <input
                  type="text"
                  value={fName}
                  onChange={(e) => setFName(e.target.value)}
                  placeholder="e.g. Monsoon Badminton Cup — Men's Doubles Championship"
                  className={`${inputCls} font-medium`}
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Auto-populated from tournament &amp; event, or customize freely.
                </p>
              </div>

              {/* Quick Preview Card */}
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
                  Configuration Summary Preview
                </div>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                  <div>
                    <span className="text-slate-400">Title</span>
                    <p className="mt-0.5 truncate font-bold text-slate-800">{fName || "Untitled"}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Sport</span>
                    <p className="mt-0.5 truncate font-bold text-slate-800">{fSportName || "Auto / General"}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Format</span>
                    <p className="mt-0.5 truncate font-bold text-slate-800">{selectedTypeObj?.name || fType || "Select in Step 2"}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Slots / Venue</span>
                    <p className="mt-0.5 truncate font-bold text-slate-800">
                      {fTeams || 8} teams · {selectedVenue?.name || "TBD"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Tournament Type *</label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {types.map((t) => {
                    const selected = fType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setFType(t.id)}
                        className={`min-h-[100px] rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                          selected
                            ? "border-indigo-500 bg-indigo-50 shadow-sm ring-2 ring-indigo-500/15"
                            : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-sm font-bold tracking-tight ${selected ? "text-indigo-700" : "text-slate-800"}`}>
                            {t.name}
                          </span>
                          {selected && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs leading-snug text-slate-500">{t.description}</div>
                        <div className="mt-2 inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                          {t.teamRange} teams
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {fType === "GROUP_KNOCKOUT" && (
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Number of Groups</label>
                    <input type="number" min="2" max="8" value={fGroups} onChange={(e) => setFGroups(e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Advancing per Group</label>
                    <input type="number" min="1" max="8" value={fAdvancing} onChange={(e) => setFAdvancing(e.target.value)} className={inputCls} />
                  </div>
                </div>
              )}

              {fType === "SWISS" && (
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5">
                  <label className={labelCls}>Swiss Rounds</label>
                  <input type="number" min="1" max="20" value={fSwissRounds} onChange={(e) => setFSwissRounds(e.target.value)} className={inputCls} />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>Total Teams *</label>
                  <input type="number" min="2" max="128" value={fTeams} onChange={(e) => setFTeams(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Start Date *</label>
                  <input type="date" value={fStartDate} onChange={(e) => setFStartDate(e.target.value)} className={`${inputCls} [color-scheme:light]`} />
                </div>
                <div>
                  <label className={labelCls}>End Date</label>
                  <input type="date" value={fEndDate} onChange={(e) => setFEndDate(e.target.value)} className={`${inputCls} [color-scheme:light]`} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>Duration (min)</label>
                  <input type="number" value={fDuration} onChange={(e) => setFDuration(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Break (min)</label>
                  <input type="number" value={fBreak} onChange={(e) => setFBreak(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Venue</label>
                  <select
                    value={fVenueId ?? ""}
                    onChange={(e) => setFVenueId(e.target.value ? Number(e.target.value) : null)}
                    className={`${inputCls} cursor-pointer`}
                  >
                    <option value="">— Select Venue —</option>
                    {venueList.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              {/* Points System */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Standings Points Allocation
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className={labelCls}>Pts Win</label>
                    <input type="number" value={fPtsWin} onChange={(e) => setFPtsWin(e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Pts Draw</label>
                    <input type="number" value={fPtsDraw} onChange={(e) => setFPtsDraw(e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Pts Loss</label>
                    <input type="number" value={fPtsLoss} onChange={(e) => setFPtsLoss(e.target.value)} className={inputCls} />
                  </div>
                </div>
              </div>

              {/* Sport-Specific Scoring & Match Format Rules */}
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-indigo-900 uppercase tracking-wider">
                      Match Format &amp; Scoring Rules
                    </span>
                    {fSportName && (
                      <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                        {fSportName}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-indigo-600">Pre-Match Config</span>
                </div>

                {(fSportName.toUpperCase().includes("CRICKET") || (!fSportName && !fEvent)) && (
                  <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Overs per Innings / Match</label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={fOversPerInnings}
                        onChange={(e) => setFOversPerInnings(e.target.value)}
                        placeholder="e.g. 20 (T20) or 10"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Max Overs per Bowler</label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={fMaxOversPerBowler}
                        onChange={(e) => setFMaxOversPerBowler(e.target.value)}
                        placeholder="e.g. 4 (T20) or 2"
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}

                {isSetBasedSportName(fSportName) && (
                  <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Max Sets (Periods)</label>
                      <select
                        value={fPeriodsCount}
                        onChange={(e) => {
                          const count = Number(e.target.value) || 3;
                          setFPeriodsCount(e.target.value);
                          setFPeriodsToWin(String(Math.ceil(count / 2)));
                        }}
                        className={`${inputCls} cursor-pointer`}
                      >
                        <option value="1">1 Set (Single Game)</option>
                        <option value="3">Best of 3 Sets (First to 2)</option>
                        <option value="5">Best of 5 Sets (First to 3)</option>
                        <option value="7">Best of 7 Sets (First to 4)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Points to Win Set</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={fPointsToWinPeriod}
                        onChange={(e) => setFPointsToWinPeriod(e.target.value)}
                        placeholder="e.g. 21 or 11"
                        className={inputCls}
                      />
                    </div>
                    <div className="flex items-center sm:pt-5">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={fMustWinByTwo}
                          onChange={(e) => setFMustWinByTwo(e.target.checked)}
                          className="h-4 w-4 accent-indigo-600"
                        />
                        Must Win by 2 (Deuce)
                      </label>
                    </div>
                  </div>
                )}

                {["FOOTBALL", "SOCCER", "BASKETBALL", "KABADDI"].some((s) => fSportName.toUpperCase().includes(s)) && (
                  <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Periods / Halves</label>
                      <select
                        value={fPeriodsCount}
                        onChange={(e) => setFPeriodsCount(e.target.value)}
                        className={`${inputCls} cursor-pointer`}
                      >
                        <option value="2">2 Halves</option>
                        <option value="4">4 Quarters</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Minutes per Period</label>
                      <input
                        type="number"
                        min="1"
                        max="90"
                        value={fPeriodDurationMinutes}
                        onChange={(e) => setFPeriodDurationMinutes(e.target.value)}
                        placeholder="e.g. 45 or 20"
                        className={inputCls}
                      />
                    </div>
                    <div className="flex flex-col gap-2 pt-2">
                      <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={fHasOvertime}
                          onChange={(e) => setFHasOvertime(e.target.checked)}
                          className="h-3.5 w-3.5 accent-indigo-600"
                        />
                        Extra Time / Overtime
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={fHasPenaltyShootout}
                          onChange={(e) => setFHasPenaltyShootout(e.target.checked)}
                          className="h-3.5 w-3.5 accent-indigo-600"
                        />
                        Penalty Shootout
                      </label>
                    </div>
                  </div>
                )}

                {["CARROM", "DART", "POOL", "BILLIARDS", "SNOOKER", "FOOSBALL"].some((s) =>
                  fSportName.toUpperCase().includes(s)
                ) && (
                  <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Target Score to Win</label>
                      <input
                        type="number"
                        value={fTargetScore}
                        onChange={(e) => setFTargetScore(e.target.value)}
                        placeholder="e.g. 25 (Carrom) or 501 (Darts)"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Max Boards / Frames</label>
                      <input
                        type="number"
                        value={fPeriodsCount}
                        onChange={(e) => setFPeriodsCount(e.target.value)}
                        placeholder="e.g. 8 boards or 5 frames"
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Draw Options */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 cursor-pointer hover:border-indigo-200 transition">
                  <input
                    type="checkbox"
                    checked={fThirdPlace}
                    onChange={(e) => setFThirdPlace(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-indigo-600"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-800">3rd Place Match</div>
                    <div className="text-[11px] text-slate-500">Include a bronze-medal playoff for semi-finalists.</div>
                  </div>
                </label>

                <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 cursor-pointer hover:border-indigo-200 transition">
                  <input
                    type="checkbox"
                    checked={fSeeding}
                    onChange={(e) => setFSeeding(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-indigo-600"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-800">Seeded Draw</div>
                    <div className="text-[11px] text-slate-500">Place top-ranked teams/players on opposite bracket halves.</div>
                  </div>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Wizard Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/90 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
            <span className="text-xs font-semibold text-slate-400">Step {step} of 3</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={onSave}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {editingId ? "Update Configuration" : "Save Configuration"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
