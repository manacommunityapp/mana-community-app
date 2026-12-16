import React from "react";
import {
  MessageSquarePlus,
  Compass,
  ShieldCheck,
  Users,
  Megaphone,
  Sparkles,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import type { CommConversationView } from "../../../services/chat/commService";

interface CommWelcomeOverviewProps {
  communityName?: string;
  userName?: string;
  conversations: CommConversationView[];
  onStartConversation: () => void;
  onExploreGroups: () => void;
  onOpenAnnouncements: () => void;
  onSelectConversation: (conversationId: string) => void;
}

export const CommWelcomeOverview: React.FC<CommWelcomeOverviewProps> = ({
  communityName = "Green Meadows Community",
  userName = "Resident",
  conversations,
  onStartConversation,
  onExploreGroups,
  onOpenAnnouncements,
  onSelectConversation,
}) => {
  const groupCount = conversations.filter((c) => c.isGroup && c.type !== "ADMIN_BROADCAST").length;
  const unreadTotal = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  const broadcastCount = conversations.filter((c) => c.type === "ADMIN_BROADCAST").length;
  const recentTop = conversations.slice(0, 3);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-10 bg-slate-50/70 dark:bg-slate-950/40 overflow-y-auto">
      <div className="w-full max-w-2xl space-y-6 text-center">
        {/* Minimal Community Illustration Cluster */}
        <div className="inline-flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-indigo-50/90 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900/60 shadow-xs">
          <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shadow-xs">
            MC
          </div>
          <div className="w-11 h-11 rounded-2xl bg-violet-600 text-white font-bold text-sm flex items-center justify-center shadow-xs">
            <Users className="w-5 h-5" />
          </div>
          <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white font-bold text-sm flex items-center justify-center shadow-xs">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-3.5 h-3.5" />
            Verified Communication · {communityName}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Stay connected with your community.
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
            Welcome back, <span className="font-semibold text-slate-700 dark:text-slate-200">{userName}</span>.
            Chat, share updates, vote on group polls, and stay connected with verified members.
          </p>
        </div>

        {/* Primary Welcome CTAs */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStartConversation}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4" />
            Start a Conversation
          </button>
          <button
            type="button"
            onClick={onExploreGroups}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold transition cursor-pointer"
          >
            <Compass className="w-4 h-4 text-teal-600" />
            Explore Community Groups
          </button>
        </div>

        {/* Summary Snapshot Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-2">
          <button
            type="button"
            onClick={onExploreGroups}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1">
              <span>Community Groups</span>
              <Users className="w-4 h-4 text-indigo-600" />
            </div>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white">{groupCount}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Active verified circles</p>
          </button>

          <button
            type="button"
            onClick={onOpenAnnouncements}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-300 dark:hover:border-teal-700 transition cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1">
              <span>Announcements</span>
              <Megaphone className="w-4 h-4 text-teal-600" />
            </div>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white">{broadcastCount}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Official association notices</p>
          </button>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1">
              <span>Unread Messages</span>
              <ShieldCheck className="w-4 h-4 text-violet-600" />
            </div>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white">{unreadTotal}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Select a chat to catch up</p>
          </div>
        </div>

        {/* Quick Resume Threads */}
        {recentTop.length > 0 && (
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Jump Back Into Recent Conversations
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {recentTop.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 border border-slate-200/70 dark:border-slate-700 text-left transition cursor-pointer"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {conv.title || conv.directPeer?.fullName || "Direct Chat"}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {conv.lastMessagePreview || `${conv.memberCount} member(s)`}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const CommLoadingSkeleton: React.FC = () => (
  <div className="space-y-2 p-2" aria-label="Loading conversations">
    {[1, 2, 3, 4, 5].map((n) => (
      <div
        key={n}
        className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800 animate-pulse"
      >
        <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-2.5 w-1/2 rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
      </div>
    ))}
  </div>
);

export const CommErrorState: React.FC<{ message?: string; onRetry: () => void }> = ({
  message = "Could not load conversations right now.",
  onRetry,
}) => (
  <div className="p-5 m-2 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-center space-y-2">
    <AlertCircle className="w-6 h-6 text-rose-600 mx-auto" />
    <p className="text-xs font-bold text-rose-800 dark:text-rose-200">{message}</p>
    <button
      type="button"
      onClick={onRetry}
      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
    >
      <RefreshCw className="w-3.5 h-3.5" /> Retry
    </button>
  </div>
);
