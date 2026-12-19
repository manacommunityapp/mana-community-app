import { useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from "react";
import { Link } from "react-router";
import {
  Home, Users, UserPlus, AlertTriangle,
  CreditCard, Bell, Calendar, CheckCircle2,
  Clock, FileText, MessageSquare, Vote, RefreshCw, ChevronRight, X,
  Building2, ShoppingBag, Trophy, ArrowUpRight,
  MapPin, CalendarDays, PenLine, ThumbsUp, SlidersHorizontal, ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import {
  residentDashboardService,
  normalizeRecentActivity,
  type ResidentDashboardSnapshot,
} from "@/services/residentDashboardService";
import { feedService, type FeedTickerResponse } from "@/services/community/feedService";
import type { PostResponse } from "@/types/api";
import { useAuth } from "@/contexts/AuthContext";
import { isModuleEnabledForUser } from "@/constants/modules";
import { notificationService } from "@/services/notices/notificationService";
import { eventGalleryService, type EventGalleryItemResponse } from "@/services/events/eventGalleryService";
import { AuthenticatedImage } from "../commons/AuthenticatedImage";
import { ErrorBoundary } from "../commons/error/ErrorBoundary";

// Mana brand purple + light lavender surface. Applied inline so the dashboard
// does not add new utility classes to the (budgeted) global stylesheet.
const MANA_PURPLE = "#6D28D9";
const LAVENDER = "#F3EEFF";

const CARD = "rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5";

const HIDDEN_WIDGETS_KEY = "mana.dashboard.hidden-widgets.v1";
const LEGACY_HIGHLIGHTS_KEY = "mana.dashboard.highlights.dismissed";

type WidgetId = "events" | "feed" | "profile" | "highlights" | "activity";

// Announcements, pending actions and quick actions are essential and cannot be hidden.
const HIDEABLE_WIDGETS: { id: WidgetId; label: string }[] = [
  { id: "events", label: "Upcoming events & sports" },
  { id: "feed", label: "Community feed" },
  { id: "profile", label: "Profile progress" },
  { id: "highlights", label: "Community highlights" },
  { id: "activity", label: "My activities" },
];

function isWidgetId(value: unknown): value is WidgetId {
  return HIDEABLE_WIDGETS.some((widget) => widget.id === value);
}

function readHiddenWidgets(): WidgetId[] {
  try {
    const raw = localStorage.getItem(HIDDEN_WIDGETS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    const ids = Array.isArray(parsed) ? parsed.filter(isWidgetId) : [];
    // Carry over the earlier "hide highlights" preference once.
    if (!raw && localStorage.getItem(LEGACY_HIGHLIGHTS_KEY) === "1") ids.push("highlights");
    return ids;
  } catch {
    return [];
  }
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

function timeGreeting(name: string): string {
  const h = new Date().getHours();
  const tod = h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
  return `Good ${tod}, ${firstName(name)}!`;
}

function timeAgo(iso: string): string {
  const timestamp = new Date(iso).getTime();
  if (!Number.isFinite(timestamp)) return "Recently";
  const diff = Math.max(0, Date.now() - timestamp);
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function fmtCurrency(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}

function fmtDay(iso?: string): string {
  if (!iso) return "Upcoming";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "Upcoming" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function fmtTime(t?: string): string {
  if (!t) return "";
  const m = /^(\d{1,2}):(\d{2})/.exec(t);
  if (!m) return t;
  const h = Number(m[1]);
  return `${((h + 11) % 12) + 1}:${m[2]} ${h >= 12 ? "PM" : "AM"}`;
}

function priorityRank(priority?: string | null): number {
  const p = (priority || "").toUpperCase();
  if (["CRITICAL", "URGENT", "EMERGENCY"].includes(p)) return 0;
  if (["HIGH", "IMPORTANT"].includes(p)) return 1;
  return 2;
}

const ACTIVITY_ICONS: Record<string, typeof Home> = {
  COMPLAINT: FileText,
  MAINTENANCE: FileText,
  PAYMENT: CreditCard,
  BOOKING: Calendar,
  VOTE: Vote,
  ANNOUNCEMENT: Bell,
  DEFAULT: Clock,
};

interface PendingAction {
  id: string;
  icon: LucideIcon;
  title: string;
  detail?: string;
  cta: string;
  to: string;
  primary?: boolean;
}

interface UpcomingItem {
  key: string;
  kind: "event" | "sports";
  label: string;
  title: string;
  when: string;
  where?: string;
  to: string;
  cta: string;
  recommended: boolean;
  registrationOpen: boolean;
  sortTs: number;
}

/** A render error in one widget must never take the whole dashboard down. */
function Isolated({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ErrorBoundary
      fallback={
        <div role="alert" className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
          {label} is temporarily unavailable.
        </div>
      }
    >
      {children}
    </ErrorBoundary>
  );
}

function CardHeader({
  titleId, icon, title, to, linkLabel, onHide,
}: {
  titleId: string;
  icon: ReactNode;
  title: string;
  to?: string;
  linkLabel?: string;
  onHide?: () => void;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 id={titleId} className="m-0 flex items-center gap-2 font-semibold text-foreground">{icon} {title}</h2>
      <div className="flex items-center gap-2">
        {to && <Link to={to} className="text-xs font-semibold text-primary hover:underline">{linkLabel ?? "See all"} <ChevronRight size={13} className="inline" /></Link>}
        {onHide && (
          <button type="button" aria-label={`Hide ${title}`} title="Hide this widget" onClick={onHide} className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

function ProgressRing({ pct }: { pct: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-20 w-20 shrink-0" role="progressbar" aria-label="Profile completion" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden="true">
        <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="7" />
        <circle cx="40" cy="40" r={r} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(c * pct) / 100} ${c}`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-lg font-bold">{pct}%</span>
    </div>
  );
}

/** Decorative community skyline for the welcome banner (no external asset). */
function CommunitySkyline() {
  const buildings = [
    { x: 0, w: 34, h: 70 }, { x: 40, w: 44, h: 110 }, { x: 90, w: 36, h: 86 },
    { x: 132, w: 50, h: 128 }, { x: 188, w: 38, h: 96 }, { x: 232, w: 46, h: 118 },
  ];
  return (
    <svg viewBox="0 0 290 140" preserveAspectRatio="xMaxYMax meet" className="absolute bottom-0 right-0 hidden h-32 w-auto text-primary opacity-20 sm:block" aria-hidden="true" focusable="false">
      {buildings.map((b) => (
        <g key={b.x}>
          <rect x={b.x} y={140 - b.h} width={b.w} height={b.h} rx="3" fill="currentColor" />
          {Array.from({ length: Math.max(0, Math.floor((b.h - 12) / 16)) }).map((_, row) => (
            <g key={row}>
              <rect x={b.x + 8} y={140 - b.h + 8 + row * 16} width="6" height="8" fill="#fff" opacity="0.55" />
              <rect x={b.x + b.w - 14} y={140 - b.h + 8 + row * 16} width="6" height="8" fill="#fff" opacity="0.55" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

export default function ResidentDashboard() {
  const { user, isAdmin, isEventsAdmin, isSuperAdmin } = useAuth();
  const [snap, setSnap] = useState<ResidentDashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticker, setTicker] = useState<FeedTickerResponse | null>(null);
  const [announcementsLoading, setAnnouncementsLoading] = useState(true);
  const [announcementsError, setAnnouncementsError] = useState<string | null>(null);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<EventGalleryItemResponse[]>([]);
  const [highlightsLoading, setHighlightsLoading] = useState(true);
  const [highlightsError, setHighlightsError] = useState<string | null>(null);
  const [acknowledgingNoticeId, setAcknowledgingNoticeId] = useState<number | null>(null);
  const [ackError, setAckError] = useState<{ id: number; message: string } | null>(null);
  const [hiddenWidgets, setHiddenWidgets] = useState<WidgetId[]>(readHiddenWidgets);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const customizeRef = useRef<HTMLDivElement>(null);

  const communityId = parseInt(localStorage.getItem("communityId") ?? "0", 10);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await residentDashboardService.getSnapshot(communityId);
      setSnap(data);
      setError(null);
    } catch {
      setError("Could not load your resident summary.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [communityId]);

  const loadAnnouncements = useCallback(async () => {
    setAnnouncementsLoading(true);
    try {
      const data = await feedService.getTicker({ includeEvents: false, includeSports: false, includeNotices: true });
      setTicker((current) => ({ events: current?.events ?? [], tournaments: current?.tournaments ?? [], notices: data.notices }));
      setAnnouncementsError(null);
    } catch {
      setAnnouncementsError("Community announcements could not be loaded.");
    } finally {
      setAnnouncementsLoading(false);
    }
  }, []);

  const loadUpcomingEvents = useCallback(async () => {
    setEventsLoading(true);
    try {
      const data = await feedService.getTicker({ includeEvents: true, includeSports: true, includeNotices: false });
      setTicker((current) => ({ events: data.events, tournaments: data.tournaments, notices: current?.notices ?? [] }));
      setEventsError(null);
    } catch {
      setEventsError("Upcoming events and sports could not be loaded.");
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const loadCommunityPosts = useCallback(async () => {
    setPostsLoading(true);
    try {
      const data = await feedService.getFeedStream(0, 3);
      setPosts(data.content ?? []);
      setPostsError(null);
    } catch {
      setPostsError("Community updates could not be loaded.");
    } finally {
      setPostsLoading(false);
    }
  }, []);

  const loadCommunityHighlightsGallery = useCallback(async () => {
    setHighlightsLoading(true);
    try {
      const data = await eventGalleryService.getByCommunity();
      setHighlights(data.filter((item) => item.mediaType?.toUpperCase() !== "VIDEO").slice(0, 6));
      setHighlightsError(null);
    } catch {
      setHighlightsError("Community highlights could not be loaded.");
    } finally {
      setHighlightsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    void loadAnnouncements();
    void loadUpcomingEvents();
    void loadCommunityPosts();
    void loadCommunityHighlightsGallery();
  }, [load, loadAnnouncements, loadUpcomingEvents, loadCommunityPosts, loadCommunityHighlightsGallery]);

  useEffect(() => {
    if (!customizeOpen) return;
    const onDown = (event: MouseEvent) => {
      if (!customizeRef.current?.contains(event.target as Node)) setCustomizeOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCustomizeOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [customizeOpen]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([load(), loadAnnouncements(), loadUpcomingEvents(), loadCommunityPosts(), loadCommunityHighlightsGallery()]);
  };

  const isHidden = (id: WidgetId) => hiddenWidgets.includes(id);
  const setWidgetHidden = (id: WidgetId, hidden: boolean) => {
    setHiddenWidgets((current) => {
      const next = hidden ? Array.from(new Set([...current, id])) : current.filter((item) => item !== id);
      try { localStorage.setItem(HIDDEN_WIDGETS_KEY, JSON.stringify(next)); } catch { /* Keep the choice for this page view. */ }
      return next;
    });
  };

  const acknowledgeAnnouncement = async (noticeId: number) => {
    setAcknowledgingNoticeId(noticeId);
    setAckError(null);
    try {
      await notificationService.markAsRead([noticeId]);
      setTicker((current) => current ? {
        ...current,
        notices: current.notices.map((notice) => notice.id === noticeId ? { ...notice, read: true } : notice),
      } : current);
    } catch {
      setAckError({ id: noticeId, message: "Could not mark this announcement as read. Please try again." });
    } finally {
      setAcknowledgingNoticeId(null);
    }
  };

  const bookings = snap?.bookings;
  const activityItems = normalizeRecentActivity(snap?.recentActivity);
  const residentName = snap?.residentName || user?.fullName || "there";
  const flatNumber = snap?.flatNumber || user?.flatNumber || user?.flatNo;
  const confirmedBookings = Array.isArray(bookings?.confirmed) ? bookings.confirmed : [];
  const skills = user?.skills;
  const communityName = user?.communityName?.trim();
  const roleLabel = user?.role ? user.role.replace(/_/g, " ").toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : "";

  const announcements = useMemo(() => [...(ticker?.notices ?? [])].sort((a, b) => {
    const byPriority = priorityRank(a.priority) - priorityRank(b.priority);
    if (byPriority !== 0) return byPriority;
    if (Boolean(a.read) !== Boolean(b.read)) return a.read ? 1 : -1;
    return (Date.parse(b.createdAt || "") - Date.parse(a.createdAt || "")) || 0;
  }).slice(0, 3), [ticker?.notices]);
  const unreadCount = (ticker?.notices ?? []).filter((notice) => !notice.read).length;

  const upcoming = useMemo<UpcomingItem[]>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const interests = (skills ?? []).map((skill) => skill.toLowerCase().trim()).filter(Boolean);
    const matchesInterest = (text: string) => interests.some((interest) => text.toLowerCase().includes(interest));

    const events: UpcomingItem[] = (ticker?.events ?? []).filter((event) => {
      const date = new Date(event.endDate || event.startDate);
      const status = (event.status || "").toUpperCase();
      return !Number.isNaN(date.getTime()) && date >= today && !["CANCELLED", "CANCELED", "COMPLETED"].includes(status);
    }).map((event) => ({
      key: `event-${event.id}`,
      kind: "event" as const,
      label: event.category || event.type || "Community event",
      title: event.title,
      when: [fmtDay(event.startDate), fmtTime(event.startTime)].filter(Boolean).join(" · "),
      where: event.venue || event.location,
      to: "/events",
      cta: "View event",
      recommended: matchesInterest(`${event.title} ${event.type || ""} ${event.category || ""}`),
      registrationOpen: false,
      sortTs: Date.parse(event.startDate),
    }));

    const sports: UpcomingItem[] = (ticker?.tournaments ?? []).filter((item) => {
      const raw = item.eventDateEnd || item.eventDateStart;
      const date = raw ? new Date(raw) : null;
      return date !== null && !Number.isNaN(date.getTime()) && date >= today;
    }).map((item) => {
      const open = ["OPEN", "REGISTRATION_OPEN", "REGISTRATIONS_OPEN"].includes((item.registrationStatus || "").toUpperCase());
      return {
        key: `sports-${item.id}`,
        kind: "sports" as const,
        label: "Sports",
        title: item.name,
        when: [fmtDay(item.eventDateStart), fmtTime(item.startTime)].filter(Boolean).join(" · "),
        where: item.venueName,
        to: "/sports",
        cta: open ? "Register now" : "View tournament",
        recommended: matchesInterest(item.name),
        registrationOpen: open,
        sortTs: Date.parse(item.eventDateStart || ""),
      };
    });

    return [...events, ...sports].sort((a, b) => {
      if (a.recommended !== b.recommended) return a.recommended ? -1 : 1;
      return (Number.isNaN(a.sortTs) ? Infinity : a.sortTs) - (Number.isNaN(b.sortTs) ? Infinity : b.sortTs);
    }).slice(0, 4);
  }, [ticker?.events, ticker?.tournaments, skills]);

  // Only things the resident must personally act on. Nothing real to do => no card.
  const pendingActions = useMemo<PendingAction[]>(() => {
    if (!snap) return [];
    const list: PendingAction[] = [];
    if (snap.dues && snap.dues.outstanding > 0) {
      const overdue = snap.dues.overdueCount;
      list.push({
        id: "dues",
        icon: CreditCard,
        title: `Maintenance payment · ${fmtCurrency(snap.dues.outstanding)}`,
        detail: overdue > 0 ? `${overdue} overdue` : snap.dues.nextDueDate ? `Due ${fmtDay(snap.dues.nextDueDate)}` : undefined,
        cta: "Pay now",
        to: "/payments",
        primary: true,
      });
    }
    const visitors = snap.household?.pendingVisitorRequests ?? 0;
    if (visitors > 0) {
      list.push({ id: "visitors", icon: Users, title: `${visitors} visitor request${visitors === 1 ? "" : "s"}`, detail: "Waiting for your approval", cta: "Review", to: "/visitors" });
    }
    if (snap.kyc && !snap.kyc.isVerified) {
      list.push({ id: "kyc", icon: ShieldCheck, title: "Complete identity verification", detail: "Your identity is not verified yet", cta: "Verify", to: "/profile/kyc" });
    }
    return list;
  }, [snap]);

  const canCreatePost = isAdmin || isEventsAdmin || isSuperAdmin;
  const quickActions: { label: string; to: string; icon: LucideIcon; module?: string | string[] }[] = [
    { label: "Events", to: "/events", icon: Calendar, module: "EVENTS" },
    { label: "Sports", to: "/sports", icon: Trophy, module: "SPORTS" },
    { label: "Marketplace", to: "/marketplace", icon: ShoppingBag, module: "MARKETPLACE" },
    { label: "Bookings", to: "/bookings", icon: CalendarDays, module: "BOOKINGS" },
    { label: "Payments", to: "/payments", icon: CreditCard, module: ["PAYMENTS", "FINANCE_MGMT", "MANA_PAY"] },
    { label: "Family", to: "/profile?tab=family", icon: Users },
    { label: "Community", to: "/community", icon: MessageSquare, module: "COMMUNITY_FEED" },
    canCreatePost
      ? { label: "Create Post", to: "/community?compose=1", icon: PenLine, module: "COMMUNITY_FEED" }
      : { label: "My Profile", to: "/profile", icon: UserPlus },
  ];

  const profileChecklist = [
    { label: "full name", done: Boolean(user?.fullName || snap?.residentName) },
    { label: "profile photo", done: Boolean(user?.profilePicUrl || user?.profilePic) },
    { label: "email", done: Boolean(user?.email) },
    { label: "phone number", done: Boolean(user?.phone) },
    { label: "date of birth", done: Boolean(user?.dateOfBirth) },
    { label: "bio", done: Boolean(user?.bio) },
    { label: "skills & interests", done: Boolean(user?.skills?.length) },
  ];
  const profileCompletion = Math.round((profileChecklist.filter((item) => item.done).length / profileChecklist.length) * 100);
  const missingProfile = profileChecklist.filter((item) => !item.done);
  const profileHint = missingProfile.length === 0
    ? "Your community profile is up to date."
    : `Add your ${missingProfile[0].label}${missingProfile.length > 1 ? ` and ${missingProfile.length - 1} more detail${missingProfile.length > 2 ? "s" : ""}` : ""} so neighbours can get to know you.`;

  const featured = upcoming[0];
  const otherUpcoming = upcoming.slice(1);
  const locationLine = [communityName || "Your community", user?.block ? `Block ${user.block}` : null, flatNumber ? `Flat ${flatNumber}` : null].filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-5 text-left sm:px-6 sm:py-6 lg:px-8">
      {/* Welcome banner */}
      <section aria-label="Welcome" className="relative rounded-3xl border border-primary/15 p-5 shadow-sm sm:p-7">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl bg-gradient-to-br from-primary/10 via-card to-violet-500/10">
          <CommunitySkyline />
        </div>
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-background bg-primary/10 shadow-sm sm:h-20 sm:w-20">
              {user?.profilePicUrl || user?.profilePic ? (
                <AuthenticatedImage src={user?.profilePicUrl || user?.profilePic || ""} alt={residentName} className="h-full w-full object-cover" renderFallback={() => <div className="flex h-full w-full items-center justify-center text-lg font-bold text-primary">{residentName.slice(0, 1).toUpperCase()}</div>} />
              ) : <div className="flex h-full w-full items-center justify-center text-lg font-bold text-primary">{residentName.slice(0, 1).toUpperCase()}</div>}
            </div>
            <div className="min-w-0">
              <h1 className="m-0 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{timeGreeting(residentName)} <span aria-hidden="true">👋</span></h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <Building2 size={15} />
                {locationLine.map((part, index) => (
                  <span key={`${part}-${index}`} className="inline-flex items-center gap-2">
                    {index > 0 && <span aria-hidden="true">·</span>}
                    {index === locationLine.length - 1 && flatNumber && <Home size={14} />}
                    {part}
                  </span>
                ))}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {snap?.kyc?.isVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"><CheckCircle2 size={13} /> KYC verified</span>
                ) : snap?.kyc ? (
                  <Link to="/profile/kyc" className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-300"><AlertTriangle size={13} /> Complete verification <ArrowUpRight size={12} /></Link>
                ) : null}
                {roleLabel && <span className="rounded-full border border-border bg-background/75 px-2.5 py-1 text-xs font-medium text-muted-foreground">{roleLabel}</span>}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <div ref={customizeRef} className="relative">
                <button type="button" aria-haspopup="dialog" aria-expanded={customizeOpen} onClick={() => setCustomizeOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-xl border border-border bg-background/80 px-3 py-2 text-sm font-medium text-foreground transition hover:bg-background">
                  <SlidersHorizontal size={15} /> Customize
                </button>
                {customizeOpen && (
                  <div role="dialog" aria-label="Customize dashboard" className="absolute right-0 top-full z-20 mt-2 w-64 rounded-2xl border border-border bg-card p-3 text-left shadow-lg">
                    <p className="m-0 mb-2 text-xs font-semibold text-foreground">Show on my dashboard</p>
                    <ul className="m-0 list-none space-y-1 p-0">
                      {HIDEABLE_WIDGETS.map((widget) => (
                        <li key={widget.id}>
                          <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-foreground hover:bg-muted">
                            <input type="checkbox" checked={!isHidden(widget.id)} onChange={(event) => setWidgetHidden(widget.id, !event.target.checked)} />
                            {widget.label}
                          </label>
                        </li>
                      ))}
                    </ul>
                    <p className="m-0 mt-2 text-[11px] text-muted-foreground">Announcements and pending actions always stay visible.</p>
                  </div>
                )}
              </div>
              <button onClick={refresh} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-border bg-background/80 px-3 py-2 text-sm font-medium text-foreground transition hover:bg-background disabled:opacity-60">
                <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} /> Refresh
              </button>
            </div>
            {unreadCount > 0 && (
              <Link to="/notices" className="inline-flex items-center gap-2 rounded-full border border-border bg-background/85 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-background">
                <Bell size={13} style={{ color: MANA_PURPLE }} /> {unreadCount} new update{unreadCount === 1 ? "" : "s"} <ChevronRight size={13} />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Quick actions */}
      <Isolated label="Quick actions">
        <section aria-labelledby="quick-actions-title" className={CARD}>
          <div className="mb-3 flex items-center justify-between"><h2 id="quick-actions-title" className="m-0 font-semibold text-foreground">Quick actions</h2><span className="hidden text-xs text-muted-foreground sm:block">Your community, one tap away</span></div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {quickActions.filter((action) => !action.module || isModuleEnabledForUser(user?.enabledModules, action.module)).map(({ label, to, icon: Icon }) => (
              <Link key={label} to={to} className="group flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border border-border/70 bg-background px-2 py-3 text-center transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: LAVENDER, color: MANA_PURPLE }}><Icon size={18} /></span>
                <span className="text-xs font-medium text-foreground">{label}</span>
              </Link>
            ))}
          </div>
        </section>
      </Isolated>

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <section aria-label="Community updates and activities" className="min-w-0 space-y-5 lg:col-span-2">
          {/* Announcements: priority-ordered with acknowledgement */}
          <Isolated label="Community announcements">
            <section aria-labelledby="announcements-title" className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <div className="flex items-center justify-between border-b border-border px-4 py-3.5 sm:px-5">
                <h2 id="announcements-title" className="m-0 flex items-center gap-2 font-semibold text-foreground"><Bell size={17} style={{ color: MANA_PURPLE }} /> Community announcements</h2>
                <Link to="/notices" className="text-xs font-semibold text-primary hover:underline">See all <ChevronRight size={13} className="inline" /></Link>
              </div>
              <div className="divide-y divide-border/70">
                {announcementsLoading ? <div className="h-24 animate-pulse bg-muted/40" /> : announcementsError ? (
                  <div className="flex items-center justify-between gap-3 p-4 text-sm text-muted-foreground"><span>{announcementsError}</span><button onClick={loadAnnouncements} className="shrink-0 font-semibold text-primary">Retry</button></div>
                ) : announcements.length === 0 ? <p className="p-5 text-sm text-muted-foreground">No current announcements.</p> : announcements.map((notice) => {
                  const rank = priorityRank(notice.priority);
                  const critical = rank === 0;
                  const important = rank === 1;
                  return (
                    <article key={notice.id} className="flex gap-3 p-4 sm:px-5" style={critical && !notice.read ? { backgroundColor: "rgba(239,68,68,0.06)" } : undefined}>
                      <span className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${critical ? "bg-red-500" : important ? "bg-amber-500" : "bg-primary"}`} />
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${critical ? "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300" : important ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300" : "bg-primary/10 text-primary"}`}>{critical ? "Critical" : important ? "Important" : notice.category || "Community update"}</span><span className="text-[11px] text-muted-foreground">{notice.createdAt ? timeAgo(notice.createdAt) : ""}</span></div>
                        <h3 className="m-0 text-sm font-semibold text-foreground">{notice.title}</h3>
                        {notice.body && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{notice.body}</p>}
                        <Link to={notice.actionUrl?.startsWith("/") ? notice.actionUrl : "/notices"} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">Read announcement <ChevronRight size={13} /></Link>
                        {(critical || important) && !notice.read && <button type="button" disabled={acknowledgingNoticeId === notice.id} onClick={() => acknowledgeAnnouncement(notice.id)} className="ml-3 mt-2 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground disabled:opacity-60">{acknowledgingNoticeId === notice.id ? "Acknowledging…" : "Acknowledge"}</button>}
                        {ackError?.id === notice.id && <p role="alert" className="mt-1 text-xs text-destructive">{ackError.message}</p>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </Isolated>

          {/* Upcoming events & sports */}
          {!isHidden("events") && (
            <Isolated label="Upcoming events and sports">
              <section aria-labelledby="events-title" className={CARD}>
                <CardHeader titleId="events-title" icon={<Calendar size={17} style={{ color: MANA_PURPLE }} />} title="Upcoming events & sports" to="/events" onHide={() => setWidgetHidden("events", true)} />
                {eventsLoading ? <div className="h-24 animate-pulse rounded-xl bg-muted/40" /> : eventsError ? <div className="flex justify-between gap-3 rounded-xl bg-muted/30 p-4 text-sm text-muted-foreground"><span>{eventsError}</span><button onClick={loadUpcomingEvents} className="font-semibold text-primary">Retry</button></div> : !featured ? <p className="rounded-xl bg-muted/30 p-4 text-sm text-muted-foreground">No upcoming events have been posted yet. Check back soon.</p> : (
                  <div className="space-y-3">
                    <article className="flex flex-wrap items-center gap-4 rounded-xl border border-border/70 p-3.5">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl" style={featured.kind === "sports" ? { backgroundColor: "#FEF3C7", color: "#B45309" } : { backgroundColor: LAVENDER, color: MANA_PURPLE }}>
                        {featured.kind === "sports" ? <Trophy size={30} /> : <Calendar size={30} />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{featured.label}</span>
                          {featured.recommended && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-semibold text-primary">Recommended for you</span>}
                          {featured.registrationOpen && <span className="rounded-full px-2 py-0.5 text-[9px] font-semibold" style={{ backgroundColor: "#DCFCE7", color: "#15803D" }}>Registration open</span>}
                        </div>
                        <h3 className="m-0 font-semibold text-foreground">{featured.title}</h3>
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays size={13} />{featured.when}</p>
                        {featured.where && <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin size={13} />{featured.where}</p>}
                      </div>
                      <Link to={featured.to} className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-sm font-semibold text-white hover:opacity-90" style={{ backgroundColor: MANA_PURPLE }}>{featured.cta} <ChevronRight size={15} /></Link>
                    </article>
                    {otherUpcoming.length > 0 && (
                      <ul className="m-0 list-none divide-y divide-border/70 rounded-xl border border-border/70 p-0">
                        {otherUpcoming.map((item) => (
                          <li key={item.key} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                            <div className="min-w-0">
                              <p className="m-0 truncate text-sm font-medium text-foreground">{item.title}</p>
                              <p className="m-0 mt-0.5 truncate text-[11px] text-muted-foreground">{item.label} · {item.when}{item.where ? ` · ${item.where}` : ""}</p>
                            </div>
                            <Link to={item.to} className="shrink-0 text-xs font-semibold text-primary hover:underline">{item.cta}</Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </section>
            </Isolated>
          )}

          {/* Community feed */}
          {!isHidden("feed") && (
            <Isolated label="Community feed">
              <section aria-labelledby="community-feed-title" className={CARD}>
                <CardHeader titleId="community-feed-title" icon={<MessageSquare size={17} style={{ color: MANA_PURPLE }} />} title="Community feed" to="/community" onHide={() => setWidgetHidden("feed", true)} />
                {postsLoading ? <div className="h-28 animate-pulse rounded-xl bg-muted/40" /> : postsError ? <div className="flex justify-between gap-3 rounded-xl bg-muted/30 p-4 text-sm text-muted-foreground"><span>{postsError}</span><button onClick={loadCommunityPosts} className="font-semibold text-primary">Retry</button></div> : posts.length === 0 ? <div className="rounded-xl border border-dashed border-border p-5 text-center"><p className="m-0 text-sm font-medium text-foreground">Your community feed is ready for its next update.</p><Link to="/community" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">See the feed <ArrowUpRight size={13} /></Link></div> : (
                  <div className="divide-y divide-border/70">
                    {posts.map((post) => (
                      <article key={post.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-xs font-bold text-primary">{post.authorAvatar || post.authorProfilePic ? <AuthenticatedImage src={post.authorAvatar || post.authorProfilePic || ""} alt={post.authorName || "Community member"} className="h-full w-full object-cover" renderFallback={() => <span>{(post.authorName || "M").trim().slice(0, 1).toUpperCase()}</span>} /> : (post.authorName || "M").trim().slice(0, 1).toUpperCase()}</div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2"><span className="text-xs font-semibold text-foreground">{post.authorName || "Community member"}</span><span className="text-[11px] text-muted-foreground">{timeAgo(post.createdAt)}</span></div>
                          {post.title && <h3 className="m-0 mt-1 text-sm font-semibold text-foreground">{post.title}</h3>}
                          <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">{post.content}</p>
                          {post.imageUrl && <AuthenticatedImage src={post.imageUrl} alt="Community post" className="mt-2 max-h-48 w-full rounded-xl object-cover" renderFallback={() => null} />}
                          <div className="mt-2 flex items-center gap-4 text-[11px] text-muted-foreground"><span className="inline-flex items-center gap-1"><ThumbsUp size={13} />{post.likesCount}</span><span className="inline-flex items-center gap-1"><MessageSquare size={13} />{post.commentsCount}</span></div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </Isolated>
          )}
        </section>

        <aside className="space-y-5">
          {/* Profile progress */}
          {!isHidden("profile") && (
            <Isolated label="Profile progress">
              <section aria-labelledby="profile-progress-title" className="relative overflow-hidden rounded-2xl p-4 text-white shadow-sm sm:p-5" style={{ backgroundImage: `linear-gradient(135deg, #5B21B6, ${MANA_PURPLE} 55%, #A78BFA)` }}>
                <div className="pointer-events-none absolute -bottom-8 -right-5 h-28 w-28 rounded-full bg-white/10" />
                <button type="button" aria-label="Hide Profile progress" title="Hide this widget" onClick={() => setWidgetHidden("profile", true)} className="absolute right-2 top-2 rounded-md p-1 text-white/70 hover:bg-white/15 hover:text-white"><X size={14} /></button>
                <div className="relative flex items-center gap-4">
                  <ProgressRing pct={profileCompletion} />
                  <div className="min-w-0">
                    <h2 id="profile-progress-title" className="m-0 font-semibold">{profileCompletion >= 100 ? "Profile complete" : "Your profile progress"}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-white/85">{profileHint}</p>
                    <Link to="/profile" className="mt-3 inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold hover:bg-violet-50" style={{ color: MANA_PURPLE }}>{profileCompletion >= 100 ? "View profile" : "Complete profile"} <ArrowUpRight size={13} /></Link>
                  </div>
                </div>
              </section>
            </Isolated>
          )}

          {/* Pending actions: only when something real needs doing */}
          <Isolated label="Pending actions">
            {!snap ? (
              loading ? <div className="h-16 animate-pulse rounded-2xl bg-muted/40" /> : (
                <div role="alert" className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground"><p className="m-0">{error || "Your pending actions could not be loaded."}</p><button onClick={load} className="mt-1 font-semibold text-primary">Retry</button></div>
              )
            ) : pendingActions.length === 0 ? null : (
              <section aria-labelledby="pending-title" className={CARD}>
                <div className="mb-3 flex items-center justify-between"><h2 id="pending-title" className="m-0 flex items-center gap-2 font-semibold text-foreground"><AlertTriangle size={17} className="text-amber-600" /> My pending actions</h2><span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">{pendingActions.length}</span></div>
                <ul className="m-0 list-none space-y-2 p-0">
                  {pendingActions.map(({ id, icon: Icon, title, detail, cta, to, primary }) => (
                    <li key={id} className="flex items-center gap-3 rounded-xl border border-border/70 p-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: LAVENDER, color: MANA_PURPLE }}><Icon size={16} /></span>
                      <div className="min-w-0 flex-1"><p className="m-0 truncate text-sm font-medium text-foreground">{title}</p>{detail && <p className="m-0 mt-0.5 text-[11px] text-muted-foreground">{detail}</p>}</div>
                      <Link to={to} className={primary ? "shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90" : "shrink-0 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"} style={primary ? { backgroundColor: MANA_PURPLE } : undefined}>{cta}</Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </Isolated>

          {/* Community highlights */}
          {!isHidden("highlights") && (
            <Isolated label="Community highlights">
              <section aria-labelledby="highlights-title" className={CARD}>
                <CardHeader titleId="highlights-title" icon={<Trophy size={17} className="text-amber-500" />} title="Community highlights" to="/events/media" linkLabel="View gallery" onHide={() => setWidgetHidden("highlights", true)} />
                {highlightsLoading ? <div className="h-20 animate-pulse rounded-xl bg-muted/40" /> : highlightsError ? <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>{highlightsError}</span><button type="button" onClick={loadCommunityHighlightsGallery} className="font-semibold text-primary">Retry</button></div> : highlights.length === 0 ? <p className="text-sm text-muted-foreground">Community event photos will appear here.</p> : (
                  <div className="grid grid-cols-3 gap-2">
                    {highlights.slice(0, 3).map((item) => (
                      <Link key={item.id} to="/events/media" title={item.caption || item.eventName || "Community event photo"} className="group overflow-hidden rounded-lg bg-muted">
                        <AuthenticatedImage src={item.thumbnailUrl || item.mediumUrl || item.url} alt={item.caption || item.eventName || "Community event"} className="h-20 w-full object-cover transition group-hover:scale-105" renderFallback={() => <div className="flex h-20 items-center justify-center text-[10px] text-muted-foreground">Photo unavailable</div>} />
                        <span className="block truncate px-1.5 py-1 text-[10px] font-medium text-foreground">{item.eventName || item.albumName || "Community moments"}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </Isolated>
          )}

          {/* My activities */}
          {!isHidden("activity") && (
            <Isolated label="My activities">
              <section aria-labelledby="activity-title" className={CARD}>
                <CardHeader titleId="activity-title" icon={<Clock size={17} style={{ color: MANA_PURPLE }} />} title="My activities" to="/profile?tab=activity" linkLabel="View all" onHide={() => setWidgetHidden("activity", true)} />
                {!snap ? loading ? <div className="h-24 animate-pulse rounded-xl bg-muted/40" /> : <div role="alert" className="rounded-xl bg-muted/30 p-3 text-sm text-muted-foreground"><p className="m-0">{error || "Your activity could not be loaded."}</p><button onClick={load} className="mt-1 font-semibold text-primary">Retry</button></div> : activityItems.length === 0 && confirmedBookings.length === 0 && !bookings?.pendingApproval ? <p className="text-sm text-muted-foreground">Your registrations, requests and community actions will appear here.</p> : (
                  <div className="space-y-3">
                    {activityItems.slice(0, 3).map((item, index) => {
                      const Icon = ACTIVITY_ICONS[item.type] ?? ACTIVITY_ICONS.DEFAULT;
                      return (
                        <div key={`${item.type}-${item.timestamp}-${index}`} className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted"><Icon size={14} className="text-muted-foreground" /></span>
                          <div className="min-w-0 flex-1"><p className="m-0 text-sm font-medium text-foreground">{item.title}</p><p className="m-0 mt-0.5 text-[11px] text-muted-foreground">{timeAgo(item.timestamp)}</p></div>
                        </div>
                      );
                    })}
                    {confirmedBookings.slice(0, 2).map((booking, index) => (
                      <div key={`booking-${booking.amenityName}-${booking.date}-${index}`} className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cyan-500/10"><Calendar size={14} className="text-cyan-700" /></span>
                        <div className="min-w-0 flex-1"><p className="m-0 text-sm font-medium text-foreground">{booking.amenityName}</p><p className="m-0 mt-0.5 text-[11px] text-muted-foreground">{booking.date} · {booking.slot}</p></div>
                      </div>
                    ))}
                    {bookings?.pendingApproval ? <Link to="/bookings" className="block rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-700 dark:text-amber-300">{bookings.pendingApproval} booking{bookings.pendingApproval === 1 ? "" : "s"} awaiting community approval</Link> : null}
                  </div>
                )}
              </section>
            </Isolated>
          )}
        </aside>
      </div>
    </div>
  );
}
