import React, { useState, useEffect } from "react";
import {
  X,
  Users,
  Image as ImageIcon,
  FileText,
  Pin,
  UserPlus,
  Link2,
  Trash2,
  BellOff,
  Bell,
  Archive,
  ShieldAlert,
  Copy,
  Edit3,
  Download,
  ShieldCheck,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import {
  commService,
  type CommAttachmentView,
  type CommConversationView,
  type CommGroupInviteView,
  type CommMemberView,
  type CommMessageView,
} from "../../../services/chat/commService";
import { useAuth } from "../../../contexts/AuthContext";

interface CommInfoDrawerProps {
  conversation: CommConversationView;
  onUpdated: (conv: CommConversationView) => void;
  onLeftConversation: () => void;
  onBlockUser: (userId: number) => void;
  onSelectMember?: (member: CommMemberView) => void;
  onClose: () => void;
}

export const CommInfoDrawer: React.FC<CommInfoDrawerProps> = ({
  conversation,
  onUpdated,
  onLeftConversation,
  onBlockUser,
  onSelectMember,
  onClose,
}) => {
  const { user } = useAuth();
  const currentUserId = user?.userId ? Number(user.userId) : 0;
  const isGroupAdmin =
    conversation.myRole === "OWNER" || conversation.myRole === "ADMIN";

  const [tab, setTab] = useState<"INFO" | "MEDIA" | "DOCS" | "PINNED">("INFO");
  const [media, setMedia] = useState<CommAttachmentView[]>([]);
  const [docs, setDocs] = useState<CommAttachmentView[]>([]);
  const [pinned, setPinned] = useState<CommMessageView[]>([]);
  const [invite, setInvite] = useState<CommGroupInviteView | null>(null);
  const [editingGroup, setEditingGroup] = useState(false);
  const [editTitle, setEditTitle] = useState(conversation.title || "");
  const [editDesc, setEditDesc] = useState(conversation.description || "");
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [contacts, setContacts] = useState<CommMemberView[]>([]);
  const [memberFilter, setMemberFilter] = useState("");

  useEffect(() => {
    setEditTitle(conversation.title || "");
    setEditDesc(conversation.description || "");
  }, [conversation.id, conversation.title, conversation.description]);

  useEffect(() => {
    if (tab === "MEDIA") {
      commService.getMediaGallery(conversation.id).then(setMedia).catch(() => {});
    } else if (tab === "DOCS") {
      commService.getSharedDocuments(conversation.id).then(setDocs).catch(() => {});
    } else if (tab === "PINNED") {
      commService.listPinned(conversation.id).then(setPinned).catch(() => {});
    }
  }, [tab, conversation.id]);

  const handleSaveDetails = async () => {
    try {
      const updated = await commService.updateConversation(conversation.id, {
        title: editTitle.trim(),
        description: editDesc.trim(),
      });
      onUpdated(updated);
      setEditingGroup(false);
      toast.success("Channel details updated");
    } catch (e: any) {
      toast.error(e?.message || "Failed to update conversation");
    }
  };

  const handleToggleMute = async () => {
    try {
      const updated = await commService.updateMemberSettings(conversation.id, {
        isMuted: !conversation.isMuted,
      });
      onUpdated(updated);
      toast.success(updated.isMuted ? "Muted notifications" : "Notifications unmuted");
    } catch {
      toast.error("Failed to update mute status");
    }
  };

  const handleToggleArchive = async () => {
    try {
      const updated = await commService.updateMemberSettings(conversation.id, {
        isArchived: !conversation.isArchived,
      });
      onUpdated(updated);
      toast.success(updated.isArchived ? "Chat archived" : "Chat unarchived");
    } catch {
      toast.error("Failed to update archive status");
    }
  };

  const handleGenerateInvite = async () => {
    try {
      const created = await commService.createInvite(conversation.id, 25, 72);
      setInvite(created);
      toast.success("Invite link code created");
    } catch (e: any) {
      toast.error(e?.message || "Failed to generate invite");
    }
  };

  const handleOpenAddMember = async () => {
    setAddMemberOpen(true);
    try {
      const existingIds = new Set(conversation.members.map((m) => m.userId));
      const all = await commService.searchContacts("", conversation.communityId ?? undefined);
      setContacts(all.filter((c) => !existingIds.has(c.userId)));
    } catch {
      setContacts([]);
    }
  };

  const handleAddSingleMember = async (uid: number) => {
    try {
      const updated = await commService.addMembers(conversation.id, [uid], "MEMBER");
      onUpdated(updated);
      setContacts((prev) => prev.filter((c) => c.userId !== uid));
      toast.success("Member added");
    } catch (e: any) {
      toast.error(e?.message || "Could not add member");
    }
  };

  const handleRemoveMember = async (uid: number) => {
    try {
      await commService.removeMember(conversation.id, uid);
      if (uid === currentUserId) {
        toast.success("Left group");
        onLeftConversation();
      } else {
        const refreshed = await commService.getConversation(conversation.id);
        onUpdated(refreshed);
        toast.success("Member removed");
      }
    } catch (e: any) {
      toast.error(e?.message || "Action failed");
    }
  };

  const handleDownloadAttachment = async (att: CommAttachmentView) => {
    try {
      const res = await commService.getAuthorizedDownloadUrl(att.id);
      if (res?.url) window.open(res.url, "_blank", "noopener,noreferrer");
    } catch {
      if (att.url) window.open(att.url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <aside className="w-full md:w-80 lg:w-96 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-full">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <span className="font-bold text-sm text-slate-900 dark:text-white">
          {conversation.isGroup ? "Group & Channel Info" : "Contact Details"}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4 text-slate-500" />
        </button>
      </div>

      <div className="grid grid-cols-4 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold">
        {(["INFO", "MEDIA", "DOCS", "PINNED"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`py-2.5 flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
              tab === t
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {t === "INFO" && <Users className="w-3.5 h-3.5" />}
            {t === "MEDIA" && <ImageIcon className="w-3.5 h-3.5" />}
            {t === "DOCS" && <FileText className="w-3.5 h-3.5" />}
            {t === "PINNED" && <Pin className="w-3.5 h-3.5" />}
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {tab === "INFO" && (
          <>
            <div className="text-center space-y-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold text-xl flex items-center justify-center">
                {(conversation.title || "CH").slice(0, 2).toUpperCase()}
              </div>
              {editingGroup ? (
                <div className="space-y-2 text-left">
                  <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <textarea
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingGroup(false)}
                      className="px-2.5 py-1 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveDetails}
                      className="px-2.5 py-1 text-xs rounded-lg bg-indigo-600 text-white cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-center gap-1.5">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {conversation.title || "Direct Chat"}
                    </h4>
                    {conversation.isGroup && isGroupAdmin && (
                      <button
                        type="button"
                        onClick={() => setEditingGroup(true)}
                        className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                        title="Edit info"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {conversation.type.replace(/_/g, " ")} · {conversation.memberCount} member(s)
                  </p>
                  {conversation.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {conversation.description}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleToggleMute}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {conversation.isMuted ? (
                  <>
                    <Bell className="w-3.5 h-3.5 text-emerald-600" /> Unmute
                  </>
                ) : (
                  <>
                    <BellOff className="w-3.5 h-3.5 text-slate-500" /> Mute
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleToggleArchive}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5 text-slate-500" />
                {conversation.isArchived ? "Unarchive" : "Archive"}
              </button>
            </div>

            {conversation.isGroup && isGroupAdmin && (
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleOpenAddMember}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Add Member
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateInvite}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5" /> Invite Code
                  </button>
                </div>
                {invite && (
                  <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-indigo-600 font-semibold">
                        Shareable Invite Code
                      </p>
                      <p className="text-sm font-mono font-bold tracking-widest">
                        {invite.inviteCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(invite.inviteCode);
                        toast.success("Copied invite code");
                      }}
                      className="p-1.5 rounded-lg hover:bg-indigo-100 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-indigo-600" />
                    </button>
                  </div>
                )}
                {addMemberOpen && (
                  <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5 max-h-40 overflow-y-auto">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                      <span>Add community member</span>
                      <button
                        type="button"
                        onClick={() => setAddMemberOpen(false)}
                        className="text-slate-400 cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    {contacts.length === 0 ? (
                      <p className="text-[11px] text-slate-400">No additional members to add.</p>
                    ) : (
                      contacts.map((c) => (
                        <button
                          key={c.userId}
                          type="button"
                          onClick={() => handleAddSingleMember(c.userId)}
                          className="w-full flex items-center justify-between px-2 py-1.5 text-xs rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <span>{c.fullName}</span>
                          <span className="text-indigo-600 font-semibold">+ Add</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  Members ({conversation.members.length})
                </p>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-600">
                  <ShieldCheck className="w-3 h-3" /> Verified Community
                </span>
              </div>
              {conversation.members.length > 4 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={memberFilter}
                    onChange={(e) => setMemberFilter(e.target.value)}
                    placeholder="Search member..."
                    className="w-full pl-8 pr-2.5 py-1.5 text-[11px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                  />
                </div>
              )}
              <div className="space-y-1.5">
                {conversation.members
                  .filter((m) =>
                    !memberFilter.trim()
                      ? true
                      : m.fullName.toLowerCase().includes(memberFilter.toLowerCase()) ||
                        (m.flatNo || "").toLowerCase().includes(memberFilter.toLowerCase())
                  )
                  .map((m) => {
                    const isRoleAdmin = m.role === "OWNER" || m.role === "ADMIN";
                    const isRoleMod = m.role === "MODERATOR";
                    return (
                      <div
                        key={m.userId}
                        className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectMember?.(m)}
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="relative w-8 h-8 rounded-full bg-indigo-500 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {m.fullName.slice(0, 2).toUpperCase()}
                            {m.isOnline && (
                              <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-semibold truncate text-slate-800 dark:text-white">
                                {m.fullName} {m.userId === currentUserId ? "(You)" : ""}
                              </p>
                              {(isRoleAdmin || isRoleMod) && (
                                <span
                                  className={`px-1.5 py-[2px] rounded-full text-[9px] font-bold shrink-0 ${
                                    isRoleAdmin
                                      ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                                      : "bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                                  }`}
                                >
                                  {isRoleAdmin ? "Admin" : "Moderator"}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400 truncate">
                              {m.isOnline ? "● Online" : "Offline"}
                              {m.flatNo ? ` · ${m.flatNo}` : ""}
                            </p>
                          </div>
                        </button>
                        <div className="flex items-center gap-1">
                          {!conversation.isGroup && m.userId !== currentUserId && (
                            <button
                              type="button"
                              onClick={() => onBlockUser(m.userId)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                              title="Block user"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {conversation.isGroup &&
                            m.userId !== currentUserId &&
                            isGroupAdmin && (
                              <button
                                type="button"
                                onClick={() => handleRemoveMember(m.userId)}
                                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                                title="Remove member"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                        </div>
                      </div>
                    );
                  })}
              </div>

              {/* Group Permissions Overview */}
              {conversation.isGroup && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Group Permissions
                  </p>
                  <p>• Posting: {conversation.broadcastOnly ? "Admins & Moderators only" : "Verified group members"}</p>
                  <p>• Privacy: {conversation.scope === "INTER_COMMUNITY" ? "Inter-community verified" : "Verified community members"}</p>
                </div>
              )}

              {conversation.isGroup && (
                <button
                  type="button"
                  onClick={() => handleRemoveMember(currentUserId)}
                  className="w-full py-2 mt-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
                >
                  Leave Group
                </button>
              )}
            </div>
          </>
        )}

        {tab === "MEDIA" && (
          <div className="grid grid-cols-3 gap-2">
            {media.length === 0 ? (
              <p className="col-span-3 text-xs text-slate-400 text-center py-8">
                No shared photos or videos yet.
              </p>
            ) : (
              media.map((att) => (
                <button
                  key={att.id}
                  type="button"
                  onClick={() => handleDownloadAttachment(att)}
                  className="aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  {att.mimeType.startsWith("image/") && (att.thumbnailUrl || att.url) ? (
                    <img
                      src={att.thumbnailUrl || att.url || ""}
                      alt={att.fileName || "Media"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-1 text-[10px] text-slate-500">
                      <ImageIcon className="w-5 h-5 mb-1" />
                      <span className="truncate w-full">{att.fileName || "Video"}</span>
                    </div>
                  )}
                </button>
              ))
            )}
          </div>
        )}

        {tab === "DOCS" && (
          <div className="space-y-2">
            {docs.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                No shared documents in this conversation.
              </p>
            ) : (
              docs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-5 h-5 text-indigo-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">
                        {doc.fileName || "Document"}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {Math.max(1, Math.round((doc.sizeBytes || 0) / 1024))} KB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadAttachment(doc)}
                    className="p-1.5 rounded-lg hover:bg-indigo-50 text-indigo-600 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "PINNED" && (
          <div className="space-y-2">
            {pinned.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                No pinned messages yet.
              </p>
            ) : (
              pinned.map((pm) => (
                <div
                  key={pm.id}
                  className="p-3 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/20 space-y-1"
                >
                  <div className="flex items-center justify-between text-[10px] text-amber-700 dark:text-amber-400 font-semibold">
                    <span>{pm.senderName}</span>
                    <span>#{pm.seqNo}</span>
                  </div>
                  <p className="text-xs text-slate-800 dark:text-slate-100">
                    {pm.content || `[${pm.messageType}]`}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
