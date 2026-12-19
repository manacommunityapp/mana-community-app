import React, { useState, useEffect } from "react";
import {
  X,
  Star,
  ShieldBan,
  Settings,
  Bell,
  Flag,
  Check,
  Unlock,
} from "lucide-react";
import { toast } from "sonner";
import {
  commService,
  type CommBlockedUserView,
  type CommMessageView,
  type CommUserPreferenceDto,
} from "../../../services/chat/commService";
import { NotificationPreferenceCenter } from "../notification/NotificationPreferenceCenter";

interface CommSettingsModalProps {
  initialTab?: "SETTINGS" | "NOTIFICATIONS" | "BLOCKED" | "STARRED";
  onJumpToMessage?: (conversationId: string) => void;
  onClose: () => void;
}

export const CommSettingsModal: React.FC<CommSettingsModalProps> = ({
  initialTab = "SETTINGS",
  onJumpToMessage,
  onClose,
}) => {
  const [tab, setTab] = useState(initialTab);
  const [prefs, setPrefs] = useState<CommUserPreferenceDto>({
    showOnlineStatus: true,
    showLastSeen: true,
    sendReadReceipts: true,
    mediaAutoDownload: true,
    enterToSend: true,
    quietHoursEnabled: false,
    quietStart: "22:00",
    quietEnd: "07:00",
    allowNonContactDm: true,
  });
  const [blocked, setBlocked] = useState<CommBlockedUserView[]>([]);
  const [starred, setStarred] = useState<CommMessageView[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (tab === "SETTINGS") {
      commService.getPreferences().then(setPrefs).catch(() => {});
    } else if (tab === "BLOCKED") {
      commService.listBlockedUsers().then(setBlocked).catch(() => {});
    } else if (tab === "STARRED") {
      commService.listStarred().then(setStarred).catch(() => {});
    }
  }, [tab]);

  const handleSavePrefs = async () => {
    setSaving(true);
    try {
      const updated = await commService.updatePreferences(prefs);
      setPrefs(updated);
      toast.success("Chat privacy and composer settings saved");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleUnblock = async (userId: number) => {
    try {
      await commService.unblockUser(userId);
      setBlocked((prev) => prev.filter((b) => b.blockedUserId !== userId));
      toast.success("User unblocked");
    } catch {
      toast.error("Could not unblock user");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 overflow-x-auto">
            {(
              [
                { id: "SETTINGS", label: "Chat Privacy & Settings", icon: Settings },
                { id: "NOTIFICATIONS", label: "Notification Preferences", icon: Bell },
                { id: "BLOCKED", label: "Blocked Users", icon: ShieldBan },
                { id: "STARRED", label: "Starred Messages", icon: Star },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  tab === t.id
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <t.icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === "SETTINGS" && (
            <div className="max-w-xl mx-auto space-y-4">
              {(
                [
                  ["showOnlineStatus", "Show Online Status", "Allow neighbors to see when you are active"],
                  ["showLastSeen", "Show Last Seen Timestamp", "Share last active time in direct chats"],
                  ["sendReadReceipts", "Send Read Receipts (Blue Ticks)", "Let senders see when messages were read"],
                  ["mediaAutoDownload", "Auto-download Photos & Voice Notes", "Automatically cache media attachments"],
                  ["enterToSend", "Press Enter to Send", "Press Shift+Enter for a newline"],
                  ["allowNonContactDm", "Allow Inter-Community DMs", "Allow verified residents from linked communities to DM you"],
                ] as const
              ).map(([field, title, desc]) => (
                <label
                  key={field}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">{title}</p>
                    <p className="text-[11px] text-slate-400">{desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs[field])}
                    onChange={(e) => setPrefs((p) => ({ ...p, [field]: e.target.checked }))}
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>
              ))}

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Chat Quiet Hours (DND)
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Suppress non-mention chat push alerts during sleep hours
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.quietHoursEnabled}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, quietHoursEnabled: e.target.checked }))
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>
                {prefs.quietHoursEnabled && (
                  <div className="flex items-center gap-3 pt-1">
                    <div className="flex-1">
                      <span className="text-[10px] text-slate-400 block mb-1">Start</span>
                      <input
                        type="time"
                        value={prefs.quietStart || "22:00"}
                        onChange={(e) => setPrefs((p) => ({ ...p, quietStart: e.target.value }))}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      />
                    </div>
                    <div className="flex-1">
                      <span className="text-[10px] text-slate-400 block mb-1">End</span>
                      <input
                        type="time"
                        value={prefs.quietEnd || "07:00"}
                        onChange={(e) => setPrefs((p) => ({ ...p, quietEnd: e.target.value }))}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSavePrefs}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  {saving ? "Saving..." : "Save Chat Preferences"}
                </button>
              </div>
            </div>
          )}

          {tab === "NOTIFICATIONS" && <NotificationPreferenceCenter />}

          {tab === "BLOCKED" && (
            <div className="max-w-lg mx-auto space-y-2">
              {blocked.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-10">
                  You have not blocked any users.
                </p>
              ) : (
                blocked.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800"
                  >
                    <div>
                      <p className="text-xs font-bold">{b.fullName}</p>
                      {b.reason && <p className="text-[11px] text-slate-400">{b.reason}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUnblock(b.blockedUserId)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" /> Unblock
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "STARRED" && (
            <div className="max-w-2xl mx-auto space-y-2.5">
              {starred.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-10">
                  No starred messages yet. Star important receipts, gate passes, or notices to save them here.
                </p>
              ) : (
                starred.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {m.senderName}
                      </span>
                      <div className="flex items-center gap-2">
                        <span>{new Date(m.createdAt).toLocaleString()}</span>
                        {onJumpToMessage && (
                          <button
                            type="button"
                            onClick={() => {
                              onJumpToMessage(m.conversationId);
                              onClose();
                            }}
                            className="text-indigo-600 font-semibold cursor-pointer"
                          >
                            Open chat
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-800 dark:text-slate-100">
                      {m.content || `[${m.messageType}]`}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface ReportMessageModalProps {
  messageId: string;
  onClose: () => void;
}

export const ReportMessageModal: React.FC<ReportMessageModalProps> = ({
  messageId,
  onClose,
}) => {
  const [reasonCode, setReasonCode] = useState("SPAM");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await commService.reportMessage(messageId, reasonCode, details.trim());
      toast.success("Message reported to community moderators");
      onClose();
    } catch {
      toast.error("Could not submit report");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-rose-500" />
            <h3 className="font-bold text-sm">Report Message</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 cursor-pointer">
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Reason
          </label>
          <select
            value={reasonCode}
            onChange={(e) => setReasonCode(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
          >
            <option value="SPAM">Spam or Unsolicited Promotion</option>
            <option value="HARASSMENT">Abusive or Harassment</option>
            <option value="SCAM">Fraud / Scam Attempt</option>
            <option value="PII_EXPOSURE">Sensitive PII Exposure</option>
            <option value="OTHER">Other Policy Violation</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Additional Context
          </label>
          <textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe why this message violates community guidelines..."
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-rose-600 text-white disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Submitting..." : "Submit Report"}
          </button>
        </div>
      </form>
    </div>
  );
};
