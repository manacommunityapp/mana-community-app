import React, { useState } from "react";
import { X, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { TeamImageUploader } from "./TeamImageUploader";
import { setCachedTeamLogo } from "./teamImageUtils";
import { auctionService } from "../../../../services/sports/auctionService";
import type { AuctionTeam } from "../../../../types/api";

export interface TeamLogoEditModalProps {
  team: {
    id: number;
    name: string;
    logoUrl?: string | null;
    emoji?: string | null;
    colorHex?: string | null;
    eventId?: number | null;
  };
  communityId?: number;
  onUpdated: (updated: AuctionTeam) => void;
  onClose: () => void;
}

/**
 * Reusable modal allowing team captains or sports organizers to upload, crop,
 * change, or clear an existing team's logo, emoji, and jersey color.
 */
export const TeamLogoEditModal: React.FC<TeamLogoEditModalProps> = ({
  team,
  communityId,
  onUpdated,
  onClose,
}) => {
  const [logoUrl, setLogoUrl] = useState<string | undefined>(team.logoUrl || undefined);
  const [emoji, setEmoji] = useState<string>(team.emoji || "🏏");
  const [colorHex, setColorHex] = useState<string>(team.colorHex || "#4f46e5");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await auctionService.updateTeamBranding(team.id, {
        logoUrl: logoUrl ?? "",
        logoEmoji: emoji,
        colorHex,
      });
      setCachedTeamLogo(team.name, updated.logoUrl || logoUrl || null);
      setCachedTeamLogo(team.id, updated.logoUrl || logoUrl || null);
      toast.success(`Updated branding for ${team.name}`);
      onUpdated(updated);
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update team logo");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
              Team Logo &amp; Branding
            </h3>
            <p className="text-[11px] text-slate-500 truncate">{team.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        <div className="p-5">
          <TeamImageUploader
            imageUrl={logoUrl}
            emoji={emoji}
            colorHex={colorHex}
            teamName={team.name}
            communityId={communityId}
            eventId={team.eventId ?? undefined}
            onChange={(meta) => {
              setLogoUrl(meta.imageUrl);
              if (meta.emoji) setEmoji(meta.emoji);
              if (meta.colorHex) setColorHex(meta.colorHex);
            }}
          />
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/70 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Team Image
          </button>
        </div>
      </div>
    </div>
  );
};
