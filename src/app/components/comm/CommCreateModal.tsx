import React, { useState, useEffect } from "react";
import { X, Users, Megaphone, Search, Link2, Check, Globe, ShieldCheck, Lock } from "lucide-react";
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
  communityIdOverride?: number;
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
  communityIdOverride,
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
  const [category, setCategory] = useState("General Community");
  const [privacy, setPrivacy] = useState<"PUBLIC" | "PRIVATE" | "INVITE_ONLY">("PUBLIC");
  const [requireApproval, setRequireApproval] = useState(false);
  const [allowInvites, setAllowInvites] = useState(true);
  const [allowMedia, setAllowMedia] = useState(true);
  const [allowPolls, setAllowPolls] = useState(true);
  const [allowMentions, setAllowMentions] = useState(true);
  const [groupStep, setGroupStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [blockFilter, setBlockFilter] = useState("All Blocks / Towers");
  const [adminIds, setAdminIds] = useState<number[]>([]);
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
      setGroupStep(1);
      toast.error("Please enter a group or channel title");
      return;
    }
    setSubmitting(true);
    try {
      const regularIds = selectedIds.filter((id) => !adminIds.includes(id));
      let conv = await commService.createConversation({
        type: groupType,
        scope:
          interCommunity || groupType === "INTER_COMMUNITY"
            ? "INTER_COMMUNITY"
            : "SINGLE_COMMUNITY",
        title: title.trim(),
        description: description.trim() || undefined,
        communityId: communityIdOverride ?? user?.communityId ?? undefined,
        broadcastOnly: broadcastOnly || groupType === "ADMIN_BROADCAST",
        memberUserIds: regularIds,
      });
      if (adminIds.length > 0) {
        conv = await commService.addMembers(conv.id, adminIds, "ADMIN").catch(() => conv);
      }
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
      <div className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full ${tab === "GROUP" ? "max-w-3xl" : "max-w-lg"} shadow-2xl overflow-hidden flex flex-col max-h-[90vh]`}>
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
          <form onSubmit={handleCreateGroup} className="p-4 flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-7 flex flex-col justify-between space-y-4">
              {/* 5-Step Progress Indicator */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    [1, "1. Details"],
                    [2, "2. Community"],
                    [3, "3. Members"],
                    [4, "4. Permissions"],
                    [5, "5. Preview"],
                  ] as const
                ).map(([stepNum, label]) => (
                  <button
                    key={stepNum}
                    type="button"
                    onClick={() => setGroupStep(stepNum)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                      groupStep === stepNum
                        ? "bg-indigo-600 text-white"
                        : groupStep > stepNum
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="space-y-3 flex-1">
                {groupStep === 1 && (
                  <>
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
                          Group Category
                        </label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                        >
                          {[
                            "General Community",
                            "Tower/Block Groups",
                            "Sports & Fitness",
                            "Events & Celebrations",
                            "Parents & Families",
                            "Buy & Sell",
                            "Hobbies & Interests",
                            "Help & Support",
                          ].map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Group Name
                      </label>
                      <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Green Meadows – Morning Yoga"
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Group Description
                      </label>
                      <textarea
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Purpose, community etiquette, or guidelines..."
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </>
                )}

                {groupStep === 2 && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Community &amp; Tower / Block Scope
                      </label>
                      <select
                        value={blockFilter}
                        onChange={(e) => setBlockFilter(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      >
                        <option value="All Blocks / Towers">All Blocks / Towers</option>
                        <option value="Tower A">Tower A</option>
                        <option value="Tower B">Tower B</option>
                        <option value="Tower C">Tower C</option>
                        <option value="Tower D">Tower D</option>
                        <option value="Sports & Clubhouse Circle">Sports &amp; Clubhouse Circle</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Group Visibility &amp; Privacy
                      </label>
                      <select
                        value={privacy}
                        onChange={(e) => setPrivacy(e.target.value as "PUBLIC" | "PRIVATE" | "INVITE_ONLY")}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      >
                        <option value="PUBLIC">Public within community</option>
                        <option value="PRIVATE">Private (approval required)</option>
                        <option value="INVITE_ONLY">Invite only</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={interCommunity}
                        onChange={(e) => setInterCommunity(e.target.checked)}
                        className="accent-indigo-600"
                      />
                      <Globe className="w-4 h-4 text-teal-600" />
                      Allow verified members from linked partner communities
                    </label>
                  </div>
                )}

                {groupStep === 3 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Select Verified Members ({selectedIds.length}) &amp; Co-Admins ({adminIds.length})
                      </span>
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search members..."
                        className="px-2.5 py-1 text-[11px] rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div className="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl p-1.5 space-y-1">
                      {contacts.map((c) => {
                        const selected = selectedIds.includes(c.userId);
                        const isCoAdmin = adminIds.includes(c.userId);
                        return (
                          <div
                            key={c.userId}
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs ${
                              selected
                                ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300"
                                : "hover:bg-slate-50 dark:hover:bg-slate-800"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleMember(c.userId)}
                              className="flex-1 text-left cursor-pointer flex items-center gap-2"
                            >
                              {selected && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                              <span>
                                {c.fullName} {c.flatNo ? `(${c.flatNo})` : ""}
                              </span>
                            </button>
                            {selected && (
                              <button
                                type="button"
                                onClick={() =>
                                  setAdminIds((prev) =>
                                    isCoAdmin ? prev.filter((id) => id !== c.userId) : [...prev, c.userId]
                                  )
                                }
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                                  isCoAdmin
                                    ? "bg-indigo-600 text-white"
                                    : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600"
                                }`}
                              >
                                {isCoAdmin ? "Admin ★" : "Make Admin"}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {groupStep === 4 && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Messaging &amp; Membership Permissions
                    </p>
                    <div className="space-y-2">
                      {[
                        { checked: requireApproval, setter: setRequireApproval, label: "Admin approval required to join" },
                        { checked: broadcastOnly, setter: setBroadcastOnly, label: "Only admins can send messages" },
                        { checked: allowInvites, setter: setAllowInvites, label: "Allow members to invite others" },
                        { checked: allowMedia, setter: setAllowMedia, label: "Allow photo, video & document sharing" },
                        { checked: allowPolls, setter: setAllowPolls, label: "Allow interactive group polls" },
                        { checked: allowMentions, setter: setAllowMentions, label: "Allow @member mentions" },
                      ].map(({ checked, setter, label }) => (
                        <label key={label} className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => setter(e.target.checked)}
                            className="accent-indigo-600 w-4 h-4"
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {groupStep === 5 && (
                  <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-2 text-xs">
                    <p className="font-bold text-indigo-700 dark:text-indigo-300">
                      Ready to Create Your Community Group
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      <strong>Name:</strong> {title.trim() || "(Enter group name in Step 1)"}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      <strong>Scope:</strong> {blockFilter} · {privacy} {interCommunity ? "· Inter-Community" : ""}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      <strong>Members:</strong> {selectedIds.length + 1} member(s) · {adminIds.length + 1} admin(s)
                    </p>
                  </div>
                )}
              </div>

              {/* Wizard Footer Actions */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => (groupStep > 1 ? setGroupStep((s) => (s - 1) as 1 | 2 | 3 | 4 | 5) : onClose())}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 cursor-pointer"
                >
                  {groupStep > 1 ? "Back" : "Cancel"}
                </button>
                <div className="flex items-center gap-2">
                  {groupStep < 5 ? (
                    <button
                      type="button"
                      onClick={() => setGroupStep((s) => (s + 1) as 1 | 2 | 3 | 4 | 5)}
                      className="px-5 py-2 text-xs font-bold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                    >
                      Next Step
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2 text-xs font-bold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                    >
                      {submitting ? "Creating..." : "Create Group"}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Live Group Preview */}
            <div className="md:col-span-5 space-y-3 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 pt-4 md:pt-0 md:pl-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-teal-600">
                Live Group Preview
              </p>
              <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/60 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                    {(title.trim() || "GM").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-teal-700 dark:text-teal-400">
                      {category} · {blockFilter}
                    </p>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {title.trim() || "Green Meadows – New Group"}
                    </h4>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {description.trim() || "Verified residents group for coordination, updates, and discussions."}
                </p>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    <ShieldCheck className="w-3 h-3" /> Verified Community
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    <Lock className="w-3 h-3" />{" "}
                    {privacy === "PUBLIC" ? "Public in community" : privacy === "PRIVATE" ? "Private" : "Invite only"}
                  </span>
                  {broadcastOnly && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                      <Megaphone className="w-3 h-3" /> Admins post only
                    </span>
                  )}
                  {interCommunity && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 text-teal-700">
                      <Globe className="w-3 h-3" /> Inter-community
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  {selectedIds.length + 1} initial member(s) · {allowMedia ? "Media ON" : "Media OFF"} · {allowPolls ? "Polls ON" : "Polls OFF"}
                </p>
              </div>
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
