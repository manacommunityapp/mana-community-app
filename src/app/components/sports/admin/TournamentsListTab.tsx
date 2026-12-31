import { useState, useMemo } from "react";
import { Plus, Play, Lock, Trash2, X, CalendarClock, Radio, Send, CheckCircle2, Layers, ListFilter, Search, Edit2, Users } from "lucide-react";
import { Link } from "react-router";
import { TournamentSection } from "./TournamentSection";
import type { SportsEvent, TournamentRegistration, AuctionTeam } from "../../../../types/api";
import {
  getEventOperationalPhase,
  getPhaseMeta,
  summarizeEventPhases,
  getEventScheduleProgressText,
} from "../../../../utils/sportsPhaseUtils";

interface TournamentsListTabProps {
  setActiveTab: (val: any) => void;
  draftEvents: SportsEvent[];
  liveEvents: SportsEvent[];
  completedEvents: SportsEvent[];
  handleEdit: (e: SportsEvent) => void;
  handleDelete: (id: number) => void;
  handleActivate: (id: number) => void;
  handleAnnounce: (id: number, name: string) => void;
  handleViewPlayers: (id: number, forceReload?: boolean) => void;
  handleViewCaptains: (id: number, forceReload?: boolean) => void;
  handleToggleCaptainNomination?: (eventId: number, open: boolean) => Promise<void> | void;
  viewingEventId: number | null;
  viewMode: "players" | "captains" | null | undefined;
  registrations: TournamentRegistration[];
  nominatedCaptains: AuctionTeam[];
  loadingRegs: boolean;
  handleConfirmRegistration: (regId: number) => void;
  handleRejectRegistration: (regId: number) => void;
  handleConfirmCaptain: (teamId: number, confirm: boolean) => void;
  handleWithdrawCaptain: (teamId: number) => void;
  handleChangeCaptain: (teamId: number, registrationId: number) => void;
  setSelectedEventIdForAdd: (id: number) => void;
  setShowAddPlayerModal: (show: boolean) => void;
  setSelectedEventIdForImport: (id: number) => void;
  setShowImportModal: (show: boolean) => void;
  setImportStep: (step: number) => void;
  activeTournamentId?: number | null;
  setTournamentContext?: (id: number, name: string) => void;
  clearTournamentContext?: () => void;
  onGoToConfigureEvents?: () => void;
  handleSportEdit?: (ev: any) => void;
  handleSportDelete?: (id: number) => void;
  handleCloseTournament?: (id: number) => void;
  handleCompleteTournament?: (id: number) => void;
  handleCloseEvent?: (id: number) => void;
  handleStartEventRegistration?: (id: number, name?: string) => void;
  handleStartAllPendingEvents?: (tournamentId: number, eventIds?: number[]) => void;
  handleStartEventExecution?: (id: number, name?: string) => void;
  handleCompleteEvent?: (id: number, name?: string) => void;
  handlePublishEventSchedule?: (configId: number, name?: string) => void;
  phaseFilter?: string;
  setPhaseFilter?: (phase: string) => void;
  listViewMode?: "grouped" | "flat";
  setListViewMode?: (mode: "grouped" | "flat") => void;
  onOpenSportPicker?: () => void;
  selectedEventIds?: number[];
  onToggleSelectEvent?: (id: number) => void;
  onSelectAllEvents?: (ids: number[], select: boolean) => void;
  onClearSelectedEvents?: () => void;
  onBatchStartEvents?: (ids?: number[]) => void;
  onBatchCloseEvents?: (ids?: number[]) => void;
  onBatchDeleteEvents?: (ids?: number[]) => void;
  onBatchStartLiveEvents?: (ids?: number[]) => void;
  onBatchCompleteEvents?: (ids?: number[]) => void;
}

