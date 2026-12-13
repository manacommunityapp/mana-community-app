import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { auctionService } from "../../../../services/sports/auctionService";
import type { AuctionTeam } from "../../../../types/api";

export interface AuctionCaptainManagerProps {
  configId: number;
  auctionStatus: string;
  users: Array<{ id: number; name: string }>;
  /** Called after a captain changes, so the screen can reload teams, players and counts. */
  onChanged: () => void;
  /** Opens the create-team form, which adds a new captain. */
  onAddCaptain: () => void;
  /** Changes whenever the screen's team list does, so a newly added captain shows here. */
  refreshKey: string;
}

const errorMessage = (err: unknown, fallback: string): string => {
  const message = (err as { message?: string })?.message || fallback;
  if (!message.startsWith("{")) return message;
  try { return JSON.parse(message).message || fallback; } catch { return fallback; }
};

/** Organiser controls for team captains: withdraw, replace, confirm and add. */
export function AuctionCaptainManager({
  configId, auctionStatus, users, onChanged, onAddCaptain, refreshKey,
}: AuctionCaptainManagerProps) {
  const [teams, setTeams] = useState<AuctionTeam[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [userId, setUserId] = useState<number | "">("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(() => {
    auctionService.getAllTeams(configId)
      .then(setTeams)
      .catch((err) => toast.error(errorMessage(err, "Failed to load captains")));
  }, [configId]);

  useEffect(() => { load(); }, [load, refreshKey]);

  const locked = auctionStatus === "LIVE" || auctionStatus === "COMPLETED" || auctionStatus === "CANCELLED";

  const run = async (teamId: number, action: () => Promise<unknown>, success: string) => {
    setBusyId(teamId);
    try {
      await action();
      toast.success(success);
      setEditingId(null);
      load();
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, "Could not change the captain"));
    } finally {
      setBusyId(null);
    }
  };

  const withdraw = (team: AuctionTeam) => {
    if (!window.confirm(`Withdraw ${team.ownerName} as captain of ${team.teamName}? The team stays off the auction until you assign a new captain.`)) return;
    void run(team.id, () => auctionService.withdrawCaptain(team.id), `${team.ownerName} withdrawn as captain`);
  };

  const startEditing = (teamId: number) => {
    setEditingId(teamId);
    setUserId("");
    setSearch("");
  };

  const taken = new Set(teams.filter(t => t.captainConfirmation).map(t => (t as AuctionTeam & { captainUserId?: number }).captainUserId));
  const query = search.trim().toLowerCase();
  const choices = users.filter(u => !taken.has(u.id) && (!query || u.name.toLowerCase().includes(query)));

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="flex items-center justify-between gap-2">
        <div className="sec-title !m-0">👑 Captains</div>
        <button className="btn btn-gold btn-sm min-h-[36px]" onClick={onAddCaptain}>+ Add captain</button>
      </div>
      <div className="text-xs text-[var(--muted)] mt-2 mb-3">
        {locked
          ? auctionStatus === "LIVE"
            ? "Pause the auction to change a captain."
            : "Captains can no longer be changed for this auction."
          : "If a captain drops out, assign a replacement or withdraw them."}
      </div>

      {teams.length === 0 && <div className="text-xs text-[var(--muted)] text-center py-5">No captains yet.</div>}

      <div className="grid gap-2">
        {teams.map(team => {
          const hasCaptain = Boolean(team.ownerName);
          const confirmed = Boolean(team.captainConfirmation);
          const busy = busyId === team.id;
          return (
            <div key={team.id} className="rounded-lg border border-slate-200 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">{team.ownerName || "Captain needed"}</div>
                  <div className="text-xs text-[var(--muted)] truncate">{team.teamName}</div>
                </div>
                <span className={`tag shrink-0 ${confirmed ? "tag-green" : "tag-gold"}`}>
                  {confirmed ? "Confirmed" : hasCaptain ? "Pending" : "Vacant"}
                </span>
              </div>

              {!locked && editingId !== team.id && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {!confirmed && hasCaptain && (
                    <button className="btn btn-gold btn-sm" disabled={busy}
                      onClick={() => void run(team.id, () => auctionService.confirmCaptainByTeamId(team.id, true), `Captain confirmed for ${team.teamName}`)}>
                      Confirm
                    </button>
                  )}
                  <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => startEditing(team.id)}>
                    {hasCaptain ? "Change captain" : "Assign captain"}
                  </button>
                  {hasCaptain && (
                    <button className="btn btn-outline btn-sm text-[var(--red)] border-[var(--red)]" disabled={busy} onClick={() => withdraw(team)}>
                      Withdraw captain
                    </button>
                  )}
                </div>
              )}

              {!locked && editingId === team.id && (
                <div className="mt-2 grid gap-2">
                  <input className="finput" placeholder="Search by name" value={search}
                    onChange={e => { setSearch(e.target.value); setUserId(""); }} />
                  <select className="fselect" aria-label={`New captain for ${team.teamName}`} value={userId}
                    onChange={e => setUserId(e.target.value ? Number(e.target.value) : "")}>
                    <option value="">Select new captain ({choices.length})</option>
                    {choices.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                  <div className="flex gap-2">
                    <button className="btn btn-gold btn-sm" disabled={busy || userId === ""}
                      onClick={() => userId !== "" && void run(team.id, () => auctionService.assignCaptain(team.id, userId), `New captain assigned to ${team.teamName}`)}>
                      {busy ? "Saving…" : "Save captain"}
                    </button>
                    <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => setEditingId(null)}>Cancel</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
