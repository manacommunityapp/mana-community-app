import React, { useState, useEffect } from "react";
import {
  X,
  Check,
  UserPlus,
  Edit3,
  Zap,
} from "lucide-react";
import {
  computeExtraImpact,
  correctableRuns,
  resolveBowlerStats,
  type BallEventData,
  type EditDeliverySubmission,
  type ExtraFormSubmission,
  type InningsStateData,
  type PlayerOption,
  type WicketFormSubmission,
} from "./CricketScoringTypes";

const DISMISSAL_OPTIONS = [
  { value: "BOWLED", label: "Bowled" },
  { value: "CAUGHT", label: "Caught" },
  { value: "LBW", label: "LBW" },
  { value: "RUN_OUT", label: "Run Out" },
  { value: "STUMPED", label: "Stumped" },
  { value: "HIT_WICKET", label: "Hit Wicket" },
  { value: "CAUGHT_AND_BOWLED", label: "Caught & Bowled" },
  { value: "RETIRED_HURT", label: "Retired Hurt" },
  { value: "RETIRED_OUT", label: "Retired Out" },
] as const;

interface WicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  overLabel: string;
  isFreeHit: boolean;
  strikerId: number;
  nonStrikerId: number;
  battingTeamPlayers: PlayerOption[];
  bowlingTeamPlayers: PlayerOption[];
  availableIncomingBatters: PlayerOption[];
  saving: boolean;
  onConfirm: (payload: WicketFormSubmission) => Promise<void>;
}

