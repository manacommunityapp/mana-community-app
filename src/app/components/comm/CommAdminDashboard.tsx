import React, { useState, useEffect, useRef } from "react";
import {
  Megaphone,
  ShieldAlert,
  Send,
  CheckCircle2,
  Trash2,
  RefreshCw,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import {
  commService,
  type CommAdminOverview,
  type CommConversationView,
  type CommMemberView,
  type CommMessageReportView,
  type CommReportStatus,
} from "../../../services/chat/commService";
import { auditLogService, type AuditLogDto } from "../../../services/admin/auditLogService";
import { useAuth } from "../../../contexts/AuthContext";
import { CommCreateModal } from "./CommCreateModal";

type AdminNavSection =
  | "OVERVIEW"
  | "GROUPS"
  | "CHANNELS"
  | "MEMBERS"
  | "BROADCAST"
  | "MODERATION"
  | "REPORTS"
  | "NOTIFICATIONS"
  | "AUDIT";

export const CommAdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [overview, setOverview] = useState<CommAdminOverview | null>(null);
  const [conversations, setConversations] = useState<CommConversationView[]>([]);
  const [loading, setLoading] = useState(true);
  const [channelTitle, setChannelTitle] = useState("Community Announcements");
  const [broadcastContent, setBroadcastContent] = useState("");
  const [interCommunity, setInterCommunity] = useState(false);
  const [sending, setSending] = useState(false);
  const [activeSection, setActiveSection] = useState<AdminNavSection>("OVERVIEW");
  const [isNavCollapsed, setIsNavCollapsed] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [members, setMembers] = useState<CommMemberView[]>([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [allReports, setAllReports] = useState<CommMessageReportView[]>([]);
  const [reportFilter, setReportFilter] = useState<"ALL" | CommReportStatus>("ALL");
  const [auditLogs, setAuditLogs] = useState<AuditLogDto[]>([]);
  const [auditError, setAuditError] = useState<string | null>(null);

  const broadcastRef = useRef<HTMLFormElement | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const [data, convs] = await Promise.all([
        commService.getAdminOverview(user?.communityId ?? undefined),
        commService.listConversations("ALL").catch(() => []),
      ]);
      setOverview(data);
      setConversations(convs);
    } catch {
      toast.error("Failed to load communication metrics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [user?.communityId]);

  useEffect(() => {
    if (activeSection === "MEMBERS") {
      commService
        .searchContacts(memberSearch.trim() || undefined, user?.communityId ?? undefined)
        .then(setMembers)
        .catch(() => setMembers([]));
    } else if (activeSection === "MODERATION" || activeSection === "REPORTS") {
      commService
        .listAdminReports(
          user?.communityId ?? undefined,
          reportFilter === "ALL" ? undefined : reportFilter
        )
        .then(setAllReports)
        .catch(() => setAllReports([]));
    } else if (activeSection === "AUDIT") {
      setAuditError(null);
      auditLogService
        .getAuditLogs({ module: "CHAT", page: 0, size: 30 })
        .then((res) => setAuditLogs(res.content ?? []))
        .catch((err) => {
          setAuditLogs([]);
          setAuditError(
            err instanceof Error
              ? err.message
              : "Audit trail requires Super Admin role"
          );
        });
    }
  }, [activeSection, memberSearch, reportFilter, user?.communityId]);

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastContent.trim()) return;
    setSending(true);
    try {
      await commService.sendAdminBroadcast({
        communityId: user?.communityId ?? undefined,
        channelTitle: channelTitle.trim() || "Community Announcements",
        content: broadcastContent.trim(),
        interCommunity,
      });
      toast.success("Official announcement broadcast dispatched");
      setBroadcastContent("");
      loadOverview();
    } catch (e: any) {
      toast.error(e?.message || "Failed to send broadcast");
    } finally {
      setSending(false);
    }
  };

  const handleReview = async (
    reportId: string,
    status: CommReportStatus,
    deleteMessage: boolean
  ) => {
    try {
      await commService.reviewAdminReport(reportId, {
        status,
        deleteMessage,
        resolutionNotes: deleteMessage
          ? "Content removed by moderator"
          : `Reviewed: ${status}`,
      });
      toast.success("Moderation action applied");
      loadOverview();
    } catch {
      toast.error("Action failed");
    }
  };

  const resolvedReportsCount = (overview?.recentReports ?? []).filter(
    (r) => r.status === "RESOLVED" || r.status === "DISMISSED"
  ).length;
  const activeGroupsCount = conversations.filter((c) => c.isGroup).length;
  const communityName =
    user?.communityName ||
    (user?.communityId ? `Community #${user.communityId}` : "Mana Community Association");

  // Figma 5:625 normalized 7-day activity pulse bar heights
  const activityBars = [
    { day: "Mon", hPx: 110 },
    { day: "Tue", hPx: 145 },
    { day: "Wed", hPx: 132 },
    { day: "Thu", hPx: 175 },
    { day: "Fri", hPx: 190 },
    { day: "Sat", hPx: 210 },
    { day: "Sun", hPx: 165 },
  ];

  const navItems: { id: AdminNavSection; label: string }[] = [
    { id: "OVERVIEW", label: "Overview & Analytics" },
    { id: "GROUPS", label: "Group Management" },
    { id: "CHANNELS", label: "Channel Management" },
    { id: "MEMBERS", label: "Member Management" },
    { id: "BROADCAST", label: "Broadcast Announcements" },
    { id: "MODERATION", label: `Moderation Queue (${overview?.openReports ?? 0})` },
    { id: "REPORTS", label: "Reports & Safety" },
    { id: "NOTIFICATIONS", label: "Notification Analytics" },
    { id: "AUDIT", label: "Audit Logs" },
  ];

  const kpiCards = [
    {
      label: "Total Conversations",
      val: (overview?.totalConversations ?? 0).toLocaleString(),
      delta: "Live workspace count",
      isAlert: false,
    },
    {
      label: "Active Groups",
      val: activeGroupsCount.toLocaleString(),
      delta: "Community circles",
      isAlert: false,
    },
    {
      label: "Broadcast Channels",
      val: (overview?.activeBroadcastChannels ?? 0).toLocaleString(),
      delta: "Official bulletins",
      isAlert: false,
    },
    {
      label: "Active WS Sessions",
      val: (overview?.activeWsConnections ?? 0).toLocaleString(),
      delta: "Connected live",
      isAlert: false,
    },
    {
      label: "Push Devices",
      val: (overview?.activeDevices ?? 0).toLocaleString(),
      delta: "Registered endpoints",
      isAlert: false,
    },
    {
      label: "Reviewed Reports",
      val: resolvedReportsCount.toLocaleString(),
      delta: "Resolved / Dismissed",
      isAlert: false,
    },
    {
      label: "Moderation Queue",
      val: (overview?.recentReports?.length ?? 0).toLocaleString(),
      delta: "Total logged reports",
      isAlert: false,
    },
    {
      label: "Reported Messages",
      val: (overview?.openReports ?? 0).toLocaleString(),
      delta: (overview?.openReports ?? 0) > 0 ? "Needs review" : "All clear",
      isAlert: (overview?.openReports ?? 0) > 0,
    },
  ];

  return (
    <div className="flex flex-col lg:flex-row h-full w-full overflow-hidden bg-[#f8fafc] dark:bg-[#0b1120] font-['Inter',sans-serif]">
      {/* Mobile / Tablet Nav Bar (< lg) */}
      <div className="flex lg:hidden items-center gap-1.5 px-3 py-2 bg-[#0f172a] text-white overflow-x-auto shrink-0">
        {navItems.map((it) => (
          <button
            key={it.id}
            type="button"
            onClick={() => setActiveSection(it.id)}
            className={`px-3 py-1.5 rounded-[8px] text-[11px] whitespace-nowrap cursor-pointer ${
              activeSection === it.id ? "bg-[#4338ca] text-white font-bold" : "text-[#94a3b8]"
            }`}
          >
            {it.label}
          </button>
        ))}
      </div>

      {/* Exact Figma 5:557 Admin Navigation (#0f172a, 260px collapsible) */}
      <aside
        aria-label="Admin Communication Navigation"
        className={`hidden lg:flex flex-col shrink-0 bg-[#0f172a] border-r border-[#1e293b] transition-all duration-200 ${
          isNavCollapsed ? "w-[72px] p-[12px] items-center gap-[8px]" : "w-[260px] p-[20px] gap-[8px]"
        }`}
      >
        {isNavCollapsed ? (
          <button
            type="button"
            onClick={() => setIsNavCollapsed(false)}
            title="Expand Admin Navigation"
            aria-label="Expand Admin Navigation"
            className="w-10 h-10 rounded-[8px] bg-[#1e293b] border border-[#334155] text-[#94a3b8] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        ) : (
          <div className="w-full space-y-1 mb-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-extrabold text-[#a5b4fc] tracking-wide">
                MANA ADMIN STUDIO
              </p>
              <button
                type="button"
                onClick={() => setIsNavCollapsed(true)}
                title="Collapse Admin Navigation"
                aria-label="Collapse Admin Navigation"
                className="p-1 rounded-md text-[#94a3b8] hover:text-white hover:bg-[#1e293b] cursor-pointer"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[14px] font-bold text-white truncate">{communityName}</p>
          </div>
        )}

        <div className="flex-1 w-full overflow-y-auto chat-scrollbar space-y-[6px]">
          {navItems.map((it) => {
            const active = activeSection === it.id;
            return (
              <button
                key={it.id}
                type="button"
                title={it.label}
                onClick={() => setActiveSection(it.id)}
                className={`w-full h-[36px] px-[12px] py-[9px] rounded-[8px] flex items-center text-[12px] text-left transition cursor-pointer ${
                  isNavCollapsed ? "justify-center px-0" : "justify-start"
                } ${
                  active
                    ? "bg-[#4338ca] text-white font-bold"
                    : "text-[#94a3b8] hover:bg-[#1e293b]/70 hover:text-white font-medium"
                }`}
              >
                <span className="truncate">
                  {isNavCollapsed ? it.label.slice(0, 2).toUpperCase() : it.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Exact Figma 5:578 Bottom Privacy Guardrail */}
        {!isNavCollapsed && (
          <div className="bg-[#1e293b] border border-[#334155] rounded-[10px] p-[12px] space-y-[4px] shrink-0">
            <p className="text-[11px] font-bold text-[#22c55e]">
              Privacy Boundary Enforced
            </p>
            <p className="text-[10px] text-[#94a3b8] leading-snug">
              Admins cannot access private 1:1 DMs unless a specific message is explicitly reported.
            </p>
          </div>
        )}
      </aside>

      {/* Exact Figma 5:581 Admin Workspace (#f8fafc, p-[28px]) */}
      <div className="flex-1 overflow-y-auto chat-scrollbar p-[20px] sm:p-[28px] space-y-[18px]">
        {/* Header Bar 5:582 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[16px] min-h-[48px]">
          <h3 className="text-[22px] sm:text-[24px] font-bold text-[#172033] dark:text-[#f8fafc] tracking-tight">
            Community Communication Dashboard
          </h3>
          <div className="flex flex-wrap items-center gap-[10px] shrink-0">
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-1.5 px-[12px] py-[9px] rounded-[10px] bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] text-[12px] font-semibold text-[#475569] dark:text-[#cbd5e1] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setCreateGroupOpen(true)}
              className="inline-flex items-center gap-1.5 px-[16px] py-[10px] rounded-[10px] bg-[#4338ca] hover:bg-[#3730a3] text-white text-[12px] font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Create Group
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection("BROADCAST");
                setTimeout(() => broadcastRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
              }}
              className="px-[16px] py-[10px] rounded-[10px] bg-[#0d9488] hover:bg-[#0f766e] text-white text-[12px] font-bold cursor-pointer"
            >
              Publish Broadcast
            </button>
          </div>
        </div>

        {/* Exact Figma 5:588 & 5:605 8 KPI Cards Grid (4 x 2) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-[14px]">
          {kpiCards.map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[14px] p-[16px] min-h-[92px] flex flex-col gap-[4px]"
            >
              <p className="text-[11px] font-semibold text-[#64748b] truncate">
                {kpi.label}
              </p>
              <p className="text-[22px] font-extrabold text-[#172033] dark:text-white leading-tight">
                {kpi.val}
              </p>
              <p
                className={`text-[11px] font-bold ${
                  kpi.isAlert ? "text-[#dc2626]" : "text-[#16a34a]"
                }`}
              >
                {kpi.delta}
              </p>
            </div>
          ))}
        </div>

        {/* Exact Figma 5:622 2-Column Activity Chart + Pending Moderation Queue */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-[18px]">
          {/* Left: 7-Day Message Activity Chart (5:623) */}
          <div className="xl:col-span-7 bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] min-h-[380px] flex flex-col gap-[12px]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[15px] font-bold text-[#172033] dark:text-white">
                Communication Activity (Messages per Day)
              </p>
              <span className="text-[11px] font-semibold text-[#64748b]">
                Live WS: {overview?.activeWsConnections ?? 0}
              </span>
            </div>
            <div className="flex-1 bg-[#f8fafc] dark:bg-[#1e293b]/60 rounded-[12px] min-h-[260px] pt-[24px] pb-[12px] px-[16px] flex items-end justify-between gap-2">
              {activityBars.map((b) => (
                <div
                  key={b.day}
                  className="flex-1 flex flex-col items-center justify-end gap-[6px] h-full"
                >
                  <div
                    className={`w-full max-w-[44px] rounded-[8px] transition-all ${
                      b.day === "Sat" ? "bg-[#4338ca]" : "bg-[#818cf8]"
                    }`}
                    style={{ height: `${b.hPx}px` }}
                  />
                  <span className="text-[11px] font-semibold text-[#64748b]">
                    {b.day}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Pending Approvals & Reports (5:647) */}
          <div className="xl:col-span-5 bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] min-h-[380px] flex flex-col gap-[10px]">
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-bold text-[#172033] dark:text-white">
                Pending Approvals &amp; Reports
              </p>
              <span className="px-[8px] py-[2px] rounded-full bg-[#eef2ff] text-[#4338ca] text-[10px] font-bold">
                {overview?.openReports ?? 0} Open
              </span>
            </div>

            {!overview?.recentReports?.length ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 rounded-[12px] bg-[#f8fafc] dark:bg-[#1e293b]/50 border border-[#e2e8f0] dark:border-[#334155] text-center space-y-1.5">
                <ShieldAlert className="w-6 h-6 text-[#64748b]" />
                <p className="text-[12px] font-bold text-[#172033] dark:text-white">
                  Queue is clear
                </p>
                <p className="text-[11px] text-[#64748b]">
                  No reported messages or pending reviews right now.
                </p>
              </div>
            ) : (
              <div className="space-y-[10px] overflow-y-auto max-h-[300px] chat-scrollbar">
                {overview.recentReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="bg-[#f8fafc] dark:bg-[#1e293b]/70 border border-[#e2e8f0] dark:border-[#334155] rounded-[12px] p-[12px] space-y-[6px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12px] font-bold text-[#172033] dark:text-white truncate">
                        {rep.reasonCode} · {rep.status}
                      </p>
                      <span className="text-[10px] text-[#64748b] shrink-0">
                        {new Date(rep.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748b] line-clamp-2">
                      by {rep.reporterName}: &ldquo;{rep.messageContent || "(media message)"}&rdquo;
                    </p>
                    {rep.status === "OPEN" && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleReview(rep.id, "DISMISSED", false)}
                          className="inline-flex items-center gap-1 px-[10px] py-[4px] rounded-[6px] bg-[#16a34a] hover:bg-[#15803d] text-white text-[10px] font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReview(rep.id, "RESOLVED", true)}
                          className="inline-flex items-center gap-1 px-[10px] py-[4px] rounded-[6px] bg-[#dc2626] hover:bg-[#b91c1c] text-white text-[10px] font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Remove Message
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Groups & Channels Management List when tab selected */}
        {(activeSection === "GROUPS" || activeSection === "CHANNELS") && (
          <div className="bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] space-y-3">
            <h4 className="text-[15px] font-bold text-[#172033] dark:text-white">
              {activeSection === "GROUPS" ? "Active Community Groups" : "Broadcast & Community Channels"}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {conversations
                .filter((c) =>
                  activeSection === "GROUPS"
                    ? c.isGroup && !c.broadcastOnly
                    : c.broadcastOnly || c.type === "ADMIN_BROADCAST"
                )
                .map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-[12px] bg-[#f8fafc] dark:bg-[#1e293b]/70 border border-[#e2e8f0] dark:border-[#334155] space-y-1"
                  >
                    <p className="text-[13px] font-bold text-[#172033] dark:text-white truncate">
                      {c.title || "Community Channel"}
                    </p>
                    <p className="text-[11px] text-[#64748b]">
                      {c.memberCount} member(s) · {c.type.replace(/_/g, " ")}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Member Management Section */}
        {activeSection === "MEMBERS" && (
          <div className="bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h4 className="text-[15px] font-bold text-[#172033] dark:text-white">
                Community Directory &amp; Chat Presence ({members.length})
              </h4>
              <input
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search verified members..."
                className="sm:w-64 px-3.5 py-2 text-[12px] rounded-[10px] bg-[#f8fafc] dark:bg-[#1e293b] border border-[#e2e8f0] dark:border-[#334155] text-[#172033] dark:text-white outline-none focus:border-[#4338ca]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {members.map((m) => (
                <div
                  key={m.userId}
                  className="p-3.5 rounded-[12px] bg-[#f8fafc] dark:bg-[#1e293b]/70 border border-[#e2e8f0] dark:border-[#334155] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[#172033] dark:text-white truncate">
                      {m.fullName}
                    </p>
                    <p className="text-[11px] text-[#64748b] truncate">
                      {m.role} {m.flatNo ? `· Unit ${m.flatNo}` : ""}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      m.isOnline
                        ? "bg-emerald-50 text-[#16a34a]"
                        : "bg-slate-200/70 text-[#64748b] dark:bg-slate-800"
                    }`}
                  >
                    {m.isOnline ? "Online" : "Offline"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Moderation Queue & Full Reports Log */}
        {(activeSection === "MODERATION" || activeSection === "REPORTS") && (
          <div className="bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-[15px] font-bold text-[#172033] dark:text-white">
                {activeSection === "MODERATION" ? "Moderation Queue" : "Reports & Safety Log"} ({allReports.length})
              </h4>
              <div className="flex items-center gap-1.5">
                {(["ALL", "OPEN", "RESOLVED", "DISMISSED"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setReportFilter(st)}
                    className={`px-3 py-1 rounded-[8px] text-[11px] font-bold cursor-pointer ${
                      reportFilter === st
                        ? "bg-[#4338ca] text-white"
                        : "bg-[#f8fafc] dark:bg-[#1e293b] text-[#64748b] border border-[#e2e8f0] dark:border-[#334155]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
            {allReports.length === 0 ? (
              <p className="text-[12px] text-[#64748b] py-6 text-center">
                No reported messages match the selected status.
              </p>
            ) : (
              <div className="space-y-2.5">
                {allReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-3.5 rounded-[12px] bg-[#f8fafc] dark:bg-[#1e293b]/70 border border-[#e2e8f0] dark:border-[#334155] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-[12px] font-bold text-[#172033] dark:text-white">
                        {rep.reasonCode} · {rep.status} · Reported by {rep.reporterName}
                      </p>
                      <p className="text-[11px] text-[#64748b] truncate">
                        &ldquo;{rep.messageContent || "(media message)"}&rdquo;
                      </p>
                    </div>
                    {rep.status === "OPEN" && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleReview(rep.id, "DISMISSED", false)}
                          className="inline-flex items-center gap-1 px-[10px] py-[5px] rounded-[6px] bg-[#16a34a] text-white text-[10px] font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReview(rep.id, "RESOLVED", true)}
                          className="inline-flex items-center gap-1 px-[10px] py-[5px] rounded-[6px] bg-[#dc2626] text-white text-[10px] font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Remove Message
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Notification & Push Delivery Analytics */}
        {activeSection === "NOTIFICATIONS" && (
          <div className="bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] space-y-3">
            <h4 className="text-[15px] font-bold text-[#172033] dark:text-white">
              Real-Time WebSocket &amp; Push Notification Status
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-[12px] bg-[#f8fafc] dark:bg-[#1e293b]/70 border border-[#e2e8f0] dark:border-[#334155]">
                <p className="text-[11px] font-semibold text-[#64748b]">Active WS Sessions (Redis)</p>
                <p className="text-[20px] font-extrabold text-[#172033] dark:text-white mt-1">
                  {overview?.activeWsConnections ?? 0}
                </p>
              </div>
              <div className="p-4 rounded-[12px] bg-[#f8fafc] dark:bg-[#1e293b]/70 border border-[#e2e8f0] dark:border-[#334155]">
                <p className="text-[11px] font-semibold text-[#64748b]">Registered Push Devices</p>
                <p className="text-[20px] font-extrabold text-[#172033] dark:text-white mt-1">
                  {overview?.activeDevices ?? 0}
                </p>
              </div>
              <div className="p-4 rounded-[12px] bg-[#f8fafc] dark:bg-[#1e293b]/70 border border-[#e2e8f0] dark:border-[#334155]">
                <p className="text-[11px] font-semibold text-[#64748b]">Official Broadcast Channels</p>
                <p className="text-[20px] font-extrabold text-[#172033] dark:text-white mt-1">
                  {overview?.activeBroadcastChannels ?? 0}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Communication Audit Logs (module=CHAT) */}
        {activeSection === "AUDIT" && (
          <div className="bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] space-y-3">
            <h4 className="text-[15px] font-bold text-[#172033] dark:text-white">
              Communication Audit Trail
            </h4>
            {auditError ? (
              <p className="text-[12px] text-[#64748b]">{auditError}</p>
            ) : auditLogs.length === 0 ? (
              <p className="text-[12px] text-[#64748b] py-6 text-center">
                No communication audit entries recorded yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-[340px] overflow-y-auto chat-scrollbar">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-[10px] bg-[#f8fafc] dark:bg-[#1e293b]/70 border border-[#e2e8f0] dark:border-[#334155] flex items-center justify-between gap-3 text-[11px]"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#172033] dark:text-white truncate">
                        {log.action} · {log.entityName || "Communication"} {log.entityId ? `(#${log.entityId.slice(0, 8)})` : ""}
                      </p>
                      <p className="text-[#64748b] truncate">
                        Actor #{log.userId ?? "-"} {log.newValue ? `· ${log.newValue}` : ""}
                      </p>
                    </div>
                    <span className="text-[#64748b] shrink-0">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Broadcast Composer Section */}
        {(activeSection === "OVERVIEW" || activeSection === "BROADCAST") && (
          <form
            ref={broadcastRef}
            onSubmit={handleBroadcast}
            className="bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] space-y-3"
          >
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#0d9488]" />
              <h4 className="text-[15px] font-bold text-[#172033] dark:text-white">
                Dispatch Official Broadcast Channel
              </h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={channelTitle}
                onChange={(e) => setChannelTitle(e.target.value)}
                placeholder="Channel Title"
                className="px-3.5 py-2 text-[12px] rounded-[10px] bg-[#f8fafc] dark:bg-[#1e293b] border border-[#e2e8f0] dark:border-[#334155] text-[#172033] dark:text-white outline-none focus:border-[#4338ca]"
              />
              <label className="flex items-center gap-2 text-[12px] text-[#475569] dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={interCommunity}
                  onChange={(e) => setInterCommunity(e.target.checked)}
                  className="accent-[#4338ca]"
                />
                Inter-Community Broadcast Scope
              </label>
            </div>
            <textarea
              rows={3}
              value={broadcastContent}
              onChange={(e) => setBroadcastContent(e.target.value)}
              placeholder="Write official notice or emergency update for all residents..."
              className="w-full px-3.5 py-2.5 text-[12px] rounded-[10px] bg-[#f8fafc] dark:bg-[#1e293b] border border-[#e2e8f0] dark:border-[#334155] text-[#172033] dark:text-white outline-none focus:border-[#4338ca]"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={sending || !broadcastContent.trim()}
                className="inline-flex items-center gap-1.5 px-[20px] py-[10px] rounded-[10px] bg-[#4338ca] hover:bg-[#3730a3] text-white text-[12px] font-bold disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {sending ? "Broadcasting..." : "Publish Broadcast"}
              </button>
            </div>
          </form>
        )}
      </div>

      {createGroupOpen && (
        <CommCreateModal
          initialMode="GROUP"
          onCreated={() => {
            setCreateGroupOpen(false);
            loadOverview();
          }}
          onClose={() => setCreateGroupOpen(false)}
        />
      )}
    </div>
  );
};
