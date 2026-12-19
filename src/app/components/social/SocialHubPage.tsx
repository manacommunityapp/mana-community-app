import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "react-toastify";
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Dices,
  Loader2,
  LogOut,
  Mail,
  Plus,
  Search,
  Settings2,
  Shield,
  Sparkles,
  Store,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import {
  SOCIAL_HUB_CAPABILITY_LABELS,
  enabledCapabilityCodes,
  hasCapability,
  isHubAdmin,
  socialHubService,
  type SocialHubBootstrap,
  type SocialHubCircle,
  type SocialHubDashboard,
  type SocialHubInvitation,
} from "../../../services/socialHubService";
import { kittyPartyService } from "../../../services/kittyPartyService";
import type { KittyPartyExpenseShare } from "../../../types/kittyPartyTypes";
import { SocialCirclesPage } from "./SocialCirclesPage";
import {
  CreateCircleWizardModal,
  type CircleArchetype,
} from "./CreateCircleWizardModal";
import {
  CAPABILITY_META,
  SOCIAL_CATEGORY_OPTIONS,
  categoryLabel,
  circleInitials,
  getCapabilityIcon,
  privacyLabel,
} from "./socialHubConstants";

type HubTab = "my" | "discover" | "invitations" | "activity";

const CAPABILITY_TO_WORKSPACE_TAB: Record<string, string> = {
  MEMBERSHIP: "members",
  CHAT: "chat",
  FEED_POLLS: "chat",
  EVENTS: "events",
  EXPENSES: "expenses",
  KITTY_LEDGER: "ledger",
  GAMES: "play",
  VENDORS: "vendors",
  ANALYTICS: "overview",
};

