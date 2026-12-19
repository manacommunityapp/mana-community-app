import { useState, useEffect, useCallback, useRef } from "react";
import { X, Loader2, Timer, Plus, RefreshCw, Play, Pause, RotateCcw } from "lucide-react";
import {
  tournamentService,
  type RaceAthlete,
  type RaceResult,
  type RaceResultRequest,
} from "../../../services/sports/tournamentService";
import { toast } from "sonner";

interface RaceScoringPanelProps {
  matchId: number;
  sportType: string;
  onClose: () => void;
}

const athleteKey = (a: RaceAthlete) => (a.playerId != null ? `p${a.playerId}` : `t${a.teamId}`);

const STATUS_OPTIONS = [
  { value: "FINISHED", label: "Finished", color: "bg-emerald-500" },
  { value: "DNF", label: "DNF", color: "bg-red-500" },
  { value: "DNS", label: "DNS", color: "bg-slate-400" },
  { value: "DQ", label: "DQ", color: "bg-orange-500" },
] as const;

export function RaceScoringPanel({
  matchId,
  sportType,
  onClose,
}: RaceScoringPanelProps) {
  const [results, setResults] = useState<RaceResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [athletes, setAthletes] = useState<RaceAthlete[] | null>(null);
  const [selected, setSelected] = useState("");
  const [heatNumber, setHeatNumber] = useState<number | "">("");
  const [laneNumber, setLaneNumber] = useState<number | "">("");
  const [minutes, setMinutes] = useState("");
  const [seconds, setSeconds] = useState("");
  const [milliseconds, setMilliseconds] = useState("");
  const [raceStatus, setRaceStatus] = useState<RaceResultRequest["raceStatus"]>("FINISHED");
  const [notes, setNotes] = useState("");
  const [stopwatchMs, setStopwatchMs] = useState(0);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const timerStartedAtRef = useRef<number | null>(null);
  const elapsedBaseRef = useRef(0);

  const fetchResults = useCallback(() => {
    tournamentService
      .getRaceResults(matchId)
      .then(setResults)
      .catch(() => toast.error("Failed to load race results"))
      .finally(() => setLoading(false));
  }, [matchId]);

  const fetchAthletes = useCallback(() => {
    tournamentService
      .getRaceAthletes(matchId)
      .then(setAthletes)
      .catch(() => {
        setAthletes([]);
        toast.error("Failed to load the athletes for this race");
      });
  }, [matchId]);

  useEffect(() => {
    fetchAthletes();
  }, [fetchAthletes]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  useEffect(() => {
    if (!stopwatchRunning) return;
    const startedAt = Date.now();
    timerStartedAtRef.current = startedAt;
    const interval = setInterval(() => {
      setStopwatchMs(elapsedBaseRef.current + Date.now() - startedAt);
    }, 25);
    return () => clearInterval(interval);
  }, [stopwatchRunning]);

  const formatStopwatch = (millis: number) => {
    const minutes = Math.floor(millis / 60000);
    const seconds = Math.floor((millis % 60000) / 1000);
    const centiseconds = Math.floor((millis % 1000) / 10);
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(centiseconds).padStart(2, "0")}`;
  };

  const captureStopwatchTime = () => {
    const startedAt = timerStartedAtRef.current;
    const elapsed = stopwatchRunning && startedAt !== null
      ? elapsedBaseRef.current + Date.now() - startedAt
      : stopwatchMs;
    elapsedBaseRef.current = elapsed;
    timerStartedAtRef.current = null;
    setStopwatchMs(elapsed);
    setStopwatchRunning(false);
    setMinutes(String(Math.floor(elapsed / 60000)));
    setSeconds(String(Math.floor((elapsed % 60000) / 1000)));
    setMilliseconds(String(elapsed % 1000).padStart(3, "0"));
  };

  const resetStopwatch = () => {
    timerStartedAtRef.current = null;
    elapsedBaseRef.current = 0;
    setStopwatchRunning(false);
    setStopwatchMs(0);
    setMinutes("");
    setSeconds("");
    setMilliseconds("");
  };

  const parseTimeToMillis = (): number | undefined => {
    const m = parseInt(minutes) || 0;
    const s = parseInt(seconds) || 0;
    const ms = parseInt(milliseconds) || 0;
    if (m === 0 && s === 0 && ms === 0) return undefined;
    return m * 60000 + s * 1000 + ms;
  };

  const formatTimeString = (): string | undefined => {
    const millis = parseTimeToMillis();
    if (!millis) return undefined;
    const m = parseInt(minutes) || 0;
    const s = parseInt(seconds) || 0;
    const ms = parseInt(milliseconds) || 0;
    if (m > 0) return `${m}:${String(s).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
    return `${s}.${String(ms).padStart(3, "0")}`;
  };

  const handleSubmit = async () => {
    const athlete = athletes?.find((a) => athleteKey(a) === selected);
    if (!athlete) {
      toast.error("Please select a player");
      return;
    }
    setSubmitting(true);
    try {
      const req: RaceResultRequest = {
        matchId,
        playerId: athlete.playerId ?? undefined,
        teamId: athlete.teamId ?? undefined,
        heatNumber: heatNumber ? (heatNumber as number) : undefined,
        laneNumber: laneNumber ? (laneNumber as number) : undefined,
        finishTimeMillis: parseTimeToMillis(),
        formattedTime: formatTimeString(),
        raceStatus,
        notes: notes || undefined,
      };
      await tournamentService.recordRaceResult(req);
      toast.success("Result recorded");
      setSelected("");
      // An entrant known only as a team now has a player record.
      if (athlete.playerId == null) fetchAthletes();
      setMinutes("");
      setSeconds("");
      setMilliseconds("");
      setNotes("");
      resetStopwatch();
      fetchResults();
    } catch {
      toast.error("Failed to record result");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecalculate = async () => {
    try {
      const updated = await tournamentService.recalculateRaceRanks(matchId);
      setResults(updated);
      toast.success("Ranks recalculated");
    } catch {
      toast.error("Failed to recalculate ranks");
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[94dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top, 0px))" }}
          className="shrink-0 bg-gradient-to-r from-cyan-600 to-blue-600 px-4 pb-3 sm:py-3 flex items-center justify-between gap-2 rounded-t-2xl"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Timer className="w-5 h-5 shrink-0 text-white" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-white truncate">Race Scoring</div>
              <div className="text-xs text-cyan-200 truncate">{sportType}</div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close race scoring"
            onClick={onClose}
            className="shrink-0 p-1.5 hover:bg-white/10 rounded-lg transition"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <div className="p-4 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {/* Entry Form */}
          <div className="space-y-3 bg-slate-50 dark:bg-slate-700/50 rounded-2xl p-3 sm:p-4">
            <div className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
              Record Result
            </div>

            {/* Player */}
            <select
              aria-label="Select athlete"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              className="w-full min-h-11 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 outline-none focus:ring-2 focus:ring-cyan-300"
            >
              <option value="">Select Player</option>
              {athletes?.map((a) => (
                <option key={athleteKey(a)} value={athleteKey(a)}>
                  {a.teamName && a.teamName !== a.name ? `${a.name} · ${a.teamName}` : a.name}
                </option>
              ))}
            </select>

            {athletes?.length === 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400">No one is entered in this race yet.</p>
            )}

            {/* Heat & Lane */}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Heat #"
                value={heatNumber}
                onChange={(e) => setHeatNumber(e.target.value ? Number(e.target.value) : "")}
                className="min-h-11 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 outline-none focus:ring-2 focus:ring-cyan-300"
              />
              <input
                type="number"
                placeholder="Lane #"
                value={laneNumber}
                onChange={(e) => setLaneNumber(e.target.value ? Number(e.target.value) : "")}
                className="text-sm rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 outline-none focus:ring-2 focus:ring-cyan-300"
              />
            </div>

            {/* Official Stopwatch */}
            <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 to-slate-900 px-4 py-3 text-white shadow-inner">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Official Track Time</div>
                  <div className="mt-1 font-mono text-4xl font-black tracking-tight text-amber-300 tabular-nums">
                    {formatStopwatch(stopwatchMs)}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {stopwatchRunning ? (
                    <button type="button" onClick={captureStopwatchTime} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 text-xs font-extrabold text-slate-950 transition hover:bg-amber-300">
                      <Pause className="h-3.5 w-3.5" /> Finish &amp; Use Time
                    </button>
                  ) : (
                    <button type="button" onClick={() => setStopwatchRunning(true)} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-extrabold text-white transition hover:bg-emerald-500">
                      <Play className="h-3.5 w-3.5" /> {stopwatchMs > 0 ? "Resume Race" : "Start Race"}
                    </button>
                  )}
                  <button type="button" onClick={resetStopwatch} disabled={stopwatchMs === 0 && !stopwatchRunning} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 text-[11px] font-bold text-slate-300 transition hover:bg-slate-800 disabled:opacity-40">
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                </div>
              </div>
              <p className="m-0 mt-2 text-[10px] text-slate-400">Finish the race to copy its time into the result form, or enter a time manually below.</p>
            </div>

            {/* Time Entry */}
            <div>
              <div className="text-xs font-medium text-slate-400 mb-1">Finish Time</div>
              <div className="grid grid-cols-3 gap-1.5">
                <div className="relative">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value)}
                    min={0}
                    className="w-full min-h-11 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 outline-none focus:ring-2 focus:ring-cyan-300"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">min</span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    placeholder="Sec"
                    value={seconds}
                    onChange={(e) => setSeconds(e.target.value)}
                    min={0}
                    max={59}
                    className="w-full min-h-11 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 outline-none focus:ring-2 focus:ring-cyan-300"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">sec</span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    placeholder="Ms"
                    value={milliseconds}
                    onChange={(e) => setMilliseconds(e.target.value)}
                    min={0}
                    max={999}
                    className="w-full min-h-11 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 outline-none focus:ring-2 focus:ring-cyan-300"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">ms</span>
                </div>
              </div>
            </div>

            {/* Status */}
            <div className="flex gap-1.5">
              {STATUS_OPTIONS.map((s) => (
                <button
                  key={s.value}
                  onClick={() => setRaceStatus(s.value)}
                  className={`flex-1 text-xs font-semibold py-1.5 rounded-lg transition ${
                    raceStatus === s.value
                      ? `${s.color} text-white shadow`
                      : "bg-slate-100 dark:bg-slate-600 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Notes */}
            <input
              type="text"
              placeholder="Notes (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-sm rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 outline-none focus:ring-2 focus:ring-cyan-300"
            />

            <button
              onClick={handleSubmit}
              disabled={submitting || !selected}
              className="w-full min-h-12 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white text-sm font-extrabold py-2.5 rounded-xl transition flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Record Result
            </button>
          </div>

          {/* Results List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Results ({results.length})
              </div>
              <button
                onClick={handleRecalculate}
                className="text-xs font-medium text-cyan-600 hover:text-cyan-700 flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Recalculate
              </button>
            </div>

            {loading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="w-5 h-5 text-cyan-500 animate-spin" />
              </div>
            ) : results.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400">No results recorded yet</div>
            ) : (
              <div className="space-y-1">
                {results.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-700/50 border border-slate-100 dark:border-slate-600"
                  >
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      r.overallRank === 1 ? "bg-amber-400 text-amber-900" :
                      r.overallRank === 2 ? "bg-slate-300 text-slate-700" :
                      r.overallRank === 3 ? "bg-orange-300 text-orange-800" :
                      "bg-slate-200 dark:bg-slate-600 text-slate-500 dark:text-slate-300"
                    }`}>
                      {r.overallRank || "-"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-slate-800 dark:text-white truncate">
                        {r.playerName}
                      </div>
                      <div className="text-xs text-slate-400">
                        {r.teamName}{r.heatNumber ? ` · Heat ${r.heatNumber}` : ""}{r.laneNumber ? ` · Lane ${r.laneNumber}` : ""}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-slate-800 dark:text-white">
                        {r.raceStatus === "FINISHED" ? (r.formattedTime || "-") : r.raceStatus}
                      </div>
                      {r.isPersonalBest && (
                        <div className="text-xs font-bold text-emerald-500">PB!</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
