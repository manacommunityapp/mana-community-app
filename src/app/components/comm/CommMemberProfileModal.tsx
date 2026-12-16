import React from "react";
import {
  X,
  ShieldCheck,
  Building2,
  Users,
  MessageSquare,
  UserPlus,
  ShieldBan,
  Flag,
  Briefcase,
} from "lucide-react";
import type { CommConversationView, CommMemberView } from "../../../services/chat/commService";

interface CommMemberProfileModalProps {
  member: CommMemberView;
  communityName?: string;
  allConversations: CommConversationView[];
  canAddToGroup?: boolean;
  onSendMessage: (userId: number) => void;
  onAddToGroup?: (userId: number) => void;
  onBlockMember: (userId: number) => void;
  onReportMember?: (userId: number, fullName: string) => void;
  onClose: () => void;
}

export const CommMemberProfileModal: React.FC<CommMemberProfileModalProps> = ({
  member,
  communityName = "Green Meadows Community",
  allConversations,
  canAddToGroup,
  onSendMessage,
  onAddToGroup,
  onBlockMember,
  onReportMember,
  onClose,
}) => {
  const mutualGroups = allConversations.filter(
    (c) => c.isGroup && c.members.some((m) => m.userId === member.userId)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-20 bg-gradient-to-r from-indigo-700 via-indigo-600 to-teal-600 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close member profile"
            className="absolute top-3 right-3 p-1.5 rounded-xl bg-black/25 hover:bg-black/40 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pb-6 -mt-9 space-y-4">
          <div className="flex items-end justify-between">
            <div className="relative w-[72px] h-[72px] rounded-2xl bg-indigo-600 text-white font-extrabold text-xl flex items-center justify-center ring-4 ring-white dark:ring-slate-900 shadow-md">
              {member.fullName.slice(0, 2).toUpperCase()}
              {member.isOnline && (
                <span
                  title="Online"
                  className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"
                />
              )}
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold border border-indigo-200 dark:border-indigo-800">
              <ShieldCheck className="w-3.5 h-3.5" /> Verified Member
            </span>
          </div>

          <div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {member.fullName}
            </h3>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
              <Building2 className="w-3.5 h-3.5 text-teal-600" />
              {communityName}
              {member.flatNo ? ` · ${member.flatNo}` : ""}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                <Briefcase className="w-3 h-3 inline mr-1 text-indigo-500" />
                {member.role || "RESIDENT"}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                  member.isOnline
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                {member.isOnline
                  ? "● Online now"
                  : member.lastSeenAt
                  ? `Last seen ${new Date(member.lastSeenAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`
                  : "Privacy restricted / Offline"}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Mutual Community Groups ({mutualGroups.length})
            </p>
            {mutualGroups.length === 0 ? (
              <p className="text-xs text-slate-500">Same verified community network</p>
            ) : (
              <div className="space-y-1 max-h-24 overflow-y-auto">
                {mutualGroups.slice(0, 4).map((g) => (
                  <p key={g.id} className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                    • {g.title || "Community Group"}
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onSendMessage(member.userId);
                onClose();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" /> Send Direct Message
            </button>

            <div className="grid grid-cols-2 gap-2">
              {canAddToGroup && onAddToGroup && (
                <button
                  type="button"
                  onClick={() => {
                    onAddToGroup(member.userId);
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add to Group
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onBlockMember(member.userId);
                  onClose();
                }}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 text-xs font-semibold cursor-pointer"
              >
                <ShieldBan className="w-3.5 h-3.5" /> Block
              </button>
              {onReportMember && (
                <button
                  type="button"
                  onClick={() => {
                    onReportMember(member.userId, member.fullName);
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" /> Report
                </button>
              )}
            </div>
          </div>

          <p className="text-[10px] text-slate-400 text-center">
            Contact details honor community member visibility &amp; privacy preferences.
          </p>
        </div>
      </div>
    </div>
  );
};
