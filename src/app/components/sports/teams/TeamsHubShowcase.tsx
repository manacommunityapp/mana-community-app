import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  CircleDollarSign,
  Crown,
  Loader2,
  RefreshCw,
  Search,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import { auctionService } from '../../../../services/sports/auctionService';
import type { AuctionConfigResponse, AuctionTeam } from '../../../../types/api';
import { TeamCardRich } from './TeamCardRich';
import { TeamSquadRosterView } from './TeamSquadRosterView';
import { TeamLogoEditModal } from './TeamLogoEditModal';
import { getCachedTeamLogo } from './teamImageUtils';
import { useAuth } from '../../../../contexts/AuthContext';
import type { PlayerRoleType, SquadMember, TeamProfile } from './TeamHubTypes';

interface TeamsHubShowcaseProps {
  className?: string;
}

const TEAM_COLORS = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#db2777', '#7c3aed'];

function parseRole(value?: string | null): PlayerRoleType {
  const normalized = value?.trim().toUpperCase().replace(/[\s-]+/g, '_');
  const aliases: Record<string, PlayerRoleType> = {
    BAT: 'BATSMAN', BATTER: 'BATSMAN', BATSMAN: 'BATSMAN',
    BOWL: 'BOWLER', BOWLER: 'BOWLER',
    ALLROUNDER: 'ALL_ROUNDER', ALL_ROUNDER: 'ALL_ROUNDER',
    WICKETKEEPER: 'WICKET_KEEPER', WICKET_KEEPER: 'WICKET_KEEPER', KEEPER: 'WICKET_KEEPER',
    FORWARD: 'FORWARD', MIDFIELDER: 'MIDFIELDER', DEFENDER: 'DEFENDER', GOALKEEPER: 'GOALKEEPER',
    SINGLES: 'SINGLES', DOUBLES: 'DOUBLES',
  };
  return (normalized && aliases[normalized]) || 'PLAYER';
}

function mapTeam(team: AuctionTeam, config: AuctionConfigResponse, index: number): TeamProfile {
  const players = (team.players ?? []) as Array<{
    id?: number | string;
    playerId?: number | string;
    userId?: number | string;
    name?: string;
    playerName?: string;
    role?: string;
    playerRole?: string;
    category?: string;
    soldPrice?: number;
    status?: string;
    jerseyNumber?: number | string;
    flatNumber?: string;
  }>;
  const name = team.teamName || team.name || `Team ${index + 1}`;
  const squad: SquadMember[] = players
    .filter((player) => String(player.status ?? '').toUpperCase() !== 'WITHDRAWN'
      && (player.name || player.playerName)?.trim())
    .map((player, playerIndex) => ({
      id: player.id ?? player.playerId ?? player.userId ?? `${team.id}-${playerIndex}`,
      name: (player.name || player.playerName || '').trim(),
      role: parseRole(player.role || player.playerRole || player.category),
      category: player.category || undefined,
      jerseyNumber: player.jerseyNumber,
      acquiredPrice: player.soldPrice,
      status: player.status === 'CAPTAIN' || player.status === 'VICE_CAPTAIN' || player.status === 'RETAINED' || player.status === 'DRAFT' || player.status === 'UNSOLD'
        ? player.status
        : 'AUCTION_BUY',
      flatNumber: player.flatNumber,
    }));

  const totalBudget = team.totalBudget ?? team.budget ?? config.budgetPerTeam;
  const spentBudget = team.spent;
  const remainingBudget = team.remainingBudget ?? (totalBudget != null && spentBudget != null
    ? Math.max(0, totalBudget - spentBudget)
    : undefined);

  return {
    id: team.id,
    name,
    shortName: name.slice(0, 3).toUpperCase(),
    logoUrl: (team as any).logoUrl || getCachedTeamLogo(team.id) || getCachedTeamLogo(name) || undefined,
    colorHex: team.colorHex || team.color || TEAM_COLORS[index % TEAM_COLORS.length],
    emoji: team.emoji || '🛡️',
    ownerName: team.ownerName || team.ownerUser?.fullName || undefined,
    captainName: team.captainUser?.fullName || undefined,
    captainId: team.captainUser?.id ?? (team as any).captainUserId ?? (team as any).ownerUserId,
    captainConfirmed: team.captainConfirmation,
    sportName: config.sportName,
    tournamentName: config.eventName || config.seasonName,
    season: config.seasonName,
    totalBudget,
    spentBudget,
    remainingBudget,
    maxSquadSize: undefined,
    squad,
  };
}

