import { useState, useEffect, useRef } from "react";
import { X, Send, Lock } from "lucide-react";
import { toast } from "sonner";
import type { HomeServiceBooking } from "../../../types/homeServices";
import { commService, type CommMessageView } from "../../../services/chat/commService";
import { commWsService } from "../../../services/chat/commWsService";
import { useAuth } from "../../../contexts/AuthContext";

interface HomeServiceChatModalProps {
  booking: HomeServiceBooking;
  onClose: () => void;
}

export function HomeServiceChatModal({ booking, onClose }: HomeServiceChatModalProps) {
  const { user } = useAuth();
  const currentUserId = user?.userId ? Number(user.userId) : 0;
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<CommMessageView[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    commService
      .openContextThread(
        "VENDOR",
        `hs-booking-${booking.id}`,
        `${booking.categoryName || "Home Service"} · ${booking.workerName}`,
        [],
        user?.communityId ?? undefined
      )
      .then(async (conv) => {
        if (!active) return;
        setConversationId(conv.id);
        const page = await commService.getMessages(conv.id, { limit: 50 });
        if (active) setMessages(page.messages);
      })
      .catch(() => {
        toast.error("Could not connect to service chat");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [booking.id, booking.workerName, booking.categoryName, user?.communityId]);

  useEffect(() => {
    if (!conversationId) return;
    return commWsService.subscribeConversation(conversationId, (env) => {
      if (env.eventType === "MESSAGE_NEW" && env.payload?.id) {
        const msg = env.payload as CommMessageView;
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
    });
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !conversationId) return;
    const text = inputText.trim();
    setInputText("");
    try {
      const sent = await commService.sendMessage(conversationId, {
        messageType: "TEXT",
        content: text,
      });
      setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
    } catch {
      toast.error("Message could not be sent");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3.5 sm:p-6 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-w-lg w-full flex flex-col h-[500px]">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground font-black flex items-center justify-center">
              {booking.workerName?.[0] || "W"}
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Chat with {booking.workerName}
              </h3>
              <p className="text-[10px] text-slate-400 flex items-center gap-1">
                <Lock className="w-3 h-3 text-emerald-500" />
                Unified Communication Engine · Phone Masked
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 p-4 overflow-y-auto space-y-2.5 text-xs">
          {loading ? (
            <p className="text-center text-slate-400 py-8">Loading thread...</p>
          ) : messages.length === 0 ? (
            <p className="text-center text-slate-400 py-8">
              Start coordinating arrival instructions or service tasks with {booking.workerName}.
            </p>
          ) : (
            messages.map((m) => {
              const isMe = m.senderId === currentUserId;
              return (
                <div key={m.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                  <div
                    className={`max-w-[80%] p-3 rounded-2xl ${
                      isMe
                        ? "bg-primary text-primary-foreground rounded-tr-none"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-tl-none"
                    }`}
                  >
                    <span className="text-[9px] font-bold block opacity-70 mb-0.5">
                      {m.senderName}
                    </span>
                    <p className="leading-relaxed">{m.content}</p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold outline-none"
          />
          <button
            type="submit"
            disabled={!conversationId}
            className="p-2.5 rounded-xl bg-primary text-primary-foreground shadow-xs hover:opacity-95 cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
