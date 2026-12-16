import React, { useState, useEffect } from "react";
import { X, Users, Megaphone, Search, Link2, Check, Globe } from "lucide-react";
import { toast } from "sonner";
import {
  commService,
  type CommConversationType,
  type CommConversationView,
  type CommMemberView,
} from "../../../services/chat/commService";
import { useAuth } from "../../../contexts/AuthContext";

interface CommCreateModalProps {
  initialMode?: "DIRECT" | "GROUP" | "CHANNEL" | "JOIN_INVITE";
  onCreated: (conv: CommConversationView) => void;
  onClose: () => void;
}

const CONVERSATION_TYPES: { value: CommConversationType; label: string }[] = [
  { value: "GROUP", label: "General Group" },
  { value: "COMMUNITY", label: "Community Group" },
  { value: "SCHOOL_GROUP", label: "School & College Group" },
  { value: "SPORTS_GROUP", label: "Sports & Tournament Group" },
  { value: "EVENT_GROUP", label: "Event Group" },
  { value: "VENDOR_CUSTOMER", label: "Vendor / Customer Thread" },
  { value: "ADMIN_BROADCAST", label: "Admin Broadcast Channel" },
  { value: "INTER_COMMUNITY", label: "Inter-Community Thread" },
];

export const CommCreateModal: React.FC<CommCreateModalProps> = ({
  initialMode = "DIRECT",
  onCreated,
  onClose,
}) => {
  const { user, isAnyAdmin } = useAuth();
  const [tab, setTab] = useState<"DIRECT" | "GROUP" | "JOIN_INVITE">(
    initialMode === "CHANNEL" ? "GROUP" : initialMode
  );
  const [groupType, setGroupType] = useState<CommConversationType>(
    initialMode === "CHANNEL" ? "ADMIN_BROADCAST" : "GROUP"
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [broadcastOnly, setBroadcastOnly] = useState(initialMode === "CHANNEL");
  const [interCommunity, setInterCommunity] = useState(false);
  const [inviteCode, setInviteCode] = useState("");

  const [query, setQuery] = useState("");
  const [contacts, setContacts] = useState<CommMemberView[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingContacts(true);
    commService
      .searchContacts(query, user?.communityId ?? undefined)
      .then((list) => {
        if (active) setContacts(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingContacts(false);
      });
    return () => {
      active = false;
    };
  }, [query, user?.communityId]);

  const toggleMember = (uid: number) => {
    setSelectedIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleStartDirect = async (targetUserId: number) => {
    setSubmitting(true);
    try {
      const conv = await commService.startDirect(targetUserId);
      onCreated(conv);
    } catch (err: any) {
      toast.error(err?.message || "Could not start direct conversation");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter a group or channel title");
      return;
    }
    setSubmitting(true);
    try {
      const conv = await commService.createConversation({
        type: groupType,
        scope:
          interCommunity || groupType === "INTER_COMMUNITY"
            ? "INTER_COMMUNITY"
            : "SINGLE_COMMUNITY",
        title: title.trim(),
        description: description.trim() || undefined,
        communityId: user?.communityId ?? undefined,
        broadcastOnly: broadcastOnly || groupType === "ADMIN_BROADCAST",
        memberUserIds: selectedIds,
      });
      toast.success("Conversation created");
      onCreated(conv);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create group");
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setSubmitting(true);
    try {
      const conv = await commService.joinByInvite(inviteCode.trim());
      toast.success(`Joined ${conv.title || "conversation"}`);
      onCreated(conv);
    } catch (err: any) {
      toast.error(err?.message || "Invalid or expired invite code");
    } finally {
      setSubmitting(false);
    }
  };

  const availableTypes = isAnyAdmin
    ? CONVERSATION_TYPES
    : CONVERSATION_TYPES.filter((t) => t.value !== "ADMIN_BROADCAST");

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            New Conversation
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex border-b border-slate-200 dark:border-slate-800 px-4 gap-2 pt-2 bg-slate-50/70 dark:bg-slate-900/60">
          <button
            type="button"
            onClick={() => setTab("DIRECT")}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition cursor-pointer ${
              tab === "DIRECT"
                ? "border-indigo-600 text-indigo-600 bg-white dark:bg-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            Direct Message
          </button>
          <button
            type="button"
            onClick={() => setTab("GROUP")}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              tab === "GROUP"
                ? "border-indigo-600 text-indigo-600 bg-white dark:bg-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Group / Channel
          </button>
          <button
            type="button"
            onClick={() => setTab("JOIN_INVITE")}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              tab === "JOIN_INVITE"
                ? "border-indigo-600 text-indigo-600 bg-white dark:bg-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Link2 className="w-3.5 h-3.5" /> Join via Invite
          </button>
        </div>

        {tab === "DIRECT" && (
          <div className="p-4 flex-1 overflow-y-auto space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search residents by name or block/flat..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
            {loadingContacts ? (
              <p className="text-xs text-slate-400 text-center py-6">Loading contacts...</p>
            ) : contacts.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No matching members found.</p>
            ) : (
              <div className="space-y-1">
                {contacts.map((c) => (
                  <button
                    key={c.userId}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleStartDirect(c.userId)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative w-9 h-9 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                        {c.fullName.slice(0, 2).toUpperCase()}
                        {c.isOnline && (
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {c.fullName}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {[c.flatNo, c.role].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-indigo-600">Message</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "GROUP" && (
          <form onSubmit={handleCreateGroup} className="p-4 flex-1 overflow-y-auto space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Conversation Type
                </label>
                <select
                  value={groupType}
                  onChange={(e) => {
                    const v = e.target.value as CommConversationType;
                    setGroupType(v);
                    if (v === "ADMIN_BROADCAST") setBroadcastOnly(true);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  {availableTypes.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Title
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Tower A Residents, Cricket Squad"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Description
              </label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Purpose or guidelines..."
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={broadcastOnly}
                  onChange={(e) => setBroadcastOnly(e.target.checked)}
                />
                <Megaphone className="w-3.5 h-3.5 text-amber-500" />
                Broadcast / Announcement Only
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={interCommunity}
                  onChange={(e) => setInterCommunity(e.target.checked)}
                />
                <Globe className="w-3.5 h-3.5 text-indigo-500" />
                Inter-Community Scope
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-slate-500">
                  Add Members ({selectedIds.length} selected)
                </span>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter contacts..."
                  className="px-2.5 py-1 text-[11px] rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div className="max-h-40 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl p-1.5 space-y-1">
                {contacts.map((c) => {
                  const selected = selectedIds.includes(c.userId);
                  return (
                    <button
                      key={c.userId}
                      type="button"
                      onClick={() => toggleMember(c.userId)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left text-xs cursor-pointer ${
                        selected
                          ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span>
                        {c.fullName} {c.flatNo ? `(${c.flatNo})` : ""}
                      </span>
                      {selected && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Creating..." : "Create"}
              </button>
            </div>
          </form>
        )}

        {tab === "JOIN_INVITE" && (
          <form onSubmit={handleJoinInvite} className="p-5 space-y-4">
            <p className="text-xs text-slate-500">
              Enter the 10-character group invitation code shared by an admin or member.
            </p>
            <input
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="e.g. A7K9P2QX4M"
              className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest uppercase rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !inviteCode.trim()}
                className="px-5 py-2 text-xs font-semibold rounded-xl bg-indigo-600 text-white disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Joining..." : "Join Group"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
