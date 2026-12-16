import React, { useState, useEffect } from "react";
import {
  Megaphone,
  ShieldAlert,
  Activity,
  Users,
  Send,
  CheckCircle2,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import {
  commService,
  type CommAdminOverview,
  type CommReportStatus,
} from "../../../services/chat/commService";
import { useAuth } from "../../../contexts/AuthContext";

export const CommAdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [overview, setOverview] = useState<CommAdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [channelTitle, setChannelTitle] = useState("Community Announcements");
  const [broadcastContent, setBroadcastContent] = useState("");
  const [interCommunity, setInterCommunity] = useState(false);
  const [sending, setSending] = useState(false);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const data = await commService.getAdminOverview(user?.communityId ?? undefined);
      setOverview(data);
    } catch {
      toast.error("Failed to load communication metrics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [user?.communityId]);

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastContent.trim()) return;
    setSending(true);
    try {
      await commService.sendAdminBroadcast({
        communityId: user?.communityId ?? undefined,
        channelTitle: channelTitle.trim() || "Community Announcements",
        content: broadcastContent.trim(),
        interCommunity,
      });
      toast.success("Official announcement broadcast dispatched");
      setBroadcastContent("");
      loadOverview();
    } catch (e: any) {
      toast.error(e?.message || "Failed to send broadcast");
    } finally {
      setSending(false);
    }
  };

  const handleReview = async (
    reportId: string,
    status: CommReportStatus,
    deleteMessage: boolean
  ) => {
    try {
      await commService.reviewAdminReport(reportId, {
        status,
        deleteMessage,
        resolutionNotes: deleteMessage
          ? "Content removed by moderator"
          : `Reviewed: ${status}`,
      });
      toast.success("Moderation action applied");
      loadOverview();
    } catch {
      toast.error("Action failed");
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Admin Communication &amp; Moderation Console
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitor real-time WebSocket capacity, dispatch official broadcast channels, and moderate reported messages.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total Conversations", val: overview?.totalConversations ?? 0, icon: Users },
          { label: "Broadcast Channels", val: overview?.activeBroadcastChannels ?? 0, icon: Megaphone },
          { label: "Open Reports", val: overview?.openReports ?? 0, icon: ShieldAlert },
          { label: "Active WS Connections", val: overview?.activeWsConnections ?? 0, icon: Activity },
          { label: "Push Device Sessions", val: overview?.activeDevices ?? 0, icon: Activity },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs"
          >
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold">{kpi.label}</span>
              <kpi.icon className="w-4 h-4 text-indigo-500" />
            </div>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {kpi.val}
            </p>
          </div>
        ))}
      </div>

      {/* Broadcast Composer */}
      <form
        onSubmit={handleBroadcast}
        className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-amber-500" />
          <h2 className="font-bold text-sm">Dispatch Official Broadcast Channel</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            value={channelTitle}
            onChange={(e) => setChannelTitle(e.target.value)}
            placeholder="Channel Title"
            className="px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
          />
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={interCommunity}
              onChange={(e) => setInterCommunity(e.target.checked)}
            />
            Inter-Community Broadcast Scope
          </label>
        </div>
        <textarea
          rows={3}
          value={broadcastContent}
          onChange={(e) => setBroadcastContent(e.target.value)}
          placeholder="Write official notice or emergency update for all residents..."
          className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={sending || !broadcastContent.trim()}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {sending ? "Broadcasting..." : "Publish Broadcast"}
          </button>
        </div>
      </form>

      {/* Moderation Reports Queue */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <h2 className="font-bold text-sm flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-rose-500" />
          Reported Messages Queue
        </h2>
        {!overview?.recentReports?.length ? (
          <p className="text-xs text-slate-400 py-6 text-center">
            No reported messages waiting for moderation.
          </p>
        ) : (
          <div className="space-y-2.5">
            {overview.recentReports.map((rep) => (
              <div
                key={rep.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[10px]">
                      {rep.reasonCode}
                    </span>
                    <span className="font-semibold">{rep.status}</span>
                    <span className="text-slate-400">
                      by {rep.reporterName} · {new Date(rep.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-800 dark:text-slate-200">
                    &ldquo;{rep.messageContent || "(media message)"}&rdquo;
                  </p>
                  {rep.details && (
                    <p className="text-[11px] text-slate-500">{rep.details}</p>
                  )}
                </div>
                {rep.status === "OPEN" && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleReview(rep.id, "DISMISSED", false)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Dismiss
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReview(rep.id, "RESOLVED", true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove Message
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
