import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  ClipboardList,
  Loader2,
  Trophy,
  X,
} from "lucide-react";
import { tournamentService, type ConfigInfo } from "../../../services/sports/tournamentService";
import {
  extractAssignableTeams,
  formatAssignableTeamLabel,
  inferPaperWinnerSide,
  isByeMatch,
  isPlaceholderOrTbd,
  type AssignableTeamOption,
} from "../../../utils/sportsValidationUtils";
import { formatRoundStageLabel, getMatchStage, STAGE_ORDER, type TournamentStageKey } from "../../../utils/sportsStageUtils";
import { showError, showSuccess, showWarning } from "../../../utils/ToastUtils";

interface BulkRowDraft {
  matchId: number;
  roundName: string;
  stageKey: TournamentStageKey;
  matchNumber: number;
  status: string;
  teamAId?: number;
  teamBId?: number;
  teamAName: string;
  teamBName: string;
  selectedTeamAId: string;
  selectedTeamBId: string;
  scoreA: string;
  scoreB: string;
  resultType: "WIN" | "WALK_OVER" | "TIE" | "DRAW";
  winnerSide: "A" | "B" | "";
  dirty: boolean;
  saved?: boolean;
  error?: string;
}

export interface BulkPaperScorecardModalProps {
  isOpen: boolean;
  onClose: () => void;
  configs: ConfigInfo[];
  initialConfigId?: number | null;
  initialStageFilter?: TournamentStageKey;
  onSaved?: () => void;
}

