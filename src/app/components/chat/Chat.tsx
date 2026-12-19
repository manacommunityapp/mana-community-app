import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router";
import {
  Search,
  Plus,
  Bookmark,
  Star,
  Archive,
  Settings,
  ShieldAlert,
  Users,
  Megaphone,
  MessageSquare,
  Globe,
  Pin,
  Compass,
  FolderOpen,
  BellOff,
  LayoutGrid,
  Hash,
  UserCheck,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { toast } from "sonner";
import {
  commService,
  type CommContextType,
  type CommConversationView,
  type CommMemberView,
  type CommMessageView,
} from "../../../services/chat/commService";
import {
  commWsService,
  type CommWsEnvelope,
} from "../../../services/chat/commWsService";
import { stompClient } from "../../../services/chat/stompClient";
import { useAuth } from "../../../contexts/AuthContext";
import { apiClient } from "../../../services/common/apiClient";
import { communityService } from "../../../services/community/communityService";
import { CommThreadView } from "../comm/CommThreadView";
import { CommInfoDrawer } from "../comm/CommInfoDrawer";
import { CommCreateModal } from "../comm/CommCreateModal";
import { CommSettingsModal, ReportMessageModal } from "../comm/CommSettingsAndViews";
import {
  CommWelcomeOverview,
  CommLoadingSkeleton,
  CommErrorState,
} from "../comm/CommWelcomeOverview";
import {
  CommDiscoverView,
  CommAnnouncementsView,
  CommMediaGalleryView,
} from "../comm/CommDiscoverAndAnnouncements";
import { CommMemberProfileModal } from "../comm/CommMemberProfileModal";
import { CommMemberDirectoryView } from "../comm/CommMemberDirectoryView";

type FilterTab = "ALL" | "UNREAD" | "DIRECT" | "GROUPS" | "CHANNELS" | "ARCHIVED";
type WorkspaceMode =
  | "THREAD"
  | "OVERVIEW"
  | "DISCOVER"
  | "ANNOUNCEMENTS"
  | "MEDIA"
  | "DIRECTORY";

export function Chat() {
  const { id: routeConvId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAnyAdmin } = useAuth();
  const currentUserId = user?.userId ? Number(user.userId) : 0;
  const [resolvedCommunityName, setResolvedCommunityName] = useState(user?.communityName || "");

  useEffect(() => {
    setResolvedCommunityName(user?.communityName || "");
    if (!user?.communityId || user.communityName) return;
    let active = true;
    const resolveName = async () => {
      let communityId = user.communityId;
      try {
        const response = await apiClient.getMyCommunities();
        communityId = response.activeCommunityId || communityId;
        const membershipName = response.communities?.find(
          (community) => community.communityId === communityId,
        )?.communityName;
        if (membershipName) {
          if (active) setResolvedCommunityName(membershipName);
          return;
        }
      } catch {
        // Fall back to the community directory below.
      }

      try {
        const communities = await communityService.getCommunities();
        const name = communities.find((community) => community.id === communityId)?.name;
        if (active && name) setResolvedCommunityName(name);
      } catch {
        // Keep the neutral label when community context is unavailable.
      }
    };
    void resolveName();
    return () => { active = false; };
  }, [user?.communityId, user?.communityName]);

  const [filter, setFilter] = useState<FilterTab>("ALL");
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(
    routeConvId ? "THREAD" : "OVERVIEW"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [globalHits, setGlobalHits] = useState<CommMessageView[] | null>(null);
  const [convError, setConvError] = useState<string | null>(null);
  const [selectedProfileMember, setSelectedProfileMember] = useState<CommMemberView | null>(null);
  const [communityScopeFilter, setCommunityScopeFilter] = useState<
    "ALL" | "SINGLE_COMMUNITY" | "INTER_COMMUNITY"
  >("ALL");
  const [isChatNavCollapsed, setIsChatNavCollapsed] = useState(false);

  const [conversations, setConversations] = useState<CommConversationView[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(routeConvId ?? null);
  const [messagesByConv, setMessagesByConv] = useState<Record<string, CommMessageView[]>>({});
  const [pagingByConv, setPagingByConv] = useState<
    Record<string, { nextBeforeSeq?: number | null; hasMore: boolean; latestSeq: number }>
  >({});
  const [typingByConv, setTypingByConv] = useState<Record<string, Record<number, string>>>({});
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Drawers & Modals covering all 19 frontend views
  const [showConvListMobile, setShowConvListMobile] = useState(!routeConvId);
  const [showInfo, setShowInfo] = useState(false);
  const [createMode, setCreateMode] = useState<
    "DIRECT" | "GROUP" | "CHANNEL" | "JOIN_INVITE" | null
  >(null);
  const [settingsTab, setSettingsTab] = useState<
    "SETTINGS" | "NOTIFICATIONS" | "BLOCKED" | "STARRED" | null
  >(null);
  const [reportMsgId, setReportMsgId] = useState<string | null>(null);
  const [enterToSend, setEnterToSend] = useState(true);

  const activeConvRef = useRef<string | null>(activeConvId);
  activeConvRef.current = activeConvId;

  const loadConversations = useCallback(async () => {
    setLoadingConvs(true);
    setConvError(null);
    try {
      const list = await commService.listConversations(filter);
      setConversations(list);
      if (routeConvId && !activeConvRef.current) {
        setActiveConvId(routeConvId);
      }
    } catch {
      setConvError("Unable to load conversations. Check your connection and retry.");
      setConversations([]);
    } finally {
      setLoadingConvs(false);
    }
  }, [filter, routeConvId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    commService
      .getPreferences()
      .then((p) => setEnterToSend(p.enterToSend))
      .catch(() => {});
  }, []);

  // Deep-link handlers: ?userId=, ?contextType=&contextId=&title=, /chat/:id
  useEffect(() => {
    if (routeConvId) {
      setActiveConvId(routeConvId);
      setShowConvListMobile(false);
    }
  }, [routeConvId]);

  useEffect(() => {
    const directUid = searchParams.get("userId");
    const ctxType = searchParams.get("contextType") as CommContextType | null;
    const ctxId = searchParams.get("contextId");
    const ctxTitle = searchParams.get("title");

    if (directUid && !Number.isNaN(Number(directUid))) {
      commService
        .startDirect(Number(directUid))
        .then((conv) => {
          setConversations((prev) =>
            prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]
          );
          setActiveConvId(conv.id);
          setWorkspaceMode("THREAD");
          setShowConvListMobile(false);
        })
        .catch(() => {});
    } else if (ctxType && ctxId) {
      commService
        .openContextThread(ctxType, ctxId, ctxTitle || `${ctxType} #${ctxId}`, [], user?.communityId ?? undefined)
        .then((conv) => {
          setConversations((prev) =>
            prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]
          );
          setActiveConvId(conv.id);
          setWorkspaceMode("THREAD");
          setShowConvListMobile(false);
        })
        .catch(() => {});
    }
  }, [searchParams, user?.communityId]);

  // Load initial message page + mark read
  const loadMessages = useCallback(async (convId: string) => {
    try {
      const page = await commService.getMessages(convId, { limit: 40 });
      setMessagesByConv((prev) => ({ ...prev, [convId]: page.messages }));
      setPagingByConv((prev) => ({
        ...prev,
        [convId]: {
          nextBeforeSeq: page.nextBeforeSeq,
          hasMore: page.hasMore,
          latestSeq: page.latestSeq,
        },
      }));
      const last = page.messages[page.messages.length - 1];
      if (last) {
        commService.markRead(convId, last.seqNo, [last.id]).catch(() => {});
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
        );
      }
    } catch {
      // ignore if conversation doesn't exist yet
    }
  }, []);

  useEffect(() => {
    if (activeConvId) {
      loadMessages(activeConvId);
    }
  }, [activeConvId, loadMessages]);

  // Handle incoming 14-event WS frames
  const handleWsEnvelope = useCallback(
    (env: CommWsEnvelope) => {
      if (!env || !env.eventType) return;
      const cid = env.conversationId;
      switch (env.eventType) {
        case "MESSAGE_NEW": {
          const msg = env.payload as CommMessageView;
          if (!cid || !msg?.id) return;
          setMessagesByConv((prev) => {
            const list = prev[cid] ?? [];
            if (list.some((m) => m.id === msg.id)) return prev;
            return { ...prev, [cid]: [...list, msg] };
          });
          setConversations((prev) =>
            prev.map((c) =>
              c.id === cid
                ? {
                    ...c,
                    lastMessagePreview: msg.content || `[${msg.messageType}]`,
                    lastMessageAt: msg.createdAt,
                    lastMessageSeq: msg.seqNo,
                    unreadCount:
                      activeConvRef.current === cid || msg.senderId === currentUserId
                        ? 0
                        : c.unreadCount + 1,
                  }
                : c
            )
          );
          if (msg.senderId !== currentUserId) {
            commWsService.sendDelivered(cid, msg.id);
            if (activeConvRef.current === cid) {
              commWsService.sendRead(cid, msg.seqNo, msg.id);
            }
          }
          break;
        }
        case "MESSAGE_ACK": {
          commWsService.flushOfflineQueue();
          break;
        }
        case "MESSAGE_EDIT": {
          const msg = env.payload as CommMessageView;
          if (!cid || !msg?.id) return;
          setMessagesByConv((prev) => ({
            ...prev,
            [cid]: (prev[cid] ?? []).map((m) => (m.id === msg.id ? msg : m)),
          }));
          break;
        }
        case "MESSAGE_DELETE": {
          if (!cid || !env.messageId) return;
          setMessagesByConv((prev) => ({
            ...prev,
            [cid]: (prev[cid] ?? []).map((m) =>
              m.id === env.messageId
                ? { ...m, isDeleted: true, content: "This message was deleted", attachments: [] }
                : m
            ),
          }));
          break;
        }
        case "REACTION_ADD":
        case "REACTION_REMOVE":
        case "MESSAGE_DELIVERED":
        case "MESSAGE_READ": {
          if (cid && cid === activeConvRef.current) {
            loadMessages(cid);
          }
          break;
        }
        case "TYPING_START":
        case "TYPING_STOP": {
          if (!cid || !env.actorUserId || env.actorUserId === currentUserId) return;
          const typingPayload = env.payload as { fullName?: string; typing?: boolean };
          setTypingByConv((prev) => {
            const cur = { ...(prev[cid] ?? {}) };
            if (env.eventType === "TYPING_START" || typingPayload?.typing) {
              cur[env.actorUserId!] = typingPayload?.fullName || "Someone";
            } else {
              delete cur[env.actorUserId!];
            }
            return { ...prev, [cid]: cur };
          });
          break;
        }
        case "SYNC_COMPLETE": {
          const sync = env.payload as { conversationId?: string; messages?: CommMessageView[] };
          if (sync?.conversationId && Array.isArray(sync.messages) && sync.messages.length > 0) {
            setMessagesByConv((prev) => {
              const existing = prev[sync.conversationId!] ?? [];
              const ids = new Set(existing.map((m) => m.id));
              const merged = [...existing, ...sync.messages!.filter((m) => !ids.has(m.id))];
              merged.sort((a, b) => a.seqNo - b.seqNo);
              return { ...prev, [sync.conversationId!]: merged };
            });
          }
          break;
        }
        default:
          break;
      }
    },
    [currentUserId, loadMessages]
  );

  // User-level STOMP subscription + offline outbox flush on reconnect
  useEffect(() => {
    if (!currentUserId) return;
    const unsubUser = commWsService.subscribeUserStream(currentUserId, handleWsEnvelope);
    const syncAndFlush = () => {
      commWsService.flushOfflineQueue();
      const cid = activeConvRef.current;
      if (cid) {
        const latestSeq = pagingByConv[cid]?.latestSeq ?? 0;
        commWsService.requestSync(cid, latestSeq);
      }
    };
    if (stompClient.connected) {
      syncAndFlush();
    }
    const unsubConnect = stompClient.onConnect(syncAndFlush);
    return () => {
      unsubUser();
      unsubConnect();
    };
  }, [currentUserId, handleWsEnvelope]);

  // Active conversation STOMP subscription + 10s viewing device heartbeat (suppresses redundant push)
  useEffect(() => {
    if (!activeConvId) return;
    const unsubConv = commWsService.subscribeConversation(activeConvId, handleWsEnvelope);
    commWsService.sendDeviceHeartbeat(activeConvId);
    const timer = setInterval(() => {
      commWsService.sendDeviceHeartbeat(activeConvId);
    }, 10_000);
    return () => {
      unsubConv();
      clearInterval(timer);
      commWsService.sendDeviceHeartbeat(null);
    };
  }, [activeConvId, handleWsEnvelope]);

  const handleLoadOlder = async () => {
    if (!activeConvId) return;
    const cursor = pagingByConv[activeConvId]?.nextBeforeSeq;
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const page = await commService.getMessages(activeConvId, { beforeSeq: cursor, limit: 40 });
      setMessagesByConv((prev) => {
        const existing = prev[activeConvId] ?? [];
        const ids = new Set(existing.map((m) => m.id));
        return {
          ...prev,
          [activeConvId]: [...page.messages.filter((m) => !ids.has(m.id)), ...existing],
        };
      });
      setPagingByConv((prev) => ({
        ...prev,
        [activeConvId]: {
          nextBeforeSeq: page.nextBeforeSeq,
          hasMore: page.hasMore,
          latestSeq: Math.max(prev[activeConvId]?.latestSeq ?? 0, page.latestSeq),
        },
      }));
    } finally {
      setLoadingMore(false);
    }
  };

  const handleGlobalSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setGlobalHits(null);
      return;
    }
    try {
      const hits = await commService.searchMessages(searchQuery.trim());
      setGlobalHits(hits);
    } catch {
      toast.error("Message search failed");
    }
  };

  const handleOpenSavedNotes = async () => {
    try {
      const conv = await commService.getSavedNotes();
      setConversations((prev) =>
        prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]
      );
      openThread(conv.id);
    } catch {
      toast.error("Could not open Saved Messages");
    }
  };

  const activeConversation = conversations.find((c) => c.id === activeConvId) ?? null;
  const activeMessages = activeConvId ? messagesByConv[activeConvId] ?? [] : [];
  const activePaging = activeConvId ? pagingByConv[activeConvId] : undefined;
  const activeTypingNames = activeConvId
    ? Object.values(typingByConv[activeConvId] ?? {})
    : [];

  const visibleConversations = conversations.filter((c) => {
    if (
      communityScopeFilter !== "ALL" &&
      c.scope !== communityScopeFilter
    ) {
      return false;
    }
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (c.title || "").toLowerCase().includes(q) ||
      (c.lastMessagePreview || "").toLowerCase().includes(q) ||
      (c.directPeer?.fullName || "").toLowerCase().includes(q)
    );
  });

  const pinnedConversations = visibleConversations.filter((c) => c.isPinned);
  const recentConversations = visibleConversations.filter((c) => !c.isPinned);

  const unreadChatsCount = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  const unreadGroupsCount = conversations
    .filter((c) => c.isGroup && c.type !== "ADMIN_BROADCAST")
    .reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  const unreadNoticesCount = conversations
    .filter((c) => c.type === "ADMIN_BROADCAST")
    .reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  const unreadDmsCount = conversations
    .filter((c) => !c.isGroup)
    .reduce((acc, c) => acc + (c.unreadCount || 0), 0);

  const communityDisplayName =
    resolvedCommunityName || "My Community";

  const openThread = (convId: string) => {
    setActiveConvId(convId);
    setWorkspaceMode("THREAD");
    setShowConvListMobile(false);
    setShowInfo(false);
  };

  const renderConversationRow = (c: CommConversationView) => {
    const selected = c.id === activeConvId && workspaceMode === "THREAD";
    return (
      <button
        key={c.id}
        type="button"
        onClick={() => openThread(c.id)}
        className={`w-full flex items-center gap-[10px] min-h-[66px] p-[10px] rounded-[12px] text-left transition cursor-pointer ${
          selected
            ? "bg-[#eef2ff] dark:bg-indigo-950/50 border border-[#4338ca]"
            : "bg-white dark:bg-[#111827] border border-[#f1f5f9] dark:border-[#1e293b] hover:bg-[#f8fafc] dark:hover:bg-[#1e293b]"
        }`}
      >
        <div
          className={`relative w-[42px] h-[42px] rounded-[12px] text-white text-[14px] font-bold flex items-center justify-center shrink-0 ${
            c.type === "ADMIN_BROADCAST"
              ? "bg-[#0d9488]"
              : c.isGroup
              ? "bg-[#4338ca]"
              : "bg-[#7c3aed]"
          }`}
        >
          {c.type === "ADMIN_BROADCAST" ? (
            <Megaphone className="w-4 h-4" />
          ) : c.scope === "INTER_COMMUNITY" ? (
            <Globe className="w-4 h-4" />
          ) : c.isGroup ? (
            (c.title || "CG").slice(0, 2).toUpperCase()
          ) : (
            (c.title || c.directPeer?.fullName || "DM").slice(0, 2).toUpperCase()
          )}
          {!c.isGroup && c.directPeer?.isOnline && (
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#16a34a] ring-2 ring-white dark:ring-[#111827]" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <p
              className={`text-[13px] truncate flex items-center gap-1 ${
                selected ? "font-bold text-[#172033] dark:text-white" : "font-semibold text-[#172033] dark:text-slate-100"
              }`}
            >
              {c.isPinned && <Pin className="w-3 h-3 text-[#f59e0b] shrink-0" />}
              <span className="truncate">{c.title || c.directPeer?.fullName || "Direct Chat"}</span>
              {c.isMuted && <BellOff className="w-3 h-3 text-[#64748b] shrink-0" />}
            </p>
            <span className="text-[10px] font-medium text-[#64748b] shrink-0">
              {c.lastMessageAt
                ? new Date(c.lastMessageAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : ""}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 mt-[4px]">
            <p className="text-[11px] text-[#64748b] truncate">
              {c.lastMessagePreview || c.type.replace(/_/g, " ")}
            </p>
            {c.unreadCount > 0 && (
              <span className="px-[6px] py-[2px] rounded-full bg-[#4338ca] text-white text-[10px] font-bold shrink-0 leading-none">
                {c.unreadCount}
              </span>
            )}
          </div>
        </div>
      </button>
    );
  };

  const navItems = [
    {
      id: "overview",
      label: "Overview",
      icon: LayoutGrid,
      active: workspaceMode === "OVERVIEW",
      badge: 0,
      onClick: () => {
        setWorkspaceMode("OVERVIEW");
        setShowConvListMobile(false);
      },
    },
    {
      id: "my-chats",
      label: "My Chats",
      icon: MessageSquare,
      active: filter === "ALL" && workspaceMode === "THREAD",
      badge: unreadChatsCount,
      onClick: () => {
        setFilter("ALL");
        setWorkspaceMode(activeConvId ? "THREAD" : "OVERVIEW");
      },
    },
    {
      id: "groups",
      label: "Community Groups",
      icon: Compass,
      active: workspaceMode === "DISCOVER" || (filter === "GROUPS" && workspaceMode === "THREAD"),
      badge: unreadGroupsCount,
      onClick: () => {
        setFilter("GROUPS");
        setWorkspaceMode("DISCOVER");
        setShowConvListMobile(false);
      },
    },
    {
      id: "channels",
      label: "Channels",
      icon: Hash,
      active: filter === "CHANNELS" && workspaceMode === "THREAD",
      badge: 0,
      onClick: () => {
        setFilter("CHANNELS");
        setWorkspaceMode(activeConvId ? "THREAD" : "OVERVIEW");
      },
    },
    {
      id: "announcements",
      label: "Announcements",
      icon: Megaphone,
      active: workspaceMode === "ANNOUNCEMENTS",
      badge: unreadNoticesCount,
      onClick: () => {
        setWorkspaceMode("ANNOUNCEMENTS");
        setShowConvListMobile(false);
      },
    },
    {
      id: "dms",
      label: "Direct Messages",
      icon: UserCheck,
      active: filter === "DIRECT" && workspaceMode === "THREAD",
      badge: unreadDmsCount,
      onClick: () => {
        setFilter("DIRECT");
        setWorkspaceMode(activeConvId ? "THREAD" : "OVERVIEW");
      },
    },
    {
      id: "directory",
      label: "Member Directory",
      icon: Users,
      active: workspaceMode === "DIRECTORY",
      badge: 0,
      onClick: () => {
        setWorkspaceMode("DIRECTORY");
        setShowConvListMobile(false);
      },
    },
    {
      id: "starred",
      label: "Starred Messages",
      icon: Star,
      active: settingsTab === "STARRED",
      badge: 0,
      onClick: () => setSettingsTab("STARRED"),
    },
    {
      id: "saved",
      label: "Saved Messages",
      icon: Bookmark,
      active: false,
      badge: 0,
      onClick: handleOpenSavedNotes,
    },
    {
      id: "media",
      label: "Media & Documents",
      icon: FolderOpen,
      active: workspaceMode === "MEDIA",
      badge: 0,
      onClick: () => {
        setWorkspaceMode("MEDIA");
        setShowConvListMobile(false);
      },
    },
    {
      id: "archived",
      label: "Archived",
      icon: Archive,
      active: filter === "ARCHIVED",
      badge: 0,
      onClick: () => {
        setFilter("ARCHIVED");
        setWorkspaceMode(activeConvId ? "THREAD" : "OVERVIEW");
      },
    },
    {
      id: "settings",
      label: "Chat Settings",
      icon: Settings,
      active: settingsTab === "SETTINGS",
      badge: 0,
      onClick: () => setSettingsTab("SETTINGS"),
    },
  ] as const;

  return (
    <div className="flex flex-col lg:flex-row h-full w-full overflow-hidden bg-[#f8fafc] dark:bg-[#0b1120] font-['Inter',sans-serif]">
      {/* Mobile / Tablet Compact Top Bar (< lg) */}
      <div className="flex lg:hidden items-center justify-between gap-2 px-3 py-2 bg-[#0f172a] text-white shrink-0 overflow-x-auto">
        <div className="flex items-center gap-1">
          {navItems.slice(0, 7).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`px-2.5 py-1.5 rounded-[8px] text-[11px] whitespace-nowrap cursor-pointer ${
                item.active ? "bg-[#4338ca] text-white font-bold" : "text-[#94a3b8]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setCreateMode("DIRECT")}
          className="px-3 py-1.5 rounded-[8px] bg-[#4338ca] text-white text-[11px] font-bold shrink-0 cursor-pointer"
        >
          + New Chat
        </button>
      </div>

      {/* Column 1: Exact Figma 4:194 Chat Navigation (#0f172a, collapsible 224px <-> 68px) */}
      <nav
        aria-label="Community Chat Navigation"
        className={`hidden lg:flex flex-col shrink-0 bg-[#0f172a] border-r border-[#1e293b] transition-all duration-200 ${
          isChatNavCollapsed ? "w-[68px] px-[10px] py-[16px] gap-[10px] items-center" : "w-[224px] px-[14px] py-[20px] gap-[12px]"
        }`}
      >
        {isChatNavCollapsed ? (
          <button
            type="button"
            onClick={() => setIsChatNavCollapsed(false)}
            title="Expand Chat Menu"
            aria-label="Expand Chat Menu"
            className="w-[40px] h-[40px] rounded-[10px] bg-[#1e293b] border border-[#334155] text-[#94a3b8] hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        ) : (
          <div className="bg-[#1e293b] border border-[#334155] rounded-[12px] p-[12px] space-y-[4px]">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[10px] font-bold tracking-wide text-[#94a3b8] uppercase flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-[#0d9488] shrink-0" />
                Current Community
              </p>
              <button
                type="button"
                onClick={() => setIsChatNavCollapsed(true)}
                title="Collapse Chat Menu"
                aria-label="Collapse Chat Menu"
                className="p-1 rounded-md text-[#94a3b8] hover:text-white hover:bg-[#334155]/60 cursor-pointer shrink-0"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
              </button>
            </div>
            <select
              aria-label="Switch community scope"
              value={communityScopeFilter}
              onChange={(e) =>
                setCommunityScopeFilter(
                  e.target.value as "ALL" | "SINGLE_COMMUNITY" | "INTER_COMMUNITY"
                )
              }
              className="w-full bg-transparent text-[13px] font-bold text-white outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-[#0f172a]">{communityDisplayName}</option>
              <option value="SINGLE_COMMUNITY" className="bg-[#0f172a]">My Community Only</option>
              <option value="INTER_COMMUNITY" className="bg-[#0f172a]">Inter-Community</option>
            </select>
          </div>
        )}

        <button
          type="button"
          onClick={() => setCreateMode("DIRECT")}
          title="New Chat"
          className={`h-[40px] rounded-[10px] bg-[#4338ca] hover:bg-[#3730a3] text-white text-[13px] font-bold flex items-center justify-center gap-2 transition cursor-pointer shrink-0 ${
            isChatNavCollapsed ? "w-[40px] px-0" : "w-full px-[14px] py-[10px]"
          }`}
        >
          <Plus className="w-4 h-4 shrink-0" />
          {!isChatNavCollapsed && <span>New Chat</span>}
        </button>

        <div className="flex-1 w-full overflow-y-auto chat-scrollbar space-y-[4px]">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.label}
              onClick={item.onClick}
              className={`w-full h-[34px] rounded-[8px] flex items-center text-[12px] text-left transition cursor-pointer ${
                isChatNavCollapsed
                  ? "justify-center px-0"
                  : "justify-between px-[10px] py-[8px] gap-[8px]"
              } ${
                item.active
                  ? "bg-[#1e293b] text-white font-bold"
                  : "text-[#94a3b8] hover:bg-[#1e293b]/60 hover:text-white font-medium"
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <item.icon className="w-3.5 h-3.5 shrink-0 opacity-85" />
                {!isChatNavCollapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!isChatNavCollapsed && item.badge > 0 && (
                <span className="px-[7px] py-[2px] rounded-full bg-[#4338ca] text-white text-[10px] font-bold leading-none shrink-0">
                  {item.badge}
                </span>
              )}
            </button>
          ))}

          {isAnyAdmin && (
            <button
              type="button"
              title="Admin Console"
              onClick={() => navigate("/admin/communication")}
              className={`w-full h-[34px] rounded-[8px] flex items-center text-[12px] font-medium text-amber-300 hover:bg-[#1e293b]/70 transition cursor-pointer mt-1 ${
                isChatNavCollapsed ? "justify-center px-0" : "px-[10px] py-[8px] gap-2"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              {!isChatNavCollapsed && <span className="truncate">Admin Console</span>}
            </button>
          )}
        </div>

        {/* Bottom User Profile Card */}
        <div
          title={user?.fullName || "Resident"}
          className={`bg-[#1e293b] border border-[#334155] rounded-[12px] flex items-center shrink-0 ${
            isChatNavCollapsed ? "w-[44px] h-[44px] justify-center p-0" : "w-full p-[10px] h-[56px] gap-[10px]"
          }`}
        >
          <div className="w-[34px] h-[34px] rounded-full bg-[#0d9488] text-white text-[12px] font-bold flex items-center justify-center shrink-0">
            {(user?.fullName || "R").slice(0, 2).toUpperCase()}
          </div>
          {!isChatNavCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-white truncate">
                {user?.fullName || "Resident"}
              </p>
              <p className="text-[10px] text-[#22c55e] truncate">
                ● Online{user?.flatNo ? ` · ${user.flatNo}` : ""}
              </p>
            </div>
          )}
        </div>
      </nav>

      {/* Main Split Workspace: Center Conversations + Right Active Chat/View */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
      {/* Column 2: Exact Figma 4:238 Conversations List (360px unified padding & spacing, no divider border under pills) */}
      <aside
        className={`${
          showConvListMobile ? "flex" : "hidden"
        } md:flex flex-col w-full md:w-[328px] xl:w-[360px] bg-white dark:bg-[#111827] border-r border-[#e2e8f0] dark:border-[#334155] px-[16px] py-[20px] gap-[12px] shrink-0`}
      >
        <div className="flex items-center justify-between gap-[8px] shrink-0">
          <div className="flex items-center gap-2">
            {isChatNavCollapsed && (
              <button
                type="button"
                onClick={() => setIsChatNavCollapsed(false)}
                title="Expand Chat Menu"
                aria-label="Expand Chat Menu"
                className="hidden lg:inline-flex p-1.5 rounded-[8px] bg-[#f8fafc] border border-[#e2e8f0] text-[#475569] hover:text-[#172033] cursor-pointer"
              >
                <PanelLeftOpen className="w-3.5 h-3.5" />
              </button>
            )}
            <h3 className="text-[18px] font-bold text-[#172033] dark:text-[#f8fafc] tracking-tight leading-none">
              Conversations
            </h3>
          </div>
          <span className="px-[8px] py-[3px] rounded-full bg-[#eef2ff] dark:bg-indigo-950/60 text-[#4338ca] dark:text-indigo-300 text-[11px] font-bold leading-none">
            {conversations.length}
          </span>
        </div>

        <form onSubmit={handleGlobalSearch} className="relative flex gap-1.5 shrink-0">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!e.target.value.trim()) setGlobalHits(null);
              }}
              placeholder="Search residents, groups, messages..."
              className="w-full h-[38px] pl-8 pr-3 text-[12px] rounded-[10px] bg-[#f8fafc] dark:bg-[#1e293b] border border-[#e2e8f0] dark:border-[#334155] text-[#172033] dark:text-white placeholder:text-[#64748b] outline-none focus:border-[#4338ca]"
            />
          </div>
        </form>

        {/* Exact Figma 4:245 4 Rounded Filter Pills (All | Unread | Groups | Direct) */}
        <div className="flex items-center gap-[6px] text-[11px] shrink-0">
          {(
            [
              { id: "ALL", label: "All" },
              { id: "UNREAD", label: unreadChatsCount > 0 ? `Unread (${unreadChatsCount})` : "Unread" },
              { id: "GROUPS", label: "Groups" },
              { id: "DIRECT", label: "Direct" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-[12px] py-[6px] rounded-full cursor-pointer whitespace-nowrap leading-none transition ${
                filter === f.id
                  ? "bg-[#4338ca] text-white font-bold"
                  : "bg-[#f1f5f9] dark:bg-[#1e293b] text-[#475569] dark:text-[#94a3b8] font-medium hover:bg-[#e2e8f0]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Global Message Search hits when active */}
        {globalHits && (
          <div className="border-b border-[#e2e8f0] dark:border-[#334155] bg-[#eef2ff]/60 dark:bg-indigo-950/20 p-2.5 rounded-[10px] space-y-1.5 max-h-48 overflow-y-auto shrink-0">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#4338ca] dark:text-indigo-300">
              <span>Message Search Results ({globalHits.length})</span>
              <button
                type="button"
                onClick={() => setGlobalHits(null)}
                className="underline cursor-pointer"
              >
                Clear
              </button>
            </div>
            {globalHits.map((hit) => (
              <button
                key={hit.id}
                type="button"
                onClick={() => {
                  openThread(hit.conversationId);
                  setGlobalHits(null);
                }}
                className="w-full text-left p-2 rounded-[8px] bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-800 text-xs cursor-pointer"
              >
                <p className="font-semibold text-[#4338ca]">{hit.senderName}</p>
                <p className="truncate text-[#172033] dark:text-slate-300">{hit.content}</p>
              </button>
            ))}
          </div>
        )}

        {/* Conversations List with Exact PINNED & RECENT Figma groupings */}
        <div className="flex-1 overflow-y-auto chat-scrollbar space-y-[10px]">
          {loadingConvs ? (
            <CommLoadingSkeleton />
          ) : convError ? (
            <CommErrorState message={convError} onRetry={loadConversations} />
          ) : visibleConversations.length === 0 ? (
            <div className="text-center py-10 px-4 space-y-2">
              <p className="text-xs text-[#64748b]">No conversations in this view yet.</p>
              <button
                type="button"
                onClick={() => setCreateMode("DIRECT")}
                className="px-3.5 py-1.5 rounded-[10px] bg-[#4338ca] text-white text-xs font-semibold cursor-pointer"
              >
                Start a conversation
              </button>
            </div>
          ) : (
            <>
              {pinnedConversations.length > 0 && (
                <div className="space-y-[8px]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                    Pinned
                  </p>
                  {pinnedConversations.map(renderConversationRow)}
                </div>
              )}
              {recentConversations.length > 0 && (
                <div className="space-y-[8px]">
                  {pinnedConversations.length > 0 && (
                    <p className="pt-1 text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                      Recent
                    </p>
                  )}
                  {recentConversations.map(renderConversationRow)}
                </div>
              )}
            </>
          )}
        </div>

        {/* Mobile-only Footer quick links */}
        <div className="lg:hidden pt-2 border-t border-[#e2e8f0] dark:border-[#334155] flex items-center justify-between text-[11px] text-[#64748b] shrink-0">
          <button
            type="button"
            onClick={() => {
              setWorkspaceMode("DISCOVER");
              setShowConvListMobile(false);
            }}
            className="hover:text-indigo-600 font-medium cursor-pointer flex items-center gap-1"
          >
            <Compass className="w-3 h-3" /> Discover
          </button>
          <button
            type="button"
            onClick={() => {
              setWorkspaceMode("ANNOUNCEMENTS");
              setShowConvListMobile(false);
            }}
            className="hover:text-indigo-600 font-medium cursor-pointer flex items-center gap-1"
          >
            <Megaphone className="w-3 h-3" /> Notices
          </button>
          <button
            type="button"
            onClick={() => setCreateMode("GROUP")}
            className="hover:text-indigo-600 font-medium cursor-pointer"
          >
            + Group
          </button>
          <button
            type="button"
            onClick={() => setFilter(filter === "ARCHIVED" ? "ALL" : "ARCHIVED")}
            className="hover:text-indigo-600 font-medium cursor-pointer flex items-center gap-1"
          >
            <Archive className="w-3 h-3" /> Archive
          </button>
        </div>
      </aside>

      {/* Column 3: Welcome / Discovery / Announcements / Media / Active Thread */}
      <div
        className={`${
          !showConvListMobile ? "flex" : "hidden"
        } md:flex flex-1 min-w-0`}
      >
        {workspaceMode === "OVERVIEW" ? (
          <CommWelcomeOverview
            communityName={communityDisplayName}
            userName={user?.fullName}
            conversations={conversations}
            onStartConversation={() => setCreateMode("DIRECT")}
            onExploreGroups={() => {
              setWorkspaceMode("DISCOVER");
              setShowConvListMobile(false);
            }}
            onOpenAnnouncements={() => {
              setWorkspaceMode("ANNOUNCEMENTS");
              setShowConvListMobile(false);
            }}
            onSelectConversation={openThread}
          />
        ) : workspaceMode === "DISCOVER" ? (
          <CommDiscoverView
            conversations={conversations}
            onSelectConversation={openThread}
            onCreateGroup={() => setCreateMode("GROUP")}
            onJoinInvite={() => setCreateMode("JOIN_INVITE")}
          />
        ) : workspaceMode === "ANNOUNCEMENTS" ? (
          <CommAnnouncementsView
            conversations={conversations}
            isAdmin={Boolean(isAnyAdmin)}
            onOpenChannel={openThread}
            onCreateAnnouncementChannel={() => setCreateMode("CHANNEL")}
          />
        ) : workspaceMode === "MEDIA" ? (
          <CommMediaGalleryView
            conversations={conversations}
            activeConversationId={activeConvId}
            onOpenConversation={openThread}
          />
        ) : workspaceMode === "DIRECTORY" ? (
          <CommMemberDirectoryView
            communityId={user?.communityId ?? undefined}
            communityName={communityDisplayName}
            conversations={conversations}
            onStartDirectMessage={async (uid) => {
              try {
                const conv = await commService.startDirect(uid);
                setConversations((prev) =>
                  prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]
                );
                openThread(conv.id);
              } catch {
                toast.error("Could not start direct conversation");
              }
            }}
            onSelectMemberProfile={(member) => setSelectedProfileMember(member)}
          />
        ) : activeConversation ? (
          <CommThreadView
            conversation={activeConversation}
            allConversations={conversations}
            messages={activeMessages}
            hasMore={Boolean(activePaging?.hasMore)}
            loadingMore={loadingMore}
            typingUserNames={activeTypingNames}
            enterToSend={enterToSend}
            onBackMobile={() => setShowConvListMobile(true)}
            onOpenInfo={() => setShowInfo((o) => !o)}
            onLoadMore={handleLoadOlder}
            onSelectMemberProfile={(member) => setSelectedProfileMember(member)}
            onMessageCreated={(msg) => {
              setMessagesByConv((prev) => {
                const cur = prev[msg.conversationId] ?? [];
                if (cur.some((m) => m.id === msg.id)) return prev;
                return { ...prev, [msg.conversationId]: [...cur, msg] };
              });
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === msg.conversationId
                    ? {
                        ...c,
                        lastMessagePreview: msg.content || `[${msg.messageType}]`,
                        lastMessageAt: msg.createdAt,
                        lastMessageSeq: msg.seqNo,
                      }
                    : c
                )
              );
            }}
            onMessageUpdated={(updated) => {
              setMessagesByConv((prev) => ({
                ...prev,
                [updated.conversationId]: (prev[updated.conversationId] ?? []).map((m) =>
                  m.id === updated.id ? updated : m
                ),
              }));
            }}
            onMessageRemoved={(msgId) => {
              if (!activeConvId) return;
              setMessagesByConv((prev) => ({
                ...prev,
                [activeConvId]: (prev[activeConvId] ?? []).filter((m) => m.id !== msgId),
              }));
            }}
            onReportMessage={(msgId) => setReportMsgId(msgId)}
          />
        ) : (
          <CommWelcomeOverview
            communityName={communityDisplayName}
            userName={user?.fullName}
            conversations={conversations}
            onStartConversation={() => setCreateMode("DIRECT")}
            onExploreGroups={() => setWorkspaceMode("DISCOVER")}
            onOpenAnnouncements={() => setWorkspaceMode("ANNOUNCEMENTS")}
            onSelectConversation={openThread}
          />
        )}
      </div>

      {/* Right Pane: Group/Member Info + Media + Docs + Pinned */}
      {showInfo && activeConversation && workspaceMode === "THREAD" && (
        <CommInfoDrawer
          conversation={activeConversation}
          onUpdated={(updated) =>
            setConversations((prev) =>
              prev.map((c) => (c.id === updated.id ? updated : c))
            )
          }
          onLeftConversation={() => {
            setShowInfo(false);
            setActiveConvId(null);
            setWorkspaceMode("OVERVIEW");
            loadConversations();
          }}
          onSelectMember={(member) => setSelectedProfileMember(member)}
          onBlockUser={async (uid) => {
            try {
              await commService.blockUser(uid, "Blocked from chat info drawer");
              toast.success("User blocked");
            } catch {
              toast.error("Failed to block user");
            }
          }}
          onClose={() => setShowInfo(false)}
        />
      )}
      </div>

      {/* Member Profile Modal */}
      {selectedProfileMember && (
        <CommMemberProfileModal
          member={selectedProfileMember}
          communityName={communityDisplayName}
          allConversations={conversations}
          canAddToGroup={Boolean(
            activeConversation?.isGroup &&
              (activeConversation.myRole === "OWNER" || activeConversation.myRole === "ADMIN")
          )}
          onSendMessage={async (uid) => {
            try {
              const conv = await commService.startDirect(uid);
              setConversations((prev) =>
                prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]
              );
              openThread(conv.id);
            } catch {
              toast.error("Could not start direct message");
            }
          }}
          onAddToGroup={async (uid) => {
            if (!activeConversation) return;
            try {
              const updated = await commService.addMembers(activeConversation.id, [uid], "MEMBER");
              setConversations((prev) =>
                prev.map((c) => (c.id === updated.id ? updated : c))
              );
              toast.success("Member added to group");
            } catch {
              toast.error("Could not add member to group");
            }
          }}
          onBlockMember={async (uid) => {
            try {
              await commService.blockUser(uid, "Blocked from member profile");
              toast.success("Member blocked");
            } catch {
              toast.error("Failed to block member");
            }
          }}
          onClose={() => setSelectedProfileMember(null)}
        />
      )}

      {/* Modals */}
      {createMode && (
        <CommCreateModal
          initialMode={createMode}
          onCreated={(conv) => {
            setConversations((prev) =>
              prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]
            );
            openThread(conv.id);
            setCreateMode(null);
          }}
          onClose={() => setCreateMode(null)}
        />
      )}

      {settingsTab && (
        <CommSettingsModal
          initialTab={settingsTab}
          onJumpToMessage={(cid) => {
            openThread(cid);
          }}
          onClose={() => setSettingsTab(null)}
        />
      )}

      {reportMsgId && (
        <ReportMessageModal
          messageId={reportMsgId}
          onClose={() => setReportMsgId(null)}
        />
      )}
    </div>
  );
}
