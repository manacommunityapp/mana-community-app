import React, { useState, useEffect, useRef, useMemo } from "react";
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
  Building2,
  Lock,
  Unlock,
  UserCheck,
  UserX,
  Archive,
  RotateCcw,
  Smartphone,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import {
  commService,
  type CommAdminAuditLogView,
  type CommAdminDeviceView,
  type CommAdminGroupView,
  type CommAdminOverview,
  type CommMemberView,
  type CommMessageReportView,
  type CommReportStatus,
} from "../../../services/chat/commService";
import { apiClient, type CommunityRoleContext } from "../../../services/common/apiClient";
import { communityService } from "../../../services/community/communityService";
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

interface CommunityOption {
  id: number;
  name: string;
}

const ADMIN_ROLE_KEYWORDS = ["ADMIN", "SUPER_ADMIN", "COMMUNITY_ADMIN"];

export const CommAdminDashboard: React.FC = () => {
  const { user, isSuperAdmin } = useAuth();
  const [communityOptions, setCommunityOptions] = useState<CommunityOption[]>([]);
  // "ALL" = platform/all communities scope (for SUPER_ADMIN); numeric string = specific communityId
  const [selectedScope, setSelectedScope] = useState<string>(() =>
    user?.communityId ? String(user.communityId) : isSuperAdmin ? "ALL" : ""
  );

  const [overview, setOverview] = useState<CommAdminOverview | null>(null);
  const [adminGroups, setAdminGroups] = useState<CommAdminGroupView[]>([]);
  const [loading, setLoading] = useState(true);
  const [channelTitle, setChannelTitle] = useState("Community Announcements");
  const [broadcastContent, setBroadcastContent] = useState("");
  const [interCommunity, setInterCommunity] = useState(false);
  const [sending, setSending] = useState(false);
  const [activeSection, setActiveSection] = useState<AdminNavSection>("OVERVIEW");
  const [isNavCollapsed, setIsNavCollapsed] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);

  const [groupFilter, setGroupFilter] = useState<"ALL" | "PUBLIC" | "APPROVAL" | "LOCKED" | "INACTIVE">("ALL");
  const [groupSearch, setGroupSearch] = useState("");
  const [updatingGroupId, setUpdatingGroupId] = useState<string | null>(null);

  const [members, setMembers] = useState<CommMemberView[]>([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [allReports, setAllReports] = useState<CommMessageReportView[]>([]);
  const [reportFilter, setReportFilter] = useState<"ALL" | CommReportStatus>("ALL");
  const [devices, setDevices] = useState<CommAdminDeviceView[]>([]);
  const [auditLogs, setAuditLogs] = useState<CommAdminAuditLogView[]>([]);

  const broadcastRef = useRef<HTMLFormElement | null>(null);

  // Load managed communities for the community selector dropdown
  useEffect(() => {
    let active = true;
    const loadCommunities = async () => {
      const map = new Map<number, string>();
      try {
        const myRes = await apiClient.getMyCommunities().catch(() => null);
        const contexts: CommunityRoleContext[] = Array.isArray(myRes?.communities)
          ? myRes.communities
          : [];
        const adminContexts = contexts.filter((ctx) =>
          isSuperAdmin
            ? true
            : (ctx.roles || []).some((r) =>
                ADMIN_ROLE_KEYWORDS.some((kw) => r.toUpperCase().includes(kw))
              )
        );
        const listToUse = adminContexts.length > 0 ? adminContexts : contexts;
        listToUse.forEach((c) => {
          if (c.communityId) {
            map.set(c.communityId, c.communityName || `Community #${c.communityId}`);
          }
        });
      } catch {
        // Fallback below
      }

      if (isSuperAdmin) {
        try {
          const allComms = await communityService.getAllCommunities();
          if (Array.isArray(allComms)) {
            allComms.forEach((c) => {
              if (c.id) {
                map.set(c.id, c.name || `Community #${c.id}`);
              }
            });
          }
        } catch {
          // Non-fatal
        }
      }

      if (user?.communityId && !map.has(user.communityId)) {
        map.set(
          user.communityId,
          user.communityName || `Community #${user.communityId}`
        );
      }

      if (!active) return;
      const opts = Array.from(map.entries())
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name));
      setCommunityOptions(opts);

      setSelectedScope((prev) => {
        if (prev === "ALL" && isSuperAdmin) return "ALL";
        if (prev && opts.some((o) => String(o.id) === prev)) return prev;
        if (user?.communityId && opts.some((o) => o.id === user.communityId)) {
          return String(user.communityId);
        }
        return opts[0] ? String(opts[0].id) : isSuperAdmin ? "ALL" : "";
      });
    };

    loadCommunities();
    return () => {
      active = false;
    };
  }, [user?.userId, user?.communityId, user?.communityName, isSuperAdmin]);

  const isAllCommunitiesScope = selectedScope === "ALL" && isSuperAdmin;
  const scopedCommunityId =
    selectedScope && selectedScope !== "ALL" ? Number(selectedScope) : undefined;

  const activeCommunityName = useMemo(() => {
    if (isAllCommunitiesScope) return "All Communities (Platform)";
    if (scopedCommunityId != null) {
      return (
        communityOptions.find((c) => c.id === scopedCommunityId)?.name ||
        user?.communityName ||
        `Community #${scopedCommunityId}`
      );
    }
    return user?.communityName || "Mana Community Association";
  }, [isAllCommunitiesScope, scopedCommunityId, communityOptions, user?.communityName]);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const [data, groups] = await Promise.all([
        commService.getAdminOverview(scopedCommunityId, isAllCommunitiesScope),
        commService
          .listAdminConversations(scopedCommunityId, undefined, isAllCommunitiesScope)
          .catch(() => []),
      ]);
      setOverview(data);
      setAdminGroups(groups);
    } catch {
      toast.error("Failed to load communication metrics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [scopedCommunityId, isAllCommunitiesScope]);

  useEffect(() => {
    if (activeSection === "MEMBERS") {
      commService
        .searchContacts(memberSearch.trim() || undefined, scopedCommunityId)
        .then(setMembers)
        .catch(() => setMembers([]));
    } else if (activeSection === "MODERATION" || activeSection === "REPORTS") {
      commService
        .listAdminReports(
          scopedCommunityId,
          reportFilter === "ALL" ? undefined : reportFilter,
          isAllCommunitiesScope
        )
        .then(setAllReports)
        .catch(() => setAllReports([]));
    } else if (activeSection === "NOTIFICATIONS") {
      commService
        .listAdminDevices(scopedCommunityId, isAllCommunitiesScope)
        .then(setDevices)
        .catch(() => setDevices([]));
    } else if (activeSection === "AUDIT") {
      commService
        .listAdminAuditLogs(50)
        .then(setAuditLogs)
        .catch(() => setAuditLogs([]));
    }
  }, [activeSection, memberSearch, reportFilter, scopedCommunityId, isAllCommunitiesScope]);

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastContent.trim()) return;
    setSending(true);
    try {
      await commService.sendAdminBroadcast({
        communityId: scopedCommunityId,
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
      if (activeSection === "MODERATION" || activeSection === "REPORTS") {
        commService
          .listAdminReports(
            scopedCommunityId,
            reportFilter === "ALL" ? undefined : reportFilter,
            isAllCommunitiesScope
          )
          .then(setAllReports)
          .catch(() => {});
      }
    } catch {
      toast.error("Action failed");
    }
  };

  const handleReviewJoinRequest = async (memberId: string, approve: boolean) => {
    try {
      await commService.reviewAdminJoinRequest(memberId, approve);
      toast.success(approve ? "Member request approved" : "Member request declined");
      loadOverview();
    } catch {
      toast.error("Failed to review join request");
    }
  };

  const handleToggleGroupSetting = async (
    group: CommAdminGroupView,
    patch: {
      broadcastOnly?: boolean;
      isActive?: boolean;
      requiresApproval?: boolean;
      approvalStatus?: "APPROVED" | "PENDING" | "REJECTED";
    }
  ) => {
    setUpdatingGroupId(group.id);
    try {
      const updated = await commService.updateAdminConversationGovernance(group.id, patch);
      setAdminGroups((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
      toast.success("Group governance setting updated");
    } catch (e: any) {
      toast.error(e?.message || "Failed to update group");
    } finally {
      setUpdatingGroupId(null);
    }
  };

  const resolvedReportsCount = (overview?.recentReports ?? []).filter(
    (r) => r.status === "RESOLVED" || r.status === "DISMISSED"
  ).length;
  const activeGroupsCount =
    overview?.activeGroupsCount ??
    adminGroups.filter((c) => c.isActive && !c.broadcastOnly && c.type !== "ADMIN_BROADCAST").length;
  const pendingJoinRequests = overview?.pendingJoinRequests ?? [];

  const rawActivity = overview?.dailyActivity?.length
    ? overview.dailyActivity
    : [
        { day: "Mon", date: "", messageCount: 0 },
        { day: "Tue", date: "", messageCount: 0 },
        { day: "Wed", date: "", messageCount: 0 },
        { day: "Thu", date: "", messageCount: 0 },
        { day: "Fri", date: "", messageCount: 0 },
        { day: "Sat", date: "", messageCount: 0 },
        { day: "Sun", date: "", messageCount: 0 },
      ];
  const maxDailyCount = Math.max(1, ...rawActivity.map((d) => d.messageCount));

  const showCommunityDropdown = communityOptions.length > 1 || isSuperAdmin;

  const navItems: { id: AdminNavSection; label: string }[] = [
    { id: "OVERVIEW", label: "Overview & Analytics" },
    { id: "GROUPS", label: `Group Management (${activeGroupsCount})` },
    { id: "CHANNELS", label: `Channel Management (${overview?.activeBroadcastChannels ?? 0})` },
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
      delta: "Live DB threads",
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
      label: "Messages Today",
      val: (overview?.messagesToday ?? 0).toLocaleString(),
      delta: `${(overview?.totalMembersCount ?? 0).toLocaleString()} active users`,
      isAlert: false,
    },
    {
      label: "Push Devices",
      val: (overview?.activeDevices ?? 0).toLocaleString(),
      delta: "Registered endpoints",
      isAlert: false,
    },
    {
      label: "Pending Approvals",
      val: (overview?.pendingApprovalsCount ?? 0).toLocaleString(),
      delta: `${resolvedReportsCount} reviewed reports`,
      isAlert: (overview?.pendingApprovalsCount ?? 0) > 0,
    },
    {
      label: "Reported Messages",
      val: (overview?.openReports ?? 0).toLocaleString(),
      delta: (overview?.openReports ?? 0) > 0 ? "Needs review" : "All clear",
      isAlert: (overview?.openReports ?? 0) > 0,
    },
  ];

  const filteredGroupsAndChannels = adminGroups.filter((c) => {
    const isChannel = c.broadcastOnly || c.type === "ADMIN_BROADCAST";
    if (activeSection === "GROUPS" && isChannel && groupFilter === "ALL") {
      // Allow locked channels to be visible if toggled in channel view, keep groups in Groups tab
      return c.type !== "ADMIN_BROADCAST";
    }
    if (activeSection === "CHANNELS" && !isChannel) return false;
    if (groupFilter === "PUBLIC" && (c.requiresApproval || c.broadcastOnly || !c.isActive)) return false;
    if (groupFilter === "APPROVAL" && !c.requiresApproval) return false;
    if (groupFilter === "LOCKED" && !c.broadcastOnly) return false;
    if (groupFilter === "INACTIVE" && c.isActive) return false;
    if (groupSearch.trim()) {
      const q = groupSearch.toLowerCase();
      return (
        (c.title || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        c.type.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="flex flex-col lg:flex-row h-full w-full overflow-hidden bg-[#f8fafc] dark:bg-[#0b1120] font-['Inter',sans-serif]">
      {/* Mobile / Tablet Nav Bar (< lg) */}
      <div className="flex lg:hidden items-center gap-2 px-3 py-2 bg-[#0f172a] text-white overflow-x-auto shrink-0">
        {showCommunityDropdown && (
          <select
            aria-label="Select managed community"
            value={selectedScope}
            onChange={(e) => setSelectedScope(e.target.value)}
            className="px-2.5 py-1.5 rounded-[8px] bg-[#1e293b] border border-[#334155] text-[11px] font-bold text-white outline-none shrink-0"
          >
            {isSuperAdmin && (
              <option value="ALL" className="bg-[#0f172a]">
                All Communities
              </option>
            )}
            {communityOptions.map((c) => (
              <option key={c.id} value={String(c.id)} className="bg-[#0f172a]">
                {c.name}
              </option>
            ))}
          </select>
        )}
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
          isNavCollapsed ? "w-[72px] p-[12px] items-center gap-[8px]" : "w-[260px] p-[20px] gap-[10px]"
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
          <div className="w-full space-y-2 mb-1">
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

            {/* Community Scope Selector Dropdown (multi-community admin + Super Admin) */}
            <div className="bg-[#1e293b] border border-[#334155] rounded-[10px] px-[10px] py-[8px] space-y-0.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8] flex items-center gap-1">
                <Building2 className="w-3 h-3 text-[#0d9488] shrink-0" />
                Managed Community
              </p>
              {showCommunityDropdown ? (
                <div className="relative">
                  <select
                    aria-label="Select managed community"
                    value={selectedScope}
                    onChange={(e) => setSelectedScope(e.target.value)}
                    className="w-full appearance-none bg-transparent pr-5 text-[13px] font-bold text-white outline-none cursor-pointer truncate"
                  >
                    {isSuperAdmin && (
                      <option value="ALL" className="bg-[#0f172a] text-white">
                        All Communities (Platform)
                      </option>
                    )}
                    {communityOptions.map((c) => (
                      <option key={c.id} value={String(c.id)} className="bg-[#0f172a] text-white">
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[#94a3b8] pointer-events-none absolute right-0 top-1/2 -translate-y-1/2" />
                </div>
              ) : (
                <p className="text-[13px] font-bold text-white truncate">
                  {activeCommunityName}
                </p>
              )}
            </div>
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
            <p className="text-[11px] font-bold text-[#22c55e] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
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
          <div className="space-y-0.5">
            <h3 className="text-[22px] sm:text-[24px] font-bold text-[#172033] dark:text-[#f8fafc] tracking-tight">
              Community Communication Dashboard
            </h3>
            <p className="text-[12px] text-[#64748b]">
              Scope: <span className="font-semibold text-[#172033] dark:text-slate-200">{activeCommunityName}</span>
            </p>
          </div>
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

        {/* Exact Figma 5:622 2-Column Live Activity Chart + Pending Approvals & Reports */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-[18px]">
          {/* Left: 7-Day Live Message Activity Chart */}
          <div className="xl:col-span-7 bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] min-h-[380px] flex flex-col gap-[12px]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[15px] font-bold text-[#172033] dark:text-white">
                Communication Activity (Messages per Day)
              </p>
              <span className="text-[11px] font-semibold text-[#64748b]">
                Today: {overview?.messagesToday ?? 0} · Live WS: {overview?.activeWsConnections ?? 0}
              </span>
            </div>
            <div className="flex-1 bg-[#f8fafc] dark:bg-[#1e293b]/60 rounded-[12px] min-h-[260px] pt-[24px] pb-[12px] px-[16px] flex items-end justify-between gap-2">
              {rawActivity.map((b, idx) => {
                const barHeightPx =
                  b.messageCount > 0
                    ? Math.max(20, Math.round((b.messageCount / maxDailyCount) * 200))
                    : 8;
                const isLatest = idx === rawActivity.length - 1;
                return (
                  <div
                    key={`${b.day}-${idx}`}
                    className="flex-1 flex flex-col items-center justify-end gap-[6px] h-full"
                    title={b.date ? `${b.date}: ${b.messageCount} message(s)` : `${b.day}: ${b.messageCount}`}
                  >
                    <span className="text-[10px] font-bold text-[#475569] dark:text-slate-300">
                      {b.messageCount}
                    </span>
                    <div
                      className={`w-full max-w-[44px] rounded-[8px] transition-all ${
                        isLatest
                          ? "bg-[#4338ca]"
                          : b.messageCount > 0
                          ? "bg-[#818cf8]"
                          : "bg-[#cbd5e1] dark:bg-slate-700"
                      }`}
                      style={{ height: `${barHeightPx}px` }}
                    />
                    <span className="text-[11px] font-semibold text-[#64748b]">
                      {b.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Pending Join Approvals & Message Reports (5:647) */}
          <div className="xl:col-span-5 bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] min-h-[380px] flex flex-col gap-[10px]">
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-bold text-[#172033] dark:text-white">
                Pending Approvals &amp; Reports
              </p>
              <span className="px-[8px] py-[2px] rounded-full bg-[#eef2ff] text-[#4338ca] text-[10px] font-bold">
                {(overview?.openReports ?? 0) + pendingJoinRequests.length} Open
              </span>
            </div>

            {pendingJoinRequests.length === 0 && !overview?.recentReports?.length ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 rounded-[12px] bg-[#f8fafc] dark:bg-[#1e293b]/50 border border-[#e2e8f0] dark:border-[#334155] text-center space-y-1.5">
                <ShieldAlert className="w-6 h-6 text-[#64748b]" />
                <p className="text-[12px] font-bold text-[#172033] dark:text-white">
                  Queue is clear
                </p>
                <p className="text-[11px] text-[#64748b]">
                  No reported messages or pending group join requests right now.
                </p>
              </div>
            ) : (
              <div className="space-y-[10px] overflow-y-auto max-h-[300px] chat-scrollbar">
                {pendingJoinRequests.map((req) => (
                  <div
                    key={req.memberId}
                    className="bg-[#fffbeb] dark:bg-amber-950/25 border border-[#fde68a] dark:border-amber-800/50 rounded-[12px] p-[12px] space-y-[6px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12px] font-bold text-[#172033] dark:text-white truncate">
                        Join Request · {req.groupTitle}
                      </p>
                      <span className="text-[10px] text-[#b45309] font-semibold shrink-0">
                        PENDING
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748b]">
                      {req.userName} {req.flatNo ? `(Unit ${req.flatNo})` : ""} requested to join
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleReviewJoinRequest(req.memberId, true)}
                        className="inline-flex items-center gap-1 px-[10px] py-[4px] rounded-[6px] bg-[#16a34a] hover:bg-[#15803d] text-white text-[10px] font-bold cursor-pointer"
                      >
                        <UserCheck className="w-3 h-3" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewJoinRequest(req.memberId, false)}
                        className="inline-flex items-center gap-1 px-[10px] py-[4px] rounded-[6px] bg-[#dc2626] hover:bg-[#b91c1c] text-white text-[10px] font-bold cursor-pointer"
                      >
                        <UserX className="w-3 h-3" /> Decline
                      </button>
                    </div>
                  </div>
                ))}

                {(overview?.recentReports ?? []).map((rep) => (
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

        {/* Groups & Channels Management List with Real DB Governance Actions */}
        {(activeSection === "GROUPS" || activeSection === "CHANNELS") && (
          <div className="bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <h4 className="text-[15px] font-bold text-[#172033] dark:text-white">
                {activeSection === "GROUPS"
                  ? "Community Groups Governance"
                  : "Official Broadcast & Announcement Channels"}
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={groupSearch}
                  onChange={(e) => setGroupSearch(e.target.value)}
                  placeholder="Search groups or channels..."
                  className="px-3 py-1.5 text-[12px] rounded-[8px] bg-[#f8fafc] dark:bg-[#1e293b] border border-[#e2e8f0] dark:border-[#334155] text-[#172033] dark:text-white outline-none focus:border-[#4338ca]"
                />
                {(
                  [
                    { id: "ALL", label: "All" },
                    { id: "PUBLIC", label: "Open" },
                    { id: "APPROVAL", label: "Approval Req." },
                    { id: "LOCKED", label: "Read-Only" },
                    { id: "INACTIVE", label: "Archived" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setGroupFilter(f.id)}
                    className={`px-2.5 py-1 rounded-[8px] text-[11px] font-semibold cursor-pointer ${
                      groupFilter === f.id
                        ? "bg-[#4338ca] text-white font-bold"
                        : "bg-[#f8fafc] dark:bg-[#1e293b] text-[#64748b] border border-[#e2e8f0] dark:border-[#334155]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredGroupsAndChannels.length === 0 ? (
              <p className="text-[12px] text-[#64748b] py-6 text-center">
                No {activeSection === "GROUPS" ? "groups" : "channels"} found for this community filter.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredGroupsAndChannels.map((c) => {
                  const busy = updatingGroupId === c.id;
                  return (
                    <div
                      key={c.id}
                      className="p-4 rounded-[12px] bg-[#f8fafc] dark:bg-[#1e293b]/70 border border-[#e2e8f0] dark:border-[#334155] flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[13px] font-bold text-[#172033] dark:text-white truncate">
                            {c.title || "Community Channel"}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-bold shrink-0 ${
                              c.isActive
                                ? "bg-emerald-50 text-[#16a34a]"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {c.isActive ? "ACTIVE" : "ARCHIVED"}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748b]">
                          {c.memberCount} member(s) · {c.type.replace(/_/g, " ")}
                          {c.requiresApproval ? " · Approval Req." : ""}
                        </p>
                        {c.description && (
                          <p className="text-[11px] text-[#64748b] line-clamp-2">{c.description}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#e2e8f0] dark:border-[#334155]">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleToggleGroupSetting(c, { broadcastOnly: !c.broadcastOnly })
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-[10px] font-bold cursor-pointer disabled:opacity-50 ${
                            c.broadcastOnly
                              ? "bg-amber-100 text-amber-800"
                              : "bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 text-[#475569] dark:text-slate-300"
                          }`}
                        >
                          {c.broadcastOnly ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          {c.broadcastOnly ? "Unlock Chat" : "Lock Read-Only"}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleToggleGroupSetting(c, { requiresApproval: !c.requiresApproval })
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-[10px] font-bold cursor-pointer disabled:opacity-50 ${
                            c.requiresApproval
                              ? "bg-indigo-100 text-[#4338ca]"
                              : "bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 text-[#475569] dark:text-slate-300"
                          }`}
                        >
                          <UserCheck className="w-3 h-3" />
                          {c.requiresApproval ? "Open Join" : "Require Approval"}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleToggleGroupSetting(c, { isActive: !c.isActive })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 text-[10px] font-bold text-[#dc2626] cursor-pointer disabled:opacity-50 ml-auto"
                        >
                          {c.isActive ? <Archive className="w-3 h-3" /> : <RotateCcw className="w-3 h-3" />}
                          {c.isActive ? "Archive" : "Restore"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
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

        {/* Notification & Push Delivery Analytics + Registered Device Sessions */}
        {activeSection === "NOTIFICATIONS" && (
          <div className="bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] space-y-4">
            <h4 className="text-[15px] font-bold text-[#172033] dark:text-white">
              Real-Time WebSocket &amp; Push Device Sessions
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
                  {devices.length || overview?.activeDevices || 0}
                </p>
              </div>
              <div className="p-4 rounded-[12px] bg-[#f8fafc] dark:bg-[#1e293b]/70 border border-[#e2e8f0] dark:border-[#334155]">
                <p className="text-[11px] font-semibold text-[#64748b]">Official Broadcast Channels</p>
                <p className="text-[20px] font-extrabold text-[#172033] dark:text-white mt-1">
                  {overview?.activeBroadcastChannels ?? 0}
                </p>
              </div>
            </div>

            {devices.length === 0 ? (
              <p className="text-[12px] text-[#64748b] py-4 text-center">
                No active push device sessions registered in this scope yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {devices.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-[10px] bg-[#f8fafc] dark:bg-[#1e293b]/70 border border-[#e2e8f0] dark:border-[#334155] flex items-center gap-2.5"
                  >
                    <Smartphone className="w-4 h-4 text-[#4338ca] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-bold text-[#172033] dark:text-white truncate">
                        {d.userName}
                      </p>
                      <p className="text-[10px] text-[#64748b] truncate">
                        {d.platform} · {d.pushProvider} {d.appVersion ? `v${d.appVersion}` : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Communication Audit Logs (module=CHAT) */}
        {activeSection === "AUDIT" && (
          <div className="bg-white dark:bg-[#111827] border border-[#e2e8f0] dark:border-[#334155] rounded-[16px] p-[20px] space-y-3">
            <h4 className="text-[15px] font-bold text-[#172033] dark:text-white">
              Communication Audit Trail ({auditLogs.length})
            </h4>
            {auditLogs.length === 0 ? (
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
                        {log.action} · {log.entityName || "Communication"}{" "}
                        {log.entityId ? `(#${log.entityId.slice(0, 8)})` : ""}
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
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#0d9488]" />
                <h4 className="text-[15px] font-bold text-[#172033] dark:text-white">
                  Dispatch Official Broadcast Channel
                </h4>
              </div>
              <span className="text-[11px] font-semibold text-[#64748b]">
                Target: {activeCommunityName}
              </span>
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
          communityIdOverride={scopedCommunityId}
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
