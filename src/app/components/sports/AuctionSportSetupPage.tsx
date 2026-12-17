import React from "react";
import { Link } from "react-router";
import {
  Lock,
  Plus,
  Users,
  UserPlus,
  CalendarDays,
  Gavel,
  Sparkles,
  CheckCircle2,
  ClipboardList,
} from "lucide-react";
import type { AuctionConfigResponse } from "../../../types/api";

export type AuctionSportKey = "cricket" | "badminton" | "football" | "volleyball" | string;

interface SportProfile {
  key: string;
  label: string;
  emoji: string;
  subtitle: string;
  squadGuidance: string;
  defaultCategories: string[];
  rolePlaceholder: string;
  statsPlaceholder: string;
  playerNamePlaceholder: string;
  teamNamePlaceholder: string;
  highlights: string[];
}

export const AUCTION_SPORT_PROFILES: Record<string, SportProfile> = {
  cricket: {
    key: "cricket",
    label: "Cricket",
    emoji: "🏏",
    subtitle: "Manage Cricket & Tennis-Ball franchises, player roles, and CricHeroes stats",
    squadGuidance: "11v11 (or 6–8/side Tennis Ball) · Recommended: min 1 Wicket-Keeper & 3 Bowlers",
    defaultCategories: ["BATSMEN", "BOWLERS", "ALL_ROUNDERS", "WICKET_KEEPERS"],
    rolePlaceholder: "e.g. Right-Hand Bat / Pace Bowler",
    statsPlaceholder: "Matches, Runs, Wickets",
    playerNamePlaceholder: "e.g. Virat K.",
    teamNamePlaceholder: "e.g. Royal Strikers",
    highlights: ["Batsmen", "Bowlers", "All-Rounders", "Wicket-Keepers", "CricHeroes Sync"],
  },
  badminton: {
    key: "badminton",
    label: "Badminton",
    emoji: "🏸",
    subtitle: "Build Badminton club squads across Singles, Doubles, and Mixed Doubles",
    squadGuidance: "Team tie format · Balance Singles specialists & Doubles pairs",
    defaultCategories: ["Men's Singles", "Women's Singles", "Men's Doubles", "Mixed Doubles"],
    rolePlaceholder: "e.g. Doubles Front/Net Specialist",
    statsPlaceholder: "e.g. Rank #4, Smasher / Net Play",
    playerNamePlaceholder: "e.g. Ananya S.",
    teamNamePlaceholder: "e.g. Smashers United",
    highlights: ["Men's Singles", "Women's Singles", "Men's Doubles", "Mixed Doubles"],
  },
  football: {
    key: "football",
    label: "Football",
    emoji: "⚽",
    subtitle: "Assemble 5v5, 7v7, or 11v11 squads with positional balance",
    squadGuidance: "5v5 / 7v7 / 11v11 · Recommended: min 1 Goalkeeper & 2 Defenders per squad",
    defaultCategories: ["Forwards", "Midfielders", "Defenders", "Goalkeepers"],
    rolePlaceholder: "e.g. Striker / Box-to-Box Midfielder",
    statsPlaceholder: "e.g. Goals: 12, Assists: 7",
    playerNamePlaceholder: "e.g. Rohan M.",
    teamNamePlaceholder: "e.g. Mana FC",
    highlights: ["Forwards", "Midfielders", "Defenders", "Goalkeepers"],
  },
  volleyball: {
    key: "volleyball",
    label: "Volleyball",
    emoji: "🏐",
    subtitle: "Draft 6v6 Volleyball teams with Setters, Spikers, Blockers, and Liberos",
    squadGuidance: "6v6 (+2–4 subs) · Recommended: min 1 Setter & 1 Libero per team",
    defaultCategories: ["Attackers / Spikers", "Setters", "Blockers", "Liberos"],
    rolePlaceholder: "e.g. Setter / Outside Hitter",
    statsPlaceholder: "e.g. Spikes: 45, Blocks: 12",
    playerNamePlaceholder: "e.g. Karthik R.",
    teamNamePlaceholder: "e.g. Spike Warriors",
    highlights: ["Attackers / Spikers", "Setters", "Blockers", "Liberos"],
  },
};