export function WicketModal({
  isOpen,
  onClose,
  overLabel,
  isFreeHit,
  strikerId,
  nonStrikerId,
  battingTeamPlayers,
  bowlingTeamPlayers,
  availableIncomingBatters,
  saving,
  onConfirm,
}: WicketModalProps) {
  const [dismissalType, setDismissalType] = useState<string>(isFreeHit ? "RUN_OUT" : "BOWLED");
  const [dismissedPlayerId, setDismissedPlayerId] = useState<number>(strikerId);
  const [fielderId, setFielderId] = useState<number>(0);
  const [runsCompleted, setRunsCompleted] = useState<number>(0);
  const [battersCrossed, setBattersCrossed] = useState<boolean>(false);
  const [incomingBatterId, setIncomingBatterId] = useState<number>(0);

  useEffect(() => {
    if (isOpen) {
      setDismissalType(isFreeHit ? "RUN_OUT" : "BOWLED");
      setDismissedPlayerId(strikerId || battingTeamPlayers[0]?.id || 0);
      setFielderId(0);
      setRunsCompleted(0);
      setBattersCrossed(false);
      setIncomingBatterId(availableIncomingBatters[0]?.id || 0);
    }
  }, [isOpen, isFreeHit, strikerId, battingTeamPlayers, availableIncomingBatters]);

  if (!isOpen) return null;

  const strikerPlayer = battingTeamPlayers.find((p) => p.id === strikerId);
  const nonStrikerPlayer = battingTeamPlayers.find((p) => p.id === nonStrikerId);
  const needsFielder =
    dismissalType === "CAUGHT" || dismissalType === "RUN_OUT" || dismissalType === "STUMPED";
  const isRunOut = dismissalType === "RUN_OUT";
  const isInvalidFreeHitDismissal =
    isFreeHit &&
    dismissalType !== "RUN_OUT" &&
    dismissalType !== "RETIRED_HURT" &&
    dismissalType !== "RETIRED_OUT";

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="wicket-modal-title"
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white font-sans text-left text-slate-900 shadow-2xl sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 border-b border-rose-100 bg-gradient-to-r from-rose-50 via-rose-50/50 to-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-600 text-xs font-black text-white shadow-sm shadow-rose-600/30">
              W
            </span>
            <div>
              <h3 id="wicket-modal-title" className="m-0 text-base font-black text-slate-900">
                Record Wicket · Over {overLabel}
              </h3>
              <p className="m-0 text-[11px] font-medium text-slate-500">
                Select dismissal, dismissed batter, fielder & incoming batter
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wicket dialog"
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {isFreeHit && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <strong className="font-extrabold">Free Hit Delivery Active:</strong> Batters cannot be out Bowled, Caught, LBW, Stumped, or Hit Wicket. Only <strong>Run Out</strong> / retired / obstructing apply.
              </div>
            </div>
          )}

          {/* Dismissal Type Grid */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600">
              Dismissal Type
            </label>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {DISMISSAL_OPTIONS.map((opt) => {
                const active = dismissalType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDismissalType(opt.value)}
                    className={`min-h-10 rounded-xl border px-2.5 py-2 text-xs font-bold transition active:scale-95 ${
                      active
                        ? "border-rose-600 bg-rose-600 text-white shadow-xs"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-rose-200 hover:bg-rose-50/40"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {isInvalidFreeHitDismissal && (
              <p className="m-0 text-[11px] font-bold text-rose-600">
                Warning: {dismissalType.replace(/_/g, " ")} is normally not out on a Free Hit unless house rules differ.
              </p>
            )}
          </div>

          {/* Dismissed Batter (explicitly never assume striker) */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600">
              Dismissed Batter
            </label>
            <div className="grid grid-cols-2 gap-2">
              {strikerPlayer && (
                <button
                  type="button"
                  onClick={() => setDismissedPlayerId(strikerPlayer.id)}
                  className={`rounded-xl border-2 p-2.5 text-left transition ${
                    dismissedPlayerId === strikerPlayer.id
                      ? "border-rose-600 bg-rose-50/80 text-rose-950"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <span className="block text-[10px] font-black uppercase text-indigo-600">
                    Striker ★
                  </span>
                  <span className="mt-0.5 block truncate text-xs font-extrabold">
                    {strikerPlayer.name}
                  </span>
                </button>
              )}
              {nonStrikerPlayer && (
                <button
                  type="button"
                  onClick={() => setDismissedPlayerId(nonStrikerPlayer.id)}
                  className={`rounded-xl border-2 p-2.5 text-left transition ${
                    dismissedPlayerId === nonStrikerPlayer.id
                      ? "border-rose-600 bg-rose-50/80 text-rose-950"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <span className="block text-[10px] font-black uppercase text-slate-500">
                    Non-Striker
                  </span>
                  <span className="mt-0.5 block truncate text-xs font-extrabold">
                    {nonStrikerPlayer.name}
                  </span>
                </button>
              )}
            </div>

            {(!strikerPlayer || !nonStrikerPlayer) && battingTeamPlayers.length > 0 && (
              <select
                value={dismissedPlayerId}
                onChange={(e) => setDismissedPlayerId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-rose-500"
              >
                <option value={0}>Select dismissed batter...</option>
                {battingTeamPlayers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Fielder */}
          {needsFielder && (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600">
                Fielder {dismissalType === "STUMPED" ? "(Wicketkeeper)" : ""}
              </label>
              <select
                value={fielderId}
                onChange={(e) => setFielderId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-rose-500"
              >
                <option value={0}>Select fielder (optional)...</option>
                {bowlingTeamPlayers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Runs completed & crossing (Run Out / general) */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500">
                {isRunOut ? "Run-Out Completed Runs" : "Runs Scored on Delivery"}
              </label>
              <div className="mt-1.5 flex items-center gap-1.5">
                {[0, 1, 2, 3].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRunsCompleted(r);
                      if (r % 2 === 1) setBattersCrossed(true);
                    }}
                    className={`h-9 flex-1 rounded-xl border text-xs font-black transition ${
                      runsCompleted === r
                        ? "border-rose-600 bg-rose-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    +{r}
                  </button>
                ))}
              </div>
            </div>

            {isRunOut && (
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Did Batters Cross?
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBattersCrossed(false)}
                    className={`h-9 rounded-xl border text-xs font-bold transition ${
                      !battersCrossed
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    No
                  </button>
                  <button
                    type="button"
                    onClick={() => setBattersCrossed(true)}
                    className={`h-9 rounded-xl border text-xs font-bold transition ${
                      battersCrossed
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    Yes (Crossed)
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Incoming Batter */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600">
              Incoming Batter
            </label>
            <select
              value={incomingBatterId}
              onChange={(e) => setIncomingBatterId(Number(e.target.value))}
              className="w-full rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2.5 text-xs font-bold text-slate-900 outline-none focus:border-emerald-500"
            >
              <option value={0}>Select incoming batter (or assign later)...</option>
              {availableIncomingBatters.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <footer
          style={{ paddingBottom: "max(0.875rem, env(safe-area-inset-bottom))" }}
          className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/80 px-5 pt-3.5"
        >
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void onConfirm({
                dismissalType,
                dismissedPlayerId: dismissedPlayerId || strikerId,
                fielderId: fielderId || undefined,
                runsCompleted,
                battersCrossed,
                incomingBatterId: incomingBatterId || undefined,
              })
            }
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-rose-600 px-5 text-xs font-extrabold text-white shadow-md shadow-rose-600/20 transition hover:bg-rose-700 active:scale-95 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            <span>
              {saving
                ? "Recording..."
                : `Confirm Wicket${runsCompleted > 0 ? ` (+${runsCompleted})` : ""}`}
            </span>
          </button>
        </footer>
      </section>
    </div>
  );
}

interface ExtraRunsModalProps {
  isOpen: boolean;
  initialType: ExtraFormSubmission["extrasType"];
  onClose: () => void;
  noExtraRunsRule: boolean;
  noFreeHitsRule: boolean;
  currentTeamRuns: number;
  currentTeamWickets: number;
  saving: boolean;
  onConfirm: (payload: ExtraFormSubmission) => Promise<void>;
}

export function ExtraRunsModal({
  isOpen,
  initialType,
  onClose,
  noExtraRunsRule,
  noFreeHitsRule,
  currentTeamRuns,
  currentTeamWickets,
  saving,
  onConfirm,
}: ExtraRunsModalProps) {
  const [extrasType, setExtrasType] = useState<ExtraFormSubmission["extrasType"]>(initialType);
  const [additionalRuns, setAdditionalRuns] = useState<number>(initialType === "BYE" || initialType === "LEG_BYE" ? 1 : 0);
  const [isBoundary, setIsBoundary] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setExtrasType(initialType);
      setAdditionalRuns(initialType === "BYE" || initialType === "LEG_BYE" ? 1 : initialType === "PENALTY" ? 5 : 0);
      setIsBoundary(false);
    }
  }, [isOpen, initialType]);

  if (!isOpen) return null;

  const impact = computeExtraImpact(extrasType, additionalRuns, noExtraRunsRule, noFreeHitsRule);
  const isSix = extrasType === "NO_BALL" && additionalRuns === 6 && isBoundary;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="extra-runs-modal-title"
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white font-sans text-left text-slate-900 shadow-2xl sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 border-b border-amber-100 bg-gradient-to-r from-amber-50 via-amber-50/40 to-white px-5 py-4">
          <div>
            <h3 id="extra-runs-modal-title" className="m-0 text-base font-black text-slate-900">
              Record Extra Runs
            </h3>
            <p className="m-0 text-[11px] font-medium text-slate-500">
              Wide, No Ball, Bye, Leg Bye & Penalty with live score breakdown
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close extras dialog"
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Extra Type Selector */}
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
            {(
              [
                ["WIDE", "Wide"],
                ["NO_BALL", "No Ball"],
                ["BYE", "Bye"],
                ["LEG_BYE", "Leg Bye"],
                ["PENALTY", "Penalty"],
              ] as const
            ).map(([t, lbl]) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setExtrasType(t);
                  if (t === "PENALTY") setAdditionalRuns(5);
                  else if (t === "BYE" || t === "LEG_BYE") setAdditionalRuns((prev) => (prev === 0 ? 1 : prev));
                  else setAdditionalRuns(0);
                  setIsBoundary(false);
                }}
                className={`min-h-10 rounded-xl border px-2 py-2 text-xs font-extrabold transition ${
                  extrasType === t
                    ? "border-amber-500 bg-amber-500 text-slate-950 shadow-xs"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Runs Selector */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600">
              {extrasType === "NO_BALL"
                ? "Runs Scored Off Bat (+1 NB Penalty Auto-Added)"
                : extrasType === "WIDE"
                  ? "Additional Runs Run/Overthrows (+1 Wide Auto-Added)"
                  : extrasType === "PENALTY"
                    ? "Penalty Runs Awarded"
                    : "Runs Scored"}
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {(extrasType === "PENALTY" ? [1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 6]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setAdditionalRuns(r);
                    setIsBoundary(r === 4 || r === 6);
                  }}
                  className={`min-h-11 rounded-xl border text-sm font-black transition ${
                    additionalRuns === r
                      ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-800 hover:border-indigo-300"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {extrasType !== "PENALTY" && additionalRuns >= 4 && (
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 text-xs font-bold text-emerald-900">
              <span>Count {additionalRuns === 6 ? "Six (6)" : "Four (4)"} Boundary?</span>
              <input
                type="checkbox"
                checked={isBoundary}
                onChange={(e) => setIsBoundary(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
            </label>
          )}

          {/* Live Calculation Breakdown */}
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-500">
              <span>Live Delivery Impact</span>
              <span className="font-mono text-indigo-700">
                New Score: {currentTeamRuns + impact.teamRuns}/{currentTeamWickets}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="rounded-xl border border-slate-200 bg-white p-2">
                <span className="block text-[10px] font-bold text-slate-400">Team Total</span>
                <span className="font-mono text-sm font-black text-slate-900">
                  +{impact.teamRuns}
                </span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-2">
                <span className="block text-[10px] font-bold text-slate-400">Batter Runs</span>
                <span className="font-mono text-sm font-black text-indigo-700">
                  +{impact.batterRuns}
                </span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-2">
                <span className="block text-[10px] font-bold text-slate-400">Bowler Conc.</span>
                <span className="font-mono text-sm font-black text-amber-700">
                  +{impact.bowlerRuns}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1 text-[11px] font-semibold text-slate-600">
              <span>
                Ball Count:{" "}
                <strong className="text-slate-900">
                  {impact.isLegalDelivery ? "Counts as legal ball" : "Re-bowl (does not count)"}
                </strong>
              </span>
              {impact.grantsFreeHit && (
                <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-black text-white">
                  ⚡ FREE HIT NEXT
                </span>
              )}
            </div>
          </div>
        </div>

        <footer
          style={{ paddingBottom: "max(0.875rem, env(safe-area-inset-bottom))" }}
          className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/80 px-5 pt-3.5"
        >
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void onConfirm({
                extrasType,
                additionalRuns,
                isBoundary,
                isSix,
              })
            }
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-amber-500 px-5 text-xs font-extrabold text-slate-950 shadow-sm transition hover:bg-amber-400 active:scale-95 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            <span>{saving ? "Saving..." : `Save (+${impact.teamRuns} Team)`}</span>
          </button>
        </footer>
      </section>
    </div>
  );
}

interface NextBowlerModalProps {
  isOpen: boolean;
  onClose: () => void;
  completedOverNumber: number;
  overRunsSummary: number;
  currentBowlerId: number;
  bowlingTeamPlayers: PlayerOption[];
  innings: InningsStateData | null;
  maxOversPerBowler: number;
  onSelectBowler: (bowlerId: number) => void;
}

export function NextBowlerModal({
  isOpen,
  onClose,
  completedOverNumber,
  overRunsSummary,
  currentBowlerId,
  bowlingTeamPlayers,
  innings,
  maxOversPerBowler,
  onSelectBowler,
}: NextBowlerModalProps) {
  const [selectedId, setSelectedId] = useState<number>(0);

  useEffect(() => {
    if (isOpen) {
      const firstEligible = bowlingTeamPlayers.find((p) => {
        if (p.id === currentBowlerId) return false;
        const st = resolveBowlerStats(innings, p);
        return parseFloat(st.overs) < maxOversPerBowler;
      });
      setSelectedId(firstEligible?.id || 0);
    }
  }, [isOpen, bowlingTeamPlayers, currentBowlerId, innings, maxOversPerBowler]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="next-bowler-title"
        className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white font-sans text-left text-slate-900 shadow-2xl sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 border-b border-indigo-100 bg-gradient-to-r from-indigo-50 via-indigo-50/50 to-white px-5 py-4">
          <div>
            <h3 id="next-bowler-title" className="m-0 text-base font-black text-slate-900">
              Over {completedOverNumber} Completed · Select Next Bowler
            </h3>
            <p className="m-0 text-[11px] font-medium text-slate-500">
              {overRunsSummary} runs in over · Ends changed automatically
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-2 overflow-y-auto p-5">
          {bowlingTeamPlayers.length === 0 ? (
            <p className="text-xs text-slate-500">No bowling squad players loaded.</p>
          ) : (
            bowlingTeamPlayers.map((p) => {
              const st = resolveBowlerStats(innings, p);
              const ovNum = parseFloat(st.overs) || 0;
              const quotaReached = ovNum >= maxOversPerBowler;
              const bowledPrevious = p.id === currentBowlerId;
              const disabled = quotaReached;
              const selected = selectedId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSelectedId(p.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                    disabled
                      ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-50"
                      : selected
                        ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                        : "border-slate-200 bg-white hover:border-indigo-300"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-extrabold text-slate-900">
                        {p.name}
                      </span>
                      {bowledPrevious && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800">
                          Just Bowled
                        </span>
                      )}
                      {quotaReached && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[9px] font-black text-rose-700">
                          QUOTA FULL
                        </span>
                      )}
                    </div>
                    <span className="mt-0.5 block font-mono text-[11px] text-slate-500">
                      {st.overs}-{st.maidens}-{st.runs}-{st.wickets} · Econ {st.economy}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="block font-mono text-xs font-black text-slate-800">
                      {Math.max(0, maxOversPerBowler - ovNum).toFixed(1)} ov left
                    </span>
                    <span className="text-[10px] text-slate-400">
                      of {maxOversPerBowler} max
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <footer
          style={{ paddingBottom: "max(0.875rem, env(safe-area-inset-bottom))" }}
          className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/80 px-5 pt-3.5"
        >
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            Choose Later
          </button>
          <button
            type="button"
            disabled={!selectedId}
            onClick={() => {
              if (selectedId) {
                onSelectBowler(selectedId);
                onClose();
              }
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            <span>Start Over {completedOverNumber + 1}</span>
          </button>
        </footer>
      </section>
    </div>
  );
}

interface EditDeliveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  recentBalls: BallEventData[];
  inningsNumber: number;
  initialBallId?: number;
  battingTeamPlayers?: PlayerOption[];
  bowlingTeamPlayers?: PlayerOption[];
  saving: boolean;
  onConfirm: (payload: EditDeliverySubmission) => Promise<void>;
  hasSecondInnings?: boolean;
  innings1Label?: string;
  innings2Label?: string;
  loadingBalls?: boolean;
  onSwitchInnings?: (innings: 1 | 2) => void;
}

const mergeOptionIfMissing = (
  options: PlayerOption[],
  id?: number | null,
  name?: string | null
): PlayerOption[] => {
  if (!id || id <= 0) return options;
  if (options.some((p) => p.id === id)) return options;
  return [{ id, name: name || `Player #${id}` }, ...options];
};

export function EditDeliveryModal({
  isOpen,
  onClose,
  recentBalls,
  inningsNumber,
  initialBallId,
  battingTeamPlayers = [],
  bowlingTeamPlayers = [],
  saving,
  onConfirm,
  hasSecondInnings = false,
  innings1Label = "1st Innings",
  innings2Label = "2nd Innings",
  loadingBalls = false,
  onSwitchInnings,
}: EditDeliveryModalProps) {
  const innBalls = [...recentBalls]
    .filter((b) => b.inningsNumber === inningsNumber)
    .sort((a, b) => (b.deliveryNumber || b.id || 0) - (a.deliveryNumber || a.id || 0));

  const [selectedBallId, setSelectedBallId] = useState<number | undefined>(
    initialBallId ?? innBalls[0]?.id
  );
  const selectedBall =
    innBalls.find((b) => b.id === selectedBallId) || innBalls[0];

  const [batsmanId, setBatsmanId] = useState<number>(selectedBall?.batsmanId || 0);
  const [nonStrikerId, setNonStrikerId] = useState<number>(selectedBall?.nonStrikerId || 0);
  const [bowlerId, setBowlerId] = useState<number>(selectedBall?.bowlerId || 0);
  const [runsScored, setRunsScored] = useState<number>(selectedBall ? correctableRuns(selectedBall) : 0);
  const [extrasType, setExtrasType] = useState<string>(selectedBall?.extrasType || "");
  const [isWicket, setIsWicket] = useState<boolean>(Boolean(selectedBall?.isWicket));
  const [dismissalType, setDismissalType] = useState<string>(selectedBall?.dismissalType || "BOWLED");
  const [dismissedPlayerId, setDismissedPlayerId] = useState<number>(
    selectedBall?.dismissedPlayerId || selectedBall?.batsmanId || 0
  );
  const [reason, setReason] = useState<string>("");

  const syncFromBall = (ball?: BallEventData) => {
    if (!ball) return;
    setBatsmanId(ball.batsmanId || 0);
    setNonStrikerId(ball.nonStrikerId || 0);
    setBowlerId(ball.bowlerId || 0);
    setRunsScored(correctableRuns(ball));
    setExtrasType(ball.extrasType || "");
    setIsWicket(Boolean(ball.isWicket));
    setDismissalType(ball.dismissalType || "BOWLED");
    setDismissedPlayerId(ball.dismissedPlayerId || ball.batsmanId || 0);
  };

  useEffect(() => {
    if (!isOpen) return;
    const defaultBall =
      (initialBallId ? innBalls.find((b) => b.id === initialBallId) : undefined) || innBalls[0];
    setSelectedBallId(defaultBall?.id);
    syncFromBall(defaultBall);
    setReason("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialBallId, inningsNumber, recentBalls.length]);

  if (!isOpen) return null;

  const targetLabel = selectedBall
    ? `Over ${selectedBall.overNumber + 1}.${selectedBall.ballNumber} · ${selectedBall.batsmanName}`
    : "Recorded Delivery";

  const strikerOptions = mergeOptionIfMissing(
    battingTeamPlayers,
    selectedBall?.batsmanId,
    selectedBall?.batsmanName
  );
  const nonStrikerOptions = mergeOptionIfMissing(
    strikerOptions,
    selectedBall?.nonStrikerId,
    selectedBall?.nonStrikerName
  );
  const bowlerOptions = mergeOptionIfMissing(
    bowlingTeamPlayers,
    selectedBall?.bowlerId,
    selectedBall?.bowlerName
  );
  const sameBatterConflict = batsmanId > 0 && nonStrikerId > 0 && batsmanId === nonStrikerId;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-delivery-title"
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white font-sans text-left text-slate-900 shadow-2xl sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 border-b border-indigo-100 bg-gradient-to-r from-indigo-50 via-indigo-50/50 to-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Edit3 className="h-4 w-4" />
            </span>
            <div>
              <h3 id="edit-delivery-title" className="m-0 text-base font-black text-slate-900">
                Edit Recorded Delivery
              </h3>
              <p className="m-0 text-[11px] font-medium text-slate-500">
                {targetLabel} · Audit reason is required and logged
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-3.5 overflow-y-auto p-5">
          {onSwitchInnings && hasSecondInnings && (
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              {([
                { num: 1 as const, label: innings1Label },
                { num: 2 as const, label: innings2Label },
              ]).map((innTab) => (
                <button
                  key={innTab.num}
                  type="button"
                  onClick={() => onSwitchInnings(innTab.num)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition truncate cursor-pointer ${
                    inningsNumber === innTab.num
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {innTab.label}
                </button>
              ))}
            </div>
          )}
          {loadingBalls ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-600">
              Loading deliveries for innings {inningsNumber}…
            </div>
          ) : !selectedBall ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
              No recorded ball found in this innings to edit.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600">
                  Select Delivery to Edit
                </label>
                <select
                  aria-label="Select delivery to edit"
                  value={selectedBall.id}
                  onChange={(e) => {
                    const nextId = Number(e.target.value);
                    setSelectedBallId(nextId);
                    syncFromBall(innBalls.find((b) => b.id === nextId));
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500"
                >
                  {innBalls.map((b) => (
                    <option key={b.id} value={b.id}>
                      Ov {b.overNumber + 1}.{b.ballNumber} · {b.batsmanName} vs {b.bowlerName} —{" "}
                      {b.isWicket ? "WICKET" : `${b.runsScored}${b.extrasType ? `+${b.extrasRuns} ${b.extrasType}` : ""} run(s)`} ({b.totalRuns}/{b.totalWickets})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600">
                    Striker
                  </label>
                  <select
                    aria-label="Corrected Striker"
                    value={batsmanId}
                    onChange={(e) => {
                      const nextId = Number(e.target.value);
                      setBatsmanId(nextId);
                      if (dismissedPlayerId === batsmanId) {
                        setDismissedPlayerId(nextId);
                      }
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                  >
                    {strikerOptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}{p.isCaptain ? " (C)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600">
                    Non-Striker
                  </label>
                  <select
                    aria-label="Corrected Non-Striker"
                    value={nonStrikerId}
                    onChange={(e) => setNonStrikerId(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                  >
                    <option value={0}>Keep / Unset</option>
                    {nonStrikerOptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}{p.isCaptain ? " (C)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600">
                    Bowler
                  </label>
                  <select
                    aria-label="Corrected Bowler"
                    value={bowlerId}
                    onChange={(e) => setBowlerId(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                  >
                    {bowlerOptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}{p.isCaptain ? " (C)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {sameBatterConflict && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-700">
                  Striker and Non-Striker cannot be the same player.
                </div>
              )}

              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600">
                  Corrected Runs
                </label>
                <div className="mt-1.5 grid grid-cols-6 gap-1.5">
                  {[0, 1, 2, 3, 4, 6].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRunsScored(r)}
                      className={`min-h-10 rounded-xl border text-xs font-black transition ${
                        runsScored === r
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600">
                    Extras Type
                  </label>
                  <select
                    aria-label="Extras Type"
                    value={extrasType}
                    onChange={(e) => setExtrasType(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                  >
                    <option value="">None (Legal Delivery)</option>
                    <option value="WIDE">Wide (+1)</option>
                    <option value="NO_BALL">No Ball (+1)</option>
                    <option value="BYE">Bye</option>
                    <option value="LEG_BYE">Leg Bye</option>
                    <option value="PENALTY">Penalty</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setIsWicket((prev) => !prev)}
                    className={`flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition ${
                      isWicket
                        ? "border-rose-600 bg-rose-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {isWicket ? "Wicket Recorded (Tap to Clear)" : "Mark as Wicket"}
                  </button>
                </div>
              </div>

              {isWicket && (
                <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-rose-200 bg-rose-50/70 p-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-rose-700">
                      Dismissal Type
                    </label>
                    <select
                      aria-label="Dismissal Type"
                      value={dismissalType}
                      onChange={(e) => setDismissalType(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-rose-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-rose-500"
                    >
                      {DISMISSAL_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-rose-700">
                      Dismissed Batter
                    </label>
                    <select
                      aria-label="Dismissed Batter"
                      value={dismissedPlayerId || batsmanId}
                      onChange={(e) => setDismissedPlayerId(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-rose-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-rose-500"
                    >
                      {batsmanId > 0 && (
                        <option value={batsmanId}>
                          Striker: {strikerOptions.find((p) => p.id === batsmanId)?.name || `#${batsmanId}`}
                        </option>
                      )}
                      {nonStrikerId > 0 && nonStrikerId !== batsmanId && (
                        <option value={nonStrikerId}>
                          Non-Striker: {nonStrikerOptions.find((p) => p.id === nonStrikerId)?.name || `#${nonStrikerId}`}
                        </option>
                      )}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600">
                  Correction Reason <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Wrong striker selected or umpire signaled boundary four"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500"
                />
              </div>
            </>
          )}
        </div>

        <footer
          style={{ paddingBottom: "max(0.875rem, env(safe-area-inset-bottom))" }}
          className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/80 px-5 pt-3.5"
        >
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || !selectedBall || sameBatterConflict || reason.trim().length < 3}
            onClick={() => {
              if (!selectedBall) return;
              const isOffBatExtra = !extrasType || extrasType === "NO_BALL";
              const extraRunsVal = !extrasType
                ? 0
                : extrasType === "WIDE" || extrasType === "NO_BALL"
                  ? 1 + (extrasType === "WIDE" ? runsScored : 0)
                  : Math.max(1, runsScored);
              const batterRunsVal = isOffBatExtra ? runsScored : 0;
              void onConfirm({
                targetBallId: selectedBall.id,
                targetLabel,
                batsmanId: batsmanId || undefined,
                nonStrikerId: nonStrikerId > 0 ? nonStrikerId : undefined,
                bowlerId: bowlerId || undefined,
                runsScored: batterRunsVal,
                extrasType: extrasType || undefined,
                extrasRuns: extraRunsVal,
                isBoundary: runsScored === 4 || runsScored === 6,
                isSix: runsScored === 6,
                isWicket,
                dismissalType: isWicket ? dismissalType : undefined,
                dismissedPlayerId: isWicket ? (dismissedPlayerId || batsmanId) : undefined,
                reason: reason.trim(),
              });
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            <span>{saving ? "Applying..." : "Confirm & Log Audit"}</span>
          </button>
        </footer>
      </section>
    </div>
  );
}

interface ReplaceBatterModalProps {
  isOpen: boolean;
  onClose: () => void;
  strikerId: number;
  nonStrikerId: number;
  battingTeamPlayers: PlayerOption[];
  availableIncomingBatters: PlayerOption[];
  onReplace: (slot: "striker" | "nonStriker", newPlayerId: number, markRetiredHurt: boolean) => void;
}

export function ReplaceBatterModal({
  isOpen,
  onClose,
  strikerId,
  nonStrikerId,
  battingTeamPlayers,
  availableIncomingBatters,
  onReplace,
}: ReplaceBatterModalProps) {
  const [slot, setSlot] = useState<"striker" | "nonStriker">("striker");
  const [newPlayerId, setNewPlayerId] = useState<number>(0);
  const [markRetiredHurt, setMarkRetiredHurt] = useState<boolean>(true);

  useEffect(() => {
    if (isOpen) {
      setSlot(!strikerId ? "striker" : !nonStrikerId ? "nonStriker" : "striker");
      setNewPlayerId(availableIncomingBatters[0]?.id || 0);
      setMarkRetiredHurt(!(!strikerId || !nonStrikerId));
    }
  }, [isOpen, availableIncomingBatters, strikerId, nonStrikerId]);

  if (!isOpen) return null;

  const strikerName = battingTeamPlayers.find((p) => p.id === strikerId)?.name || "Striker";
  const nonStrikerName = battingTeamPlayers.find((p) => p.id === nonStrikerId)?.name || "Non-Striker";

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="replace-batter-title"
        className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white font-sans text-left text-slate-900 shadow-2xl sm:max-w-md sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <UserPlus className="h-4 w-4" />
            </span>
            <div>
              <h3 id="replace-batter-title" className="m-0 text-base font-black text-slate-900">
                Replace Injured / Retired Batter
              </h3>
              <p className="m-0 text-[11px] text-slate-500">
                Swap an active batter with an eligible squad member
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSlot("striker")}
              className={`rounded-xl border-2 p-2.5 text-left transition ${
                slot === "striker"
                  ? "border-indigo-600 bg-indigo-50/70"
                  : "border-slate-200 bg-white"
              }`}
            >
              <span className="block text-[10px] font-black uppercase text-indigo-600">Striker</span>
              <span className="block truncate text-xs font-extrabold text-slate-900">{strikerName}</span>
            </button>
            <button
              type="button"
              onClick={() => setSlot("nonStriker")}
              className={`rounded-xl border-2 p-2.5 text-left transition ${
                slot === "nonStriker"
                  ? "border-indigo-600 bg-indigo-50/70"
                  : "border-slate-200 bg-white"
              }`}
            >
              <span className="block text-[10px] font-black uppercase text-slate-500">Non-Striker</span>
              <span className="block truncate text-xs font-extrabold text-slate-900">{nonStrikerName}</span>
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600">
              Replacement Batter
            </label>
            <select
              value={newPlayerId}
              onChange={(e) => setNewPlayerId(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-900 outline-none focus:border-indigo-500"
            >
              <option value={0}>Select incoming batter...</option>
              {availableIncomingBatters.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-amber-200 bg-amber-50/50 px-3.5 py-2.5 text-xs font-bold text-amber-900">
            <span>Log as Retired Hurt in Audit Timeline</span>
            <input
              type="checkbox"
              checked={markRetiredHurt}
              onChange={(e) => setMarkRetiredHurt(e.target.checked)}
              className="h-4 w-4 accent-amber-600"
            />
          </label>
        </div>

        <footer
          style={{ paddingBottom: "max(0.875rem, env(safe-area-inset-bottom))" }}
          className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-5 pt-3.5"
        >
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!newPlayerId}
            onClick={() => {
              if (newPlayerId) {
                onReplace(slot, newPlayerId, markRetiredHurt);
                onClose();
              }
            }}
            className="min-h-11 rounded-xl bg-indigo-600 px-5 text-xs font-extrabold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            Replace Batter
          </button>
        </footer>
      </section>
    </div>
  );
}
