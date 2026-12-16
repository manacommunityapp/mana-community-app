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
} from "lucide-react";
import { toast } from "sonner";
import {
  commService,
  type CommContextType,
  type CommConversationView,
  type CommMessageView,
} from "../../../services/chat/commService";
import {
  commWsService,
  type CommWsEnvelope,
} from "../../../services/chat/commWsService";
import { stompClient } from "../../../services/chat/stompClient";
import { useAuth } from "../../../contexts/AuthContext";
import { CommThreadView } from "../comm/CommThreadView";
import { CommInfoDrawer } from "../comm/CommInfoDrawer";
import { CommCreateModal } from "../comm/CommCreateModal";
import { CommSettingsModal, ReportMessageModal } from "../comm/CommSettingsAndViews";

type FilterTab = "ALL" | "UNREAD" | "DIRECT" | "GROUPS" | "CHANNELS" | "ARCHIVED";

export function Chat() {
  const { id: routeConvId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAnyAdmin } = useAuth();
  const currentUserId = user?.userId ? Number(user.userId) : 0;

  const [filter, setFilter] = useState<FilterTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [globalHits, setGlobalHits] = useState<CommMessageView[] | null>(null);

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
    try {
      const list = await commService.listConversations(filter);
      setConversations(list);
      if (!activeConvRef.current && list.length > 0 && !routeConvId) {
        setActiveConvId(list[0].id);
      }
    } catch {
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
      setActiveConvId(conv.id);
      setShowConvListMobile(false);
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
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (c.title || "").toLowerCase().includes(q) ||
      (c.lastMessagePreview || "").toLowerCase().includes(q) ||
      (c.directPeer?.fullName || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex h-[calc(100vh-5.5rem)] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
      {/* Left Pane: Dashboard + Conversation List */}
      <aside
        className={`${
          showConvListMobile ? "flex" : "hidden"
        } md:flex flex-col w-full md:w-80 lg:w-96 border-r border-slate-200 dark:border-slate-800 shrink-0`}
      >
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-indigo-600" />
              <h1 className="font-bold text-base text-slate-900 dark:text-white">
                Mana Messages
              </h1>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleOpenSavedNotes}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                title="Saved Messages"
              >
                <Bookmark className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSettingsTab("STARRED")}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                title="Starred Messages"
              >
                <Star className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSettingsTab("SETTINGS")}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                title="Chat & Notification Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
              {isAnyAdmin && (
                <button
                  type="button"
                  onClick={() => navigate("/admin/communication")}
                  className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-600 cursor-pointer"
                  title="Admin Communication Dashboard"
                >
                  <ShieldAlert className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setCreateMode("DIRECT")}
                className="p-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                title="New Chat / Group / Channel"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <form onSubmit={handleGlobalSearch} className="relative flex gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (!e.target.value.trim()) setGlobalHits(null);
                }}
                placeholder="Search chats or press Enter for all messages..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>
          </form>

          {/* Filter pills */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 text-[11px] font-semibold">
            {(
              [
                { id: "ALL", label: "All" },
                { id: "UNREAD", label: "Unread" },
                { id: "DIRECT", label: "Direct" },
                { id: "GROUPS", label: "Groups" },
                { id: "CHANNELS", label: "Channels" },
                { id: "ARCHIVED", label: "Archived" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg cursor-pointer whitespace-nowrap ${
                  filter === f.id
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Global Message Search hits when active */}
        {globalHits && (
          <div className="border-b border-slate-200 dark:border-slate-800 bg-indigo-50/40 dark:bg-indigo-950/20 p-2.5 space-y-1.5 max-h-48 overflow-y-auto">
            <div className="flex items-center justify-between text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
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
                  setActiveConvId(hit.conversationId);
                  setShowConvListMobile(false);
                  setGlobalHits(null);
                }}
                className="w-full text-left p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs cursor-pointer"
              >
                <p className="font-semibold text-indigo-600">{hit.senderName}</p>
                <p className="truncate text-slate-700 dark:text-slate-300">{hit.content}</p>
              </button>
            ))}
          </div>
        )}

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {loadingConvs ? (
            <p className="text-xs text-slate-400 text-center py-8">Loading conversations...</p>
          ) : visibleConversations.length === 0 ? (
            <div className="text-center py-10 px-4 space-y-2">
              <p className="text-xs text-slate-400">No conversations in this view yet.</p>
              <button
                type="button"
                onClick={() => setCreateMode("DIRECT")}
                className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
              >
                Start a conversation
              </button>
            </div>
          ) : (
            visibleConversations.map((c) => {
              const selected = c.id === activeConvId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveConvId(c.id);
                    setShowConvListMobile(false);
                    setShowInfo(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                    selected
                      ? "bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div className="relative w-10 h-10 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {c.type === "ADMIN_BROADCAST" ? (
                      <Megaphone className="w-4 h-4" />
                    ) : c.scope === "INTER_COMMUNITY" ? (
                      <Globe className="w-4 h-4" />
                    ) : c.isGroup ? (
                      <Users className="w-4 h-4" />
                    ) : (
                      (c.title || "DM").slice(0, 2).toUpperCase()
                    )}
                    {!c.isGroup && c.directPeer?.isOnline && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate flex items-center gap-1">
                        {c.isPinned && <Pin className="w-3 h-3 text-amber-500 shrink-0" />}
                        {c.title || "Direct Chat"}
                      </p>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {c.lastMessageAt
                          ? new Date(c.lastMessageAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-[11px] text-slate-500 truncate">
                        {c.lastMessagePreview || c.type.replace(/_/g, " ")}
                      </p>
                      {c.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold shrink-0">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer quick links */}
        <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <button
            type="button"
            onClick={() => setCreateMode("GROUP")}
            className="hover:text-indigo-600 font-medium cursor-pointer"
          >
            + Group
          </button>
          <button
            type="button"
            onClick={() => setCreateMode("JOIN_INVITE")}
            className="hover:text-indigo-600 font-medium cursor-pointer"
          >
            Join Invite
          </button>
          <button
            type="button"
            onClick={() => setSettingsTab("BLOCKED")}
            className="hover:text-indigo-600 font-medium cursor-pointer"
          >
            Blocked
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

      {/* Center Pane: Thread View */}
      <div
        className={`${
          !showConvListMobile ? "flex" : "hidden"
        } md:flex flex-1 min-w-0`}
      >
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
      </div>

      {/* Right Pane: Group/Member Info + Media + Docs + Pinned */}
      {showInfo && activeConversation && (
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
            loadConversations();
          }}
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

      {/* Modals */}
      {createMode && (
        <CommCreateModal
          initialMode={createMode}
          onCreated={(conv) => {
            setConversations((prev) =>
              prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]
            );
            setActiveConvId(conv.id);
            setShowConvListMobile(false);
            setCreateMode(null);
          }}
          onClose={() => setCreateMode(null)}
        />
      )}

      {settingsTab && (
        <CommSettingsModal
          initialTab={settingsTab}
          onJumpToMessage={(cid) => {
            setActiveConvId(cid);
            setShowConvListMobile(false);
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