function getSportProfile(sportKey: string): SportProfile {
  const normalized = sportKey.trim().toLowerCase();
  if (AUCTION_SPORT_PROFILES[normalized]) {
    return AUCTION_SPORT_PROFILES[normalized];
  }
  const label = sportKey.trim()
    ? sportKey.trim().replace(/\b\w/g, (c) => c.toUpperCase())
    : "General";
  const emoji = normalized.includes("basketball")
    ? "🏀"
    : normalized.includes("tennis")
      ? "🎾"
      : normalized.includes("hockey")
        ? "🏑"
        : normalized.includes("kabaddi")
          ? "🤼"
          : "🏆";
  return {
    key: normalized,
    label,
    emoji,
    subtitle: `Manage ${label} auction teams, player pool, and squad setup`,
    squadGuidance: `Configure ${label} teams, categories, and player base prices`,
    defaultCategories: ["Category A", "Category B", "All-Round / General"],
    rolePlaceholder: `e.g. ${label} Specialist`,
    statsPlaceholder: "e.g. Matches, Rating, Key Stats",
    playerNamePlaceholder: "e.g. Player Name",
    teamNamePlaceholder: `e.g. ${label} Titans`,
    highlights: ["Custom Categories", "Team Budgets", "Schedule Sync"],
  };
}

export interface CricketPlayerForm {
  name: string;
  age: number;
  category: string;
  role: string;
  basePrice: number;
  matches: number;
  runs: number;
  wickets: number;
  strikeRate: number;
  economy: number;
  cricHeroesUrl: string;
}

export interface GenericPlayerForm {
  name: string;
  age: number;
  category: string;
  role: string;
  basePrice: number;
  notes: string;
}

interface AuctionSportSetupPageProps {
  sportKey: AuctionSportKey;
  onChangeSport: (sportKey: string) => void;
  availableConfigs: AuctionConfigResponse[];
  selectedConfigId: number | null;
  onSelectConfig: (configId: number) => void;
  teamsCount: number;
  playersCount: number;
  budgetPerTeamConfig: number;
  basePrice: number;
  categories: string[];
  communityUsers: Array<{ id: number; name: string }>;
  canAccessSportsMenu: boolean;
  canEditAuctionConfig: boolean;
  canEditTeams: boolean;
  canEditPlayerPool: boolean;
  newTeamName: string;
  setNewTeamName: (val: string) => void;
  selectedOwnerId: number | null;
  setSelectedOwnerId: (val: number | null) => void;
  newTeamBudget: number;
  setNewTeamBudget: (val: number) => void;
  handleCreateTeam: () => void;
  isCreatingTeam: boolean;
  newPlayer: CricketPlayerForm;
  setNewPlayer: React.Dispatch<React.SetStateAction<CricketPlayerForm>>;
  handleCreatePlayer: () => void;
  newGenericPlayer: GenericPlayerForm;
  setNewGenericPlayer: React.Dispatch<React.SetStateAction<GenericPlayerForm>>;
  handleCreateGenericPlayer: () => void;
  onNavigateTab: (tab: string) => void;
  onOpenCreateConfig: () => void;
}

