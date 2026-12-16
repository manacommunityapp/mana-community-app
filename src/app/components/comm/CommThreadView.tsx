import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Paperclip,
  Smile,
  Mic,
  Square,
  MapPin,
  BarChart3,
  Pin,
  Star,
  Reply,
  Forward,
  Edit3,
  Trash2,
  Flag,
  History,
  Info,
  Search,
  ArrowLeft,
  Check,
  CheckCheck,
  Download,
  X,
  Lock,
  Megaphone,
  ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import {
  commService,
  type CommAttachmentInput,
  type CommConversationView,
  type CommEditHistoryView,
  type CommMessageView,
} from "../../../services/chat/commService";
import { commWsService } from "../../../services/chat/commWsService";
import { useAuth } from "../../../contexts/AuthContext";

const QUICK_EMOJIS = ["👍", "❤️", "😂", "🎉", "🙏", "🔥"];

interface CommThreadViewProps {
  conversation: CommConversationView | null;
  allConversations: CommConversationView[];
  messages: CommMessageView[];
  hasMore: boolean;
  loadingMore: boolean;
  typingUserNames: string[];
  enterToSend: boolean;
  onBackMobile: () => void;
  onOpenInfo: () => void;
  onLoadMore: () => void;
  onMessageCreated: (msg: CommMessageView) => void;
  onMessageUpdated: (msg: CommMessageView) => void;
  onMessageRemoved: (messageId: string) => void;
  onReportMessage: (messageId: string) => void;
}

