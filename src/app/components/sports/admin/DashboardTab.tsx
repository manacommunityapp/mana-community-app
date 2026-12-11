import { useState, useMemo } from "react";
import { Trophy, Users, MapPin, ClipboardList, ShieldCheck, CalendarCheck, XCircle, ArrowUpRight, Play, CalendarClock, Radio, CheckCircle2, FileEdit } from "lucide-react";
import { summarizeEventPhases } from "../../../../utils/sportsPhaseUtils";

interface PendingReg {
  id: number;
  teamName: string;
  sport: string;
  captain: string;
  email: string;
  members: number;
  date: string;
}

interface Team {
  id: number;
  name: string;
  sport: string;
  division: string;
  captain: string;
  members: number;
  status: string;
  record: string;
}

interface DashboardTabProps {
  activeTournaments: any[];
  teamsList: Team[];
  pendingList: PendingReg[];
  venues: any[];
  activeEvents: any[];
  approveTeam: (id: number) => void;
  rejectTeam?: (id: number) => void;
  setActiveTab: (tab: any) => void;
  setSportsEventSubTab?: (tab: "list" | "config") => void;
  setSportsEventPhaseFilter?: (phase: string) => void;
  setSportsEventViewMode?: (mode: "grouped" | "flat") => void;
  setTeamsViewMode?: (mode: "approved" | "pending" | "all") => void;
}

