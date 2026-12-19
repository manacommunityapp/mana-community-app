import React, { useState, useEffect } from "react";
import {
  Search,
  ShieldCheck,
  MessageSquare,
  Building2,
  Briefcase,
  Users,
  Lock,
} from "lucide-react";
import {
  commService,
  type CommConversationView,
  type CommMemberView,
} from "../../../services/chat/commService";

interface CommMemberDirectoryViewProps {
  communityId?: number | null;
  communityName?: string;
  conversations: CommConversationView[];
  onStartDirectMessage: (userId: number) => void;
  onSelectMemberProfile: (member: CommMemberView) => void;
}

export const CommMemberDirectoryView: React.FC<CommMemberDirectoryViewProps> = ({
  communityId,
  communityName = "Green Meadows Community",
  conversations,
  onStartDirectMessage,
  onSelectMemberProfile,
}) => {
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [towerFilter, setTowerFilter] = useState<string>("ALL");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [members, setMembers] = useState<CommMemberView[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    commService
      .searchContacts(query, communityId ?? undefined)
      .then((list) => {
        if (active) setMembers(list);
      })
      .catch(() => {
        if (active) setMembers([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, communityId]);

  const towers = Array.from(
    new Set(
      members
        .map((m) => (m.flatNo ? m.flatNo.split("-")[0]?.trim() : ""))
        .filter(Boolean)
    )
  );

  const roles = Array.from(new Set(members.map((m) => m.role).filter(Boolean)));

  const filtered = members.filter((m) => {
    if (onlineOnly && !m.isOnline) return false;
    if (roleFilter !== "ALL" && m.role !== roleFilter) return false;
    if (towerFilter !== "ALL" && !(m.flatNo || "").startsWith(towerFilter)) return false;
    return true;
  });

  return (
    <div className="flex-1 flex flex-col bg-slate-50/70 dark:bg-slate-950/30 overflow-y-auto p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Community Member Directory
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Verified residents, committee leads, and sports coordinators in {communityName}. Privacy settings apply.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-indigo-600 self-start">
          <Users className="w-4 h-4" />
          {filtered.length} Verified Member(s)
        </span>
      </div>

      {/* Filters Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, block/flat..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>

        <select
          value={towerFilter}
          onChange={(e) => setTowerFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
        >
          <option value="ALL">All Blocks / Towers</option>
          {towers.map((t) => (
            <option key={t} value={t}>
              Block / Unit: {t}
            </option>
          ))}
        </select>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
        >
          <option value="ALL">All Roles</option>
          {roles.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer px-2">
          <input
            type="checkbox"
            checked={onlineOnly}
            onChange={(e) => setOnlineOnly(e.target.checked)}
            className="accent-indigo-600 w-4 h-4"
          />
          Online members only
        </label>
      </div>

      {/* Directory Grid */}
      {loading ? (
        <p className="text-xs text-slate-400 py-10 text-center">
          Loading verified community directory...
        </p>
      ) : filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-1.5">
          <Users className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            No matching community members found
          </p>
          <p className="text-xs text-slate-500">
            Try clearing block, role, or online filters to see more members.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((m) => {
            const mutualCount = conversations.filter(
              (c) => c.isGroup && c.members.some((mb) => mb.userId === m.userId)
            ).length;
            return (
              <div
                key={m.userId}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3 hover:border-indigo-300 dark:hover:border-indigo-700 transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectMemberProfile(m)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                  >
                    <div className="relative w-12 h-12 rounded-2xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {m.fullName.slice(0, 2).toUpperCase()}
                      {m.isOnline && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate hover:text-indigo-600">
                        {m.fullName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                        <Building2 className="w-3 h-3 text-teal-600 shrink-0" />
                        {m.flatNo || "Verified Resident"}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
                        <Briefcase className="w-3 h-3 shrink-0" />
                        {m.role || "MEMBER"} · {mutualCount} mutual group(s)
                      </p>
                    </div>
                  </button>
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold shrink-0">
                    <ShieldCheck className="w-3 h-3" /> Verified
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span
                    className={`text-[11px] font-semibold ${
                      m.isOnline ? "text-emerald-600" : "text-slate-400"
                    }`}
                  >
                    {m.isOnline ? "● Online now" : "Privacy / Offline"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectMemberProfile(m)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartDirectMessage(m.userId)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3" /> Message
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const CommPermissionDeniedState: React.FC<{
  title?: string;
  description?: string;
  onAction?: () => void;
  actionLabel?: string;
}> = ({
  title = "Restricted Community Space",
  description = "You do not have permission to post or modify settings in this channel. Contact a community admin to request access.",
  onAction,
  actionLabel = "Back to Overview",
}) => (
  <div className="flex-1 flex items-center justify-center p-8 bg-slate-50/70 dark:bg-slate-950/30">
    <div className="max-w-md w-full p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3 shadow-xs">
      <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center mx-auto">
        <Lock className="w-6 h-6" />
      </div>
      <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
      {onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  </div>
);
