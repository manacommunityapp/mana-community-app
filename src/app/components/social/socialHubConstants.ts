import {
  BarChart3,
  Calendar,
  Dices,
  MessageSquare,
  Shield,
  Sparkles,
  Store,
  Users,
  Wallet,
} from "lucide-react";

export const SOCIAL_CATEGORY_OPTIONS = [
  { code: "KITTY_PARTY", label: "Kitty Party" },
  { code: "BOOK_CLUB", label: "Book Club" },
  { code: "FITNESS_SPORTS", label: "Fitness & Sports" },
  { code: "LADIES_CLUB", label: "Ladies & Women Network" },
  { code: "SENIOR_CITIZENS", label: "Senior Citizens" },
  { code: "GENERAL_SOCIAL", label: "General Social" },
] as const;

export const CAPABILITY_META: Record<
  string,
  {
    label: string;
    description: string;
    icon: typeof Users;
    pillClass: string;
    badge?: string;
  }
> = {
  MEMBERSHIP: {
    label: "Members & Roles",
    description: "Directory, join approvals, invitations and role assignments.",
    icon: Users,
    pillClass: "border-slate-200 bg-slate-100 text-slate-700",
    badge: "Core",
  },
  CHAT: {
    label: "Group Chat",
    description: "Real-time group messaging and announcements.",
    icon: MessageSquare,
    pillClass: "border-indigo-100 bg-indigo-50 text-indigo-700",
    badge: "Included",
  },
  FEED_POLLS: {
    label: "Feed & Polls",
    description: "Pinned updates, media posts and group decision polls.",
    icon: Sparkles,
    pillClass: "border-indigo-100 bg-indigo-50 text-indigo-700",
    badge: "Enabled",
  },
  EVENTS: {
    label: "Gatherings & RSVP",
    description: "Recurring meetups, host rotation, RSVP and attendance.",
    icon: Calendar,
    pillClass: "border-orange-100 bg-orange-50 text-orange-700",
    badge: "Enabled",
  },
  EXPENSES: {
    label: "Expenses & Split",
    description: "Split party catering, cake & decor bills with settle-up.",
    icon: Wallet,
    pillClass: "border-emerald-100 bg-emerald-50 text-emerald-700",
    badge: "Enabled",
  },
  KITTY_LEDGER: {
    label: "Kitty Ledger",
    description: "Record-only monthly pool tracking (direct UPI, no custody).",
    icon: Wallet,
    pillClass: "border-pink-100 bg-pink-50 text-pink-700",
    badge: "Consent",
  },
  GAMES: {
    label: "Mana Play",
    description: "Server-validated 90-ball Tambola rooms & fun leaderboards.",
    icon: Dices,
    pillClass: "border-orange-100 bg-orange-50 text-orange-700",
    badge: "Enabled",
  },
  VENDORS: {
    label: "Vendors",
    description: "Curated caterers, decorators, bakers & clubhouse packages.",
    icon: Store,
    pillClass: "border-purple-100 bg-purple-50 text-purple-700",
    badge: "Optional",
  },
  ANALYTICS: {
    label: "Analytics",
    description: "Participation, role distribution and cycle metrics.",
    icon: BarChart3,
    pillClass: "border-sky-100 bg-sky-50 text-sky-700",
    badge: "Optional",
  },
};

export function circleInitials(name: string): string {
  return (name || "Circle")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function privacyLabel(privacy?: string | null): string {
  if (privacy === "COMMUNITY_PUBLIC") return "Community public";
  if (privacy === "INVITE_ONLY") return "Invite only";
  return "Private";
}

export function categoryLabel(category?: string | null): string {
  return (
    SOCIAL_CATEGORY_OPTIONS.find((option) => option.code === category)?.label ??
    (category ? category.replaceAll("_", " ").toLowerCase() : "Social circle")
  );
}

export function getCapabilityIcon(code: string) {
  return CAPABILITY_META[code]?.icon ?? Shield;
}
