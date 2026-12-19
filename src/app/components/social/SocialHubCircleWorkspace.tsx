import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  CheckCircle2,
  Copy,
  Crown,
  Dices,
  Loader2,
  LogOut,
  MessageSquare,
  Plus,
  Send,
  Settings2,
  Share2,
  Shield,
  ShieldAlert,
  Sparkles,
  Store,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  SOCIAL_HUB_CAPABILITY_LABELS,
  hasCapability,
  isHubAdmin,
  socialHubService,
  type SocialHubBootstrap,
  type SocialHubCapability,
  type SocialHubCircle,
  type SocialHubJoinRequest,
  type SocialHubMember,
} from "../../../services/socialHubService";
import {
  socialGroupService,
  type GroupEvent,
  type GroupExpense,
  type GroupMessage,
} from "../../../services/socialGroupService";
import { kittyPartyService } from "../../../services/kittyPartyService";
import { stompClient } from "../../../services/chat/stompClient";
import type { KittyPartyCycle, KittyPartyEvent, MemberRole } from "../../../types/kittyPartyTypes";
import { KittyPartyEventView } from "../kitty/kittyPartyEventView";
import { KittyPartyExpenseSplitView } from "../kitty/kittyPartyExpenseSplitView";
import { KittyPartyFeedView } from "../kitty/kittyPartyFeedView";
import { KittyPartyHousieRoom } from "../kitty/kittyPartyHousieRoom";
import { KittyPartyLeaderboardView } from "../kitty/kittyPartyLeaderboardView";
import { KittyPartyLedgerView } from "../kitty/kittyPartyLedgerView";
import { KittyPartyVendorPackagesView } from "../kitty/kittyPartyVendorPackagesView";
import {
  CAPABILITY_META,
  categoryLabel,
  circleInitials,
  privacyLabel,
} from "./socialHubConstants";

type WorkspaceTab =
  | "overview"
  | "chat"
  | "events"
  | "expenses"
  | "ledger"
  | "play"
  | "vendors"
  | "members";

const CAPABILITY_TO_TAB: Record<string, WorkspaceTab> = {
  CHAT: "chat",
  FEED_POLLS: "chat",
  EVENTS: "events",
  EXPENSES: "expenses",
  KITTY_LEDGER: "ledger",
  GAMES: "play",
  VENDORS: "vendors",
  MEMBERSHIP: "members",
  ANALYTICS: "overview",
};

const ROUTE_TAB_ALIASES: Record<string, WorkspaceTab> = {
  overview: "overview",
  chat: "chat",
  feed: "chat",
  events: "events",
  expenses: "expenses",
  ledger: "ledger",
  kitty: "ledger",
  play: "play",
  games: "play",
  vendors: "vendors",
  members: "members",
  settings: "members",
};

function asMemberRole(role?: string | null): MemberRole | undefined {
  if (!role) return undefined;
  const upper = role.toUpperCase();
  if (upper === "OWNER" || upper === "ADMIN" || upper === "TREASURER" || upper === "HOST" || upper === "MEMBER" || upper === "GUEST") {
    return upper as MemberRole;
  }
  return undefined;
}