/** "Tournaments List" sub-tab of the Sports Event screen. */
export function TournamentsListTab({
  setActiveTab,
  draftEvents,
  liveEvents,
  completedEvents,
  handleEdit,
  handleDelete,
  handleActivate,
  handleCloseTournament,
  handleCompleteTournament,
  handleCloseEvent,
  handleStartEventRegistration,
  handleStartAllPendingEvents,
  handleStartEventExecution,
  handleCompleteEvent,
  handlePublishEventSchedule,
  phaseFilter: controlledPhaseFilter,
  setPhaseFilter: setControlledPhaseFilter,
  listViewMode: controlledViewMode,
  setListViewMode: setControlledViewMode,
  handleAnnounce,
  handleViewPlayers,
  handleViewCaptains,
  handleToggleCaptainNomination,
  viewingEventId,
  viewMode,
  registrations,
  nominatedCaptains,
  loadingRegs,
  handleConfirmRegistration,
  handleRejectRegistration,
  handleConfirmCaptain,
  handleWithdrawCaptain,
  handleChangeCaptain,
  setSelectedEventIdForAdd,
  setShowAddPlayerModal,
  setSelectedEventIdForImport,
  setShowImportModal,
  setImportStep,
  activeTournamentId,
  setTournamentContext,
  clearTournamentContext,
  onGoToConfigureEvents,
  handleSportEdit,
  handleSportDelete,
  onOpenSportPicker,
  selectedEventIds,
  onToggleSelectEvent,
  onSelectAllEvents,
  onClearSelectedEvents,
  onBatchStartEvents,
  onBatchCloseEvents,
  onBatchDeleteEvents,
  onBatchStartLiveEvents,
  onBatchCompleteEvents,
}: TournamentsListTabProps) {
  const [internalPhaseFilter, setInternalPhaseFilter] = useState<string>("ALL");
  const [internalListViewMode, setInternalListViewMode] = useState<"grouped" | "flat">("grouped");
  const [flatSearch, setFlatSearch] = useState<string>("");

  const phaseFilter = controlledPhaseFilter ?? internalPhaseFilter;
  const setPhaseFilter = setControlledPhaseFilter ?? setInternalPhaseFilter;
  const listViewMode = controlledViewMode ?? internalListViewMode;
  const setListViewMode = setControlledViewMode ?? setInternalListViewMode;

  const allTournaments = useMemo(() => [...draftEvents, ...liveEvents, ...completedEvents], [draftEvents, liveEvents, completedEvents]);

  const flattenedEvents = useMemo(() => {
    const map = new Map<number, any>();
    for (const t of allTournaments as Array<(typeof allTournaments)[number] & { sportsEvents?: any[]; event?: any }>) {
      const nested = Array.isArray(t.sportsEvents) && t.sportsEvents.length > 0 ? t.sportsEvents : (t.event ? [t.event] : []);
      for (const ev of nested) {
        if (!ev || !ev.id) continue;
        if (!map.has(ev.id)) {
          map.set(ev.id, {
            ...ev,
            parentTournament: t,
            parentTournamentId: t.id,
            parentTournamentName: t.name,
          });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      const pa = getPhaseMeta(getEventOperationalPhase(a)).urgencyOrder;
      const pb = getPhaseMeta(getEventOperationalPhase(b)).urgencyOrder;
      if (pa !== pb) return pa - pb;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  }, [allTournaments]);

  const phaseCounts = useMemo(() => summarizeEventPhases(flattenedEvents), [flattenedEvents]);

  const filteredFlatEvents = useMemo(() => {
    const q = flatSearch.trim().toLowerCase();
    return flattenedEvents.filter((ev) => {
      if (phaseFilter && phaseFilter !== "ALL") {
        const ph = getEventOperationalPhase(ev);
        if (phaseFilter === "NEEDS_ACTION") {
          if (ph !== "NOT_STARTED" && ph !== "NEEDS_AUCTION" && ph !== "NEEDS_SCHEDULE" && ph !== "SCHEDULE_DRAFT") {
            return false;
          }
        } else if (ph !== phaseFilter) {
          return false;
        }
      }
      if (q) {
        const nameMatch = String(ev.name || "").toLowerCase().includes(q);
        const tourneyMatch = String(ev.parentTournamentName || "").toLowerCase().includes(q);
        const sportMatch = String(ev.sport?.name || ev.sportName || "").toLowerCase().includes(q);
        if (!nameMatch && !tourneyMatch && !sportMatch) return false;
      }
      return true;
    });
  }, [flattenedEvents, phaseFilter, flatSearch]);
  
  const onEditEvent = handleSportEdit ? (ev: any) => {
    handleSportEdit(ev);
    setActiveTab("sports-event");
  } : undefined;

  const onAddEventToTournament = (id: number, name: string) => {
    setTournamentContext?.(id, name);
    onGoToConfigureEvents?.();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-left">
          <h3 className="text-xs font-bold text-slate-800">Sports Event List</h3>
          <p className="text-sm text-slate-500 mt-1">Manage tournaments and venues for your community</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenSportPicker && (
            <button
              type="button"
              disabled
              title="Disabled for now"
              className="px-3.5 py-2.5 bg-slate-100 text-slate-400 text-sm font-semibold rounded-lg border border-slate-200 transition-colors flex items-center gap-2 cursor-not-allowed opacity-60 shadow-none"
            >
              <Plus className="w-4 h-4" /> Select a Sport
            </button>
          )}
          <button
            onClick={() => setActiveTab("create-tournament")}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm"
            style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)", boxShadow: "0 2px 10px rgba(99,102,241,0.3)" }}
          >
            <Plus className="w-4 h-4" /> New Tournament
          </button>
        </div>
      </div>

      {allTournaments.length === 0 ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-8 sm:p-12 text-center shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mx-auto mb-4 text-2xl shadow-xs">
            🏆
          </div>
          <h3 className="text-xs font-bold text-slate-800 mb-1.5">No Sport Events Available</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-6">
            There are currently no sports events or tournaments created for your community. Get started by selecting a sport to configure your events.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {onOpenSportPicker && (
              <button
                type="button"
                disabled
                title="Disabled for now"
                className="px-5 py-2.5 bg-slate-100 text-slate-400 text-sm font-semibold rounded-xl border border-slate-200 flex items-center gap-2 cursor-not-allowed opacity-60 shadow-none"
              >
                <Plus className="w-4 h-4" /> Select a Sport
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab("create-tournament")}
              className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-600 text-sm font-semibold rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              Create Tournament
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Operational Phase Filter & View Switcher Bar */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-3 sm:p-3.5 shadow-2xs space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <ListFilter className="w-3.5 h-3.5 text-indigo-600" />
                <span>Event Lifecycle Filter</span>
                <span className="text-[11px] font-medium text-slate-400">({phaseCounts.total} events)</span>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-100 p-0.5 rounded-lg self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setListViewMode("grouped")}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer flex items-center gap-1 ${
                    listViewMode === "grouped"
                      ? "bg-white text-indigo-700 shadow-2xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Layers className="w-3 h-3" /> By Tournament
                </button>
                <button
                  type="button"
                  onClick={() => setListViewMode("flat")}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer flex items-center gap-1 ${
                    listViewMode === "flat"
                      ? "bg-white text-indigo-700 shadow-2xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Radio className="w-3 h-3" /> Flat Event Queue
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "ALL", label: "All Events", count: phaseCounts.total, activeCls: "bg-slate-800 text-white border-slate-800", idleCls: "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100" },
                { key: "NEEDS_ACTION", label: "Needs Action", count: phaseCounts.needsAction, activeCls: "bg-amber-600 text-white border-amber-600", idleCls: "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100" },
                { key: "NOT_STARTED", label: "Not Started", count: phaseCounts.notStarted, activeCls: "bg-slate-600 text-white border-slate-600", idleCls: "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100" },
                { key: "REGISTRATION_OPEN", label: "Reg Open", count: phaseCounts.regOpen, activeCls: "bg-blue-600 text-white border-blue-600", idleCls: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100" },
                { key: "NEEDS_SCHEDULE", label: "Needs Schedule", count: phaseCounts.needsSchedule, activeCls: "bg-orange-600 text-white border-orange-600", idleCls: "bg-orange-50 text-orange-800 border-orange-200 hover:bg-orange-100" },
                { key: "SCHEDULE_DRAFT", label: "Draft Sched", count: phaseCounts.scheduleDraft, activeCls: "bg-indigo-600 text-white border-indigo-600", idleCls: "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100" },
                { key: "SCHEDULED", label: "Scheduled Ready", count: phaseCounts.scheduled, activeCls: "bg-cyan-700 text-white border-cyan-700", idleCls: "bg-cyan-50 text-cyan-800 border-cyan-200 hover:bg-cyan-100" },
                { key: "RUNNING", label: "Running", count: phaseCounts.running, activeCls: "bg-emerald-600 text-white border-emerald-600", idleCls: "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100" },
                { key: "COMPLETED", label: "Completed", count: phaseCounts.completed, activeCls: "bg-violet-600 text-white border-violet-600", idleCls: "bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100" },
              ].map((pill) => {
                const isActive = phaseFilter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setPhaseFilter(pill.key)}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 ${
                      isActive ? pill.activeCls : pill.idleCls
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span className={`px-1.5 py-0.2 rounded text-[10px] ${isActive ? "bg-white/20 text-white" : "bg-white text-slate-700 border border-slate-200/70"}`}>
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {listViewMode === "flat" ? (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-3 sm:p-4 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={flatSearch}
                    onChange={(e) => setFlatSearch(e.target.value)}
                    placeholder="Search events by name, sport, or tournament..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </div>
                {onSelectAllEvents && filteredFlatEvents.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const ids = filteredFlatEvents.map((e) => e.id);
                      const allSel = ids.every((id) => selectedEventIds?.includes(id));
                      onSelectAllEvents(ids, !allSel);
                    }}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50/50 cursor-pointer self-start sm:self-auto"
                  >
                    {filteredFlatEvents.every((e) => selectedEventIds?.includes(e.id)) ? "Deselect Visible" : `Select All (${filteredFlatEvents.length})`}
                  </button>
                )}
              </div>

              {filteredFlatEvents.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No sports events match the selected phase or search filter.
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredFlatEvents.map((ev) => {
                    const phase = getEventOperationalPhase(ev);
                    const meta = getPhaseMeta(phase);
                    const regStatus = ev.registrationStatus || ev.status || "DRAFT";
                    const cfgId = ev.scheduleSummary?.configId;
                    const totalM = Number(ev.scheduleSummary?.totalMatches ?? 0);
                    const compM = Number(ev.scheduleSummary?.completedMatches ?? 0);
                    const pct = totalM > 0 ? Math.min(Math.round((compM / totalM) * 100), 100) : 0;
                    const isSelected = Boolean(selectedEventIds?.includes(ev.id));

                    return (
                      <div
                        key={ev.id}
                        className={`p-3 rounded-xl border transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                          isSelected ? "bg-indigo-50/60 border-indigo-400 ring-1 ring-indigo-200" : "bg-slate-50/60 border-slate-200/80 hover:bg-white"
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0 flex-1 text-left">
                          {onToggleSelectEvent && (
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => onToggleSelectEvent(ev.id)}
                              className="w-4 h-4 mt-0.5 rounded border-slate-300 text-indigo-600 cursor-pointer shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-800">{ev.name}</span>
                              {ev.parentTournamentName && (
                                <span className="text-[10px] font-medium text-slate-500 bg-white border border-slate-200 px-1.5 py-0.2 rounded">
                                  {ev.parentTournamentName}
                                </span>
                              )}
                              {(ev.sport?.name || ev.sportName) && (
                                <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-1.5 py-0.2 rounded uppercase">
                                  {ev.sport?.name || ev.sportName}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                              <span>{getEventScheduleProgressText(ev)}</span>
                              {ev.registeredCount != null && (
                                <span>• Entries: {ev.registeredCount}{ev.maxParticipants ? `/${ev.maxParticipants}` : ""}</span>
                              )}
                            </div>

                            {totalM > 0 && (
                              <div className="w-full max-w-xs h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all ${phase === "RUNNING" ? "bg-emerald-500" : phase === "COMPLETED" ? "bg-violet-500" : "bg-cyan-500"}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-white border border-slate-200 text-slate-600">
                            {regStatus}
                          </span>
                          <span className={`text-[10px] px-2 py-0.5 rounded font-bold inline-flex items-center gap-1 ${meta.badgeClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                            {meta.label}
                          </span>

                          {phase === "NOT_STARTED" && handleStartEventRegistration && (
                            <button
                              type="button"
                              onClick={() => handleStartEventRegistration(ev.id, ev.name)}
                              className="text-xs px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-white" /> Start Reg
                            </button>
                          )}
                          {phase === "REGISTRATION_OPEN" && handleCloseEvent && (
                            <button
                              type="button"
                              onClick={() => handleCloseEvent(ev.id)}
                              className="text-xs px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Lock className="w-3 h-3" /> Close Reg
                            </button>
                          )}
                          {phase === "NEEDS_SCHEDULE" && (
                            <Link
                              to={`/sports/schedule?eventId=${ev.id}&tab=setup`}
                              className="text-xs px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <CalendarClock className="w-3 h-3" /> Schedule Now
                            </Link>
                          )}
                          {phase === "SCHEDULE_DRAFT" && cfgId && handlePublishEventSchedule && (
                            <button
                              type="button"
                              onClick={() => handlePublishEventSchedule(cfgId, ev.name)}
                              className="text-xs px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3 h-3" /> Publish Sched
                            </button>
                          )}
                          {phase === "SCHEDULED" && handleStartEventExecution && (
                            <button
                              type="button"
                              onClick={() => handleStartEventExecution(ev.id, ev.name)}
                              className="text-xs px-2.5 py-1 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-white" /> Start Event
                            </button>
                          )}
                          {phase === "RUNNING" && (
                            <>
                              <Link
                                to={cfgId ? `/sports/schedule?configId=${cfgId}&eventId=${ev.id}&tab=published` : `/sports/schedule?eventId=${ev.id}&tab=published`}
                                className="text-xs px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Radio className="w-3 h-3" /> Live Console
                              </Link>
                              {handleCompleteEvent && (
                                <button
                                  type="button"
                                  onClick={() => handleCompleteEvent(ev.id, ev.name)}
                                  className="text-xs px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3 h-3" /> Complete
                                </button>
                              )}
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleViewPlayers(ev.id)}
                            className="text-xs px-2 py-1 border border-slate-200 bg-white text-slate-600 hover:text-indigo-600 rounded-lg flex items-center gap-1 cursor-pointer"
                            title="View Players"
                          >
                            <Users className="w-3 h-3" />
                          </button>
                          {onEditEvent && (
                            <button
                              type="button"
                              onClick={() => onEditEvent({ ...ev, tournament: ev.parentTournament, tournamentId: ev.parentTournamentId, tournamentName: ev.parentTournamentName })}
                              className="text-xs px-2 py-1 border border-slate-200 bg-white text-slate-600 hover:text-orange-600 rounded-lg flex items-center gap-1 cursor-pointer"
                              title="Edit Event"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
          {/* Draft Tournaments */}
          <TournamentSection
            title="Draft Tournaments"
            badge={draftEvents.length}
            badgeColor="bg-slate-100 text-slate-600 border border-slate-200"
            emptyText="No draft tournaments"
            events={draftEvents}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onActivate={handleActivate}
            onCloseTournament={handleCloseTournament}
            onCloseEvent={handleCloseEvent}
            onStartEvent={handleStartEventRegistration}
            onStartAllPendingEvents={handleStartAllPendingEvents}
            onStartEventExecution={handleStartEventExecution}
            onCompleteEvent={handleCompleteEvent}
            onPublishSchedule={handlePublishEventSchedule}
            phaseFilter={phaseFilter}
            onAnnounce={handleAnnounce}
            showActivate
            onEditEvent={onEditEvent}
            onDeleteEvent={handleSportDelete}
            onAddEventToTournament={onAddEventToTournament}
            onViewPlayers={handleViewPlayers}
            onViewCaptains={handleViewCaptains}
            onToggleCaptainNomination={handleToggleCaptainNomination}
            viewingEventId={viewingEventId}
            viewMode={viewMode || undefined}
            registrations={registrations}
            nominatedCaptains={nominatedCaptains}
            loadingRegs={loadingRegs}
            onConfirmRegistration={handleConfirmRegistration}
            onRejectRegistration={handleRejectRegistration}
            onConfirmCaptain={handleConfirmCaptain}
            onWithdrawCaptain={handleWithdrawCaptain}
            onChangeCaptain={handleChangeCaptain}
            onAddParticipant={(eventId) => {
              setSelectedEventIdForAdd(eventId);
              setShowAddPlayerModal(true);
            }}
            onImportParticipants={(eventId) => {
              setSelectedEventIdForImport(eventId);
              setShowImportModal(true);
              setImportStep(1);
            }}
            selectedEventIds={selectedEventIds}
            onToggleSelectEvent={onToggleSelectEvent}
            onSelectAllEvents={onSelectAllEvents}
          />

          {/* Active Tournaments */}
          <TournamentSection
            title="Open for Registration"
            badge={liveEvents.length}
            badgeColor="bg-emerald-50 text-emerald-600 border border-emerald-200"
            emptyText="No active tournaments"
            events={liveEvents}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onCloseTournament={handleCloseTournament}
            onCompleteTournament={handleCompleteTournament}
            onCloseEvent={handleCloseEvent}
            onStartEvent={handleStartEventRegistration}
            onStartAllPendingEvents={handleStartAllPendingEvents}
            onStartEventExecution={handleStartEventExecution}
            onCompleteEvent={handleCompleteEvent}
            onPublishSchedule={handlePublishEventSchedule}
            phaseFilter={phaseFilter}
            onAnnounce={handleAnnounce}
            onViewPlayers={handleViewPlayers}
            onViewCaptains={handleViewCaptains}
            onToggleCaptainNomination={handleToggleCaptainNomination}
            viewingEventId={viewingEventId}
            viewMode={viewMode || undefined}
            registrations={registrations}
            nominatedCaptains={nominatedCaptains}
            loadingRegs={loadingRegs}
            onConfirmRegistration={handleConfirmRegistration}
            onRejectRegistration={handleRejectRegistration}
            onConfirmCaptain={handleConfirmCaptain}
            onWithdrawCaptain={handleWithdrawCaptain}
            onChangeCaptain={handleChangeCaptain}
            onAddParticipant={(eventId) => {
              setSelectedEventIdForAdd(eventId);
              setShowAddPlayerModal(true);
            }}
            onImportParticipants={(eventId) => {
              setSelectedEventIdForImport(eventId);
              setShowImportModal(true);
              setImportStep(1);
            }}
            onEditEvent={onEditEvent}
            onDeleteEvent={handleSportDelete}
            onAddEventToTournament={onAddEventToTournament}
            selectedEventIds={selectedEventIds}
            onToggleSelectEvent={onToggleSelectEvent}
            onSelectAllEvents={onSelectAllEvents}
          />

          {/* Completed Tournaments */}
          <TournamentSection
            title="Completed Tournaments"
            badge={completedEvents.length}
            badgeColor="bg-blue-50 text-blue-600 border border-blue-200"
            emptyText="No completed tournaments"
            events={completedEvents}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onCloseTournament={handleCloseTournament}
            onCloseEvent={handleCloseEvent}
            onStartEvent={handleStartEventRegistration}
            onStartAllPendingEvents={handleStartAllPendingEvents}
            onStartEventExecution={handleStartEventExecution}
            onCompleteEvent={handleCompleteEvent}
            onPublishSchedule={handlePublishEventSchedule}
            phaseFilter={phaseFilter}
            onEditEvent={onEditEvent}
            onDeleteEvent={handleSportDelete}
            onAddEventToTournament={onAddEventToTournament}
            onViewPlayers={handleViewPlayers}
            onViewCaptains={handleViewCaptains}
            onToggleCaptainNomination={handleToggleCaptainNomination}
            viewingEventId={viewingEventId}
            viewMode={viewMode || undefined}
            registrations={registrations}
            nominatedCaptains={nominatedCaptains}
            loadingRegs={loadingRegs}
            onConfirmRegistration={handleConfirmRegistration}
            onRejectRegistration={handleRejectRegistration}
            onConfirmCaptain={handleConfirmCaptain}
            onWithdrawCaptain={handleWithdrawCaptain}
            onChangeCaptain={handleChangeCaptain}
            onAddParticipant={(eventId) => {
              setSelectedEventIdForAdd(eventId);
              setShowAddPlayerModal(true);
            }}
            onImportParticipants={(eventId) => {
              setSelectedEventIdForImport(eventId);
              setShowImportModal(true);
              setImportStep(1);
            }}
            selectedEventIds={selectedEventIds}
            onToggleSelectEvent={onToggleSelectEvent}
            onSelectAllEvents={onSelectAllEvents}
          />
            </>
          )}
        </>
      )}

      {/* Floating Bulk Action Bar */}
      {selectedEventIds && selectedEventIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 sm:gap-3 bg-slate-900/95 text-white px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl shadow-2xl backdrop-blur-md border border-slate-700/80 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="flex items-center gap-2 pr-2.5 sm:pr-3 border-r border-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
            <span className="text-xs font-bold whitespace-nowrap">
              {selectedEventIds.length} {selectedEventIds.length === 1 ? "Event" : "Events"} Selected
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {onBatchStartEvents && (
              <button
                type="button"
                onClick={() => onBatchStartEvents(selectedEventIds)}
                className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors cursor-pointer flex items-center gap-1 sm:gap-1.5 shadow-sm"
                title="Start/Open registration for selected events"
              >
                <Play className="w-3.5 h-3.5 fill-white shrink-0" />
                <span>Start Reg</span>
              </button>
            )}

            {onBatchCloseEvents && (
              <button
                type="button"
                onClick={() => onBatchCloseEvents(selectedEventIds)}
                className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white rounded-lg transition-colors cursor-pointer flex items-center gap-1 sm:gap-1.5 shadow-sm"
                title="Close registration for selected events"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>Close Reg</span>
              </button>
            )}

            {onBatchStartLiveEvents && (
              <button
                type="button"
                onClick={() => onBatchStartLiveEvents(selectedEventIds)}
                className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors cursor-pointer flex items-center gap-1 sm:gap-1.5 shadow-sm"
                title="Start / Go Live for selected scheduled events"
              >
                <Radio className="w-3.5 h-3.5 shrink-0" />
                <span>Start Event</span>
              </button>
            )}

            {onBatchCompleteEvents && (
              <button
                type="button"
                onClick={() => onBatchCompleteEvents(selectedEventIds)}
                className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors cursor-pointer flex items-center gap-1 sm:gap-1.5 shadow-sm"
                title="Mark selected events Completed"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Complete</span>
              </button>
            )}

            {onBatchDeleteEvents && (
              <button
                type="button"
                onClick={() => onBatchDeleteEvents(selectedEventIds)}
                className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors cursor-pointer flex items-center gap-1 sm:gap-1.5 shadow-sm"
                title="Delete selected events"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>Delete</span>
              </button>
            )}

            {onClearSelectedEvents && (
              <button
                type="button"
                onClick={onClearSelectedEvents}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer ml-1"
                title="Deselect all"
              >
                <X className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