export const AuctionSportSetupPage: React.FC<AuctionSportSetupPageProps> = ({
  sportKey,
  onChangeSport,
  availableConfigs,
  selectedConfigId,
  onSelectConfig,
  teamsCount,
  playersCount,
  budgetPerTeamConfig,
  basePrice,
  categories,
  communityUsers,
  canAccessSportsMenu,
  canEditAuctionConfig,
  canEditTeams,
  canEditPlayerPool,
  newTeamName,
  setNewTeamName,
  selectedOwnerId,
  setSelectedOwnerId,
  newTeamBudget,
  setNewTeamBudget,
  handleCreateTeam,
  isCreatingTeam,
  newPlayer,
  setNewPlayer,
  handleCreatePlayer,
  newGenericPlayer,
  setNewGenericPlayer,
  handleCreateGenericPlayer,
  onNavigateTab,
  onOpenCreateConfig,
}) => {
  const profile = getSportProfile(sportKey);
  const normalizedKey = profile.key;
  const sportConfigs = availableConfigs.filter((c) => {
    const sName = (c.sportName || "").toLowerCase();
    if (normalizedKey === "cricket") return sName.includes("cricket");
    return sName.includes(normalizedKey);
  });
  const activeConfig =
    sportConfigs.find((c) => c.id === selectedConfigId) || sportConfigs[0] || null;
  const effectiveCategories =
    categories.length > 0 ? categories : profile.defaultCategories;

  // Build dynamic list of all sports (core presets + any extra sports from configs)
  const allSportTabs = React.useMemo(() => {
    const baseKeys = ["cricket", "badminton", "football", "volleyball"];
    const seen = new Set(baseKeys);
    const extraKeys: string[] = [];
    for (const c of availableConfigs) {
      const raw = (c.sportName || "").trim().toLowerCase();
      if (!raw) continue;
      if (raw.includes("cricket")) continue;
      if (baseKeys.some((k) => raw.includes(k))) continue;
      if (!seen.has(raw)) {
        seen.add(raw);
        extraKeys.push(raw);
      }
    }
    return [...baseKeys, ...extraKeys].map((k) => {
      const p = getSportProfile(k);
      const count = availableConfigs.filter((c) => {
        const sName = (c.sportName || "").toLowerCase();
        return k === "cricket" ? sName.includes("cricket") : sName.includes(k);
      }).length;
      return { ...p, configCount: count };
    });
  }, [availableConfigs]);

  if (!canAccessSportsMenu) {
    return (
      <div className="page active">
        <div className="card text-center p-8 sm:p-12 max-w-lg mx-auto space-y-4 my-8">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto">
            <Lock size={32} />
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 m-0">
            Access Restricted
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed m-0">
            Sports Menu and setup configurations are restricted to Community Administrators and Sports Administrators only.
          </p>
          <div className="pt-2">
            <button
              className="btn btn-gold text-xs px-6 py-2.5 font-bold"
              onClick={() => onNavigateTab("overview")}
            >
              Return to Auction Overview
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page active space-y-4">
      {/* Header */}
      <div className="page-hdr flex-wrap gap-3">
        <div>
          <div className="page-title flex items-center gap-2">
            <span>{profile.emoji}</span>
            <span>{profile.label} Auction Setup</span>
          </div>
          <div className="page-sub">{profile.subtitle}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEditAuctionConfig && (
            <button
              type="button"
              className="btn btn-gold text-xs min-h-[40px] sm:min-h-0 flex items-center gap-1.5"
              onClick={onOpenCreateConfig}
            >
              <Plus size={14} /> New {profile.label} Auction
            </button>
          )}
          {canEditAuctionConfig && (
            <button
              type="button"
              className="btn btn-outline text-xs min-h-[40px] sm:min-h-0"
              onClick={() => onNavigateTab("config")}
            >
              Auction Rules ↗
            </button>
          )}
        </div>
      </div>

      {/* Unified Sports Directory Selector */}
      <div className="card space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Select Sport ({allSportTabs.length})
          </span>
          <span className="text-[11px] text-slate-400">
            All sports managed in one place
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {allSportTabs.map((sp) => {
            const isSelected = sp.key === normalizedKey;
            return (
              <button
                key={sp.key}
                type="button"
                onClick={() => onChangeSport(sp.key)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                  isSelected
                    ? "bg-amber-500/10 border-amber-500 text-slate-900 shadow-xs"
                    : "bg-white border-slate-200 text-slate-700 hover:border-amber-300"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-lg shrink-0">{sp.emoji}</span>
                  <span className="text-xs font-bold truncate">{sp.label}</span>
                </div>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                    sp.configCount > 0
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {sp.configCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sport Preset & Readiness Banner */}
      <div className="card card-gold space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-amber-500 shrink-0" />
            <span className="text-xs font-bold text-slate-800">
              {profile.squadGuidance}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {profile.highlights.map((h) => (
              <span
                key={h}
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 border border-amber-500/20"
              >
                {h}
              </span>
            ))}
          </div>
        </div>

        {/* Config Selector + Live Readiness Counts */}
        {sportConfigs.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500">
                Active {profile.label} Auction:
              </span>
              <select
                className="fselect text-xs py-1.5 px-2.5 max-w-[260px]"
                value={activeConfig?.id || ""}
                onChange={(e) => onSelectConfig(Number(e.target.value))}
              >
                {sportConfigs.map((cfg) => (
                  <option key={cfg.id} value={cfg.id}>
                    {cfg.seasonName || cfg.eventName || `Config #${cfg.id}`} ({cfg.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                <Users size={12} /> {teamsCount} Teams
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                <UserPlus size={12} /> {playersCount} Players
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab("registrations")}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold border border-indigo-200 cursor-pointer"
              >
                <ClipboardList size={12} /> Import Registrations
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("live")}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold border border-emerald-200 cursor-pointer"
              >
                <Gavel size={12} /> Live Auction →
              </button>
              <Link
                to={`/sports/schedule?sport=${encodeURIComponent(profile.label)}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold border border-amber-200 no-underline"
              >
                <CalendarDays size={12} /> Generate Schedule →
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Empty State or Setup Forms */}
      {sportConfigs.length === 0 ? (
        <div className="card">
          <div className="text-center py-8 px-4 text-[var(--muted)] space-y-2.5">
            <div style={{ fontSize: 36 }}>{profile.emoji}</div>
            <div className="text-sm font-bold text-slate-800">
              No {profile.label} auction configured yet
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto m-0">
              Create a {profile.label} auction configuration to unlock team creation, player pool import, live bidding, and automatic schedule team sync.
            </p>
            {canEditAuctionConfig && (
              <div className="pt-2 flex justify-center gap-2">
                <button
                  type="button"
                  className="btn btn-gold text-xs px-5 py-2 font-bold"
                  onClick={onOpenCreateConfig}
                >
                  + Create {profile.label} Auction
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid2">
          {canEditTeams && (
            <div className="card card-gold">
              <div className="sec-title flex items-center justify-between">
                <span>Add / Edit {profile.label} Team</span>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 size={10} /> Syncs to Schedule
                </span>
              </div>
              <div className="fgrp mb-2.5">
                <div className="flabel">Team Name</div>
                <input
                  className="finput"
                  placeholder={profile.teamNamePlaceholder}
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                />
              </div>
              <div className="fgrp mb-2.5">
                <div className="flabel">Captain / Owner</div>
                <select
                  className="fselect"
                  value={selectedOwnerId || ""}
                  onChange={(e) => setSelectedOwnerId(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">Select Captain...</option>
                  {communityUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="fgrp mb-2.5">
                <div className="flabel">
                  Starting Budget (₹){" "}
                  <span className="text-[10px] font-normal text-[var(--muted)]">
                    (Config: ₹{budgetPerTeamConfig.toLocaleString("en-IN")})
                  </span>
                </div>
                <input
                  className="finput"
                  type="number"
                  value={newTeamBudget}
                  onChange={(e) => setNewTeamBudget(Number(e.target.value))}
                />
              </div>
              <button
                className="btn btn-gold w-full min-h-[44px] sm:min-h-0"
                onClick={handleCreateTeam}
                disabled={isCreatingTeam}
              >
                {isCreatingTeam ? "Saving..." : "Save Team ↗"}
              </button>
            </div>
          )}

          {canEditPlayerPool && normalizedKey === "cricket" && (
            <div className="card card-gold">
              <div className="sec-title">Add New Cricket Player</div>
              <div className="form-row">
                <div className="fgrp mb-2.5 flex-[2]">
                  <div className="flabel">Player Name</div>
                  <input
                    className="finput"
                    placeholder={profile.playerNamePlaceholder}
                    value={newPlayer.name}
                    onChange={(e) => setNewPlayer({ ...newPlayer, name: e.target.value })}
                  />
                </div>
                <div className="fgrp mb-2.5 flex-1">
                  <div className="flabel">Age</div>
                  <input
                    className="finput"
                    type="number"
                    value={newPlayer.age}
                    onChange={(e) => setNewPlayer({ ...newPlayer, age: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="fgrp mb-2.5">
                  <div className="flabel">Category</div>
                  <select
                    className="fselect"
                    value={newPlayer.category}
                    onChange={(e) => setNewPlayer({ ...newPlayer, category: e.target.value })}
                  >
                    {effectiveCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fgrp mb-2.5">
                  <div className="flabel">Role</div>
                  <input
                    className="finput"
                    placeholder={profile.rolePlaceholder}
                    value={newPlayer.role}
                    onChange={(e) => setNewPlayer({ ...newPlayer, role: e.target.value })}
                  />
                </div>
              </div>

              <div className="fgrp mb-3.5">
                <div className="flabel">
                  Base Price (₹){" "}
                  <span className="text-[10px] font-normal text-[var(--muted)]">
                    (Config: ₹{basePrice.toLocaleString("en-IN")})
                  </span>
                </div>
                <input
                  className="finput"
                  type="number"
                  value={newPlayer.basePrice}
                  onChange={(e) => setNewPlayer({ ...newPlayer, basePrice: Number(e.target.value) })}
                />
              </div>

              <div className="fgrp mb-3.5">
                <div className="flabel">
                  CricHeroes Profile URL{" "}
                  <span style={{ fontSize: 10, color: "var(--muted)", fontWeight: 400 }}>
                    (optional)
                  </span>
                </div>
                <input
                  className="finput"
                  placeholder="https://cricheroes.com/player-profile/..."
                  value={newPlayer.cricHeroesUrl}
                  onChange={(e) => setNewPlayer({ ...newPlayer, cricHeroesUrl: e.target.value })}
                />
              </div>

              <div className="sec-title text-sm">Player Statistics</div>
              <div className="form-row">
                <div className="fgrp mb-2.5">
                  <div className="flabel">Matches</div>
                  <input
                    className="finput"
                    type="number"
                    value={newPlayer.matches}
                    onChange={(e) => setNewPlayer({ ...newPlayer, matches: Number(e.target.value) })}
                  />
                </div>
                <div className="fgrp mb-2.5">
                  <div className="flabel">Runs</div>
                  <input
                    className="finput"
                    type="number"
                    value={newPlayer.runs}
                    onChange={(e) => setNewPlayer({ ...newPlayer, runs: Number(e.target.value) })}
                  />
                </div>
                <div className="fgrp mb-2.5">
                  <div className="flabel">Wickets</div>
                  <input
                    className="finput"
                    type="number"
                    value={newPlayer.wickets}
                    onChange={(e) => setNewPlayer({ ...newPlayer, wickets: Number(e.target.value) })}
                  />
                </div>
              </div>

              <button
                className="btn btn-gold w-full mt-2.5 min-h-[44px] sm:min-h-0"
                onClick={handleCreatePlayer}
              >
                Add Player ↗
              </button>
            </div>
          )}

          {canEditPlayerPool && normalizedKey !== "cricket" && (
            <div className="card card-gold">
              <div className="sec-title">Add New {profile.label} Player</div>
              <div className="form-row">
                <div className="fgrp mb-2.5 flex-[2]">
                  <div className="flabel">Player Name</div>
                  <input
                    className="finput"
                    placeholder={profile.playerNamePlaceholder}
                    value={newGenericPlayer.name}
                    onChange={(e) =>
                      setNewGenericPlayer({ ...newGenericPlayer, name: e.target.value })
                    }
                  />
                </div>
                <div className="fgrp mb-2.5 flex-1">
                  <div className="flabel">Age</div>
                  <input
                    className="finput"
                    type="number"
                    value={newGenericPlayer.age}
                    onChange={(e) =>
                      setNewGenericPlayer({ ...newGenericPlayer, age: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="fgrp mb-2.5">
                  <div className="flabel">Category</div>
                  <select
                    className="fselect"
                    value={newGenericPlayer.category || effectiveCategories[0] || ""}
                    onChange={(e) =>
                      setNewGenericPlayer({ ...newGenericPlayer, category: e.target.value })
                    }
                  >
                    {effectiveCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fgrp mb-2.5">
                  <div className="flabel">Role</div>
                  <input
                    className="finput"
                    placeholder={profile.rolePlaceholder}
                    value={newGenericPlayer.role}
                    onChange={(e) =>
                      setNewGenericPlayer({ ...newGenericPlayer, role: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="fgrp mb-3.5">
                <div className="flabel">
                  Base Price (₹){" "}
                  <span className="text-[10px] font-normal text-[var(--muted)]">
                    (Config: ₹{basePrice.toLocaleString("en-IN")})
                  </span>
                </div>
                <input
                  className="finput"
                  type="number"
                  value={newGenericPlayer.basePrice}
                  onChange={(e) =>
                    setNewGenericPlayer({ ...newGenericPlayer, basePrice: Number(e.target.value) })
                  }
                />
              </div>

              <div className="fgrp mb-3.5">
                <div className="flabel">
                  Stats / Notes{" "}
                  <span style={{ fontSize: 10, color: "var(--muted)", fontWeight: 400 }}>
                    (optional, free text)
                  </span>
                </div>
                <input
                  className="finput"
                  placeholder={profile.statsPlaceholder}
                  value={newGenericPlayer.notes}
                  onChange={(e) =>
                    setNewGenericPlayer({ ...newGenericPlayer, notes: e.target.value })
                  }
                />
              </div>

              <button
                className="btn btn-gold w-full mt-2.5 min-h-[44px] sm:min-h-0"
                onClick={handleCreateGenericPlayer}
              >
                Add Player ↗
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