function roleBadge(role?: string | null) {
  if (!role) return null;
  const isOwner = role === "OWNER";
  const isAdmin = isOwner || role === "ADMIN" || role === "TREASURER";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
        isAdmin ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"
      }`}
    >
      {isOwner ? <Crown className="h-3 w-3" /> : isAdmin ? <Shield className="h-3 w-3" /> : null}
      {role}
    </span>
  );
}

function StatCard({
  label,
  value,
  hint,
  onClick,
}: {
  label: string;
  value: number | string;
  hint: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start rounded-2xl border border-border bg-card px-4 py-3 text-left shadow-2xs transition hover:border-primary/40 hover:shadow-sm cursor-pointer"
    >
      <div className="flex w-full items-baseline justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
        <span className="font-mono text-xl font-extrabold tracking-tight text-foreground">{value}</span>
      </div>
      <span className="mt-1 text-[11px] font-semibold text-primary">{hint}</span>
    </button>
  );
}

function CircleCard({
  circle,
  canWrite,
  onOpen,
  onManage,
  onJoin,
  onLeave,
  onCapability,
}: {
  circle: SocialHubCircle;
  canWrite: boolean;
  onOpen: () => void;
  onManage: () => void;
  onJoin: () => void;
  onLeave: () => void;
  onCapability: (code: string) => void;
}) {
  const capabilities = enabledCapabilityCodes(circle);
  const member = Boolean(circle.isMember || circle.currentUserRole);
  const admin = isHubAdmin(circle);
  const isKitty = circle.categoryCode?.includes("KITTY") || circle.legacySourceSystem === "KITTY_CIRCLE";

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-4 text-left shadow-2xs transition hover:border-primary/40 hover:shadow-md">
      <div className="space-y-2.5">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white shadow-2xs ${
              isKitty
                ? "bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600"
                : "bg-gradient-to-br from-indigo-600 to-blue-600"
            }`}
          >
            {circleInitials(circle.name)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="m-0 truncate text-sm font-bold text-foreground">{circle.name}</h3>
                <p className="m-0 mt-0.5 text-[11px] text-muted-foreground">
                  {categoryLabel(circle.categoryCode)} · {privacyLabel(circle.privacyType)} ·{" "}
                  <span className="font-mono">
                    {circle.currentMembersCount ?? 0}
                    {circle.maxMembers ? `/${circle.maxMembers}` : ""}
                  </span>
                </p>
              </div>
              {roleBadge(circle.currentUserRole)}
            </div>
          </div>
        </div>

        <p className="m-0 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {circle.description ||
            (isKitty
              ? "Recurring kitty gathering, member contribution ledger & Tambola."
              : "Community interest circle for group chat, events & shared expenses.")}
        </p>

        {/* Highlight Strip (Figma W1) */}
        <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-1.5 text-xs">
          <span className="truncate font-medium text-foreground">
            {isKitty ? "Kitty & Gatherings Enabled" : "Community Circle Active"}
          </span>
          <span className={`shrink-0 font-mono font-bold ${isKitty ? "text-[#FF5722]" : "text-primary"}`}>
            {capabilities.length} tools
          </span>
        </div>

        {/* Interactive Capability Pills */}
        <div className="flex flex-wrap gap-1.5">
          {capabilities.slice(0, 4).map((code) => {
            const Icon = getCapabilityIcon(code);
            const meta = CAPABILITY_META[code];
            return (
              <button
                key={code}
                type="button"
                onClick={() => onCapability(code)}
                title={`Open ${meta?.label ?? SOCIAL_HUB_CAPABILITY_LABELS[code] ?? code}`}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition hover:opacity-85 cursor-pointer ${
                  meta?.pillClass ?? "border-indigo-100 bg-indigo-50 text-indigo-700"
                }`}
              >
                <Icon className="h-3 w-3" />
                {meta?.label ?? SOCIAL_HUB_CAPABILITY_LABELS[code] ?? code}
              </button>
            );
          })}
          {capabilities.length > 4 && (
            <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
              +{capabilities.length - 4} more
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
        <span className="text-[11px] font-medium text-muted-foreground">
          <span className="font-mono font-semibold text-foreground">{circle.currentMembersCount ?? 0}</span> active member{(circle.currentMembersCount ?? 0) === 1 ? "" : "s"}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {admin ? (
            <button
              type="button"
              onClick={onManage}
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5" /> Manage
            </button>
          ) : null}
          {member && circle.currentUserRole !== "OWNER" ? (
            <button
              type="button"
              onClick={onLeave}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          ) : !member && canWrite ? (
            <button
              type="button"
              onClick={onJoin}
              className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1 text-xs font-bold text-primary-foreground hover:opacity-90 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" /> Join
            </button>
          ) : null}
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-950 px-3 py-1 text-xs font-bold text-white hover:bg-indigo-900 cursor-pointer"
          >
            Open Workspace <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function SocialHubPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const hasLegacyTarget = Boolean(
    searchParams.get("groupId") ||
      searchParams.get("circleId") ||
      searchParams.get("eventId") ||
      searchParams.get("from"),
  );

  const [bootstrap, setBootstrap] = useState<SocialHubBootstrap | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [dashboard, setDashboard] = useState<SocialHubDashboard | null>(null);
  const [myCircles, setMyCircles] = useState<SocialHubCircle[]>([]);
  const [discoverCircles, setDiscoverCircles] = useState<SocialHubCircle[]>([]);
  const [invitations, setInvitations] = useState<SocialHubInvitation[]>([]);
  const [pendingShares, setPendingShares] = useState<KittyPartyExpenseShare[]>([]);
  const [tab, setTab] = useState<HubTab>(() => {
    const t = searchParams.get("tab");
    return t === "discover" || t === "invitations" || t === "activity" ? t : "my";
  });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [capability, setCapability] = useState("");
  const [showCreate, setShowCreate] = useState(() => searchParams.get("create") === "1");
  const [wizardArchetype, setWizardArchetype] = useState<CircleArchetype>("KITTY");
  const [wizardInitialStep, setWizardInitialStep] = useState<1 | 2>(1);
  const [inviteToken, setInviteToken] = useState("");
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    const requestedTab = searchParams.get("tab");
    if (
      requestedTab === "my" ||
      requestedTab === "discover" ||
      requestedTab === "invitations" ||
      requestedTab === "activity"
    ) {
      setTab(requestedTab);
    } else if (!searchParams.get("create")) {
      setTab("my");
    }
    setShowCreate(searchParams.get("create") === "1");
  }, [searchParams]);

  const loadHub = useCallback(async (nextBootstrap: SocialHubBootstrap) => {
    setLoading(true);
    const [dashboardResult, myResult, discoverResult, inviteResult, sharesResult] =
      await Promise.allSettled([
        socialHubService.getDashboard(),
        socialHubService.getMyCircles(),
        socialHubService.discoverCircles({ page: 0, size: 50 }),
        socialHubService.listMyInvitations(),
        kittyPartyService.getMyPendingShares(),
      ]);
    if (dashboardResult.status === "fulfilled") setDashboard(dashboardResult.value);
    if (myResult.status === "fulfilled") setMyCircles(myResult.value.content);
    if (discoverResult.status === "fulfilled") setDiscoverCircles(discoverResult.value.content);
    if (inviteResult.status === "fulfilled") setInvitations(inviteResult.value);
    if (sharesResult.status === "fulfilled" && Array.isArray(sharesResult.value)) {
      setPendingShares(sharesResult.value);
    }
    setLoading(false);
    return nextBootstrap;
  }, []);

  const refresh = useCallback(async () => {
    if (!bootstrap) return;
    await loadHub(bootstrap);
  }, [bootstrap, loadHub]);

  useEffect(() => {
    let cancelled = false;
    if (hasLegacyTarget) {
      setBootstrapping(false);
      return undefined;
    }
    socialHubService
      .getBootstrap()
      .then(async (result) => {
        if (cancelled) return;
        setBootstrap(result);
        if (result.enabled && result.readEnabled) {
          await loadHub(result);
        }
      })
      .catch(() => {
        if (!cancelled) setBootstrap(null);
      })
      .finally(() => {
        if (!cancelled) setBootstrapping(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadHub, hasLegacyTarget]);

  const myCircleIds = useMemo(() => new Set(myCircles.map((circle) => circle.id)), [myCircles]);

  const filterCircles = useCallback(
    (list: SocialHubCircle[]) => {
      const term = search.trim().toLowerCase();
      return list.filter((circle) => {
        if (category && circle.categoryCode !== category) return false;
        if (capability && !hasCapability(circle, capability)) return false;
        if (term) {
          const haystack = `${circle.name} ${circle.description ?? ""} ${circle.categoryCode ?? ""}`.toLowerCase();
          if (!haystack.includes(term)) return false;
        }
        return true;
      });
    },
    [search, category, capability],
  );

  const visibleMy = useMemo(() => filterCircles(myCircles), [filterCircles, myCircles]);
  const discoverable = useMemo(
    () => filterCircles(discoverCircles).filter((circle) => !myCircleIds.has(circle.id)),
    [filterCircles, discoverCircles, myCircleIds],
  );

  function openWorkspace(circle: SocialHubCircle, workspaceTab?: string) {
    const query = workspaceTab && workspaceTab !== "overview" ? `?tab=${workspaceTab}` : "";
    navigate(`/social-hub/circles/${circle.id}${query}`);
  }

  function openCapability(circle: SocialHubCircle, code: string) {
    const mapped = CAPABILITY_TO_WORKSPACE_TAB[code] ?? "overview";
    openWorkspace(circle, mapped);
  }

  function switchHubTab(nextTab: HubTab) {
    setTab(nextTab);
    const next = new URLSearchParams(searchParams);
    if (nextTab === "my") next.delete("tab");
    else next.set("tab", nextTab);
    next.delete("create");
    setSearchParams(next, { replace: true });
  }

  function launchWizard(preset: CircleArchetype, startStep: 1 | 2 = 2) {
    setWizardArchetype(preset);
    setWizardInitialStep(startStep);
    setShowCreate(true);
  }

  async function joinCircle(circle: SocialHubCircle) {
    try {
      await socialHubService.requestToJoin(circle.id);
      toast.success(`Join request sent to ${circle.name}`);
      await refresh();
    } catch {
      toast.error("Could not join circle");
    }
  }

  async function leaveCircle(circle: SocialHubCircle) {
    if (!window.confirm(`Leave ${circle.name}?`)) return;
    try {
      await socialHubService.leaveCircle(circle.id);
      toast.success(`Left ${circle.name}`);
      await refresh();
    } catch {
      toast.error("Could not leave circle");
    }
  }

  async function acceptInvite() {
    if (!inviteToken.trim()) return;
    setAccepting(true);
    try {
      await socialHubService.acceptInvitation(inviteToken.trim());
      setInviteToken("");
      toast.success("Invitation accepted");
      await refresh();
    } catch {
      toast.error("Invalid or expired invitation");
    } finally {
      setAccepting(false);
    }
  }

  if (hasLegacyTarget) {
    return <SocialCirclesPage />;
  }

  if (bootstrapping) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!bootstrap || !bootstrap.enabled || !bootstrap.readEnabled) {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-semibold">Social Hub is rolling out gradually.</p>
          <p className="mt-0.5 text-amber-800">
            You are seeing the existing Social Circles experience for your community. Your circles and kitty data are unchanged.
          </p>
        </div>
        <SocialCirclesPage />
      </div>
    );
  }

  const canWrite = Boolean(bootstrap.writeEnabled);
  const cards = tab === "my" ? visibleMy : discoverable;
  const pendingSettlementTotal = pendingShares.reduce((sum, s) => sum + (s.shareAmount || 0), 0);
  const totalActions =
    (dashboard?.pendingInvitations ?? invitations.length) +
    (dashboard?.pendingJoinRequestsForMyCircles ?? 0) +
    pendingShares.length;

  const firstGamesCircle = myCircles.find((c) => hasCapability(c, "GAMES"));
  const firstVendorCircle = myCircles.find((c) => hasCapability(c, "VENDORS"));

  return (
    <div className="mx-auto max-w-7xl space-y-3.5 text-left font-sans">
      {/* Top Hub Navigation Header Bar (compact, aligned to Events/Academy layout) */}
      <div className="rounded-2xl border border-border bg-card px-4 py-2.5 shadow-2xs">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-xs">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="m-0 text-sm font-extrabold tracking-tight text-foreground sm:text-base">
                  Social Hub
                </h2>
                <span className="rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-extrabold uppercase text-primary">
                  Unified Circles
                </span>
              </div>
              <p className="m-0 text-[11px] font-medium text-muted-foreground">
                Circles, Kitty Parties, Gatherings, Expenses &amp; Mana Play
              </p>
            </div>
          </div>

          <nav
            aria-label="Social Hub sections"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0"
          >
            {([
              { key: "my", label: `Hub Dashboard (${myCircles.length})`, icon: Sparkles },
              { key: "discover", label: `Discover Circles (${discoverable.length})`, icon: Search },
              {
                key: "invitations",
                label: `Invitations${invitations.length ? ` (${invitations.length})` : ""}`,
                icon: Mail,
              },
              {
                key: "activity",
                label: `Settlements${pendingShares.length ? ` (${pendingShares.length})` : ""}`,
                icon: Wallet,
              },
            ] as const).map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => switchHubTab(item.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}

            {canWrite && (
              <button
                type="button"
                onClick={() => launchWizard("KITTY", 1)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#FF5722] px-2.5 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#E64A19] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Circle
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate("/kitty-party")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/10 px-2.5 py-1.5 text-xs font-bold text-primary transition hover:bg-primary/15 cursor-pointer"
            >
              <Dices className="h-3.5 w-3.5" />
              Kitty &amp; Play
            </button>
          </nav>
        </div>
      </div>

      {/* Compact Hero Banner (reduced height, aligned to theme.css --hero-gradient) */}
      <div
        className="rounded-2xl px-5 py-3.5 text-white shadow-md"
        style={{
          backgroundImage: "var(--hero-gradient)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-2xl space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-200">
                Your Circle, Your Celebration
              </span>
              <span className="hidden text-indigo-300/60 sm:inline">•</span>
              <h1 className="m-0 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                One home for every community circle
              </h1>
            </div>
            <p className="m-0 text-xs text-indigo-100/85">
              Social clubs, kitty parties, gatherings, shared expenses &amp; live Tambola — unified with modular capabilities.
            </p>
          </div>

          {canWrite ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => launchWizard("KITTY", 2)}
                className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-indigo-800 shadow-xs transition hover:bg-indigo-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Kitty Circle
              </button>
              <button
                type="button"
                onClick={() => launchWizard("SOCIAL", 2)}
                className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/25 transition hover:bg-white/25 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Interest Club
              </button>
              <button
                type="button"
                onClick={() =>
                  firstGamesCircle
                    ? openWorkspace(firstGamesCircle, "play")
                    : navigate("/kitty-party")
                }
                className="inline-flex items-center gap-1 rounded-xl bg-[#FF5722] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#E64A19] cursor-pointer"
              >
                <Dices className="h-3.5 w-3.5" /> Play Tambola
              </button>
            </div>
          ) : (
            <span className="rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white">
              Read-only rollout
            </span>
          )}
        </div>
      </div>

      {/* 4 Actionable KPI Cards (Figma W1) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="My Active Circles"
          value={dashboard?.totalMyCircles ?? myCircles.length}
          hint="Open your circle workspaces"
          onClick={() => switchHubTab("my")}
        />
        <StatCard
          label="Action Needed"
          value={pendingSettlementTotal > 0 ? `₹${pendingSettlementTotal.toFixed(0)}` : totalActions}
          hint={
            totalActions > 0
              ? `${invitations.length} invites · ${dashboard?.pendingJoinRequestsForMyCircles ?? 0} requests`
              : "All caught up"
          }
          onClick={() => switchHubTab("activity")}
        />
        <StatCard
          label="Discoverable"
          value={dashboard?.discoverableCircles ?? discoverable.length}
          hint="Explore community clubs"
          onClick={() => switchHubTab("discover")}
        />
        <StatCard
          label="Active Kitty Cycles"
          value={dashboard?.activeKittyCycles ?? 0}
          hint="View rotation & ledgers"
          onClick={() => {
            const kittyCircle = myCircles.find((c) => hasCapability(c, "KITTY_LEDGER"));
            if (kittyCircle) openWorkspace(kittyCircle, "ledger");
            else switchHubTab("my");
          }}
        />
      </div>

      {/* Section Header + Search & Category Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <h3 className="m-0 text-sm font-extrabold text-foreground sm:text-base">
            {tab === "my"
              ? `My Circles (${visibleMy.length})`
              : tab === "discover"
              ? `Discover Circles (${discoverable.length})`
              : tab === "invitations"
              ? `Pending Invitations (${invitations.length})`
              : `Pending Settlements (${pendingShares.length})`}
          </h3>
        </div>

        {(tab === "my" || tab === "discover") && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search circles..."
                className="w-48 rounded-xl border border-border bg-card py-1.5 pl-8 pr-3 text-xs font-medium text-foreground shadow-2xs focus:border-primary focus:outline-none"
              />
            </div>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-2xs focus:outline-none"
            >
              <option value="">All types</option>
              {SOCIAL_CATEGORY_OPTIONS.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </select>
            {tab === "discover" && (
              <select
                value={capability}
                onChange={(event) => setCapability(event.target.value)}
                className="rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-2xs focus:outline-none"
              >
                <option value="">Any capability</option>
                {bootstrap.supportedCapabilities.map((code) => (
                  <option key={code} value={code}>
                    {SOCIAL_HUB_CAPABILITY_LABELS[code] ?? code}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {/* Main 2-Column Workspace (Figma W1) */}
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
        {/* Left Primary Column */}
        <div>
          {tab === "invitations" ? (
            <div className="space-y-3">
              {invitations.map((invitation) => (
                <div
                  key={invitation.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs"
                >
                  <div>
                    <p className="m-0 font-bold text-foreground">
                      {invitation.circleName || `Circle #${invitation.circleId}`}
                    </p>
                    <p className="m-0 mt-0.5 text-xs text-muted-foreground">
                      Invited by user #{invitation.invitedByUserId ?? "-"} · expires{" "}
                      {invitation.expiresAt
                        ? new Date(invitation.expiresAt).toLocaleDateString("en-IN")
                        : "soon"}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                    {invitation.status}
                  </span>
                </div>
              ))}
              {invitations.length === 0 && (
                <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
                  No pending invitations.
                </div>
              )}
            </div>
          ) : tab === "activity" ? (
            <div className="space-y-3">
              {pendingShares.map((share) => (
                <div
                  key={share.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs"
                >
                  <div>
                    <p className="m-0 text-sm font-bold text-foreground">
                      {share.expenseDescription || "Circle Expense Share"}
                    </p>
                    <p className="m-0 mt-0.5 text-xs text-muted-foreground">
                      Member: {share.userName || "Circle member"} · Status: {share.settlementStatus}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-extrabold text-[#FF5722]">
                      ₹{share.shareAmount.toFixed(0)}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate("/kitty-party")}
                      className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:opacity-90 cursor-pointer"
                    >
                      Settle
                    </button>
                  </div>
                </div>
              ))}
              {pendingShares.length === 0 && (
                <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
                  No pending expense settlements across your circles.
                </div>
              )}
            </div>
          ) : loading ? (
            <div className="flex justify-center py-14">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : cards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
              <Users className="mx-auto h-9 w-9 text-muted-foreground/40" />
              <p className="m-0 mt-3 text-base font-bold text-foreground">
                {tab === "my" ? "No circles yet" : "No circles match your filters"}
              </p>
              <p className="m-0 mt-1 text-sm text-muted-foreground">
                {tab === "my"
                  ? "Create a Kitty Circle, Book Club, or Women Network—or discover open community circles."
                  : "Try clearing filters or searching another category."}
              </p>
              {tab === "my" && canWrite && (
                <button
                  type="button"
                  onClick={() => launchWizard("KITTY", 1)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Create Your First Circle
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-3.5 md:grid-cols-2">
              {cards.map((circle) => (
                <CircleCard
                  key={circle.id}
                  circle={circle}
                  canWrite={canWrite}
                  onOpen={() => openWorkspace(circle)}
                  onManage={() => openWorkspace(circle, "members")}
                  onJoin={() => void joinCircle(circle)}
                  onLeave={() => void leaveCircle(circle)}
                  onCapability={(code) => openCapability(circle, code)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right Action Rail (Figma W1) */}
        <aside className="space-y-3.5">
          {/* Action Needed Card */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="m-0 text-sm font-bold text-foreground">Action Needed ({totalActions})</h3>
              {totalActions > 0 && (
                <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#FF5722]">
                  Attention
                </span>
              )}
            </div>

            {pendingShares.slice(0, 2).map((share) => (
              <div key={share.id} className="space-y-1.5 rounded-xl bg-indigo-50/70 border border-indigo-100 p-3">
                <p className="m-0 text-xs font-bold text-foreground">
                  {share.expenseDescription || "Pending Expense Settlement"}
                </p>
                <p className="m-0 text-[11px] text-muted-foreground">
                  {share.userName || "Member"} ({share.settlementStatus}) · <span className="font-mono font-semibold text-foreground">₹{share.shareAmount.toFixed(0)}</span>
                </p>
                <button
                  type="button"
                  onClick={() => switchHubTab("activity")}
                  className="w-full rounded-lg bg-primary py-1.5 text-xs font-bold text-primary-foreground hover:opacity-90 cursor-pointer"
                >
                  Review &amp; Settle
                </button>
              </div>
            ))}

            {(dashboard?.pendingJoinRequestsForMyCircles ?? 0) > 0 && (
              <div className="space-y-1 rounded-xl bg-indigo-50/80 p-3">
                <p className="m-0 text-xs font-bold text-foreground">
                  {dashboard?.pendingJoinRequestsForMyCircles} Pending Join Request(s)
                </p>
                <p className="m-0 text-[11px] text-muted-foreground">
                  Members are waiting for approval in circles you admin.
                </p>
              </div>
            )}

            {/* Invite Code Redemption */}
            <div className="space-y-2 rounded-xl border border-border bg-muted/50 p-3">
              <p className="m-0 text-xs font-bold text-foreground">Have an invite code?</p>
              <input
                value={inviteToken}
                onChange={(event) => setInviteToken(event.target.value)}
                placeholder="Paste invite token"
                className="w-full rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-foreground focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void acceptInvite()}
                disabled={accepting || !inviteToken.trim() || !canWrite}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary py-1.5 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {accepting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                Accept Invitation
              </button>
            </div>
          </div>

          {/* Quick Circle Tools & Party Vendors Card */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-2.5">
            <h3 className="m-0 text-sm font-bold text-foreground">Social Hub Quick Launch</h3>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() =>
                  firstVendorCircle
                    ? openWorkspace(firstVendorCircle, "vendors")
                    : navigate("/marketplace")
                }
                className="flex w-full items-center justify-between rounded-xl bg-muted/60 p-2.5 text-left transition hover:bg-indigo-50 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Store className="h-4 w-4 text-primary" />
                  <div>
                    <p className="m-0 text-xs font-bold text-foreground">Party Vendors &amp; Catering</p>
                    <p className="m-0 text-[11px] text-muted-foreground">Cakes, high-tea, decor &amp; clubhouse</p>
                  </div>
                </div>
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-primary">
                  Book
                </span>
              </button>

              <button
                type="button"
                onClick={() => launchWizard("WOMEN_NETWORK", 2)}
                disabled={!canWrite}
                className="flex w-full items-center justify-between rounded-xl bg-muted/60 p-2.5 text-left transition hover:bg-violet-50 disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 text-violet-600" />
                  <div>
                    <p className="m-0 text-xs font-bold text-foreground">Women Network Circle</p>
                    <p className="m-0 text-[11px] text-muted-foreground">Home businesses &amp; skill sharing</p>
                  </div>
                </div>
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                  New
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  firstGamesCircle
                    ? openWorkspace(firstGamesCircle, "play")
                    : navigate("/kitty-party")
                }
                className="flex w-full items-center justify-between rounded-xl bg-muted/60 p-2.5 text-left transition hover:bg-orange-50 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Wallet className="h-4 w-4 text-[#FF5722]" />
                  <div>
                    <p className="m-0 text-xs font-bold text-foreground">Record-Only Kitty &amp; Play</p>
                    <p className="m-0 text-[11px] text-muted-foreground">90-ball Tambola &amp; UPI rotation</p>
                  </div>
                </div>
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-[#FF5722]">
                  Live
                </span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {showCreate && (
        <CreateCircleWizardModal
          key={`${wizardArchetype}-${wizardInitialStep}`}
          bootstrap={bootstrap}
          initialArchetype={wizardArchetype}
          initialStep={wizardInitialStep}
          onClose={() => {
            setShowCreate(false);
            if (searchParams.get("create")) {
              const next = new URLSearchParams(searchParams);
              next.delete("create");
              setSearchParams(next, { replace: true });
            }
          }}
          onCreated={(createdCircle) => {
            setShowCreate(false);
            if (searchParams.get("create")) {
              const next = new URLSearchParams(searchParams);
              next.delete("create");
              setSearchParams(next, { replace: true });
            }
            void refresh();
            openWorkspace(createdCircle);
          }}
        />
      )}
    </div>
  );
}
