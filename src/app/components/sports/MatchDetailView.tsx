import { useState, useEffect } from "react";
import { X, Loader2, Trophy, ChevronDown, ChevronUp, Camera, Star, Share2, Check, Sparkles, Award, MessageSquare } from "lucide-react";
import { tournamentService, type MatchDetailData, type InningsDetailData } from "../../../services/sports/tournamentService";
import { automationService, type SportsMatchRecapData } from "../../../services/automation/automationService";
import { SportsMatchPhotoGallery } from "./SportsMatchPhotoGallery";
import { SportsMatchRatings } from "./SportsMatchRatings";
import { toast } from "sonner";
import { formatRoundStageLabel, getMatchStage, getStageMeta } from "../../../utils/sportsStageUtils";
import { buildDetailInningsFromLiveState, describeMatchWinnerBanner } from "./scoring/CricketScoringTypes";
import { TeamLogoBadge } from "./teams/TeamLogoBadge";

interface MatchDetailViewProps {
  matchId: number;
  tournamentName?: string;
  eventName?: string;
  onClose: () => void;
}

function ScorecardTable({ innings, index }: { innings: InningsDetailData; index: number }) {
  const [expanded, setExpanded] = useState(index === 0);

  return (
    <div className="border border-slate-200 rounded-lg sm:rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-2.5 py-2 sm:px-4 sm:py-3 bg-slate-50 hover:bg-slate-100 active:scale-[0.99] transition text-left"
      >
        <div>
          <span className="text-[10px] font-bold text-slate-800">{innings.battingTeamName}</span>
          <span className="text-[10px] text-slate-500 ml-1.5 sm:ml-2">
            {innings.totalRuns}/{innings.totalWickets} ({innings.totalOvers} ov)
          </span>
          {innings.target != null && (
            <span className="text-[10px] text-slate-400 ml-1.5 sm:ml-2">Target: {innings.target}</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] text-slate-400">RR: {innings.runRate}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400" />}
        </div>
      </button>

      {expanded && (
        <div className="p-2 sm:p-4 space-y-2 sm:space-y-4">
          {/* Batting */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="text-left py-2 pr-2 font-semibold">Batter</th>
                  <th className="text-right py-2 px-1 font-semibold">R</th>
                  <th className="text-right py-2 px-1 font-semibold">B</th>
                  <th className="text-right py-2 px-1 font-semibold">4s</th>
                  <th className="text-right py-2 px-1 font-semibold">6s</th>
                  <th className="text-right py-2 px-1 font-semibold">SR</th>
                  <th className="text-left py-2 pl-2 font-semibold">Dismissal</th>
                </tr>
              </thead>
              <tbody>
                {innings.batting.map((b) => (
                  <tr key={b.playerId} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="py-1.5 pr-2 font-semibold text-slate-800">{b.playerName}</td>
                    <td className="text-right py-1.5 px-1 font-bold text-slate-800">{b.runsScored}</td>
                    <td className="text-right py-1.5 px-1 text-slate-500">{b.ballsFaced}</td>
                    <td className="text-right py-1.5 px-1 text-slate-500">{b.fours}</td>
                    <td className="text-right py-1.5 px-1 text-slate-500">{b.sixes}</td>
                    <td className="text-right py-1.5 px-1 text-slate-500">{b.strikeRate}</td>
                    <td className="py-1.5 pl-2 text-slate-400 italic text-xs">
                      {b.dismissalType
                        ? `${b.dismissalType.toLowerCase().replace("_", " ")}${b.dismissedBy ? ` b ${b.dismissedBy}` : ""}${b.fielder ? ` c ${b.fielder}` : ""}`
                        : "not out"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Extras */}
          {innings.extras > 0 && (
            <div className="text-xs text-slate-500">
              <span className="font-semibold">Extras:</span> {innings.extras}
              {innings.extrasDetail && <span className="ml-1 text-slate-400">({innings.extrasDetail})</span>}
            </div>
          )}

          {/* Bowling */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="text-left py-2 pr-2 font-semibold">Bowler</th>
                  <th className="text-right py-2 px-1 font-semibold">O</th>
                  <th className="text-right py-2 px-1 font-semibold">M</th>
                  <th className="text-right py-2 px-1 font-semibold">R</th>
                  <th className="text-right py-2 px-1 font-semibold">W</th>
                  <th className="text-right py-2 px-1 font-semibold">Econ</th>
                  <th className="text-right py-2 px-1 font-semibold">Dots</th>
                </tr>
              </thead>
              <tbody>
                {innings.bowling.map((b) => (
                  <tr key={b.playerId} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="py-1.5 pr-2 font-semibold text-slate-800">{b.playerName}</td>
                    <td className="text-right py-1.5 px-1 text-slate-500">{b.oversBowled}</td>
                    <td className="text-right py-1.5 px-1 text-slate-500">{b.maidens}</td>
                    <td className="text-right py-1.5 px-1 text-slate-500">{b.runsConceded}</td>
                    <td className="text-right py-1.5 px-1 font-bold text-slate-800">{b.wicketsTaken}</td>
                    <td className="text-right py-1.5 px-1 text-slate-500">{b.economyRate}</td>
                    <td className="text-right py-1.5 px-1 text-slate-400">{b.dotBalls}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Fall of Wickets */}
          {innings.fallOfWickets && (
            <div className="text-xs text-slate-400">
              <span className="font-semibold text-slate-500">Fall of Wickets:</span> {innings.fallOfWickets}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

type DetailTab = "scorecard" | "photos" | "ratings" | "ai-recap";

function formatScorecardText(d: MatchDetailData): string {
  const lines: string[] = [];
  lines.push(`🏏 ${d.teamA.name} vs ${d.teamB.name}`);
  lines.push(`${d.roundName} · Match #${d.matchNumber}`);
  if (d.scoreTeamA) lines.push(`${d.teamA.name}: ${d.scoreTeamA}`);
  if (d.scoreTeamB) lines.push(`${d.teamB.name}: ${d.scoreTeamB}`);
  const resultBanner = describeMatchWinnerBanner(d.winnerName, d.winMargin);
  if (resultBanner) lines.push(`🏆 ${resultBanner}`);
  if (d.tossWinnerName) lines.push(`Toss: ${d.tossWinnerName} — ${d.tossDecision}`);

  if (d.innings && d.innings.length > 0) {
    for (const inn of d.innings) {
      lines.push("");
      lines.push(`--- ${inn.battingTeamName} ${inn.totalRuns}/${inn.totalWickets} (${inn.totalOvers} ov) ---`);
      if (inn.batting.length > 0) {
        for (const b of inn.batting) {
          const dismissal = b.dismissalType || "not out";
          lines.push(`  ${b.playerName} ${b.runsScored}(${b.ballsFaced}) [${dismissal}]`);
        }
      }
      if (inn.bowling.length > 0) {
        lines.push("  Bowling:");
        for (const bw of inn.bowling) {
          lines.push(`  ${bw.playerName} ${bw.oversBowled}-${bw.maidens}-${bw.runsConceded}-${bw.wicketsTaken}`);
        }
      }
    }
  }

  if (d.manOfMatch) lines.push(`\n⭐ Man of Match: ${d.manOfMatch.name} (${d.manOfMatch.teamName})`);
  return lines.join("\n");
}

export function MatchDetailView({ matchId, tournamentName, eventName, onClose }: MatchDetailViewProps) {
  const [detail, setDetail] = useState<MatchDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>("scorecard");
  const [copied, setCopied] = useState(false);
  const [aiRecap, setAiRecap] = useState<SportsMatchRecapData | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [recapCopied, setRecapCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    tournamentService
      .getMatchDetail(matchId)
      .then(async (d) => {
        if (!active) return d;
        if ((!d.innings || d.innings.length === 0) && (d.scoreTeamA || d.scoreTeamB || d.status === "LIVE" || d.status === "COMPLETED")) {
          const live = await tournamentService.getLiveMatchState(matchId).catch(() => null);
          const fallbackInnings = buildDetailInningsFromLiveState(live);
          if (fallbackInnings.length > 0 && active) {
            setDetail({ ...d, innings: fallbackInnings });
            return d;
          }
        }
        if (active) setDetail(d);
        return d;
      })
      .catch((e) => {
        if (active) setError(e?.message || "Failed to load match details");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [matchId]);

  const handleGenerateRecap = async () => {
    if (!detail) return;
    setAiLoading(true);
    try {
      const res = await automationService.generateMatchRecap({
        matchId,
        sport: detail.sportName || "UNKNOWN",
        tournamentName: detail.roundName || "Mana Community Championship",
        teamA: detail.teamA?.name || "Team A",
        teamB: detail.teamB?.name || "Team B",
        result: detail.winnerName
          ? `${detail.winnerName} won${detail.winMargin ? ` by ${detail.winMargin}` : ""}`
          : "Match concluded",
        scoreSummary: {
          teamA: `${detail.teamA?.name}: ${detail.scoreTeamA || "N/A"}`,
          teamB: `${detail.teamB?.name}: ${detail.scoreTeamB || "N/A"}`,
        },
        topPerformers: detail.topRunScorers?.map((r) => ({
          playerName: r.playerName,
          stats: `${r.totalRuns} runs`,
          team: r.teamName,
        })),
      });

      if (res?.data && res.status !== 'error') {
        setAiRecap(res.data);
        toast.success("AI Match Recap & Badges generated!");
      } else if (res?.status === 'error') {
        toast.error("AI recap unavailable. Ensure the automation engine is running.");
      }
    } catch {
      toast.error("Failed to generate AI recap. Ensure automation engine is running.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4" onClick={onClose}>
      <div
        className="bg-white rounded-xl sm:rounded-2xl shadow-2xl w-full max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-100 px-3 py-2 sm:px-6 sm:py-4 flex items-center justify-between z-10 rounded-t-xl sm:rounded-t-2xl">
          <h3 className="text-xs font-bold text-slate-800 m-0 mb-0">Match Details</h3>
          <button onClick={onClose} className="p-1 sm:p-1.5 hover:bg-slate-100 rounded-lg transition">
            <X className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500" />
          </button>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-12 sm:py-16">
            <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 text-indigo-500 animate-spin" />
          </div>
        )}

        {error && (
          <div className="p-4 sm:p-6 text-center">
            <p className="text-xs sm:text-sm text-red-500">{error}</p>
          </div>
        )}

        {detail && !loading && (
          <div className="p-3 sm:p-6 space-y-3 sm:space-y-6">
            {/* Match Header */}
            <div className="text-center space-y-1.5 sm:space-y-2">
              <div className="flex items-center justify-center gap-2 flex-wrap text-xs text-slate-400 font-semibold uppercase tracking-wider">
                {detail.roundName && (() => {
                  const stageKey = getMatchStage({ roundName: detail.roundName });
                  const meta = getStageMeta(stageKey);
                  return (
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold normal-case tracking-normal ${meta.badgeClass}`}>
                      {formatRoundStageLabel(detail.roundName, undefined, stageKey)}
                    </span>
                  );
                })()}
                <span>
                  {[tournamentName, eventName, detail.roundName, `Match #${detail.matchNumber}`].filter(Boolean).join(" · ")}
                </span>
              </div>

              <div className="flex items-center justify-center gap-2 sm:gap-4">
                <div className="text-right flex-1 min-w-0">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs sm:text-sm font-bold truncate" style={{ color: detail.teamA.color }}>{detail.teamA.name}</span>
                    <TeamLogoBadge
                      name={detail.teamA.name}
                      logoUrl={detail.teamA.logoUrl}
                      colorHex={detail.teamA.color}
                      teamId={detail.teamA.id}
                      className="w-8 h-8 sm:w-10 sm:h-10 border border-slate-200 shadow-xs"
                      textClassName="text-[10px] sm:text-xs font-bold"
                    />
                  </div>
                  {detail.scoreTeamA && (
                    <div className="text-base sm:text-2xl font-bold text-slate-800 mt-1">{detail.scoreTeamA}</div>
                  )}
                </div>
                <div className="text-xs font-bold text-slate-300 px-1.5 sm:px-3 shrink-0">VS</div>
                <div className="text-left flex-1 min-w-0">
                  <div className="flex items-center justify-start gap-2">
                    <TeamLogoBadge
                      name={detail.teamB.name}
                      logoUrl={detail.teamB.logoUrl}
                      colorHex={detail.teamB.color}
                      teamId={detail.teamB.id}
                      className="w-8 h-8 sm:w-10 sm:h-10 border border-slate-200 shadow-xs"
                      textClassName="text-[10px] sm:text-xs font-bold"
                    />
                    <span className="text-xs sm:text-sm font-bold truncate" style={{ color: detail.teamB.color }}>{detail.teamB.name}</span>
                  </div>
                  {detail.scoreTeamB && (
                    <div className="text-base sm:text-2xl font-bold text-slate-800 mt-1">{detail.scoreTeamB}</div>
                  )}
                </div>
              </div>

              {(detail.winnerName || detail.winMargin) && (
                <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-0.5 sm:py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-100">
                  <Trophy className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  {describeMatchWinnerBanner(detail.winnerName, detail.winMargin)}
                </div>
              )}

              {detail.matchSummary && (
                <p className="text-xs text-slate-500 mt-1">{detail.matchSummary}</p>
              )}
            </div>

            {/* Tab Switcher */}
            <div className="flex gap-1 p-1 bg-slate-50 rounded-lg">
              {([
                { key: "scorecard" as DetailTab, label: "Scorecard", icon: Trophy },
                { key: "ai-recap" as DetailTab, label: "AI Recap", icon: Sparkles },
                { key: "photos" as DetailTab, label: "Photos", icon: Camera },
                { key: "ratings" as DetailTab, label: "Ratings", icon: Star },
              ]).map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 sm:py-2 rounded-md text-xs font-semibold transition-all ${
                    activeTab === tab.key
                      ? "bg-white shadow-sm text-slate-800"
                      : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  <tab.icon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* AI Recap Tab */}
            {activeTab === "ai-recap" && (
              <div className="space-y-3 sm:space-y-4">
                {!aiRecap ? (
                  <div className="p-4 sm:p-6 text-center border-2 border-dashed border-indigo-200 rounded-xl sm:rounded-2xl bg-indigo-50/40">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-2 sm:mb-3">
                      <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-800 mb-1">Mana AI Sports Commentator</h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mb-3 sm:mb-4">
                      Automatically analyze scorecard data to produce exciting news headlines, narrative recaps, MVP highlights, and recommended performance badges.
                    </p>
                    <button
                      onClick={handleGenerateRecap}
                      disabled={aiLoading}
                      className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 active:scale-95 text-white font-semibold text-xs sm:text-sm rounded-xl shadow-md transition disabled:opacity-50"
                    >
                      {aiLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Analyzing Scorecard...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Generate Match Recap & Badges
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {/* Headline Banner */}
                    <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> Mana Sports News Desk
                        </span>
                        <button
                          onClick={handleGenerateRecap}
                          disabled={aiLoading}
                          className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                        >
                          Re-generate
                        </button>
                      </div>
                      <h3 className="text-xs font-extrabold text-slate-800 leading-snug">
                        {aiRecap.headline}
                      </h3>
                    </div>

                    {/* Narrative Recap */}
                    <div className="p-3 sm:p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Match Report</h4>
                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                        {aiRecap.recap}
                      </p>
                    </div>

                    {/* Key Moments */}
                    {aiRecap.keyMoments && aiRecap.keyMoments.length > 0 && (
                      <div className="p-3 sm:p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Key Turning Moments</h4>
                        <ul className="space-y-1.5">
                          {aiRecap.keyMoments.map((moment, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                              <span className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0 mt-0.5 text-[10px]">
                                {idx + 1}
                              </span>
                              <span>{moment}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* MVP & Badge Awards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                      {aiRecap.mvp && (
                        <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 uppercase mb-1">
                            <Trophy className="w-3.5 h-3.5" /> Player of the Match (MVP)
                          </div>
                          <div className="font-bold text-xs sm:text-sm text-slate-800">{aiRecap.mvp.playerName}</div>
                          <div className="text-xs text-amber-700 font-semibold mb-1">{aiRecap.mvp.team}</div>
                          <p className="text-xs text-slate-600">{aiRecap.mvp.rationale}</p>
                        </div>
                      )}

                      {aiRecap.badgeRecommendations && aiRecap.badgeRecommendations.length > 0 && (
                        <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-200">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-purple-600 uppercase mb-1">
                            <Award className="w-3.5 h-3.5" /> Recommended Badges
                          </div>
                          <div className="space-y-1.5 mt-1">
                            {aiRecap.badgeRecommendations.map((b, idx) => (
                              <div key={idx} className="text-xs text-slate-700">
                                <span className="font-bold text-purple-700">⭐ {b.badgeName}: </span>
                                <span>{b.playerName} ({b.reason})</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* WhatsApp Bulletin Broadcast */}
                    {aiRecap.socialBulletin && (
                      <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200 flex items-center justify-between">
                        <div className="text-xs text-emerald-800 font-medium truncate mr-2">
                          📢 <span className="font-semibold">WhatsApp Bulletin ready:</span> {aiRecap.socialBulletin.slice(0, 60)}...
                        </div>
                        <button
                          onClick={() => {
                            if (navigator?.clipboard?.writeText) {
                              navigator.clipboard.writeText(aiRecap.socialBulletin).then(() => {
                                setRecapCopied(true);
                                toast.success("WhatsApp bulletin copied to clipboard!");
                                setTimeout(() => setRecapCopied(false), 2000);
                              }).catch(() => toast.error("Could not copy to clipboard"));
                            } else {
                              toast.info("Clipboard access unavailable in this environment");
                            }
                          }}
                          className="shrink-0 px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition flex items-center gap-1"
                        >
                          {recapCopied ? <Check className="w-3 h-3" /> : <MessageSquare className="w-3 h-3" />}
                          {recapCopied ? "Copied" : "Copy Bulletin"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Photos Tab */}
            {activeTab === "photos" && (
              <SportsMatchPhotoGallery matchId={matchId} inline />
            )}

            {/* Ratings Tab */}
            {activeTab === "ratings" && (
              <SportsMatchRatings matchId={matchId} inline />
            )}

            {/* Scorecard Tab */}
            {activeTab === "scorecard" && <>
            {/* Share Scorecard */}
            <div className="flex justify-end">
              <button
                onClick={() => {
                  const text = formatScorecardText(detail);
                  navigator.clipboard.writeText(text).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  });
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all"
                style={{
                  background: copied ? "rgba(16,185,129,0.08)" : "rgba(99,102,241,0.06)",
                  borderColor: copied ? "rgba(16,185,129,0.2)" : "rgba(99,102,241,0.15)",
                  color: copied ? "#10b981" : "#6366f1",
                }}
              >
                {copied ? <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Share2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                {copied ? "Copied!" : "Share Scorecard"}
              </button>
            </div>

            {/* Match Info Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
              {detail.tossWinnerName && (
                <div className="bg-slate-50 rounded-lg sm:rounded-xl px-2 sm:px-3 py-1.5 sm:py-2 border border-slate-100">
                  <div className="text-xs text-slate-400 font-semibold uppercase">Toss</div>
                  <div className="text-xs text-slate-700 font-semibold mt-0.5">
                    {detail.tossWinnerName} — {detail.tossDecision === "BAT" ? "chose to bat first" : detail.tossDecision === "BOWL" ? "chose to bowl first" : detail.tossDecision}
                  </div>
                </div>
              )}
              {detail.manOfMatch && (
                <div className="bg-amber-50 rounded-lg sm:rounded-xl px-2 sm:px-3 py-1.5 sm:py-2 border border-amber-100">
                  <div className="text-xs text-amber-500 font-semibold uppercase">Man of Match</div>
                  <div className="text-xs text-amber-800 font-semibold mt-0.5">{detail.manOfMatch.name}</div>
                  <div className="text-xs text-amber-400">{detail.manOfMatch.teamName}</div>
                </div>
              )}
              {detail.venueName && (
                <div className="bg-slate-50 rounded-lg sm:rounded-xl px-2 sm:px-3 py-1.5 sm:py-2 border border-slate-100">
                  <div className="text-xs text-slate-400 font-semibold uppercase">Venue</div>
                  <div className="text-xs text-slate-700 font-semibold mt-0.5">{detail.venueName}</div>
                  {detail.courtName && <div className="text-xs text-slate-400">{detail.courtName}</div>}
                </div>
              )}
              {detail.umpires && (
                <div className="bg-slate-50 rounded-lg sm:rounded-xl px-2 sm:px-3 py-1.5 sm:py-2 border border-slate-100">
                  <div className="text-xs text-slate-400 font-semibold uppercase">Umpires</div>
                  <div className="text-xs text-slate-700 font-semibold mt-0.5">{detail.umpires}</div>
                </div>
              )}
            </div>

            {/* Scorecards */}
            {detail.innings && detail.innings.length > 0 && (
              <div className="space-y-2 sm:space-y-3">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Scorecard</h3>
                {detail.innings.map((inn, i) => (
                  <ScorecardTable key={i} innings={inn} index={i} />
                ))}
              </div>
            )}

            {/* Top Performers */}
            {((detail.topRunScorers && detail.topRunScorers.length > 0) ||
              (detail.topWicketTakers && detail.topWicketTakers.length > 0)) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
                {detail.topRunScorers && detail.topRunScorers.length > 0 && (
                  <div className="bg-orange-50 rounded-lg sm:rounded-xl p-2.5 sm:p-4 border border-orange-100">
                    <h4 className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-1.5 sm:mb-2">Top Run Scorers</h4>
                    <div className="space-y-1 sm:space-y-1.5">
                      {detail.topRunScorers.slice(0, 3).map((p, i) => (
                        <div key={p.playerId} className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-700">
                            <span className="font-bold text-orange-500 mr-1 sm:mr-1.5">#{i + 1}</span>
                            {p.playerName}
                          </span>
                          <span className="text-[10px] font-bold text-slate-800">{p.totalRuns} runs</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {detail.topWicketTakers && detail.topWicketTakers.length > 0 && (
                  <div className="bg-purple-50 rounded-lg sm:rounded-xl p-2.5 sm:p-4 border border-purple-100">
                    <h4 className="text-xs font-bold text-purple-600 uppercase tracking-wider mb-1.5 sm:mb-2">Top Wicket Takers</h4>
                    <div className="space-y-1 sm:space-y-1.5">
                      {detail.topWicketTakers.slice(0, 3).map((p, i) => (
                        <div key={p.playerId} className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-700">
                            <span className="font-bold text-purple-500 mr-1 sm:mr-1.5">#{i + 1}</span>
                            {p.playerName}
                          </span>
                          <span className="text-[10px] font-bold text-slate-800">{p.totalWickets} wkts</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* No scorecard data */}
            {(!detail.innings || detail.innings.length === 0) && (
              <div className="text-center py-8 text-sm text-slate-400">
                No scorecard data recorded for this match yet.
              </div>
            )}
            </>}
          </div>
        )}
      </div>
    </div>
  );
}