export function SocialHubCircleWorkspace() {
  const { circleId: rawCircleId, tab: routeTab } = useParams<{ circleId: string; tab?: string }>();
  const circleId = Number(rawCircleId || 0);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [bootstrap, setBootstrap] = useState<SocialHubBootstrap | null>(null);
  const [circle, setCircle] = useState<SocialHubCircle | null>(null);
  const [members, setMembers] = useState<SocialHubMember[]>([]);
  const [capabilities, setCapabilities] = useState<SocialHubCapability[]>([]);
  const [joinRequests, setJoinRequests] = useState<SocialHubJoinRequest[]>([]);
  const [analytics, setAnalytics] = useState<{
    activeMemberCount: number;
    externalMemberCount: number;
    activeRoleCounts: Record<string, number>;
    activeKittyCycles: number;
  } | null>(null);

  // Legacy data bridges (for Overview + W3 split rail)
  const [activeCycle, setActiveCycle] = useState<KittyPartyCycle | null>(null);
  const [kittyEvents, setKittyEvents] = useState<KittyPartyEvent[]>([]);
  const [groupMessages, setGroupMessages] = useState<GroupMessage[]>([]);
  const [groupEvents, setGroupEvents] = useState<GroupEvent[]>([]);
  const [groupExpenses, setGroupExpenses] = useState<GroupExpense[]>([]);
  const [groupBalance, setGroupBalance] = useState<number>(0);

  // Interactive states
  const [loading, setLoading] = useState(true);
  const [savingCap, setSavingCap] = useState<string | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [invitePhone, setInvitePhone] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);

  // Social group chat / event / expense composers
  const [msgInput, setMsgInput] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [evTitle, setEvTitle] = useState("");
  const [evDate, setEvDate] = useState("");
  const [evLocation, setEvLocation] = useState("");
  const [hostCadence, setHostCadence] = useState<"MONTHLY" | "WEEKLY" | "QUARTERLY">("MONTHLY");
  const [hostOrderUserIds, setHostOrderUserIds] = useState<number[]>([]);
  const [savingHostSchedule, setSavingHostSchedule] = useState(false);
  const [expDesc, setExpDesc] = useState("");
  const [expAmt, setExpAmt] = useState("");
  const [wsLive, setWsLive] = useState(false);
  const [provisioning, setProvisioning] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const requestedTabParam = (routeTab || searchParams.get("tab") || "").toLowerCase();
  const resolvedInitialTab: WorkspaceTab = useMemo(() => {
    const alias = ROUTE_TAB_ALIASES[requestedTabParam];
    if (alias) return alias;
    const mapped = CAPABILITY_TO_TAB[requestedTabParam.toUpperCase()];
    return mapped ?? "overview";
  }, [requestedTabParam]);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(resolvedInitialTab);

  useEffect(() => {
    setActiveTab(resolvedInitialTab);
  }, [resolvedInitialTab]);

  const loadWorkspace = useCallback(async () => {
    if (!circleId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [bootRes, circleRes] = await Promise.allSettled([
        socialHubService.getBootstrap(),
        socialHubService.getCircle(circleId),
      ]);
      if (bootRes.status === "fulfilled") setBootstrap(bootRes.value);
      if (circleRes.status !== "fulfilled") {
        setCircle(null);
        setLoading(false);
        return;
      }
      let c = circleRes.value;
      const boot = bootRes.status === "fulfilled" ? bootRes.value : null;
      const isMember = Boolean(c.isMember || c.currentUserRole);
      const needsBridgeProvision =
        isMember &&
        Boolean(boot?.writeEnabled) &&
        (!c.legacyKittyCircleId || !c.legacySocialGroupId);

      if (needsBridgeProvision) {
        try {
          c = await socialHubService.provisionModules(circleId);
        } catch {
          // Non-fatal fallback if user lacks write permissions or read-only mode
        }
      }

      setCircle(c);
      setCapabilities(c.capabilities ?? []);

      const isAdmin = isHubAdmin(c);
      const [membersRes, capsRes, reqRes, analyticsRes] = await Promise.allSettled([
        isMember ? socialHubService.getMembers(circleId) : Promise.resolve([]),
        socialHubService.getCapabilities(circleId),
        isAdmin ? socialHubService.getJoinRequests(circleId) : Promise.resolve([]),
        isMember && hasCapability(c, "ANALYTICS")
          ? socialHubService.getCircleAnalytics(circleId)
          : Promise.resolve(null),
      ]);
      if (membersRes.status === "fulfilled") setMembers(membersRes.value);
      const resolvedCaps =
        capsRes.status === "fulfilled" ? capsRes.value : c.capabilities ?? [];
      setCapabilities(resolvedCaps);
      const eventsCfg = resolvedCaps.find((cap) => cap.capabilityCode === "EVENTS")?.config as
        | { hostSchedule?: { cadence?: string; hostOrderUserIds?: number[] } }
        | undefined;
      if (eventsCfg?.hostSchedule) {
        const cad = eventsCfg.hostSchedule.cadence?.toUpperCase();
        if (cad === "WEEKLY" || cad === "MONTHLY" || cad === "QUARTERLY") {
          setHostCadence(cad);
        }
        if (Array.isArray(eventsCfg.hostSchedule.hostOrderUserIds)) {
          setHostOrderUserIds(eventsCfg.hostSchedule.hostOrderUserIds);
        }
      }
      if (reqRes.status === "fulfilled") {
        setJoinRequests(reqRes.value.filter((r) => r.status === "PENDING"));
      }
      if (analyticsRes.status === "fulfilled" && analyticsRes.value) {
        setAnalytics(analyticsRes.value);
      }

      const resolvedKittyId =
        c.legacyKittyCircleId ??
        (c.legacySourceSystem === "KITTY_CIRCLE" ? c.legacySourceId ?? null : null);
      const resolvedGroupId =
        c.legacySocialGroupId ??
        (c.legacySourceSystem === "SOCIAL_GROUP" ? c.legacySourceId ?? null : null);

      const bridgeLoaders: Promise<void>[] = [];
      if (resolvedKittyId) {
        bridgeLoaders.push(
          Promise.allSettled([
            kittyPartyService.getCircleActiveCycle(resolvedKittyId),
            kittyPartyService.getUpcomingEvents(resolvedKittyId),
          ]).then(([cycleRes, evRes]) => {
            if (cycleRes.status === "fulfilled") setActiveCycle(cycleRes.value);
            if (evRes.status === "fulfilled") setKittyEvents(evRes.value ?? []);
          }),
        );
      }
      if (resolvedGroupId) {
        bridgeLoaders.push(
          Promise.allSettled([
            socialGroupService.getMessages(resolvedGroupId, 0),
            socialGroupService.getEvents(resolvedGroupId),
            socialGroupService.getExpenses(resolvedGroupId),
            socialGroupService.getBalance(resolvedGroupId),
          ]).then(([msgRes, evRes, expRes, balRes]) => {
            if (msgRes.status === "fulfilled") {
              setGroupMessages([...(msgRes.value.content || [])].reverse());
            }
            if (evRes.status === "fulfilled") setGroupEvents(evRes.value);
            if (expRes.status === "fulfilled") setGroupExpenses(expRes.value);
            if (balRes.status === "fulfilled") setGroupBalance(balRes.value);
          }),
        );
      }
      if (bridgeLoaders.length > 0) {
        await Promise.all(bridgeLoaders);
      }
    } finally {
      setLoading(false);
    }
  }, [circleId]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const legacyKittyId =
    circle?.legacyKittyCircleId ??
    (circle?.legacySourceSystem === "KITTY_CIRCLE" && circle.legacySourceId
      ? circle.legacySourceId
      : null);
  const legacyGroupId =
    circle?.legacySocialGroupId ??
    (circle?.legacySourceSystem === "SOCIAL_GROUP" && circle.legacySourceId
      ? circle.legacySourceId
      : null);

  // Real-time STOMP WebSocket chat subscription when group bridge is active
  useEffect(() => {
    if (!legacyGroupId) {
      setWsLive(false);
      return;
    }
    const unsubState = stompClient.onStateChange((state) => {
      setWsLive(state === "CONNECTED");
    });
    const unsubTopic = stompClient.subscribe(
      `/topic/groups/${legacyGroupId}/messages`,
      (raw) => {
        if (!raw || typeof raw !== "object") return;
        const msg = raw as GroupMessage;
        setGroupMessages((prev) => {
          if (msg.id && prev.some((existing) => existing.id === msg.id)) {
            return prev;
          }
          return [...prev, msg];
        });
        setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
      },
    );
    return () => {
      unsubTopic();
      unsubState();
    };
  }, [legacyGroupId]);

  const isMember = Boolean(circle?.isMember || circle?.currentUserRole);
  const isAdmin = circle ? isHubAdmin(circle) : false;
  const canWrite = Boolean(bootstrap?.writeEnabled);

  const enabledCaps = useMemo(() => {
    const list = capabilities.length > 0 ? capabilities : circle?.capabilities ?? [];
    return new Set(list.filter((c) => c.enabled).map((c) => c.capabilityCode));
  }, [capabilities, circle?.capabilities]);

  const visibleTabs = useMemo(() => {
    const tabs: { id: WorkspaceTab; label: string; icon: typeof Users; badge?: string }[] = [
      { id: "overview", label: "Overview", icon: Sparkles },
    ];
    if (enabledCaps.has("CHAT") || enabledCaps.has("FEED_POLLS")) {
      tabs.push({ id: "chat", label: "Chat & Feed", icon: MessageSquare });
    }
    if (enabledCaps.has("EVENTS")) {
      tabs.push({ id: "events", label: "Gatherings & RSVP", icon: Calendar });
    }
    if (enabledCaps.has("EXPENSES")) {
      tabs.push({ id: "expenses", label: "Expenses", icon: Wallet });
    }
    if (enabledCaps.has("KITTY_LEDGER")) {
      tabs.push({ id: "ledger", label: "Kitty Ledger", icon: Wallet });
    }
    if (enabledCaps.has("GAMES")) {
      tabs.push({ id: "play", label: "Mana Play", icon: Dices });
    }
    if (enabledCaps.has("VENDORS")) {
      tabs.push({ id: "vendors", label: "Vendors", icon: Store });
    }
    tabs.push({
      id: "members",
      label: `Members (${circle?.currentMembersCount ?? members.length})`,
      icon: Users,
      badge: joinRequests.length > 0 ? String(joinRequests.length) : undefined,
    });
    return tabs;
  }, [enabledCaps, circle?.currentMembersCount, members.length, joinRequests.length]);

  function switchTab(nextTab: WorkspaceTab) {
    setActiveTab(nextTab);
    const next = new URLSearchParams(searchParams);
    if (nextTab === "overview") next.delete("tab");
    else next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  }

  async function handleJoin() {
    if (!circle) return;
    try {
      await socialHubService.requestToJoin(circle.id);
      toast.success(`Join request sent to ${circle.name}`);
      await loadWorkspace();
    } catch {
      toast.error("Could not send join request.");
    }
  }

  async function handleLeave() {
    if (!circle || !window.confirm(`Leave ${circle.name}?`)) return;
    try {
      await socialHubService.leaveCircle(circle.id);
      toast.success(`Left ${circle.name}`);
      navigate("/social-hub");
    } catch {
      toast.error("Could not leave circle.");
    }
  }

  async function handleToggleCapability(code: string, enabled: boolean) {
    if (!circle) return;
    if (code === "KITTY_LEDGER" && enabled) {
      const confirmed = window.confirm(
        "Enable Record-Only Kitty Ledger?\n\nMana tracks contribution statuses & member UPI receipts only (Chit Funds Act 1982 compliance). Payouts happen directly between members with zero platform fund custody.",
      );
      if (!confirmed) return;
    }
    setSavingCap(code);
    try {
      const updated = await socialHubService.updateCapabilities(circle.id, { [code]: enabled });
      setCapabilities(updated);
      toast.success(`${SOCIAL_HUB_CAPABILITY_LABELS[code] ?? code} ${enabled ? "enabled" : "disabled"}`);
      await loadWorkspace();
    } catch {
      toast.error("Could not update capability.");
    } finally {
      setSavingCap(null);
    }
  }

  async function handleProvisionModules() {
    if (!circle) return;
    setProvisioning(true);
    try {
      await socialHubService.provisionModules(circle.id);
      toast.success("Workspace modules synced!");
      await loadWorkspace();
    } catch {
      toast.error("Could not initialize workspace modules.");
    } finally {
      setProvisioning(false);
    }
  }

  const orderedHostMembers = useMemo(() => {
    if (hostOrderUserIds.length === 0) return members;
    const byUserId = new Map(members.map((m) => [m.userId, m]));
    const ordered: SocialHubMember[] = [];
    for (const uid of hostOrderUserIds) {
      const match = byUserId.get(uid);
      if (match) ordered.push(match);
    }
    for (const m of members) {
      if (!hostOrderUserIds.includes(m.userId)) ordered.push(m);
    }
    return ordered;
  }, [members, hostOrderUserIds]);

  function handleRotateHostOrder() {
    if (orderedHostMembers.length < 2) return;
    const [first, ...rest] = orderedHostMembers;
    setHostOrderUserIds([...rest, first].map((m) => m.userId));
  }

  async function handleSaveHostSchedule() {
    if (!circle) return;
    setSavingHostSchedule(true);
    try {
      const updated = await socialHubService.updateCapabilities(
        circle.id,
        { EVENTS: true },
        {
          EVENTS: {
            hostSchedule: {
              cadence: hostCadence,
              hostOrderUserIds: orderedHostMembers.map((m) => m.userId),
              updatedAt: new Date().toISOString(),
            },
          },
        },
      );
      setCapabilities(updated);
      toast.success("Recurring host rotation saved!");
    } catch {
      toast.error("Could not save host rotation schedule.");
    } finally {
      setSavingHostSchedule(false);
    }
  }

  async function handleApproveRequest(reqId: number) {
    if (!circle) return;
    try {
      await socialHubService.approveJoinRequest(circle.id, reqId);
      setJoinRequests((prev) => prev.filter((r) => r.id !== reqId));
      toast.success("Member approved");
      await loadWorkspace();
    } catch {
      toast.error("Could not approve join request.");
    }
  }

  async function handleRejectRequest(reqId: number) {
    if (!circle) return;
    try {
      await socialHubService.rejectJoinRequest(circle.id, reqId);
      setJoinRequests((prev) => prev.filter((r) => r.id !== reqId));
      toast.success("Request rejected");
    } catch {
      toast.error("Could not reject request.");
    }
  }

  async function handleCreateInvite() {
    if (!circle) return;
    setInviting(true);
    try {
      const res = await socialHubService.inviteMember(circle.id, {
        invitedPhone: invitePhone.trim() || undefined,
        invitedEmail: inviteEmail.trim() || undefined,
      });
      setInviteToken(res.inviteToken);
      toast.success("Invitation generated!");
    } catch {
      toast.error("Provide a phone or email to generate an invitation.");
    } finally {
      setInviting(false);
    }
  }

  async function handleSendGroupMessage() {
    if (!legacyGroupId || !msgInput.trim()) return;
    setSendingMsg(true);
    try {
      const msg = await socialGroupService.sendMessage(legacyGroupId, msgInput.trim());
      setGroupMessages((prev) => [...prev, msg]);
      setMsgInput("");
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch {
      toast.error("Failed to send message");
    } finally {
      setSendingMsg(false);
    }
  }

  async function handleCreateGroupEvent() {
    if (!legacyGroupId || !evTitle.trim() || !evDate) return;
    try {
      const created = await socialGroupService.createEvent(legacyGroupId, {
        title: evTitle.trim(),
        eventDate: new Date(evDate).toISOString(),
        location: evLocation.trim() || undefined,
      });
      setGroupEvents((prev) => [...prev, created]);
      setEvTitle("");
      setEvDate("");
      setEvLocation("");
      toast.success("Gathering scheduled!");
    } catch {
      toast.error("Failed to create event");
    }
  }

  async function handleRsvpGroupEvent(eventId: number, status: "GOING" | "MAYBE" | "NOT_GOING") {
    if (!legacyGroupId) return;
    try {
      await socialGroupService.rsvpEvent(legacyGroupId, eventId, status);
      setGroupEvents((prev) => prev.map((e) => (e.id === eventId ? { ...e, rsvpStatus: status } : e)));
      toast.success(`RSVP updated: ${status}`);
    } catch {
      toast.error("Failed to update RSVP");
    }
  }

  async function handleAddGroupExpense() {
    if (!legacyGroupId || !expDesc.trim() || !expAmt) return;
    try {
      await socialGroupService.addExpense(legacyGroupId, Number(expAmt), expDesc.trim());
      setExpDesc("");
      setExpAmt("");
      const [bal, list] = await Promise.all([
        socialGroupService.getBalance(legacyGroupId),
        socialGroupService.getExpenses(legacyGroupId),
      ]);
      setGroupBalance(bal);
      setGroupExpenses(list);
      toast.success("Expense added");
    } catch {
      toast.error("Failed to add expense");
    }
  }

  async function handleSettleGroupExpense(expenseId: number) {
    if (!legacyGroupId) return;
    try {
      await socialGroupService.settleExpense(expenseId);
      const [bal, list] = await Promise.all([
        socialGroupService.getBalance(legacyGroupId),
        socialGroupService.getExpenses(legacyGroupId),
      ]);
      setGroupBalance(bal);
      setGroupExpenses(list);
      toast.success("Settled!");
    } catch {
      toast.error("Failed to settle expense");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!circle) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <Users className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Circle Not Found</h2>
        <p className="mt-1 text-sm text-slate-500">
          This circle may have been archived or you don’t have access to view it.
        </p>
        <Link
          to="/social-hub"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Social Hub
        </Link>
      </div>
    );
  }

  const nextKittyEvent = kittyEvents[0];
  const nextGroupEvent = groupEvents[0];

  return (
    <div className="mx-auto max-w-7xl space-y-3.5 text-left font-sans">
      {/* Top Breadcrumb Bar (Figma W2) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border bg-card px-4 py-2.5 shadow-2xs">
        <div className="flex items-center gap-2 text-xs sm:text-sm">
          <Link
            to="/social-hub"
            className="inline-flex items-center gap-1.5 font-bold text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Social Hub
          </Link>
          <span className="text-muted-foreground/40">/</span>
          <span className="font-bold text-foreground">{circle.name}</span>
          <span className="hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 sm:inline-flex">
            Community Verified
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowInviteModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:opacity-90 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" /> Invite Member
            </button>
          )}
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Join our "${circle.name}" circle on Mana Social Hub: ${window.location.href}`,
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <Share2 className="h-3.5 w-3.5" /> Share WhatsApp
          </a>
        </div>
      </div>

      {/* Circle Header & Capability Tab Bar (Figma W2) */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 text-sm font-extrabold text-white shadow-xs">
              {circleInitials(circle.name)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-indigo-50 border border-indigo-200/70 px-2.5 py-0.5 text-[11px] font-bold uppercase text-primary">
                  {categoryLabel(circle.categoryCode)}
                </span>
                <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                  {privacyLabel(circle.privacyType)} · <span className="font-mono">{circle.currentMembersCount ?? members.length}{circle.maxMembers ? `/${circle.maxMembers}` : ""}</span> Members
                </span>
                {circle.currentUserRole && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                    <Crown className="h-3 w-3" /> ROLE: {circle.currentUserRole}
                  </span>
                )}
              </div>
              <h1 className="m-0 mt-1 text-xl font-extrabold text-foreground">{circle.name}</h1>
              <p className="m-0 mt-0.5 text-xs text-muted-foreground">
                {circle.description || "Unified Social Hub circle with modular community capabilities."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isMember && canWrite ? (
              <button
                type="button"
                onClick={() => void handleJoin()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground hover:opacity-90 cursor-pointer"
              >
                <UserPlus className="h-4 w-4" /> Request to Join
              </button>
            ) : null}
            {isAdmin ? (
              <button
                type="button"
                onClick={() => switchTab("members")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
              >
                <Settings2 className="h-3.5 w-3.5" /> Settings &amp; Capabilities
              </button>
            ) : null}
            {isMember && circle.currentUserRole !== "OWNER" ? (
              <button
                type="button"
                onClick={() => void handleLeave()}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" /> Leave
              </button>
            ) : null}
          </div>
        </div>

        {/* Capability-Driven Tabs */}
        <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-border pt-3">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
                {t.badge ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                      active ? "bg-white/20 text-white" : "bg-amber-500 text-white"
                    }`}
                  >
                    {t.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* TAB: OVERVIEW                                                       */}
      {/* =================================================================== */}
      {activeTab === "overview" && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            {/* Active Cycle / Next Gathering Snapshot */}
            {activeCycle ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-pink-600">
                      Active Kitty Cycle · Period #{activeCycle.currentPeriod} of {activeCycle.memberCount}
                    </span>
                    <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">{activeCycle.cycleName}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab("ledger")}
                    className="rounded-xl bg-pink-50 px-3.5 py-1.5 text-xs font-bold text-pink-700 hover:bg-pink-100"
                  >
                    Open Kitty Ledger →
                  </button>
                </div>
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-pink-500 to-indigo-600"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          6,
                          activeCycle.cycleProgressPercent ||
                            Math.round((activeCycle.currentPeriod / Math.max(1, activeCycle.memberCount)) * 100),
                        ),
                      )}%`,
                    }}
                  />
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-pink-50/70 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Monthly Pool</p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                      ₹{(activeCycle.contributionAmount * activeCycle.memberCount).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="rounded-xl bg-orange-50/70 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Contribution</p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                      ₹{activeCycle.contributionAmount.toLocaleString("en-IN")}/member
                    </p>
                  </div>
                  <div className="rounded-xl bg-indigo-50/70 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Current Beneficiary</p>
                    <p className="mt-0.5 truncate text-sm font-bold text-slate-900">
                      {activeCycle.currentBeneficiaryName || `Slot #${activeCycle.currentPeriod}`}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Enabled Capability Shortcuts Grid */}
            <div className="grid gap-4 sm:grid-cols-2">
              {visibleTabs
                .filter((t) => t.id !== "overview" && t.id !== "members")
                .map((t) => {
                  const Icon = t.icon;
                  const meta = Object.entries(CAPABILITY_TO_TAB).find(([, v]) => v === t.id)?.[0];
                  const desc = meta ? CAPABILITY_META[meta]?.description : "Open this circle workspace tool.";
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => switchTab(t.id)}
                      className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-2xs transition hover:border-indigo-300 hover:shadow-sm"
                    >
                      <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900">{t.label}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{desc}</p>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Right Rail: Upcoming Gathering + Members Preview */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Upcoming Gathering</h3>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  RSVP
                </span>
              </div>
              {nextKittyEvent ? (
                <div className="mt-3 space-y-2">
                  <p className="text-sm font-bold text-slate-900">{nextKittyEvent.eventName}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(nextKittyEvent.startTime).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                    {nextKittyEvent.venueAddress ? ` · ${nextKittyEvent.venueAddress}` : ""}
                  </p>
                  <button
                    type="button"
                    onClick={() => switchTab("events")}
                    className="w-full rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    Manage RSVP &amp; Venue →
                  </button>
                </div>
              ) : nextGroupEvent ? (
                <div className="mt-3 space-y-2">
                  <p className="text-sm font-bold text-slate-900">{nextGroupEvent.title}</p>
                  <p className="text-xs text-slate-500">
                    {nextGroupEvent.eventDate
                      ? new Date(nextGroupEvent.eventDate).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : "Upcoming"}
                    {nextGroupEvent.location ? ` · ${nextGroupEvent.location}` : ""}
                  </p>
                  <button
                    type="button"
                    onClick={() => switchTab("events")}
                    className="w-full rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    View Gathering Details →
                  </button>
                </div>
              ) : (
                <div className="mt-3 space-y-2">
                  <p className="text-xs text-slate-500">No upcoming gathering scheduled yet.</p>
                  {enabledCaps.has("EVENTS") && (
                    <button
                      type="button"
                      onClick={() => switchTab("events")}
                      className="rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                    >
                      + Schedule Gathering
                    </button>
                  )}
                </div>
              )}
            </div>

            {analytics && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-900">Circle Analytics</h3>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="text-slate-500">Active Members</p>
                    <p className="mt-0.5 text-base font-extrabold text-slate-900">
                      {analytics.activeMemberCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="text-slate-500">Kitty Cycles</p>
                    <p className="mt-0.5 text-base font-extrabold text-slate-900">
                      {analytics.activeKittyCycles}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Members ({members.length})</h3>
                <button
                  type="button"
                  onClick={() => switchTab("members")}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  View all →
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {members.slice(0, 5).map((m) => (
                  <div key={m.memberId} className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-slate-800">
                      {m.fullName || `User #${m.userId}`}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {m.roleCode}
                    </span>
                  </div>
                ))}
                {members.length === 0 && (
                  <p className="text-xs text-slate-500">Join this circle to view members.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB: CHAT & FEED (Figma W3 Split Layout + Live STOMP Chat)          */}
      {/* =================================================================== */}
      {activeTab === "chat" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {legacyGroupId && (
              <div className="flex h-[500px] flex-col rounded-2xl border border-border bg-card shadow-2xs">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <h3 className="m-0 text-sm font-bold text-foreground">Live Group Chat</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      wsLive ? "bg-emerald-50 text-emerald-700" : "bg-indigo-50 text-primary"
                    }`}
                  >
                    {wsLive ? "● Live WebSocket" : "● Connected"}
                  </span>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {groupMessages.length === 0 ? (
                    <p className="py-12 text-center text-sm text-muted-foreground">No messages yet. Say hello!</p>
                  ) : (
                    groupMessages.map((m) => (
                      <div key={m.id} className="space-y-1">
                        <p className="m-0 text-[11px] font-semibold text-muted-foreground">
                          {m.senderName || `Member #${m.senderId}`}
                          {m.sentAt
                            ? ` · ${new Date(m.sentAt).toLocaleTimeString("en-IN", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}`
                            : ""}
                        </p>
                        <div className="inline-block max-w-[85%] rounded-2xl rounded-tl-none bg-muted px-3.5 py-2 text-sm text-foreground">
                          {m.content}
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>
                <div className="flex gap-2 border-t border-border p-3">
                  <input
                    value={msgInput}
                    onChange={(e) => setMsgInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && void handleSendGroupMessage()}
                    placeholder="Write a message to your circle..."
                    className="flex-1 rounded-xl border border-border bg-input-background px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={sendingMsg || !msgInput.trim()}
                    onClick={() => void handleSendGroupMessage()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {sendingMsg ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Send
                  </button>
                </div>
              </div>
            )}

            {legacyKittyId && enabledCaps.has("FEED_POLLS") && (
              <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
                <KittyPartyFeedView
                  circleId={legacyKittyId}
                  currentUserRole={asMemberRole(circle.currentUserRole)}
                />
              </div>
            )}

            {!legacyGroupId && !(legacyKittyId && enabledCaps.has("FEED_POLLS")) && (
              <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground space-y-3">
                <p className="m-0">Chat &amp; Feed capability is enabled, waiting for module sync.</p>
                {isMember && canWrite && (
                  <button
                    type="button"
                    disabled={provisioning}
                    onClick={() => void handleProvisionModules()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {provisioning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    Activate Live Chat &amp; Feed
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Rail: Upcoming Gathering & Expense Balance (Figma W3) */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Upcoming Gathering</h3>
                <button
                  type="button"
                  onClick={() => switchTab("events")}
                  className="text-xs font-semibold text-indigo-600"
                >
                  All events →
                </button>
              </div>
              {nextGroupEvent ? (
                <div className="mt-3 space-y-2.5">
                  <p className="text-sm font-bold text-slate-900">{nextGroupEvent.title}</p>
                  <p className="text-xs text-slate-500">
                    {nextGroupEvent.eventDate
                      ? new Date(nextGroupEvent.eventDate).toLocaleString("en-IN")
                      : "Scheduled"}
                    {nextGroupEvent.location ? ` · ${nextGroupEvent.location}` : ""}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleRsvpGroupEvent(nextGroupEvent.id, "GOING")}
                      className={`flex-1 rounded-xl py-1.5 text-xs font-bold ${
                        nextGroupEvent.rsvpStatus === "GOING"
                          ? "bg-emerald-600 text-white"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      ✓ Going
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRsvpGroupEvent(nextGroupEvent.id, "MAYBE")}
                      className={`flex-1 rounded-xl py-1.5 text-xs font-bold ${
                        nextGroupEvent.rsvpStatus === "MAYBE"
                          ? "bg-amber-500 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      Maybe
                    </button>
                  </div>
                </div>
              ) : nextKittyEvent ? (
                <div className="mt-3 space-y-2">
                  <p className="text-sm font-bold text-slate-900">{nextKittyEvent.eventName}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(nextKittyEvent.startTime).toLocaleString("en-IN")}
                  </p>
                  <button
                    type="button"
                    onClick={() => switchTab("events")}
                    className="w-full rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white"
                  >
                    Manage RSVP →
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">No upcoming events scheduled yet.</p>
              )}
            </div>

            {enabledCaps.has("EXPENSES") && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Expenses Snapshot</h3>
                  <button
                    type="button"
                    onClick={() => switchTab("expenses")}
                    className="text-xs font-semibold text-indigo-600"
                  >
                    Open splits →
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2.5">
                  <span className="text-xs font-medium text-slate-700">Your Net Balance</span>
                  <span className="font-mono text-sm font-bold text-emerald-700">
                    {groupBalance >= 0 ? `+₹${groupBalance.toFixed(0)}` : `-₹${Math.abs(groupBalance).toFixed(0)}`}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB: GATHERINGS & RSVP (+ Recurring Host Rotation Planner)          */}
      {/* =================================================================== */}
      {activeTab === "events" && (
        <div className="space-y-4">
          {members.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="m-0 text-sm font-bold text-foreground">
                    Recurring Host Rotation (Social Hosting)
                  </h3>
                  <p className="m-0 text-[11px] text-muted-foreground">
                    Separate from kitty payout rotation — persisted on this circle&apos;s Gatherings config.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-xl bg-muted p-1">
                    {(["WEEKLY", "MONTHLY", "QUARTERLY"] as const).map((cad) => (
                      <button
                        key={cad}
                        type="button"
                        onClick={() => setHostCadence(cad)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                          hostCadence === cad
                            ? "bg-card text-primary shadow-2xs"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {cad === "WEEKLY" ? "Weekly" : cad === "MONTHLY" ? "Monthly" : "Quarterly"}
                      </button>
                    ))}
                  </div>
                  {isAdmin && canWrite && (
                    <>
                      <button
                        type="button"
                        onClick={handleRotateHostOrder}
                        disabled={orderedHostMembers.length < 2}
                        className="rounded-xl border border-border bg-card px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-muted disabled:opacity-50 cursor-pointer"
                      >
                        Rotate Order
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveHostSchedule()}
                        disabled={savingHostSchedule}
                        className="rounded-xl bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                      >
                        {savingHostSchedule ? "Saving..." : "Save Schedule"}
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {orderedHostMembers.slice(0, 4).map((m, idx) => {
                  const baseDate = new Date();
                  if (hostCadence === "WEEKLY") baseDate.setDate(baseDate.getDate() + idx * 7);
                  else if (hostCadence === "QUARTERLY") baseDate.setMonth(baseDate.getMonth() + idx * 3);
                  else baseDate.setMonth(baseDate.getMonth() + idx);
                  const periodLabel =
                    hostCadence === "WEEKLY"
                      ? `Week ${idx + 1} (${baseDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" })})`
                      : baseDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
                  return (
                    <div key={m.memberId} className="rounded-xl border border-border bg-muted/40 px-3 py-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-primary">
                        {periodLabel}
                      </div>
                      <div className="mt-0.5 truncate text-xs font-bold text-foreground">
                        {m.fullName || `Member #${m.userId}`} hosts
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
            {legacyKittyId ? (
              <KittyPartyEventView
                circleId={legacyKittyId}
                currentUserRole={asMemberRole(circle.currentUserRole)}
              />
            ) : legacyGroupId ? (
              <div className="space-y-5">
                <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-3">
                  <h3 className="m-0 text-sm font-bold text-foreground">Schedule Circle Gathering</h3>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <input
                      value={evTitle}
                      onChange={(e) => setEvTitle(e.target.value)}
                      placeholder="Event title (e.g. Sunday High-Tea)"
                      className="rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
                    />
                    <input
                      type="datetime-local"
                      value={evDate}
                      onChange={(e) => setEvDate(e.target.value)}
                      className="rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
                    />
                    <input
                      value={evLocation}
                      onChange={(e) => setEvLocation(e.target.value)}
                      placeholder="Venue (e.g. Clubhouse Hall 2)"
                      className="rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!evTitle.trim() || !evDate}
                    onClick={() => void handleCreateGroupEvent()}
                    className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    + Schedule Gathering
                  </button>
                </div>
                <div className="space-y-3">
                  {groupEvents.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">No gatherings scheduled yet.</p>
                  ) : (
                    groupEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border p-4"
                      >
                        <div>
                          <p className="m-0 text-sm font-bold text-foreground">{ev.title}</p>
                          <p className="m-0 text-xs text-muted-foreground">
                            {ev.eventDate ? new Date(ev.eventDate).toLocaleString("en-IN") : ""}
                            {ev.location ? ` · ${ev.location}` : ""}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {(["GOING", "MAYBE", "NOT_GOING"] as const).map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() => void handleRsvpGroupEvent(ev.id, status)}
                              className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                                ev.rsvpStatus === status
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-muted text-foreground hover:bg-muted/80"
                              }`}
                            >
                              {status.replace("_", " ")}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-muted-foreground space-y-3">
                <p className="m-0">Events &amp; RSVP module needs to be synced for this circle.</p>
                {isMember && canWrite && (
                  <button
                    type="button"
                    disabled={provisioning}
                    onClick={() => void handleProvisionModules()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    Activate Gatherings &amp; RSVP
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB: EXPENSES                                                       */}
      {/* =================================================================== */}
      {activeTab === "expenses" && (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
          {legacyKittyId ? (
            <KittyPartyExpenseSplitView circleId={legacyKittyId} embedded />
          ) : legacyGroupId ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-indigo-50 p-4">
                <span className="text-sm font-semibold text-indigo-900">Your Net Circle Balance</span>
                <span className="font-mono text-lg font-extrabold text-primary">
                  {groupBalance >= 0 ? `+₹${groupBalance.toFixed(2)}` : `-₹${Math.abs(groupBalance).toFixed(2)}`}
                </span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <input
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Expense description"
                  className="rounded-xl border border-border bg-input-background px-3 py-2 text-sm text-foreground sm:col-span-2"
                />
                <div className="flex gap-2">
                  <input
                    value={expAmt}
                    onChange={(e) => setExpAmt(e.target.value)}
                    type="number"
                    placeholder="Amount ₹"
                    className="w-full rounded-xl border border-border bg-input-background px-3 py-2 text-sm text-foreground"
                  />
                  <button
                    type="button"
                    onClick={() => void handleAddGroupExpense()}
                    disabled={!expDesc.trim() || !expAmt}
                    className="shrink-0 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
              <div className="divide-y divide-border rounded-2xl border border-border">
                {groupExpenses.length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted-foreground">No shared expenses yet.</p>
                ) : (
                  groupExpenses.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between gap-3 p-4">
                      <div>
                        <p className="m-0 text-sm font-bold text-foreground">{ex.description}</p>
                        <p className="m-0 text-xs text-muted-foreground">
                          Paid by {ex.paidByName || `Member #${ex.paidBy}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-bold text-foreground">
                          ₹{ex.amount.toFixed(0)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleSettleGroupExpense(ex.id)}
                          className="rounded-lg bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                        >
                          Settle
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-muted-foreground space-y-3">
              <p className="m-0">Expense splitting module is waiting to be synced for this circle.</p>
              {isMember && canWrite && (
                <button
                  type="button"
                  disabled={provisioning}
                  onClick={() => void handleProvisionModules()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  Activate Expense Splitting
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB: KITTY LEDGER (Figma W2 + Record-Only Compliance Banner)        */}
      {/* =================================================================== */}
      {activeTab === "ledger" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Record-Only Compliance Mode:</strong> Mana tracks contribution statuses &amp; UPI receipts only. Payments occur directly member-to-beneficiary with no platform custody.
              </span>
            </div>
            <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-emerald-700 ring-1 ring-emerald-200">
              Audit Log Verified
            </span>
          </div>
          {legacyKittyId ? (
            <KittyPartyLedgerView circleId={legacyKittyId} embedded />
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground space-y-3">
              <p className="m-0">Kitty Ledger module is enabled and ready to initialize for this circle.</p>
              {isMember && canWrite && (
                <button
                  type="button"
                  disabled={provisioning}
                  onClick={() => void handleProvisionModules()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  Initialize Kitty Ledger
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB: MANA PLAY (Figma W5 Live 90-Ball Tambola + Leaderboard)        */}
      {/* =================================================================== */}
      {activeTab === "play" && (
        <div className="space-y-4">
          {legacyKittyId ? (
            <>
              <KittyPartyHousieRoom circleId={legacyKittyId} embedded />
              <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
                <KittyPartyLeaderboardView circleId={legacyKittyId} />
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground space-y-3">
              <p className="m-0">Mana Play (90-Ball Tambola) is enabled and ready to initialize.</p>
              {isMember && canWrite && (
                <button
                  type="button"
                  disabled={provisioning}
                  onClick={() => void handleProvisionModules()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  Initialize Mana Play Room
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB: VENDORS                                                        */}
      {/* =================================================================== */}
      {activeTab === "vendors" && (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
          {legacyKittyId ? (
            <KittyPartyVendorPackagesView circleId={legacyKittyId} />
          ) : (
            <div className="py-10 text-center text-sm text-muted-foreground space-y-3">
              <p className="m-0">Party Vendors &amp; Packages can be initialized for this circle right here.</p>
              {isMember && canWrite && (
                <button
                  type="button"
                  disabled={provisioning}
                  onClick={() => void handleProvisionModules()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  Activate Vendor Packages
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB: MEMBERS & CAPABILITY SETTINGS                                  */}
      {/* =================================================================== */}
      {activeTab === "members" && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Members & Join Requests */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Members ({members.length})</h3>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowInviteModal(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  <Plus className="h-3.5 w-3.5" /> Invite
                </button>
              )}
            </div>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {members.map((m) => (
                <div key={m.memberId} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{m.fullName || `User #${m.userId}`}</p>
                    <p className="text-xs text-slate-500">
                      {m.status}
                      {m.isExternal ? ` · External (${m.externalSocietyName || "Guest"})` : ""}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                    {m.roleCode === "OWNER" ? <Crown className="h-3 w-3 text-amber-600" /> : <Shield className="h-3 w-3 text-slate-400" />}
                    {m.roleCode}
                  </span>
                </div>
              ))}
              {members.length === 0 && (
                <p className="p-4 text-center text-xs text-slate-500">No members visible.</p>
              )}
            </div>

            {isAdmin && joinRequests.length > 0 && (
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  Pending Join Requests ({joinRequests.length})
                </h4>
                {joinRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {req.fullName || `User #${req.userId}`}
                      </p>
                      {req.message ? <p className="text-xs text-slate-600">{req.message}</p> : null}
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleApproveRequest(req.id)}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRejectRequest(req.id)}
                        className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Capability Switches */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Circle Capabilities</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Admins can enable or disable workspace capabilities for this circle at any time.
              </p>
            </div>
            <div className="space-y-2">
              {(capabilities.length > 0 ? capabilities : circle.capabilities ?? []).map((cap) => {
                const writable =
                  isAdmin &&
                  canWrite &&
                  cap.capabilityCode !== "MEMBERSHIP" &&
                  (!bootstrap?.writableCapabilities?.length ||
                    bootstrap.writableCapabilities.includes(cap.capabilityCode));
                const meta = CAPABILITY_META[cap.capabilityCode];
                return (
                  <label
                    key={cap.capabilityCode}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                      cap.enabled ? "border-indigo-200 bg-indigo-50/50" : "border-slate-200 bg-white"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {meta?.label ?? SOCIAL_HUB_CAPABILITY_LABELS[cap.capabilityCode] ?? cap.capabilityCode}
                      </p>
                      <p className="text-[11px] text-slate-500">{meta?.description}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(cap.enabled)}
                      disabled={!writable || savingCap === cap.capabilityCode}
                      onChange={(e) => void handleToggleCapability(cap.capabilityCode, e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Invite Member Modal */}
      {showInviteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowInviteModal(false);
          }}
        >
          <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Invite to {circle.name}</h3>
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <label className="block space-y-1 text-xs font-semibold text-slate-700">
                Phone number
                <input
                  value={invitePhone}
                  onChange={(e) => setInvitePhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-slate-700">
                Or email address
                <input
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="neighbor@example.com"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
            </div>
            {inviteToken && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Invite token generated</span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(inviteToken);
                      toast.success("Copied invite token");
                    }}
                    className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </button>
                </div>
                <code className="mt-1 block break-all">{inviteToken}</code>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700"
              >
                Close
              </button>
              <button
                type="button"
                disabled={inviting || (!invitePhone.trim() && !inviteEmail.trim())}
                onClick={() => void handleCreateInvite()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {inviting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Generate Invite
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