export function DashboardTab({
  activeTournaments,
  teamsList,
  pendingList,
  venues,
  activeEvents,
  approveTeam,
  rejectTeam,
  setActiveTab,
  setSportsEventSubTab,
  setSportsEventPhaseFilter,
  setSportsEventViewMode,
  setTeamsViewMode,
}: DashboardTabProps) {
  const [showAllPending, setShowAllPending] = useState(false);
  const [showAllTournaments, setShowAllTournaments] = useState(false);
  const visiblePending = showAllPending ? pendingList : pendingList.slice(0, 5);
  const visibleTournaments = showAllTournaments ? activeTournaments : activeTournaments.slice(0, 6);
  const phaseCounts = useMemo(() => summarizeEventPhases(activeEvents), [activeEvents]);

  const jumpToEventPhase = (phase: string) => {
    setSportsEventPhaseFilter?.(phase);
    setSportsEventViewMode?.(phase === "ALL" ? "grouped" : "flat");
    setSportsEventSubTab?.("list");
    setActiveTab("sports-event");
  };
  return (
    <div className="space-y-6 animate-fade-in-up text-left">
      {/* Hero Welcome Banner */}
      <div
        className="rounded-3xl py-4 px-6 text-white relative overflow-hidden shadow-lg border border-indigo-500/10"
        style={{
          background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)",
        }}
      >
        <div className="absolute top-0 right-0 p-2 opacity-10 pointer-events-none">
          <ShieldCheck className="w-28 h-28 rotate-12" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xs font-extrabold tracking-tight flex flex-wrap items-baseline gap-2">
              <span>Overview</span>
              <span className="text-[10px] font-normal text-indigo-200">
                Manage community sports events and rules
              </span>
            </h2>
          </div>
          
          <div className="text-left md:text-right space-y-1 max-w-md">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-widest uppercase bg-indigo-500/30 border border-indigo-400/20 text-indigo-200 inline-block mb-0.5">
              Control Panel
            </span>
            <h3 className="text-xs font-extrabold tracking-tight">Admin Command Center</h3>
            <p className="text-xs text-indigo-200 leading-relaxed">
              Configure sports rules, approve pending teams, manage tournament categories, and overview active registrations.
            </p>
          </div>
        </div>
      </div>

      {/* Quick Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5">
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setSportsEventSubTab?.("list");
            setActiveTab("sports-event");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setSportsEventSubTab?.("list");
              setActiveTab("sports-event");
            }
          }}
          title="Go to Active Tournaments in Sports Events"
          className="bg-white rounded-xl p-2.5 sm:p-3 border border-slate-100 shadow-xs flex flex-col justify-between hover:shadow-md hover:border-indigo-300 hover:scale-[1.02] active:scale-[0.99] transition-all duration-200 cursor-pointer group text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider group-hover:text-indigo-600 transition-colors">
              Active Tournaments
            </span>
            <div className="p-1 sm:p-1.5 bg-indigo-50 text-indigo-600 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-all duration-200 flex items-center gap-0.5">
              <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <ArrowUpRight className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
          <div className="mt-1 sm:mt-2 flex items-baseline gap-1.5">
            <span className="text-[10px] font-extrabold text-slate-800 tracking-tight">{activeTournaments.length}</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 uppercase tracking-wider group-hover:bg-indigo-100 transition-colors">Events</span>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => jumpToEventPhase("ALL")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              jumpToEventPhase("ALL");
            }
          }}
          title="View Sports Event Lifecycle Breakdown"
          className="bg-white rounded-xl p-2.5 sm:p-3 border border-slate-100 shadow-xs flex flex-col justify-between hover:shadow-md hover:border-violet-300 hover:scale-[1.02] active:scale-[0.99] transition-all duration-200 cursor-pointer group text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider group-hover:text-violet-600 transition-colors">
              Scheduled / Running
            </span>
            <div className="p-1 sm:p-1.5 bg-violet-50 text-violet-600 rounded-lg group-hover:bg-violet-600 group-hover:text-white transition-all duration-200 flex items-center gap-0.5">
              <CalendarCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <ArrowUpRight className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
          <div className="mt-1 sm:mt-2 flex flex-wrap items-baseline gap-1.5">
            <span className="text-[10px] font-extrabold text-slate-800 tracking-tight">
              {phaseCounts.scheduled + phaseCounts.running}
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 uppercase tracking-wider">
              {phaseCounts.running} Live
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 uppercase tracking-wider">
              {phaseCounts.needsSchedule} Unsched
            </span>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setTeamsViewMode?.("approved");
            setActiveTab("teams");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setTeamsViewMode?.("approved");
              setActiveTab("teams");
            }
          }}
          title="Go to Approved Teams in Teams Management"
          className="bg-white rounded-xl p-2.5 sm:p-3 border border-slate-100 shadow-xs flex flex-col justify-between hover:shadow-md hover:border-emerald-300 hover:scale-[1.02] active:scale-[0.99] transition-all duration-200 cursor-pointer group text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider group-hover:text-emerald-600 transition-colors">
              Registered Teams
            </span>
            <div className="p-1 sm:p-1.5 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-all duration-200 flex items-center gap-0.5">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <ArrowUpRight className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
          <div className="mt-1 sm:mt-2 flex items-baseline gap-1.5">
            <span className="text-[10px] font-extrabold text-slate-800 tracking-tight">{teamsList.length}</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 uppercase tracking-wider group-hover:bg-emerald-100 transition-colors">Approved</span>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setTeamsViewMode?.("pending");
            setActiveTab("teams");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setTeamsViewMode?.("pending");
              setActiveTab("teams");
            }
          }}
          title="Review Pending Team Approvals"
          className="bg-white rounded-xl p-2.5 sm:p-3 border border-slate-100 shadow-xs flex flex-col justify-between hover:shadow-md hover:border-amber-300 hover:scale-[1.02] active:scale-[0.99] transition-all duration-200 cursor-pointer group text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider group-hover:text-amber-600 transition-colors">
              Pending Approval
            </span>
            <div className="p-1 sm:p-1.5 bg-amber-50 text-amber-600 rounded-lg group-hover:bg-amber-600 group-hover:text-white transition-all duration-200 flex items-center gap-0.5">
              <ClipboardList className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <ArrowUpRight className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
          <div className="mt-1 sm:mt-2 flex items-baseline gap-1.5">
            <span className="text-[10px] font-extrabold text-slate-800 tracking-tight">{pendingList.length}</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 uppercase tracking-wider animate-pulse group-hover:bg-amber-100 transition-colors">Pending</span>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setActiveTab("create-venue");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setActiveTab("create-venue");
            }
          }}
          title="Manage Sports Venues & Locations"
          className="bg-white rounded-xl p-2.5 sm:p-3 border border-slate-100 shadow-xs flex flex-col justify-between hover:shadow-md hover:border-blue-300 hover:scale-[1.02] active:scale-[0.99] transition-all duration-200 cursor-pointer group text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider group-hover:text-blue-600 transition-colors">
              Total Venues
            </span>
            <div className="p-1 sm:p-1.5 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-all duration-200 flex items-center gap-0.5">
              <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <ArrowUpRight className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
          <div className="mt-1 sm:mt-2 flex items-baseline gap-1.5">
            <span className="text-[10px] font-extrabold text-slate-800 tracking-tight">{venues.length}</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 uppercase tracking-wider group-hover:bg-blue-100 transition-colors">Locations</span>
          </div>
        </div>
      </div>

      {/* Event Operational Readiness Strip */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-100 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 text-indigo-600" />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider m-0">
              Sports Events Readiness &amp; Schedule Status
            </h3>
            <span className="text-[10px] font-semibold text-slate-500">({phaseCounts.total} total)</span>
          </div>
          <button
            type="button"
            onClick={() => jumpToEventPhase("ALL")}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer bg-transparent border-none p-0 flex items-center gap-1"
          >
            <span>Open Events Queue</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {[
            { key: "NOT_STARTED", label: "Not Started", count: phaseCounts.notStarted, cls: "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400", icon: Play },
            { key: "REGISTRATION_OPEN", label: "Reg Open", count: phaseCounts.regOpen, cls: "bg-blue-50 border-blue-200 text-blue-700 hover:border-blue-400", icon: ClipboardList },
            { key: "NEEDS_SCHEDULE", label: "Needs Schedule", count: phaseCounts.needsSchedule, cls: "bg-amber-50 border-amber-200 text-amber-800 hover:border-amber-400", icon: CalendarClock },
            { key: "SCHEDULE_DRAFT", label: "Draft Sched", count: phaseCounts.scheduleDraft, cls: "bg-indigo-50 border-indigo-200 text-indigo-700 hover:border-indigo-400", icon: FileEdit },
            { key: "SCHEDULED", label: "Scheduled", count: phaseCounts.scheduled, cls: "bg-cyan-50 border-cyan-200 text-cyan-800 hover:border-cyan-400", icon: CalendarCheck },
            { key: "RUNNING", label: "Running", count: phaseCounts.running, cls: "bg-emerald-50 border-emerald-200 text-emerald-800 hover:border-emerald-400", icon: Radio },
            { key: "COMPLETED", label: "Completed", count: phaseCounts.completed, cls: "bg-violet-50 border-violet-200 text-violet-700 hover:border-violet-400", icon: CheckCircle2 },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => jumpToEventPhase(item.key)}
                className={`p-2 rounded-xl border text-left transition-all cursor-pointer hover:shadow-xs flex items-center justify-between gap-2 ${item.cls}`}
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wide truncate">{item.label}</div>
                  <div className="text-sm font-extrabold leading-tight mt-0.5">{item.count}</div>
                </div>
                <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Tournaments Quick List & Pending Approvals */}
        <div className="lg:col-span-2 space-y-6">
          {/* Pending Approvals Widget */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2 m-0 mb-0">
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse"></span>
                Pending Registrations
              </h3>
              <button onClick={() => setActiveTab("teams")} className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition">
                Manage →
              </button>
            </div>

            <div className="space-y-3">
              {pendingList.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs">
                  All team registrations have been processed.
                </div>
              ) : (
                <>
                  {visiblePending.map((reg) => (
                    <div key={reg.id} className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                      <div className="text-left">
                        <h4 className="text-xs font-bold text-slate-800">{reg.teamName}</h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Captain: {reg.captain} · Email: {reg.email}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {rejectTeam && (
                          <button
                            onClick={() => rejectTeam(reg.id)}
                            className="px-3 py-1 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold rounded-lg border border-red-200 transition flex items-center gap-1"
                          >
                            <XCircle className="w-3 h-3" />
                            Reject
                          </button>
                        )}
                        <button
                          onClick={() => approveTeam(reg.id)}
                          className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition"
                        >
                          Approve
                        </button>
                      </div>
                    </div>
                  ))}
                  {pendingList.length > 5 && (
                    <button
                      onClick={() => setShowAllPending(!showAllPending)}
                      className="w-full text-center text-xs font-semibold text-indigo-600 hover:text-indigo-800 py-2 transition"
                    >
                      {showAllPending ? "Show less" : `Show all ${pendingList.length} pending`}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Quick Navigation Cards */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 m-0 mb-0">
              Quick Navigation
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div
                onClick={() => setActiveTab("sports-event")}
                className="p-4 bg-slate-50 hover:bg-indigo-50/30 rounded-xl border border-slate-100 hover:border-indigo-100 transition cursor-pointer text-left space-y-2 group"
              >
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all duration-200">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-slate-800">Event Rules</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Configure rule descriptions, caps, and options.</p>
              </div>

              <div
                onClick={() => setActiveTab("create-venue")}
                className="p-4 bg-slate-50 hover:bg-indigo-50/30 rounded-xl border border-slate-100 hover:border-indigo-100 transition cursor-pointer text-left space-y-2 group"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-all duration-200">
                  <MapPin className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-slate-800">Manage Venues</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Define court locations and booking settings.</p>
              </div>

              <div
                onClick={() => setActiveTab("player-category")}
                className="p-4 bg-slate-50 hover:bg-indigo-50/30 rounded-xl border border-slate-100 hover:border-indigo-100 transition cursor-pointer text-left space-y-2 group"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-all duration-200">
                  <Users className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-slate-800">Player Categories</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Set tier limits and register grading boundaries.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Active Tournaments / Sports List */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 m-0 mb-0">
              Active Tournaments
            </h3>
            <div className="space-y-3.5">
              {activeTournaments.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs">
                  No tournaments created yet.
                </div>
              ) : (
                <>
                  {visibleTournaments.map((t) => {
                    const isLive = t.registrationStatus === "LIVE";
                    const isDone = t.registrationStatus === "COMPLETED";
                    const childSummary = summarizeEventPhases(t.sportsEvents || []);
                    return (
                      <div key={t.id} className="text-left space-y-1.5 pb-3.5 border-b border-slate-100 last:border-b-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-slate-800 truncate">{t.name}</h4>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0 ${ isLive ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : isDone ? "bg-blue-50 text-blue-600 border border-blue-200" : "bg-slate-50 text-slate-500 border border-slate-200" }`}>
                            {t.registrationStatus || "DRAFT"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-snug">
                          Events: {childSummary.total || 0} · Max Teams: {t.maxTeams || "N/A"}
                        </p>
                        {childSummary.total > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {childSummary.running > 0 && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {childSummary.running} Running
                              </span>
                            )}
                            {childSummary.scheduled > 0 && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-cyan-50 text-cyan-700 border border-cyan-200">
                                {childSummary.scheduled} Scheduled
                              </span>
                            )}
                            {childSummary.needsSchedule > 0 && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                {childSummary.needsSchedule} Needs Schedule
                              </span>
                            )}
                            {childSummary.notStarted > 0 && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                {childSummary.notStarted} Draft
                              </span>
                            )}
                            {childSummary.completed > 0 && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-violet-50 text-violet-700 border border-violet-200">
                                {childSummary.completed} Done
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {activeTournaments.length > 6 && (
                    <button
                      onClick={() => setShowAllTournaments(!showAllTournaments)}
                      className="w-full text-center text-xs font-semibold text-indigo-600 hover:text-indigo-800 py-2 transition"
                    >
                      {showAllTournaments ? "Show less" : `View all ${activeTournaments.length} tournaments`}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 text-left space-y-2">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Quick Hint</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              To schedule matches or update match results live, open the dedicated **Sports Schedule** page from the sidebar menu. Settings and sports rules are configurable in this dashboard.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
