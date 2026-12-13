import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { auctionService } from "../../../../services/sports/auctionService";
import { exportTeamCsv, exportTeamImage, exportTeamPdf, type TeamSheet } from "./auctionResults";

export interface AuctionTeamExportProps {
  teamId: number;
  teamName: string;
  color?: string;
  seasonName: string;
}

const FORMATS = [
  { label: "PDF", save: exportTeamPdf },
  { label: "Image", save: exportTeamImage },
  { label: "CSV", save: exportTeamCsv },
] as const;

/** Downloads one team's names, flat numbers and contact numbers. For organisers only. */
export function AuctionTeamExport({ teamId, teamName, color, seasonName }: AuctionTeamExportProps) {
  const [busy, setBusy] = useState(false);

  const run = async (save: (sheet: TeamSheet) => void | Promise<void>) => {
    setBusy(true);
    try {
      const members = await auctionService.getTeamContacts(teamId);
      await save({ title: seasonName, teamName, color: color || "#d4a017", members });
      toast.success(`${teamName} exported`);
    } catch (err) {
      toast.error((err as { message?: string })?.message || "Failed to export the team");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 mb-3">
      <span className="text-xs font-semibold text-[var(--muted)] flex items-center gap-1">
        <Download size={12} /> Team contacts
      </span>
      {FORMATS.map(({ label, save }) => (
        <button key={label} type="button" className="btn btn-outline btn-sm min-h-[36px]" disabled={busy}
          aria-label={`Export ${teamName} contacts as ${label}`} onClick={() => void run(save)}>
          {label}
        </button>
      ))}
    </div>
  );
}
