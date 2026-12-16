import React, { useState, useEffect } from "react";
import {
  Search,
  Users,
  ShieldCheck,
  Plus,
  Megaphone,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Video,
  Link2,
  Mic,
  ExternalLink,
  Download,
  Lock,
  Sparkles,
  AlertTriangle,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";
import {
  commService,
  type CommAttachmentView,
  type CommConversationView,
} from "../../../services/chat/commService";

const DISCOVERY_CATEGORIES = [
  "All",
  "General Community",
  "Tower/Block Groups",
  "Sports & Fitness",
  "Events & Celebrations",
  "Parents & Families",
  "Buy & Sell",
  "Hobbies & Interests",
  "Social Circles",
  "Help & Support",
] as const;

interface CommDiscoverViewProps {
  conversations: CommConversationView[];
  onSelectConversation: (convId: string) => void;
  onCreateGroup: () => void;
  onJoinInvite: () => void;
}

export const CommDiscoverView: React.FC<CommDiscoverViewProps> = ({
  conversations,
  onSelectConversation,
  onCreateGroup,
  onJoinInvite,
}) => {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [groupScopeTab, setGroupScopeTab] = useState<"ALL" | "MY_GROUPS" | "SUGGESTED" | "CONTEXTUAL">("ALL");
  const [discoverableGroups, setDiscoverableGroups] = useState<CommConversationView[]>([]);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);
  const [pendingIds, setPendingIds] = useState<string[]>([]);

  useEffect(() => {
    commService
      .discoverGroups()
      .then(setDiscoverableGroups)
      .catch(() => setDiscoverableGroups([]));
  }, [conversations.length]);

  const existingGroups = React.useMemo(() => {
    const byId = new Map<string, CommConversationView>();
    conversations.filter((c) => c.isGroup).forEach((c) => byId.set(c.id, c));
    discoverableGroups.forEach((c) => {
      if (!byId.has(c.id)) byId.set(c.id, c);
    });
    return Array.from(byId.values());
  }, [conversations, discoverableGroups]);

  const inferCategory = (c: CommConversationView): string => {
    const title = (c.title || "").toLowerCase();
    if (c.type === "SPORTS_GROUP" || title.includes("sport") || title.includes("badminton")) {
      return "Sports & Fitness";
    }
    if (c.type === "EVENT_GROUP" || title.includes("event") || title.includes("festival")) {
      return "Events & Celebrations";
    }
    if (c.type === "SCHOOL_GROUP" || title.includes("parent") || title.includes("kid")) {
      return "Parents & Families";
    }
    if (title.includes("tower") || title.includes("block")) return "Tower/Block Groups";
    if (title.includes("buy") || title.includes("sell") || title.includes("market")) {
      return "Buy & Sell";
    }
    if (title.includes("help") || title.includes("safety") || title.includes("emergency")) return "Help & Support";
    return "General Community";
  };

  const filtered = existingGroups.filter((g) => {
    if (groupScopeTab === "MY_GROUPS" && !g.myRole) return false;
    if (groupScopeTab === "SUGGESTED" && Boolean(g.myRole)) return false;
    if (groupScopeTab === "CONTEXTUAL" && !g.contextType && g.type !== "CONTEXTUAL" && g.type !== "SPORTS_GROUP" && g.type !== "EVENT_GROUP") {
      return false;
    }
    const cat = inferCategory(g);
    if (category !== "All" && cat !== category) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (g.title || "").toLowerCase().includes(q) ||
      (g.description || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex-1 flex flex-col bg-slate-50/70 dark:bg-slate-950/30 overflow-y-auto p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Discover Community Groups
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Find your people and participate in your community.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onJoinInvite}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
          >
            Join by Invite
          </button>
          <button
            type="button"
            onClick={onCreateGroup}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Group
          </button>
        </div>
      </div>

      {/* Search, Group Scope Tabs & Category Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "ALL", label: "Discover All" },
                { id: "MY_GROUPS", label: "My Groups" },
                { id: "SUGGESTED", label: "Suggested" },
                { id: "CONTEXTUAL", label: "Contextual (Sports / Events)" },
              ] as const
            ).map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setGroupScopeTab(tb.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition ${
                  groupScopeTab === tb.id
                    ? "bg-slate-900 text-white dark:bg-indigo-600"
                    : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search community groups by topic or block..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {DISCOVERY_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer transition ${
                category === c
                  ? "bg-indigo-600 text-white"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-300"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Group Cards Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <Users className="w-8 h-8 text-indigo-500 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            No matching community groups found
          </p>
          <p className="text-xs text-slate-500">
            Create a new verified community circle or try another category filter.
          </p>
          <button
            type="button"
            onClick={onCreateGroup}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Create Community Group
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((g) => {
            const onlineCount = g.members.filter((m) => m.isOnline).length;
            const catLabel = inferCategory(g);
            const hasJoined = Boolean(g.myRole) || joinedIds.includes(g.id);
            return (
              <div
                key={g.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4 hover:border-indigo-300 dark:hover:border-indigo-700 transition"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                        {(g.title || "CG").slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                          {catLabel}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {g.title || "Community Group"}
                        </h3>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 text-[10px] font-bold shrink-0">
                      <ShieldCheck className="w-3 h-3" /> Verified
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {g.description ||
                      g.lastMessagePreview ||
                      "Verified community discussion and member collaboration space."}
                  </p>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {g.memberCount} member(s) · {onlineCount} active
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {g.broadcastOnly ? <Lock className="w-3 h-3" /> : <Sparkles className="w-3 h-3 text-indigo-500" />}
                      {g.scope === "INTER_COMMUNITY" ? "Inter-Community" : "Community"}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={pendingIds.includes(g.id)}
                    onClick={async () => {
                      if (hasJoined) {
                        onSelectConversation(g.id);
                      } else {
                        try {
                          const res = await commService.joinDiscoverableGroup(g.id);
                          if (res.status === "PENDING_APPROVAL") {
                            setPendingIds((prev) => (prev.includes(g.id) ? prev : [...prev, g.id]));
                            toast.success("Join request submitted for admin approval");
                          } else {
                            setJoinedIds((prev) => (prev.includes(g.id) ? prev : [...prev, g.id]));
                            toast.success(`Joined ${g.title || "group"}`);
                            onSelectConversation(g.id);
                          }
                        } catch (err: any) {
                          toast.error(err?.message || "Failed to join group");
                        }
                      }
                    }}
                    className={`w-full py-2 rounded-xl text-xs font-bold cursor-pointer transition disabled:opacity-60 ${
                      hasJoined
                        ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
                        : pendingIds.includes(g.id)
                        ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
                        : "bg-indigo-600 hover:bg-indigo-700 text-white"
                    }`}
                  >
                    {hasJoined
                      ? "Open Group Chat"
                      : pendingIds.includes(g.id)
                      ? "Approval Pending"
                      : "Join Group"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface CommAnnouncementsViewProps {
  conversations: CommConversationView[];
  isAdmin: boolean;
  onOpenChannel: (convId: string) => void;
  onCreateAnnouncementChannel: () => void;
}

const ANNOUNCEMENT_CATEGORIES = [
  "All",
  "General",
  "Maintenance",
  "Security",
  "Events",
  "Emergency",
  "Sports",
  "Education",
] as const;

export const CommAnnouncementsView: React.FC<CommAnnouncementsViewProps> = ({
  conversations,
  isAdmin,
  onOpenChannel,
  onCreateAnnouncementChannel,
}) => {
  const [ackedIds, setAckedIds] = useState<string[]>([]);
  const [annCategory, setAnnCategory] = useState<string>("All");
  const channels = conversations.filter((c) => c.type === "ADMIN_BROADCAST" || c.broadcastOnly);

  useEffect(() => {
    commService
      .listAnnouncementAcks()
      .then(setAckedIds)
      .catch(() => {});
  }, []);

  const handleAcknowledge = async (convId: string) => {
    try {
      await commService.acknowledgeAnnouncement(convId);
      setAckedIds((prev) => (prev.includes(convId) ? prev : [...prev, convId]));
      toast.success("Announcement acknowledged");
    } catch {
      toast.error("Failed to acknowledge announcement");
    }
  };

  const inferAnnCategory = (c: CommConversationView): string => {
    const txt = `${c.title || ""} ${c.lastMessagePreview || ""} ${c.description || ""}`.toLowerCase();
    if (txt.includes("emerg") || txt.includes("urgent") || txt.includes("sos")) return "Emergency";
    if (txt.includes("water") || txt.includes("maint") || txt.includes("lift")) return "Maintenance";
    if (txt.includes("gate") || txt.includes("secur")) return "Security";
    if (txt.includes("sport") || txt.includes("tournament")) return "Sports";
    if (txt.includes("school") || txt.includes("class") || txt.includes("educat")) return "Education";
    if (txt.includes("event") || txt.includes("festival") || txt.includes("agm")) return "Events";
    return "General";
  };

  const filteredChannels = channels.filter(
    (c) => annCategory === "All" || inferAnnCategory(c) === annCategory
  );
  const emergencyNotice = channels.find((c) => inferAnnCategory(c) === "Emergency");

  return (
    <div className="flex-1 flex flex-col bg-slate-50/70 dark:bg-slate-950/30 overflow-y-auto p-6 space-y-5">
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Official Community Announcements
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-[10px] font-bold">
                <ShieldCheck className="w-3 h-3" /> Verified Admin Bulletin
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Authorized community notices, maintenance advisories, and emergency alerts.
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onCreateAnnouncementChannel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" /> Publish Announcement
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {ANNOUNCEMENT_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setAnnCategory(cat)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
              annCategory === cat
                ? cat === "Emergency"
                  ? "bg-rose-600 text-white"
                  : "bg-indigo-600 text-white"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Dedicated Emergency Alert Highlight when active */}
      {emergencyNotice && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                Emergency Community Advisory
              </p>
              <p className="text-sm font-bold text-rose-950 dark:text-white">
                {emergencyNotice.title || "Priority Alert"}
              </p>
              <p className="text-xs text-rose-800 dark:text-rose-200">
                {emergencyNotice.lastMessagePreview || emergencyNotice.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await handleAcknowledge(emergencyNotice.id);
              onOpenChannel(emergencyNotice.id);
            }}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shrink-0"
          >
            Acknowledge &amp; Open
          </button>
        </div>
      )}

      {filteredChannels.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <Megaphone className="w-8 h-8 text-amber-500 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            No official announcement bulletins yet
          </p>
          <p className="text-xs text-slate-500">
            Official broadcasts published by community admins appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredChannels.map((ch) => {
            const acked = ackedIds.includes(ch.id);
            const cat = inferAnnCategory(ch);
            return (
              <div
                key={ch.id}
                className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border space-y-3 ${
                  cat === "Emergency"
                    ? "border-rose-300 dark:border-rose-800"
                    : ch.isPinned
                    ? "border-amber-300 dark:border-amber-800"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        cat === "Emergency"
                          ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                          : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {ch.isPinned ? `PINNED · ${cat.toUpperCase()}` : `${cat.toUpperCase()} NOTICE`}
                    </span>
                    <span className="text-xs text-slate-500">
                      {ch.lastMessageAt
                        ? new Date(ch.lastMessageAt).toLocaleString()
                        : new Date(ch.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    Read by {ch.memberCount} resident(s)
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {ch.title || "Community Broadcast"}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {ch.lastMessagePreview || ch.description || "Open bulletin channel to read full notice and attachments."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onOpenChannel(ch.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Open Bulletin &amp; Discussion <ExternalLink className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAcknowledge(ch.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      acked
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {acked ? "Acknowledged" : "Acknowledge"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface CommMediaGalleryViewProps {
  conversations: CommConversationView[];
  activeConversationId: string | null;
  onOpenConversation: (convId: string) => void;
}

export const CommMediaGalleryView: React.FC<CommMediaGalleryViewProps> = ({
  conversations,
  activeConversationId,
  onOpenConversation,
}) => {
  const [tab, setTab] = useState<"PHOTOS" | "VIDEOS" | "DOCS" | "LINKS" | "VOICE">("PHOTOS");
  const [items, setItems] = useState<Array<{ convId: string; convTitle: string; att: CommAttachmentView }>>([]);
  const [loading, setLoading] = useState(false);

  const targetConvs = activeConversationId
    ? conversations.filter((c) => c.id === activeConversationId)
    : conversations.slice(0, 6);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (targetConvs.length === 0) {
        setItems([]);
        return;
      }
      setLoading(true);
      try {
        const collected: Array<{ convId: string; convTitle: string; att: CommAttachmentView }> = [];
        await Promise.all(
          targetConvs.map(async (conv) => {
            const [media, docs] = await Promise.all([
              commService.getMediaGallery(conv.id).catch(() => []),
              commService.getSharedDocuments(conv.id).catch(() => []),
            ]);
            for (const att of [...media, ...docs]) {
              if (!collected.some((x) => x.att.id === att.id)) {
                collected.push({
                  convId: conv.id,
                  convTitle: conv.title || conv.directPeer?.fullName || "Conversation",
                  att,
                });
              }
            }
          })
        );
        if (active) setItems(collected);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [activeConversationId, conversations.length]);

  const filtered = items.filter(({ att }) => {
    const m = (att.mimeType || "").toLowerCase();
    if (tab === "PHOTOS") return m.startsWith("image/");
    if (tab === "VIDEOS") return m.startsWith("video/");
    if (tab === "VOICE") return m.startsWith("audio/");
    if (tab === "LINKS") return (att.url || "").startsWith("http") && m === "text/uri-list";
    return !m.startsWith("image/") && !m.startsWith("video/") && !m.startsWith("audio/");
  });

  const handleDownload = async (att: CommAttachmentView) => {
    try {
      const res = await commService.getAuthorizedDownloadUrl(att.id);
      if (res?.url) window.open(res.url, "_blank", "noopener,noreferrer");
    } catch {
      if (att.url) window.open(att.url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50/70 dark:bg-slate-950/30 overflow-y-auto p-6 space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Media &amp; Documents
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Browse photos, videos, shared documents, links, and voice notes across your chats.
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: "PHOTOS", label: "Photos", icon: ImageIcon },
            { id: "VIDEOS", label: "Videos", icon: Video },
            { id: "DOCS", label: "Documents", icon: FileText },
            { id: "LINKS", label: "Links", icon: Link2 },
            { id: "VOICE", label: "Voice Notes", icon: Mic },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? "bg-indigo-600 text-white"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-xs text-slate-400 py-10 text-center">Loading shared media &amp; files...</p>
      ) : filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-1.5">
          <FileText className="w-7 h-7 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
            No {tab.toLowerCase()} shared yet
          </p>
          <p className="text-xs text-slate-500">
            Files shared in active conversations will organize automatically here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(({ convId, convTitle, att }) => (
            <div
              key={att.id}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              {att.mimeType.startsWith("image/") && (att.thumbnailUrl || att.url) ? (
                <img
                  src={att.thumbnailUrl || att.url || ""}
                  alt={att.fileName || "Shared media"}
                  className="w-full h-36 rounded-xl object-cover bg-slate-100 dark:bg-slate-800"
                />
              ) : (
                <div className="w-full h-24 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600">
                  <FileText className="w-8 h-8" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {att.fileName || "Shared Attachment"}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {convTitle} · {Math.max(1, Math.round((att.sizeBytes || 0) / 1024))} KB
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onOpenConversation(convId)}
                  className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  Open Conversation
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(att)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold cursor-pointer"
                >
                  <Download className="w-3 h-3" /> Download
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
