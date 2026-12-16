import { useState, useEffect, useRef } from "react";
import {
  MessageSquare,
  Send,
  ArrowLeft,
  Users,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import {
  commService,
  type CommConversationView,
  type CommMessageView,
} from "../../../services/chat/commService";
import { commWsService } from "../../../services/chat/commWsService";
import { useAuth } from "../../../contexts/AuthContext";

function formatMsgTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  const time = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  if (diffDays === 0) return time;
  if (diffDays === 1) return `Yesterday ${time}`;
  return `${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} ${time}`;
}

export function SportsMessages() {
  const { user } = useAuth();
  const currentUserId = user?.userId ? Number(user.userId) : 0;
  const [conversations, setConversations] = useState<CommConversationView[]>([]);
  const [activeConv, setActiveConv] = useState<string | null>(null);
  const [messages, setMessages] = useState<CommMessageView[]>([]);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    commService
      .listConversations("ALL")
      .then((all) =>
        setConversations(
          all.filter(
            (c) =>
              c.type === "SPORTS_GROUP" ||
              c.type === "DIRECT" ||
              c.type === "GROUP" ||
              c.contextType === "SPORTS"
          )
        )
      )
      .catch(() => setConversations([]));
  }, []);

  useEffect(() => {
    if (!activeConv) return;
    commService
      .getMessages(activeConv, { limit: 50 })
      .then((page) => {
        setMessages(page.messages);
        const last = page.messages[page.messages.length - 1];
        if (last) {
          commService.markRead(activeConv, last.seqNo, [last.id]).catch(() => {});
        }
        setConversations((prev) =>
          prev.map((c) => (c.id === activeConv ? { ...c, unreadCount: 0 } : c))
        );
      })
      .catch(() => {});

    return commWsService.subscribeConversation(activeConv, (env) => {
      if (env.eventType === "MESSAGE_NEW" && env.payload?.id) {
        const msg = env.payload as CommMessageView;
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
    });
  }, [activeConv]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSend() {
    if (!input.trim() || !activeConv) return;
    const text = input.trim();
    setInput("");
    try {
      const msg = await commService.sendMessage(activeConv, {
        messageType: "TEXT",
        content: text,
      });
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv
            ? { ...c, lastMessagePreview: msg.content, lastMessageAt: msg.createdAt }
            : c
        )
      );
    } catch {
      toast.error("Failed to send message");
    }
  }

  const activeConversation = conversations.find((c) => c.id === activeConv);

  const filteredConvs = conversations.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (c.title || "").toLowerCase().includes(q) ||
      (c.lastMessagePreview || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-3 sm:p-5 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
          <MessageSquare className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight">Messages</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time squad groups &amp; player messages
          </p>
        </div>
      </div>

      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex"
        style={{ height: "calc(100vh - 220px)", minHeight: 400, maxHeight: 700 }}
      >
        <div
          className={`w-full sm:w-80 border-r border-slate-200 dark:border-slate-800 flex flex-col flex-shrink-0 ${
            activeConv ? "hidden sm:flex" : "flex"
          }`}
        >
          <div className="p-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 rounded-lg px-3 py-2">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 bg-transparent text-xs text-slate-800 dark:text-white outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredConvs.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8 px-4">
                No squad or direct chats found.
              </p>
            ) : (
              filteredConvs.map((conv) => {
                const displayName = conv.title || conv.directPeer?.fullName || "Sports Chat";
                return (
                  <button
                    key={conv.id}
                    onClick={() => setActiveConv(conv.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer ${
                      activeConv === conv.id ? "bg-indigo-50 dark:bg-indigo-950/30" : ""
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold bg-gradient-to-br from-violet-500 to-purple-600 shrink-0">
                      {conv.isGroup ? <Users className="w-4 h-4" /> : displayName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {displayName}
                        </span>
                        {conv.lastMessageAt && (
                          <span className="text-[9px] text-slate-400 ml-2 shrink-0">
                            {formatMsgTime(conv.lastMessageAt)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {conv.lastMessagePreview || conv.type.replace(/_/g, " ")}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="ml-2 w-5 h-5 rounded-full bg-indigo-600 text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className={`flex-1 flex flex-col min-w-0 ${!activeConv ? "hidden sm:flex" : "flex"}`}>
          {activeConv && activeConversation ? (
            <>
              <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                <button
                  onClick={() => setActiveConv(null)}
                  className="sm:hidden p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {activeConversation.title || activeConversation.directPeer?.fullName}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {activeConversation.memberCount} participants
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {messages.map((m) => {
                  const isMe = m.senderId === currentUserId;
                  return (
                    <div key={m.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs ${
                          isMe
                            ? "bg-indigo-600 text-white rounded-tr-none"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-tl-none"
                        }`}
                      >
                        {!isMe && (
                          <p className="text-[10px] font-bold opacity-70 mb-0.5">{m.senderName}</p>
                        )}
                        <p>{m.content}</p>
                        <p className="text-[9px] opacity-70 mt-1 text-right">
                          {formatMsgTime(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Write a message to squad..."
                  className="flex-1 px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                />
                <button
                  type="button"
                  onClick={handleSend}
                  className="p-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              Select a squad conversation to start messaging.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