export function BulkPaperScorecardModal({
  isOpen,
  onClose,
  configs,
  initialConfigId,
  initialStageFilter = "ALL",
  onSaved,
}: BulkPaperScorecardModalProps) {
  const [configId, setConfigId] = useState<number | null>(initialConfigId ?? configs[0]?.id ?? null);
  const [stageFilter, setStageFilter] = useState<TournamentStageKey>(initialStageFilter || "ALL");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [teams, setTeams] = useState<AssignableTeamOption[]>([]);
  const [rows, setRows] = useState<BulkRowDraft[]>([]);
  const [preserveDownstream, setPreserveDownstream] = useState(false);
  const [allowDuplicateInRound, setAllowDuplicateInRound] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setConfigId(initialConfigId ?? configs[0]?.id ?? null);
    setStageFilter(initialStageFilter || "ALL");
  }, [isOpen, initialConfigId, initialStageFilter, configs]);

  useEffect(() => {
    if (!isOpen || !configId) return;
    let active = true;
    setLoading(true);
    Promise.all([
      tournamentService.getMatchesByConfigId(configId, true),
      tournamentService.getConfigTeams(configId).catch(() => []),
    ])
      .then(([matches, rawTeams]) => {
        if (!active) return;
        const assignable = extractAssignableTeams(rawTeams, matches);
        setTeams(assignable);

        const editable = (Array.isArray(matches) ? matches : [])
          .filter((m: any) => !isByeMatch(m) && String(m.status || "").toUpperCase() !== "BYE")
          .filter((m: any) => String(m.status || "").toUpperCase() !== "CANCELLED")
          .map((m: any): BulkRowDraft => {
            const stageKey = getMatchStage(m);
            const roundName = m.roundName || formatRoundStageLabel(m.roundName, m.groupName, stageKey);
            const tAId = m.teamAId ?? m.teamA?.id;
            const tBId = m.teamBId ?? m.teamB?.id;
            const tAName = m.teamAName || m.homeName || m.placeholderTeamA || "TBD";
            const tBName = m.teamBName || m.awayName || m.placeholderTeamB || "TBD";
            const wSide: "A" | "B" | "" =
              m.winnerSide === "A" || (m.winnerTeamId && tAId && Number(m.winnerTeamId) === Number(tAId))
                ? "A"
                : m.winnerSide === "B" || (m.winnerTeamId && tBId && Number(m.winnerTeamId) === Number(tBId))
                  ? "B"
                  : "";
            return {
              matchId: Number(m.matchId),
              roundName,
              stageKey,
              matchNumber: Number(m.matchNumber || 0),
              status: String(m.status || "SCHEDULED").toUpperCase(),
              teamAId: tAId ? Number(tAId) : undefined,
              teamBId: tBId ? Number(tBId) : undefined,
              teamAName: tAName,
              teamBName: tBName,
              selectedTeamAId: tAId ? String(tAId) : "",
              selectedTeamBId: tBId ? String(tBId) : "",
              scoreA: String(m.scoreTeamA ?? ""),
              scoreB: String(m.scoreTeamB ?? ""),
              resultType: "WIN",
              winnerSide: wSide,
              dirty: false,
            };
          })
          .sort((a, b) => {
            const idxA = STAGE_ORDER.indexOf(a.stageKey as any);
            const idxB = STAGE_ORDER.indexOf(b.stageKey as any);
            if (idxA !== idxB) return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
            return a.matchNumber - b.matchNumber;
          });

        const hasCompletedLaterRound = editable.some(
          (r) =>
            ["QUARTER_FINAL", "SEMI_FINAL", "FINAL"].includes(r.stageKey) &&
            (r.status === "LIVE" || r.status === "COMPLETED")
        );
        setPreserveDownstream(hasCompletedLaterRound);
        setRows(editable);
      })
      .catch(() => {
        if (active) showError("Could not load matches for bulk paper entry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, configId]);

  const availableStages = useMemo(() => {
    const map = new Map<TournamentStageKey, number>();
    rows.forEach((r) => map.set(r.stageKey, (map.get(r.stageKey) || 0) + 1));
    return Array.from(map.entries()).sort(
      ([a], [b]) =>
        (STAGE_ORDER.indexOf(a as any) === -1 ? 99 : STAGE_ORDER.indexOf(a as any)) -
        (STAGE_ORDER.indexOf(b as any) === -1 ? 99 : STAGE_ORDER.indexOf(b as any))
    );
  }, [rows]);

  const visibleRows = useMemo(() => {
    if (stageFilter === "ALL") return rows;
    return rows.filter((r) => r.stageKey === stageFilter);
  }, [rows, stageFilter]);

  const dirtyRows = useMemo(() => rows.filter((r) => r.dirty), [rows]);

  const updateRow = (matchId: number, patch: Partial<BulkRowDraft>) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.matchId !== matchId) return row;
        const next: BulkRowDraft = { ...row, ...patch, dirty: true, saved: false, error: undefined };
        if ((patch.scoreA !== undefined || patch.scoreB !== undefined) && next.resultType === "WIN") {
          const inferred = inferPaperWinnerSide(next.scoreA, next.scoreB);
          if (inferred) next.winnerSide = inferred;
        }
        if (patch.selectedTeamAId !== undefined && patch.selectedTeamAId) {
          const found = teams.find((t) => String(t.id) === patch.selectedTeamAId);
          if (found) next.teamAName = found.name;
        }
        if (patch.selectedTeamBId !== undefined && patch.selectedTeamBId) {
          const found = teams.find((t) => String(t.id) === patch.selectedTeamBId);
          if (found) next.teamBName = found.name;
        }
        return next;
      })
    );
  };

  const handleSaveAll = async () => {
    if (dirtyRows.length === 0) {
      showWarning("No edited match rows to save.");
      return;
    }
    setSaving(true);
    let savedCount = 0;
    let errorCount = 0;

    for (const row of dirtyRows) {
      try {
        let effectiveTeamAId = row.selectedTeamAId ? Number(row.selectedTeamAId) : row.teamAId;
        let effectiveTeamBId = row.selectedTeamBId ? Number(row.selectedTeamBId) : row.teamBId;
        const teamsChanged =
          (row.selectedTeamAId && Number(row.selectedTeamAId) !== row.teamAId) ||
          (row.selectedTeamBId && Number(row.selectedTeamBId) !== row.teamBId);

        if (teamsChanged && row.status !== "COMPLETED") {
          const updated = await tournamentService.updateKnockoutMatchParticipants(row.matchId, {
            teamAId: effectiveTeamAId ?? null,
            teamBId: effectiveTeamBId ?? null,
            allowDuplicateInRound,
          });
          effectiveTeamAId = updated?.teamAId ?? effectiveTeamAId;
          effectiveTeamBId = updated?.teamBId ?? effectiveTeamBId;
        }

        const isDrawOrTie = row.resultType === "TIE" || row.resultType === "DRAW";
        const winnerSide = isDrawOrTie ? undefined : row.winnerSide || undefined;
        const winnerTeamId =
          winnerSide === "A" ? effectiveTeamAId : winnerSide === "B" ? effectiveTeamBId : undefined;
        const winnerName =
          winnerSide === "A" ? row.teamAName : winnerSide === "B" ? row.teamBName : undefined;

        if (!isDrawOrTie && !winnerSide && !row.scoreA.trim() && !row.scoreB.trim()) {
          throw new Error("Pick a winner or enter scores for this row.");
        }

        const payload = {
          matchId: row.matchId,
          winnerTeamId: winnerTeamId ?? undefined,
          winnerName: winnerName && !isPlaceholderOrTbd(winnerName) ? winnerName : undefined,
          winnerSide,
          resultType: row.resultType,
          scoreTeamA: row.scoreA.trim() || "0",
          scoreTeamB: row.scoreB.trim() || "0",
          preserveDownstream,
        };

        try {
          await tournamentService.recordDetailedResult(payload);
        } catch {
          await tournamentService.recordResult(payload);
        }

        savedCount++;
        setRows((prev) =>
          prev.map((r) =>
            r.matchId === row.matchId
              ? {
                  ...r,
                  teamAId: effectiveTeamAId,
                  teamBId: effectiveTeamBId,
                  status: "COMPLETED",
                  dirty: false,
                  saved: true,
                  error: undefined,
                }
              : r
          )
        );
      } catch (err: any) {
        errorCount++;
        const msg = err?.message || "Failed to save match";
        setRows((prev) =>
          prev.map((r) => (r.matchId === row.matchId ? { ...r, error: msg } : r))
        );
      }
    }

    setSaving(false);
    if (savedCount > 0) {
      showSuccess(`Saved ${savedCount} paper scorecard${savedCount === 1 ? "" : "s"}.`);
      onSaved?.();
    }
    if (errorCount > 0) {
      showError(`${errorCount} match row${errorCount === 1 ? "" : "s"} need attention.`);
    } else if (savedCount > 0) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/65 backdrop-blur-sm p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl text-left">
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h2 className="m-0 text-base font-extrabold text-slate-900">
                Bulk Paper Scorecard Entry
              </h2>
              <p className="m-0 mt-0.5 text-xs text-slate-500">
                Enter paper results across multiple matches at once (R32, R16, QF, SF, Finals) and optionally backfill without altering later rounds.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Controls Bar */}
        <div className="border-b border-slate-100 bg-white px-5 py-3 flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-slate-700 flex items-center gap-2">
            <span>Event</span>
            <select
              value={configId ?? ""}
              onChange={(e) => setConfigId(e.target.value ? Number(e.target.value) : null)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
            >
              {configs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.tournamentName} — {c.eventName}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-semibold text-slate-700 flex items-center gap-2">
            <span>Stage</span>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as TournamentStageKey)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
            >
              <option value="ALL">All Stages ({rows.length})</option>
              {availableStages.map(([stage, count]) => (
                <option key={stage} value={stage}>
                  {stage} ({count})
                </option>
              ))}
            </select>
          </label>

          <label className="ml-auto flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={preserveDownstream}
              onChange={(e) => setPreserveDownstream(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
            />
            <span>Backfill only (keep later-round match teams unchanged)</span>
          </label>

          <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={allowDuplicateInRound}
              onChange={(e) => setAllowDuplicateInRound(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
            />
            <span>Allow same-round participant override</span>
          </label>
        </div>

        {/* Rows Table */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-slate-500 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              <span>Loading tournament matches…</span>
            </div>
          ) : visibleRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
              <Trophy className="h-7 w-7 mx-auto mb-2 text-slate-300" />
              No matches found in this stage.
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleRows.map((row) => {
                const aNeedsSelect = isPlaceholderOrTbd(row.teamAName) || !row.teamAId;
                const bNeedsSelect = isPlaceholderOrTbd(row.teamBName) || !row.teamBId;
                return (
                  <div
                    key={row.matchId}
                    className={`rounded-2xl border p-3 transition ${
                      row.error
                        ? "border-rose-300 bg-rose-50/50"
                        : row.saved
                          ? "border-emerald-200 bg-emerald-50/40"
                          : row.dirty
                            ? "border-indigo-300 bg-indigo-50/30"
                            : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-700">
                          {row.roundName} #{row.matchNumber}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            row.status === "COMPLETED"
                              ? "bg-emerald-100 text-emerald-700"
                              : row.status === "LIVE"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {row.status}
                        </span>
                        {row.saved && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Saved
                          </span>
                        )}
                      </div>
                      <select
                        value={row.resultType}
                        onChange={(e) =>
                          updateRow(row.matchId, { resultType: e.target.value as BulkRowDraft["resultType"] })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                      >
                        <option value="WIN">Win</option>
                        <option value="WALK_OVER">Walkover</option>
                        <option value="TIE">Tie</option>
                        <option value="DRAW">Draw</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                      {/* Side A Team + Score */}
                      <div className="md:col-span-5 flex items-center gap-2">
                        {aNeedsSelect || row.status !== "COMPLETED" ? (
                          <select
                            aria-label={`Match ${row.matchNumber} Side A`}
                            value={row.selectedTeamAId}
                            onChange={(e) => updateRow(row.matchId, { selectedTeamAId: e.target.value })}
                            className={`flex-1 min-w-0 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                              aNeedsSelect ? "border-amber-300 bg-amber-50 text-amber-900" : "border-slate-300 bg-white text-slate-800"
                            }`}
                          >
                            <option value="">{row.teamAName}</option>
                            {teams.map((t) => (
                              <option key={t.id} value={t.id}>
                                {formatAssignableTeamLabel(t)}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="flex-1 truncate text-xs font-bold text-slate-800">{row.teamAName}</span>
                        )}
                        <input
                          type="text"
                          value={row.scoreA}
                          onChange={(e) => updateRow(row.matchId, { scoreA: e.target.value })}
                          placeholder="Score A"
                          className="w-24 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                        />
                      </div>

                      {/* Winner Toggle */}
                      <div className="md:col-span-2 flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateRow(row.matchId, { winnerSide: "A" })}
                          disabled={row.resultType === "TIE" || row.resultType === "DRAW"}
                          className={`flex-1 rounded-lg px-2 py-1 text-[10px] font-bold border transition ${
                            row.winnerSide === "A"
                              ? "border-emerald-500 bg-emerald-600 text-white"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          Win A
                        </button>
                        <button
                          type="button"
                          onClick={() => updateRow(row.matchId, { winnerSide: "B" })}
                          disabled={row.resultType === "TIE" || row.resultType === "DRAW"}
                          className={`flex-1 rounded-lg px-2 py-1 text-[10px] font-bold border transition ${
                            row.winnerSide === "B"
                              ? "border-emerald-500 bg-emerald-600 text-white"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          Win B
                        </button>
                      </div>

                      {/* Side B Score + Team */}
                      <div className="md:col-span-5 flex items-center gap-2">
                        <input
                          type="text"
                          value={row.scoreB}
                          onChange={(e) => updateRow(row.matchId, { scoreB: e.target.value })}
                          placeholder="Score B"
                          className="w-24 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                        />
                        {bNeedsSelect || row.status !== "COMPLETED" ? (
                          <select
                            aria-label={`Match ${row.matchNumber} Side B`}
                            value={row.selectedTeamBId}
                            onChange={(e) => updateRow(row.matchId, { selectedTeamBId: e.target.value })}
                            className={`flex-1 min-w-0 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                              bNeedsSelect ? "border-amber-300 bg-amber-50 text-amber-900" : "border-slate-300 bg-white text-slate-800"
                            }`}
                          >
                            <option value="">{row.teamBName}</option>
                            {teams.map((t) => (
                              <option key={t.id} value={t.id}>
                                {formatAssignableTeamLabel(t)}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="flex-1 truncate text-xs font-bold text-slate-800">{row.teamBName}</span>
                        )}
                      </div>
                    </div>

                    {row.error && (
                      <p className="m-0 mt-1.5 text-[11px] font-semibold text-rose-700">{row.error}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <footer className="border-t border-slate-100 bg-slate-50/80 px-5 py-3.5 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            <strong>{dirtyRows.length}</strong> match{dirtyRows.length === 1 ? "" : "es"} ready to save
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving || dirtyRows.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save {dirtyRows.length > 0 ? `${dirtyRows.length} ` : ""}Paper Scores</span>
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}