export const CommThreadView: React.FC<CommThreadViewProps> = ({
  conversation,
  allConversations,
  messages,
  hasMore,
  loadingMore,
  typingUserNames,
  enterToSend,
  onBackMobile,
  onOpenInfo,
  onLoadMore,
  onMessageCreated,
  onMessageUpdated,
  onMessageRemoved,
  onReportMessage,
}) => {
  const { user } = useAuth();
  const currentUserId = user?.userId ? Number(user.userId) : 0;

  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<CommMessageView | null>(null);
  const [editingMsg, setEditingMsg] = useState<CommMessageView | null>(null);
  const [forwardMsg, setForwardMsg] = useState<CommMessageView | null>(null);
  const [forwardTargets, setForwardTargets] = useState<string[]>([]);
  const [historyModal, setHistoryModal] = useState<{
    messageId: string;
    items: CommEditHistoryView[];
  } | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CommMessageView[]>([]);

  const [pollOpen, setPollOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["Option 1", "Option 2"]);
  const [pollAllowMultiple, setPollAllowMultiple] = useState(false);

  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<CommAttachmentInput[]>([]);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionUserIds, setMentionUserIds] = useState<number[]>([]);
  const [activeEmojiMsgId, setActiveEmojiMsgId] = useState<string | null>(null);
  const [pinnedBanner, setPinnedBanner] = useState<CommMessageView | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.id, messages.length]);

  useEffect(() => {
    if (!conversation?.id) {
      setPinnedBanner(null);
      return;
    }
    commService
      .listPinned(conversation.id)
      .then((list) => setPinnedBanner(list[0] ?? null))
      .catch(() => setPinnedBanner(null));
  }, [conversation?.id, messages]);

  if (!conversation) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50/50 dark:bg-slate-950/30">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 mb-3">
          <Lock className="w-7 h-7" />
        </div>
        <h3 className="font-bold text-base text-slate-900 dark:text-white">
          Mana Community Communication Hub
        </h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1">
          Select a resident conversation, group, or broadcast channel on the left to message in real time.
        </p>
      </div>
    );
  }

  const canPost =
    !conversation.broadcastOnly ||
    conversation.myRole === "OWNER" ||
    conversation.myRole === "ADMIN" ||
    conversation.myRole === "MODERATOR";

  const handleTextChange = (val: string) => {
    setText(val);
    const match = val.match(/@([a-zA-Z0-9_]*)$/);
    setMentionQuery(match ? match[1] : null);

    commWsService.sendTyping(conversation.id, val.trim().length > 0);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      commWsService.sendTyping(conversation.id, false);
    }, 3000);
  };

  const insertMention = (memberId: number, fullName: string) => {
    const replaced = text.replace(/@([a-zA-Z0-9_]*)$/, `@${fullName} `);
    setText(replaced);
    setMentionUserIds((prev) =>
      prev.includes(memberId) ? prev : [...prev, memberId]
    );
    setMentionQuery(null);
  };

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed && pendingAttachments.length === 0) return;

    if (editingMsg) {
      try {
        const updated = await commService.editMessage(
          conversation.id,
          editingMsg.id,
          trimmed
        );
        onMessageUpdated(updated);
        setEditingMsg(null);
        setText("");
      } catch (e: any) {
        toast.error(e?.message || "Could not edit message");
      }
      return;
    }

    const firstAtt = pendingAttachments[0];
    const messageType = firstAtt
      ? firstAtt.mimeType.startsWith("image/")
        ? "IMAGE"
        : firstAtt.mimeType.startsWith("video/")
        ? "VIDEO"
        : firstAtt.mimeType.startsWith("audio/")
        ? "VOICE"
        : "DOCUMENT"
      : "TEXT";

    const payload = {
      messageType: messageType as CommMessageView["messageType"],
      content: trimmed || undefined,
      replyToMessageId: replyTo?.id ?? null,
      attachments: pendingAttachments,
      metadata: mentionUserIds.length > 0 ? { mentionUserIds } : undefined,
    };

    try {
      const saved = await commService.sendMessage(conversation.id, payload);
      onMessageCreated(saved);
      setText("");
      setReplyTo(null);
      setPendingAttachments([]);
      setMentionUserIds([]);
      commWsService.sendTyping(conversation.id, false);
    } catch {
      const queued = !commWsService.sendMessageWs(conversation.id, payload);
      if (queued) {
        toast.info("You appear offline — message queued and will sync when online.");
        setText("");
        setReplyTo(null);
        setPendingAttachments([]);
      } else {
        toast.error("Failed to send message");
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadProgress(5);
    try {
      const uploaded = await commService.uploadAttachmentWithProgress(
        conversation.id,
        file,
        (pct) => setUploadProgress(pct)
      );
      setPendingAttachments((prev) => [
        ...prev,
        {
          storageKey: uploaded.url || uploaded.id,
          thumbnailKey: uploaded.thumbnailUrl,
          compressedKey: uploaded.compressedUrl,
          fileName: uploaded.originalFileName || file.name,
          mimeType: uploaded.mimeType || file.type || "application/octet-stream",
          sizeBytes: uploaded.fileSize || file.size,
          width: uploaded.width,
          height: uploaded.height,
        },
      ]);
      toast.success(`Attached ${file.name}`);
    } catch (err: any) {
      toast.error(err?.message || "Attachment upload failed");
    } finally {
      setUploadProgress(null);
    }
  };

  const toggleVoiceRecording = async () => {
    if (recordingVoice && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingVoice(false);
      return;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      toast.error("Voice recording is not supported in this browser");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const voiceFile = new File([blob], `voice-${Date.now()}.webm`, {
          type: "audio/webm",
        });
        setUploadProgress(10);
        try {
          const uploaded = await commService.uploadAttachmentWithProgress(
            conversation.id,
            voiceFile,
            (pct) => setUploadProgress(pct)
          );
          const msg = await commService.sendMessage(conversation.id, {
            messageType: "VOICE",
            content: "Voice message",
            attachments: [
              {
                storageKey: uploaded.url || uploaded.id,
                fileName: voiceFile.name,
                mimeType: "audio/webm",
                sizeBytes: voiceFile.size,
              },
            ],
          });
          onMessageCreated(msg);
        } catch {
          toast.error("Voice note upload failed");
        } finally {
          setUploadProgress(null);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingVoice(true);
    } catch {
      toast.error("Microphone permission denied");
    }
  };

  const handleShareLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation unavailable");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const msg = await commService.sendMessage(conversation.id, {
            messageType: "LOCATION",
            content: `Shared location (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
            metadata: { lat: latitude, lng: longitude, label: "Current Location" },
          });
          onMessageCreated(msg);
        } catch {
          toast.error("Failed to share location");
        }
      },
      () => toast.error("Location permission denied")
    );
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const validOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (!pollQuestion.trim() || validOpts.length < 2) {
      toast.error("Provide a poll question and at least 2 options");
      return;
    }
    try {
      const msg = await commService.sendMessage(conversation.id, {
        messageType: "POLL",
        content: pollQuestion.trim(),
        metadata: {
          question: pollQuestion.trim(),
          allowMultiple: pollAllowMultiple,
          options: validOpts.map((label, idx) => ({ id: `opt_${idx + 1}`, label })),
        },
      });
      onMessageCreated(msg);
      setPollOpen(false);
      setPollQuestion("");
      setPollOptions(["Option 1", "Option 2"]);
    } catch {
      toast.error("Failed to publish poll");
    }
  };

  const handleSearchInThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const rows = await commService.searchMessages(searchQuery.trim(), conversation.id);
      setSearchResults(rows);
    } catch {
      toast.error("Search failed");
    }
  };

  const handleForwardSubmit = async () => {
    if (!forwardMsg || forwardTargets.length === 0) return;
    try {
      await commService.forwardMessage(forwardMsg.id, forwardTargets);
      toast.success(`Forwarded to ${forwardTargets.length} conversation(s)`);
      setForwardMsg(null);
      setForwardTargets([]);
    } catch {
      toast.error("Failed to forward message");
    }
  };

  const handleShowHistory = async (messageId: string) => {
    try {
      const items = await commService.getEditHistory(conversation.id, messageId);
      setHistoryModal({ messageId, items });
    } catch {
      toast.error("Could not load edit history");
    }
  };

  const handleAuthorizedOpen = async (attId: string, fallbackUrl?: string | null) => {
    try {
      const res = await commService.getAuthorizedDownloadUrl(attId);
      window.open(res.url || fallbackUrl || "", "_blank", "noopener,noreferrer");
    } catch {
      if (fallbackUrl) window.open(fallbackUrl, "_blank", "noopener,noreferrer");
    }
  };

  const filteredMentions =
    mentionQuery === null
      ? []
      : conversation.members.filter(
          (m) =>
            m.userId !== currentUserId &&
            m.fullName.toLowerCase().includes(mentionQuery.toLowerCase())
        );

  const subtitle =
    typingUserNames.length > 0
      ? `${typingUserNames.join(", ")} is typing...`
      : conversation.isGroup
      ? `${conversation.memberCount} members · ${conversation.type.replace(/_/g, " ")}`
      : conversation.directPeer?.isOnline
      ? "Online"
      : conversation.directPeer?.lastSeenAt
      ? `Last seen ${new Date(conversation.directPeer.lastSeenAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}`
      : "Offline";

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-slate-50/40 dark:bg-slate-950/30 h-full">
      {/* Header */}
      <header className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            className="md:hidden p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="relative w-10 h-10 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
            {(conversation.title || "CH").slice(0, 2).toUpperCase()}
            {!conversation.isGroup && conversation.directPeer?.isOnline && (
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                {conversation.title || "Direct Chat"}
              </h2>
              {conversation.broadcastOnly && (
                <Megaphone className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              )}
              {conversation.isEncrypted && (
                <Lock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              )}
            </div>
            <p className="text-[11px] text-slate-500 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            title="Search conversation"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenInfo}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            title="Conversation details & media"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Search bar */}
      {searchOpen && (
        <div className="px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 space-y-2">
          <form onSubmit={handleSearchInThread} className="flex gap-2">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search messages in this chat..."
              className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
            >
              Find
            </button>
          </form>
          {searchResults.length > 0 && (
            <div className="max-h-32 overflow-y-auto space-y-1 text-xs">
              {searchResults.map((r) => (
                <div key={r.id} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <span className="font-semibold">{r.senderName}: </span>
                  <span>{r.content}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pinned banner */}
      {pinnedBanner && (
        <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800/50 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Pin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="font-semibold text-amber-800 dark:text-amber-300 truncate">
              Pinned: {pinnedBanner.content || `[${pinnedBanner.messageType}]`}
            </span>
          </div>
          <span className="text-[10px] text-amber-600 shrink-0">#{pinnedBanner.seqNo}</span>
        </div>
      )}

      {/* Messages Timeline */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {hasMore && (
          <div className="text-center">
            <button
              type="button"
              disabled={loadingMore}
              onClick={onLoadMore}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ChevronUp className="w-3.5 h-3.5" />
              {loadingMore ? "Loading..." : "Load older messages"}
            </button>
          </div>
        )}

        {messages.map((m) => {
          const isMe = m.senderId === currentUserId;
          const hiddenFor = m.metadata?.hiddenForUserIds as number[] | undefined;
          if (hiddenFor?.includes(currentUserId)) return null;

          return (
            <div
              key={m.id}
              className={`group flex flex-col ${isMe ? "items-end" : "items-start"}`}
            >
              <div
                className={`relative max-w-[85%] sm:max-w-[70%] rounded-2xl px-3.5 py-2.5 shadow-xs ${
                  isMe
                    ? "bg-indigo-600 text-white rounded-tr-xs"
                    : "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200/70 dark:border-slate-700 rounded-tl-xs"
                }`}
              >
                {/* Header inside bubble */}
                <div className="flex items-center justify-between gap-3 mb-0.5">
                  {!isMe && (
                    <span className="text-[11px] font-bold text-indigo-500 dark:text-indigo-400">
                      {m.senderName}
                    </span>
                  )}
                  {m.forwardedFromMessageId && (
                    <span className="text-[10px] italic opacity-75">Forwarded</span>
                  )}
                  {m.isPinned && <Pin className="w-3 h-3 text-amber-400" />}
                  {m.isStarredByMe && <Star className="w-3 h-3 text-amber-400 fill-amber-400" />}
                </div>

                {/* Reply Quote */}
                {m.replyToPreview && (
                  <div
                    className={`mb-2 p-2 rounded-xl text-[11px] border-l-2 ${
                      isMe
                        ? "bg-indigo-700/60 border-white/70 text-white/90"
                        : "bg-slate-100 dark:bg-slate-900/60 border-indigo-500 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <p className="font-bold">{m.replyToPreview.senderName}</p>
                    <p className="truncate">{m.replyToPreview.contentPreview}</p>
                  </div>
                )}

                {/* Attachments */}
                {!m.isDeleted &&
                  m.attachments.map((att) => (
                    <div key={att.id} className="mb-2">
                      {att.mimeType.startsWith("image/") ? (
                        <img
                          src={att.thumbnailUrl || att.url || ""}
                          alt={att.fileName || "Image"}
                          onClick={() => setLightboxUrl(att.url || att.thumbnailUrl || null)}
                          className="max-h-60 rounded-xl object-cover cursor-pointer"
                        />
                      ) : att.mimeType.startsWith("video/") ? (
                        <video
                          controls
                          src={att.url || ""}
                          className="max-h-60 rounded-xl w-full"
                        />
                      ) : att.mimeType.startsWith("audio/") ? (
                        <audio controls src={att.url || ""} className="max-w-full h-9" />
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAuthorizedOpen(att.id, att.url)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs cursor-pointer ${
                            isMe ? "bg-indigo-700/70" : "bg-slate-100 dark:bg-slate-900"
                          }`}
                        >
                          <Download className="w-4 h-4 shrink-0" />
                          <span className="truncate">{att.fileName || "Document"}</span>
                        </button>
                      )}
                    </div>
                  ))}

                {/* Location Card */}
                {!m.isDeleted && m.messageType === "LOCATION" && m.metadata?.lat != null && (
                  <a
                    href={`https://maps.google.com/?q=${m.metadata.lat},${m.metadata.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className={`flex items-center gap-2 p-2.5 rounded-xl mb-1 text-xs underline ${
                      isMe ? "bg-indigo-700/60 text-white" : "bg-slate-100 dark:bg-slate-900 text-indigo-600"
                    }`}
                  >
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>
                      {m.metadata.label || "Open Shared Location"} ({Number(m.metadata.lat).toFixed(4)},{" "}
                      {Number(m.metadata.lng).toFixed(4)})
                    </span>
                  </a>
                )}

                {/* Poll Card */}
                {!m.isDeleted && m.messageType === "POLL" && Array.isArray(m.metadata?.options) && (
                  <div className="space-y-1.5 my-1 min-w-[210px]">
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <BarChart3 className="w-3.5 h-3.5" />
                      {m.metadata.question || m.content}
                    </p>
                    {(m.metadata.options as { id: string; label: string }[]).map((opt) => {
                      const count = Number(m.metadata?.voteCounts?.[opt.id] ?? 0);
                      const total = Number(m.metadata?.totalVotes ?? 0);
                      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                      const voted = (m.metadata?.myVotes as string[] | undefined)?.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={async () => {
                            try {
                              const updated = await commService.votePoll(
                                conversation.id,
                                m.id,
                                opt.id
                              );
                              onMessageUpdated(updated);
                            } catch {
                              toast.error("Vote failed");
                            }
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                            voted
                              ? isMe
                                ? "bg-white text-indigo-700 border-white font-bold"
                                : "bg-indigo-50 border-indigo-500 text-indigo-700 font-bold"
                              : isMe
                              ? "bg-indigo-700/50 border-white/30"
                              : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          <div className="flex justify-between">
                            <span>{opt.label}</span>
                            <span>
                              {count} ({pct}%)
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Text Content */}
                {m.content && m.messageType !== "POLL" && (
                  <p className={`text-xs leading-relaxed whitespace-pre-wrap ${m.isDeleted ? "italic opacity-70" : ""}`}>
                    {m.content}
                  </p>
                )}

                {/* Footer metadata */}
                <div className="flex items-center justify-end gap-1.5 mt-1 text-[10px] opacity-80">
                  {m.isEdited && !m.isDeleted && (
                    <button
                      type="button"
                      onClick={() => handleShowHistory(m.id)}
                      className="underline cursor-pointer flex items-center gap-0.5"
                    >
                      <History className="w-2.5 h-2.5" /> edited
                    </button>
                  )}
                  <span>
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {isMe &&
                    (m.readCount > 0 ? (
                      <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
                    ) : m.deliveredCount > 0 ? (
                      <CheckCheck className="w-3.5 h-3.5" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    ))}
                </div>

                {/* Hover Action Toolbar */}
                {!m.isDeleted && (
                  <div
                    className={`hidden group-hover:flex items-center gap-1 absolute -top-7 ${
                      isMe ? "right-0" : "left-0"
                    } bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-1.5 py-1 shadow-md text-slate-600 dark:text-slate-300 z-10`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setActiveEmojiMsgId(activeEmojiMsgId === m.id ? null : m.id)
                      }
                      className="p-1 hover:text-indigo-600 cursor-pointer"
                      title="React"
                    >
                      <Smile className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyTo(m)}
                      className="p-1 hover:text-indigo-600 cursor-pointer"
                      title="Reply"
                    >
                      <Reply className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setForwardMsg(m)}
                      className="p-1 hover:text-indigo-600 cursor-pointer"
                      title="Forward"
                    >
                      <Forward className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await commService.toggleStar(m.id);
                          onMessageUpdated({ ...m, isStarredByMe: res.starred });
                        } catch {}
                      }}
                      className="p-1 hover:text-amber-500 cursor-pointer"
                      title="Star"
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const updated = await commService.togglePin(conversation.id, m.id);
                          onMessageUpdated(updated);
                        } catch (err: any) {
                          toast.error(err?.message || "Cannot pin");
                        }
                      }}
                      className="p-1 hover:text-amber-500 cursor-pointer"
                      title="Pin"
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    {isMe && m.messageType === "TEXT" && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMsg(m);
                          setText(m.content || "");
                        }}
                        className="p-1 hover:text-indigo-600 cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await commService.deleteMessage(
                            conversation.id,
                            m.id,
                            isMe ? "EVERYONE" : "FOR_ME"
                          );
                          if (isMe) {
                            onMessageUpdated({
                              ...m,
                              isDeleted: true,
                              content: "This message was deleted",
                              attachments: [],
                            });
                          } else {
                            onMessageRemoved(m.id);
                          }
                        } catch {
                          toast.error("Delete failed");
                        }
                      }}
                      className="p-1 hover:text-rose-500 cursor-pointer"
                      title={isMe ? "Delete for everyone" : "Delete for me"}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {!isMe && (
                      <button
                        type="button"
                        onClick={() => onReportMessage(m.id)}
                        className="p-1 hover:text-rose-500 cursor-pointer"
                        title="Report"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {/* Emoji picker popover */}
                {activeEmojiMsgId === m.id && (
                  <div className="mt-2 flex gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={async () => {
                          setActiveEmojiMsgId(null);
                          try {
                            const updated = await commService.react(
                              conversation.id,
                              m.id,
                              emoji
                            );
                            onMessageUpdated(updated);
                          } catch {}
                        }}
                        className="px-1.5 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-sm cursor-pointer"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Reactions pills */}
              {m.reactions.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {m.reactions.map((r) => (
                    <button
                      key={r.emoji}
                      type="button"
                      onClick={async () => {
                        try {
                          const updated = await commService.react(
                            conversation.id,
                            m.id,
                            r.emoji
                          );
                          onMessageUpdated(updated);
                        } catch {}
                      }}
                      className={`px-2 py-0.5 rounded-full text-[11px] border cursor-pointer ${
                        r.reactedByMe
                          ? "bg-indigo-50 border-indigo-300 text-indigo-700 font-semibold"
                          : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {r.emoji} {r.count}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      {!canPost ? (
        <div className="px-4 py-3 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
          Only administrators and moderators can post in this announcement channel.
        </div>
      ) : (
        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-2 relative">
          {/* Mention dropdown */}
          {filteredMentions.length > 0 && (
            <div className="absolute bottom-full left-4 mb-1 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-1 z-20 max-h-40 overflow-y-auto">
              {filteredMentions.map((mb) => (
                <button
                  key={mb.userId}
                  type="button"
                  onClick={() => insertMention(mb.userId, mb.fullName)}
                  className="w-full text-left px-3 py-1.5 text-xs rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/30 cursor-pointer"
                >
                  @{mb.fullName}
                </button>
              ))}
            </div>
          )}

          {/* Reply / Edit preview */}
          {(replyTo || editingMsg) && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-xs">
              <span className="truncate text-indigo-700 dark:text-indigo-300">
                {editingMsg
                  ? `Editing: ${editingMsg.content}`
                  : `Replying to ${replyTo?.senderName}: ${replyTo?.content}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setReplyTo(null);
                  setEditingMsg(null);
                }}
                className="p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Pending attachments & progress */}
          {(pendingAttachments.length > 0 || uploadProgress !== null) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {pendingAttachments.map((att, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800"
                >
                  {att.fileName}
                  <button
                    type="button"
                    onClick={() =>
                      setPendingAttachments((p) => p.filter((_, i) => i !== idx))
                    }
                    className="cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {uploadProgress !== null && (
                <div className="flex items-center gap-2 text-indigo-600 font-semibold">
                  <span>Uploading {uploadProgress}%</span>
                  <div className="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-end gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleFileUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              title="Attach photo, video, or document"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPollOpen(true)}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              title="Create Poll"
            >
              <BarChart3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleShareLocation}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              title="Share Location"
            >
              <MapPin className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleVoiceRecording}
              className={`p-2 rounded-xl cursor-pointer ${
                recordingVoice
                  ? "bg-rose-100 text-rose-600 animate-pulse"
                  : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              }`}
              title={recordingVoice ? "Stop voice recording" : "Record voice memo"}
            >
              {recordingVoice ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <textarea
              rows={1}
              value={text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={(e) => {
                if (enterToSend && e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Write a message... (use @ to mention)"
              className="flex-1 resize-none px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <button
              type="button"
              onClick={handleSend}
              className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Poll Modal */}
      {pollOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePoll}
            className="bg-white dark:bg-slate-900 rounded-2xl p-5 w-full max-w-md space-y-3 border border-slate-200 dark:border-slate-800 shadow-2xl"
          >
            <div className="flex justify-between items-center">
              <h4 className="font-bold text-sm">Create Chat Poll</h4>
              <button type="button" onClick={() => setPollOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder="Ask a question..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
            <div className="space-y-1.5">
              {pollOptions.map((opt, idx) => (
                <input
                  key={idx}
                  value={opt}
                  onChange={(e) =>
                    setPollOptions((prev) =>
                      prev.map((o, i) => (i === idx ? e.target.value : o))
                    )
                  }
                  placeholder={`Option ${idx + 1}`}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              ))}
              {pollOptions.length < 6 && (
                <button
                  type="button"
                  onClick={() =>
                    setPollOptions((prev) => [...prev, `Option ${prev.length + 1}`])
                  }
                  className="text-xs text-indigo-600 font-semibold cursor-pointer"
                >
                  + Add Option
                </button>
              )}
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={pollAllowMultiple}
                onChange={(e) => setPollAllowMultiple(e.target.checked)}
              />
              Allow multiple choices
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
              >
                Send Poll
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Forward Modal */}
      {forwardMsg && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 w-full max-w-md space-y-3 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center">
              <h4 className="font-bold text-sm">Forward Message</h4>
              <button type="button" onClick={() => setForwardMsg(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto space-y-1">
              {allConversations
                .filter((c) => c.id !== conversation.id)
                .map((c) => {
                  const checked = forwardTargets.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        setForwardTargets((prev) =>
                          checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                        )
                      }
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer ${
                        checked ? "bg-indigo-50 text-indigo-700 font-semibold" : "hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span>{c.title || "Direct Chat"}</span>
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={forwardTargets.length === 0}
                onClick={handleForwardSubmit}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                Forward
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit History Modal */}
      {historyModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 w-full max-w-md space-y-3 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center">
              <h4 className="font-bold text-sm">Message Edit History</h4>
              <button type="button" onClick={() => setHistoryModal(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-2">
              {historyModal.items.map((h) => (
                <div key={h.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs">
                  <p className="text-[10px] text-slate-400">
                    {new Date(h.editedAt).toLocaleString()}
                  </p>
                  <p>{h.previousContent}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-6 cursor-pointer"
        >
          <img
            src={lightboxUrl}
            alt="Preview"
            className="max-h-full max-w-full rounded-xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