export const TeamsHubShowcase: React.FC<TeamsHubShowcaseProps> = ({ className = '' }) => {
  const { user, isSportsAdmin, isAuctionAdmin, isSuperAdmin, isAdmin } = useAuth();
  const [configs, setConfigs] = useState<AuctionConfigResponse[]>([]);
  const [selectedConfigId, setSelectedConfigId] = useState<number | null>(null);
  const [teams, setTeams] = useState<TeamProfile[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<TeamProfile | null>(null);
  const [editingLogoTeam, setEditingLogoTeam] = useState<TeamProfile | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [configsLoading, setConfigsLoading] = useState(true);
  const [teamsLoading, setTeamsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setConfigsLoading(true);
    setError(null);

    auctionService.getAllCommunityConfigs()
      .then((nextConfigs) => {
        if (!active) return;
        const sorted = [...nextConfigs].sort((a, b) => {
          const aTime = a.updatedAt || a.createdAt || '';
          const bTime = b.updatedAt || b.createdAt || '';
          return bTime.localeCompare(aTime);
        });
        setConfigs(sorted);
        setSelectedConfigId((current) => current && sorted.some((config) => config.id === current)
          ? current
          : sorted[0]?.id ?? null);
      })
      .catch(() => {
        if (active) setError('We could not load tournament and auction details. Please try again.');
      })
      .finally(() => {
        if (active) setConfigsLoading(false);
      });

    return () => { active = false; };
  }, [reloadKey]);

  const selectedConfig = configs.find((config) => config.id === selectedConfigId) ?? null;

  useEffect(() => {
    if (!selectedConfigId) {
      setTeams([]);
      return;
    }

    let active = true;
    setTeamsLoading(true);
    setError(null);
    setTeams([]);
    setSelectedTeam(null);

    auctionService.getTeamsSummary(selectedConfigId)
      .then((result) => {
        if (active) setTeams(result.map((team, index) => mapTeam(team, selectedConfig!, index)));
      })
      .catch(() => {
        if (active) setError('Teams for this tournament could not be loaded. Please retry.');
      })
      .finally(() => {
        if (active) setTeamsLoading(false);
      });

    return () => { active = false; };
  }, [selectedConfigId, selectedConfig, reloadKey]);

  const filteredTeams = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return teams;
    return teams.filter((team) => team.name.toLowerCase().includes(query)
      || team.captainName?.toLowerCase().includes(query)
      || team.ownerName?.toLowerCase().includes(query)
      || team.squad.some((player) => player.name.toLowerCase().includes(query)));
  }, [teams, searchQuery]);

  const metrics = useMemo(() => ({
    teams: teams.length,
    players: teams.reduce((count, team) => count + team.squad.length, 0),
    captains: teams.filter((team) => team.captainName).length,
  }), [teams]);

  return (
    <div className={`w-full min-w-0 space-y-4 text-left ${className}`}>
      <section className="rounded-2xl border border-indigo-100/90 bg-gradient-to-r from-indigo-50/90 via-white to-slate-50 p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 border border-indigo-200/70">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2 className="m-0 text-base font-extrabold text-slate-900 sm:text-lg">Teams &amp; Squad Rosters</h2>
              <p className="m-0 mt-0.5 text-xs text-slate-500">Browse community teams, captains, squad sizes &amp; auction budgets</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            {[
              { label: 'Teams', value: metrics.teams, icon: Shield, tone: 'text-indigo-600' },
              { label: 'Squad players', value: metrics.players, icon: Users, tone: 'text-emerald-600' },
              { label: 'Captains named', value: metrics.captains, icon: Crown, tone: 'text-amber-600' },
            ].map((metric) => {
              const Icon = metric.icon;
              return (
                <div key={metric.label} className="min-w-[96px] rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 text-left shadow-2xs">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">{metric.label}</span>
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${metric.tone}`} />
                  </div>
                  <strong className={`mt-1 block text-lg font-extrabold leading-none ${metric.tone}`}>{metric.value}</strong>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <label className="block w-full lg:max-w-md">
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Tournament / season</span>
            <span className="relative block">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500" />
              <select
                value={selectedConfigId ?? ''}
                onChange={(event) => setSelectedConfigId(Number(event.target.value) || null)}
                disabled={configsLoading || configs.length === 0}
                aria-label="Select tournament or season"
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-9 text-sm font-semibold text-slate-800 outline-none transition hover:border-indigo-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60 [&>option]:text-slate-900"
              >
                {configs.length === 0 && <option value="">No auction seasons available</option>}
                {configs.map((config) => (
                  <option key={config.id} value={config.id}>
                    {[config.eventName || config.seasonName, config.sportName, config.seasonName].filter(Boolean).join(' · ')}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </span>
          </label>

          <label className="relative block w-full lg:w-72">
            <span className="sr-only">Search teams or players</span>
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search a team, captain or player"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
            />
          </label>
        </div>

        {selectedConfig && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700">
              <Shield className="h-3 w-3" /> {selectedConfig.sportName}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
              <CalendarDays className="h-3 w-3" /> {selectedConfig.seasonName}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
              <CircleDollarSign className="h-3 w-3" /> {selectedConfig.status}
            </span>
            <span className="ml-auto text-[11px] font-medium text-slate-500">
              {teamsLoading ? 'Loading teams…' : `${teams.length} ${teams.length === 1 ? 'team' : 'teams'}`}
            </span>
          </div>
        )}
      </section>

      {error ? (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100">
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      ) : configsLoading || teamsLoading ? (
        <div className="flex min-h-56 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-500"><Loader2 className="h-5 w-5 animate-spin text-indigo-600" /> Loading real team data…</div>
        </div>
      ) : configs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><Trophy className="h-6 w-6" /></div>
          <h3 className="mt-3 text-base font-bold text-slate-900">No auction seasons yet</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">Teams and squads will appear here after an auction season is set up for this community.</p>
        </div>
      ) : teams.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><Users className="h-6 w-6" /></div>
          <h3 className="mt-3 text-base font-bold text-slate-900">No teams in this season</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">There are no team records for {selectedConfig?.seasonName || 'this auction'} yet. Select another tournament or season above.</p>
        </div>
      ) : filteredTeams.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center">
          <Search className="mx-auto h-7 w-7 text-slate-300" />
          <p className="mt-2 text-sm font-semibold text-slate-700">No teams match “{searchQuery}”</p>
          <button type="button" onClick={() => setSearchQuery('')} className="mt-2 text-xs font-bold text-indigo-600 hover:text-indigo-800">Clear search</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3 xl:gap-4">
          {filteredTeams.map((team) => {
            const canEditThisTeamLogo =
              isSuperAdmin ||
              isAdmin ||
              isSportsAdmin ||
              isAuctionAdmin ||
              (user?.userId != null && Number(team.captainId) === Number(user.userId));
            return (
              <TeamCardRich
                key={team.id}
                team={team}
                onViewRoster={setSelectedTeam}
                onEditLogo={canEditThisTeamLogo ? setEditingLogoTeam : undefined}
              />
            );
          })}
        </div>
      )}

      {selectedTeam && (
        <TeamSquadRosterView team={selectedTeam} onClose={() => setSelectedTeam(null)} isModal />
      )}

      {editingLogoTeam && (
        <TeamLogoEditModal
          team={{
            id: editingLogoTeam.id,
            name: editingLogoTeam.name,
            logoUrl: editingLogoTeam.logoUrl,
            emoji: editingLogoTeam.emoji,
            colorHex: editingLogoTeam.colorHex,
            eventId: selectedConfig?.eventId ?? undefined,
          }}
          communityId={user?.communityId ?? undefined}
          onUpdated={(updated) => {
            setTeams((prev) =>
              prev.map((t) =>
                t.id === updated.id
                  ? {
                      ...t,
                      logoUrl: updated.logoUrl ?? undefined,
                      emoji: updated.emoji ?? t.emoji,
                      colorHex: updated.colorHex ?? t.colorHex,
                    }
                  : t
              )
            );
          }}
          onClose={() => setEditingLogoTeam(null)}
        />
      )}
    </div>
  );
};
