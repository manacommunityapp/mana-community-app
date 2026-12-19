import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Users,
  Crown,
  Wallet,
  Zap,
  Crosshair,
  Shield,
  Star,
  Award,
  TrendingUp,
  IndianRupee,
  Filter,
  ChevronDown,
  Flame,
  Target,
  BarChart3,
  MapPin,
  Trophy,
  CheckCircle2,
  CircleDot,
} from 'lucide-react';
import type { TeamProfile, SquadMember, PlayerRoleType, PlayerAcquisitionStatus } from './TeamHubTypes';
import { TeamLogoBadge } from './TeamLogoBadge';

interface TeamSquadRosterViewProps {
  team: TeamProfile;
  onClose?: () => void;
  isModal?: boolean;
}

const ROLE_META: Record<string, { label: string; emoji: string; color: string; bg: string }> = {
  BATSMAN:         { label: 'Batsman',      emoji: '🏏', color: '#d97706', bg: '#fffbeb' },
  BOWLER:          { label: 'Bowler',       emoji: '🎯', color: '#7c3aed', bg: '#f5f3ff' },
  ALL_ROUNDER:     { label: 'All-Rounder',  emoji: '⚡', color: '#0284c7', bg: '#eff6ff' },
  WICKET_KEEPER:   { label: 'Keeper',       emoji: '🧤', color: '#059669', bg: '#ecfdf5' },
  FORWARD:         { label: 'Forward',      emoji: '⚽', color: '#dc2626', bg: '#fef2f2' },
  MIDFIELDER:      { label: 'Midfielder',   emoji: '🔄', color: '#2563eb', bg: '#eff6ff' },
  DEFENDER:        { label: 'Defender',     emoji: '🛡️', color: '#16a34a', bg: '#f0fdf4' },
  GOALKEEPER:      { label: 'Goalkeeper',   emoji: '🥅', color: '#7c3aed', bg: '#f5f3ff' },
  SINGLES:         { label: 'Singles',      emoji: '🏸', color: '#d97706', bg: '#fffbeb' },
  DOUBLES:         { label: 'Doubles',      emoji: '🏸', color: '#0284c7', bg: '#eff6ff' },
  PLAYER:          { label: 'Player',       emoji: '🏃', color: '#64748b', bg: '#f8fafc' },
};

const STATUS_META: Record<PlayerAcquisitionStatus, { label: string; color: string; bg: string }> = {
  CAPTAIN:      { label: 'Captain',      color: '#92400e', bg: '#fef3c7' },
  VICE_CAPTAIN: { label: 'Vice Captain', color: '#1e40af', bg: '#dbeafe' },
  RETAINED:     { label: 'Retained',     color: '#065f46', bg: '#d1fae5' },
  AUCTION_BUY:  { label: 'Auction Buy',  color: '#4c1d95', bg: '#ede9fe' },
  DRAFT:        { label: 'Draft Pick',   color: '#1e3a5f', bg: '#cffafe' },
  UNSOLD:       { label: 'Unsold',       color: '#6b7280', bg: '#f3f4f6' },
};

function fmt(n: number) {
  return n.toLocaleString('en-IN');
}

function fmtCompact(n: number) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(0)}K`;
  return `₹${n}`;
}

export const TeamSquadRosterView: React.FC<TeamSquadRosterViewProps> = ({
  team,
  onClose,
  isModal = true,
}) => {
  const [selectedRole, setSelectedRole] = useState<'ALL' | PlayerRoleType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PlayerAcquisitionStatus>('ALL');
  const [sortBy, setSortBy] = useState<'price' | 'jersey' | 'name'>('price');

  const color = team.colorHex || '#4f46e5';
  const squad = team.squad || [];

  // Filtered + sorted squad
  const filteredSquad = useMemo(() => {
    let result = squad.filter((player) => {
      const matchesRole = selectedRole === 'ALL' || player.role === selectedRole;
      const matchesStatus = statusFilter === 'ALL' || player.status === statusFilter;
      const matchesSearch =
        searchQuery.trim() === '' ||
        player.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (player.flatNumber && player.flatNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (player.category && player.category.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesRole && matchesStatus && matchesSearch;
    });

    if (sortBy === 'price') result = [...result].sort((a, b) => (b.acquiredPrice ?? 0) - (a.acquiredPrice ?? 0));
    else if (sortBy === 'jersey') result = [...result].sort((a, b) => Number(a.jerseyNumber ?? 99) - Number(b.jerseyNumber ?? 99));
    else result = [...result].sort((a, b) => a.name.localeCompare(b.name));

    return result;
  }, [squad, selectedRole, statusFilter, searchQuery, sortBy]);

  // Role breakdown for sidebar chart
  const roleBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    squad.forEach((p) => {
      counts[p.role] = (counts[p.role] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([role, count]) => ({
        role,
        count,
        pct: squad.length > 0 ? Math.round((count / squad.length) * 100) : 0,
        meta: ROLE_META[role] ?? { label: role, emoji: '🏃', color: '#64748b', bg: '#f8fafc' },
      }));
  }, [squad]);

  // Unique roles for filter tabs
  const roleOptions = useMemo(() => {
    const roles = [...new Set(squad.map((p) => p.role))];
    return ['ALL' as const, ...roles];
  }, [squad]);

  // Budget metrics
  const spent = team.spentBudget ?? squad.reduce((s, p) => s + (p.acquiredPrice ?? 0), 0);
  const total = team.totalBudget;
  const remaining = team.remainingBudget ?? (total != null ? total - spent : null);
  const budgetPct = total && total > 0 ? Math.min(100, Math.round((spent / total) * 100)) : null;

  // Marquee player (most expensive)
  const marquee = useMemo(() =>
    squad.length > 0 ? [...squad].sort((a, b) => (b.acquiredPrice ?? 0) - (a.acquiredPrice ?? 0))[0] : null,
    [squad]
  );

  // Acquisition breakdown
  const acqBreakdown = useMemo(() => {
    const c: Partial<Record<PlayerAcquisitionStatus, number>> = {};
    squad.forEach((p) => { c[p.status] = (c[p.status] || 0) + 1; });
    return c;
  }, [squad]);

  // ── Sidebar Panel ───────────────────────────────────────────────
  const sidebar = (
    <aside className="w-full lg:w-72 xl:w-80 shrink-0 space-y-4">
      {/* Team Hero */}
      <div
        className="relative overflow-hidden rounded-2xl p-5 text-white shadow-lg"
        style={{ background: `linear-gradient(145deg, ${color}ee 0%, #0f172a 100%)` }}
      >
        <div className="absolute inset-0 opacity-10 pointer-events-none"
          style={{ backgroundImage: `radial-gradient(circle at 80% 20%, ${color}, transparent 60%)` }} />
        <div className="relative z-10 space-y-4">
          {/* Logo + Name */}
          <div className="flex items-center gap-3">
            <TeamLogoBadge
              name={team.name}
              logoUrl={team.logoUrl}
              emoji={team.emoji}
              colorHex={color}
              teamId={team.id}
              className="w-14 h-14 border border-white/25 shadow-lg"
              textClassName="text-2xl font-black"
              roundedClassName="rounded-2xl"
            />
            <div>
              {team.shortName && (
                <span className="text-[9px] font-extrabold uppercase tracking-widest text-white/60 block">{team.shortName}</span>
              )}
              <h2 className="text-base font-black leading-tight">{team.name}</h2>
              {team.tournamentName && (
                <p className="text-[10px] text-white/70">{team.tournamentName}{team.season ? ` · ${team.season}` : ''}</p>
              )}
            </div>
          </div>

          {/* Sport + Ground */}
          <div className="grid grid-cols-2 gap-2 text-center">
            {team.sportName && (
              <div className="bg-white/10 rounded-xl px-2 py-1.5">
                <span className="text-[9px] uppercase font-bold text-white/50 block">Sport</span>
                <span className="text-xs font-black">{team.sportName}</span>
              </div>
            )}
            {team.homeGround && (
              <div className="bg-white/10 rounded-xl px-2 py-1.5">
                <span className="text-[9px] uppercase font-bold text-white/50 block flex items-center justify-center gap-0.5"><MapPin className="w-2 h-2" />Ground</span>
                <span className="text-[10px] font-bold truncate block">{team.homeGround}</span>
              </div>
            )}
            {team.titlesCount != null && (
              <div className="bg-white/10 rounded-xl px-2 py-1.5">
                <span className="text-[9px] uppercase font-bold text-white/50 block flex items-center justify-center gap-0.5"><Trophy className="w-2 h-2" />Titles</span>
                <span className="text-xs font-black">{team.titlesCount}</span>
              </div>
            )}
            {team.winLossRatio && (
              <div className="bg-white/10 rounded-xl px-2 py-1.5">
                <span className="text-[9px] uppercase font-bold text-white/50 block">W/L Ratio</span>
                <span className="text-xs font-black">{team.winLossRatio}</span>
              </div>
            )}
          </div>

          {/* Motto */}
          {team.motto && (
            <p className="text-[11px] italic text-white/70 border-t border-white/15 pt-3">"{team.motto}"</p>
          )}
        </div>
      </div>

      {/* Leadership */}
      {(team.captainName || team.ownerName || team.viceCaptainName) && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 shadow-xs">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Leadership</h3>
          {team.captainName && (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                style={{ background: `${color}20` }}>
                <Crown className="w-4 h-4" style={{ color }} />
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-400 block">Captain</span>
                <strong className="text-xs font-bold text-slate-900">{team.captainName}</strong>
              </div>
            </div>
          )}
          {team.viceCaptainName && (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                <Star className="w-4 h-4 text-indigo-500" />
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-400 block">Vice Captain</span>
                <strong className="text-xs font-bold text-slate-900">{team.viceCaptainName}</strong>
              </div>
            </div>
          )}
          {team.ownerName && (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-400 block">Owner / Franchise</span>
                <strong className="text-xs font-bold text-slate-900">{team.ownerName}{team.ownerCompany ? ` (${team.ownerCompany})` : ''}</strong>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Budget Tracker */}
      {total != null && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
            <Wallet className="w-3 h-3" /> Purse Utilisation
          </h3>
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-500">Spent</span>
              <span className="text-slate-900">₹{fmt(spent)}</span>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${budgetPct ?? 0}%`,
                  background: (budgetPct ?? 0) > 85 ? '#ef4444' : (budgetPct ?? 0) > 60 ? '#f59e0b' : color,
                }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 font-medium">
              <span>{budgetPct}% used</span>
              <span>Total ₹{fmt(total)}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="bg-red-50 border border-red-100 rounded-xl p-2 text-center">
              <span className="text-[9px] uppercase font-bold text-red-400 block">Spent</span>
              <strong className="text-sm font-black text-red-600">{fmtCompact(spent)}</strong>
            </div>
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2 text-center">
              <span className="text-[9px] uppercase font-bold text-emerald-500 block">Remaining</span>
              <strong className="text-sm font-black text-emerald-600">
                {remaining != null ? fmtCompact(remaining) : '—'}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* Role Composition */}
      {roleBreakdown.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
            <BarChart3 className="w-3 h-3" /> Squad Composition
          </h3>
          <div className="space-y-2">
            {roleBreakdown.map(({ role, count, pct, meta }) => (
              <div key={role} className="space-y-0.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 flex items-center gap-1">
                    <span>{meta.emoji}</span> {meta.label}
                  </span>
                  <span className="font-black text-slate-900">{count} <span className="font-normal text-slate-400">({pct}%)</span></span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: meta.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Acquisition Breakdown */}
      {Object.keys(acqBreakdown).length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 shadow-xs">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
            <Target className="w-3 h-3" /> How Players Were Acquired
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(Object.entries(acqBreakdown) as [PlayerAcquisitionStatus, number][]).map(([status, count]) => {
              const m = STATUS_META[status];
              return (
                <span
                  key={status}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border"
                  style={{ color: m.color, background: m.bg, borderColor: `${m.color}30` }}
                >
                  {m.label} <span className="font-black">{count}</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Marquee Buy */}
      {marquee && marquee.acquiredPrice != null && (
        <div
          className="rounded-2xl p-4 space-y-2 border shadow-xs"
          style={{ background: `${color}08`, borderColor: `${color}30` }}
        >
          <h3 className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5" style={{ color }}>
            <Flame className="w-3 h-3" /> Marquee Buy
          </h3>
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-white text-sm shrink-0 shadow-xs"
              style={{ background: color }}
            >
              {marquee.jerseyNumber ?? '★'}
            </div>
            <div className="min-w-0">
              <strong className="text-sm font-black text-slate-900 block truncate">{marquee.name}</strong>
              <span className="text-[10px] text-slate-500">
                {(ROLE_META[marquee.role] ?? {}).emoji} {(ROLE_META[marquee.role] ?? {}).label ?? marquee.role}
                {marquee.flatNumber ? ` · Flat ${marquee.flatNumber}` : ''}
              </span>
            </div>
          </div>
          <div className="text-center py-1.5 rounded-xl font-black text-sm" style={{ background: `${color}18`, color }}>
            ₹{fmt(marquee.acquiredPrice)}
          </div>
        </div>
      )}
    </aside>
  );

  // ── Main Content ────────────────────────────────────────────────
  const main = (
    <div className="flex-1 min-w-0 space-y-4">
      {/* Stats Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Players', value: squad.length, icon: Users, accent: color },
          { label: 'Squad Slots', value: team.maxSquadSize != null ? `${squad.length} / ${team.maxSquadSize}` : squad.length, icon: CheckCircle2, accent: '#10b981' },
          { label: 'Avg Buy Price', value: squad.length > 0 && spent > 0 ? fmtCompact(Math.round(spent / squad.filter(p => (p.acquiredPrice ?? 0) > 0).length || 1)) : '—', icon: TrendingUp, accent: '#6366f1' },
          { label: 'Highest Bid', value: marquee?.acquiredPrice != null ? fmtCompact(marquee.acquiredPrice) : '—', icon: IndianRupee, accent: '#f59e0b' },
        ].map(({ label, value, icon: Icon, accent }) => (
          <div key={label} className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${accent}18` }}>
              <Icon className="w-4 h-4" style={{ color: accent }} />
            </div>
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-400 block">{label}</span>
              <strong className="text-sm font-black text-slate-900">{value}</strong>
            </div>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs space-y-3">
        {/* Role Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {roleOptions.map((role) => {
            const isActive = selectedRole === role;
            const meta = role === 'ALL' ? null : ROLE_META[role];
            const count = role === 'ALL' ? squad.length : squad.filter((p) => p.role === role).length;
            return (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer border"
                style={isActive
                  ? { background: color, color: '#fff', borderColor: color }
                  : { background: '#f8fafc', color: '#475569', borderColor: '#e2e8f0' }}
              >
                {meta?.emoji && <span>{meta.emoji}</span>}
                {role === 'ALL' ? 'All Players' : meta?.label ?? role.replace(/_/g, ' ')}
                <span
                  className="text-[9px] px-1 py-0.5 rounded font-black"
                  style={isActive ? { background: 'rgba(255,255,255,0.25)', color: '#fff' } : { background: '#e2e8f0', color: '#64748b' }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Filters row */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, flat, or category…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 outline-none focus:border-indigo-400 transition-colors font-medium"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-1.5 text-xs rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-semibold outline-none cursor-pointer focus:border-indigo-400"
          >
            <option value="ALL">All Statuses</option>
            {(['CAPTAIN','VICE_CAPTAIN','RETAINED','AUCTION_BUY','DRAFT','UNSOLD'] as PlayerAcquisitionStatus[]).map(s => (
              <option key={s} value={s}>{STATUS_META[s].label}</option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-1.5 text-xs rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-semibold outline-none cursor-pointer focus:border-indigo-400"
          >
            <option value="price">Sort: Price ↓</option>
            <option value="jersey">Sort: Jersey #</option>
            <option value="name">Sort: Name A–Z</option>
          </select>
        </div>

        {(searchQuery || selectedRole !== 'ALL' || statusFilter !== 'ALL') && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Filter className="w-3 h-3 shrink-0" />
            <span>Showing <strong className="text-slate-800">{filteredSquad.length}</strong> of {squad.length} players</span>
            <button
              type="button"
              onClick={() => { setSearchQuery(''); setSelectedRole('ALL'); setStatusFilter('ALL'); }}
              className="text-indigo-600 font-bold hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Player Grid */}
      {filteredSquad.length === 0 ? (
        <div className="py-16 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-600">No players match your filters</p>
          <p className="text-xs text-slate-400">Try a different role, status, or search term.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredSquad.map((player, idx) => {
            const isCaptain     = player.status === 'CAPTAIN';
            const isViceCaptain = player.status === 'VICE_CAPTAIN';
            const roleMeta  = ROLE_META[player.role] ?? { label: player.role, emoji: '🏃', color: '#64748b', bg: '#f8fafc' };
            const statusMeta = STATUS_META[player.status];
            const isMarquee = player.id === marquee?.id && (marquee?.acquiredPrice ?? 0) > 0;

            return (
              <div
                key={player.id || idx}
                className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md transition-all group"
                style={isMarquee ? { borderColor: `${color}60`, boxShadow: `0 0 0 1px ${color}30, 0 2px 8px ${color}18` } : {}}
              >
                {/* Accent bar */}
                <div className="h-1 w-full" style={{ background: isMarquee ? `linear-gradient(90deg, ${color}, ${color}80)` : roleMeta.color }} />

                <div className="p-4 space-y-3">
                  {/* Top Row */}
                  <div className="flex items-start gap-3">
                    {/* Jersey Number */}
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-sm text-white shrink-0 shadow-xs"
                      style={{ background: isMarquee ? color : roleMeta.color }}
                    >
                      {player.jerseyNumber ?? idx + 1}
                    </div>

                    {/* Name & Flat */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <strong className="text-sm font-black text-slate-900 truncate">{player.name}</strong>
                        {isCaptain && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500 text-white text-[9px] font-black uppercase">
                            <Crown className="w-2.5 h-2.5" /> C
                          </span>
                        )}
                        {isViceCaptain && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-500 text-white text-[9px] font-black uppercase">
                            <Star className="w-2.5 h-2.5" /> VC
                          </span>
                        )}
                        {isMarquee && !isCaptain && !isViceCaptain && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase"
                            style={{ background: `${color}20`, color }}>
                            <Flame className="w-2.5 h-2.5" /> Marquee
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-500 font-medium">
                        {player.flatNumber && <span className="flex items-center gap-0.5"><MapPin className="w-2.5 h-2.5" />Flat {player.flatNumber}</span>}
                        {player.category && <span>• {player.category}</span>}
                        {player.isCommunityResident === false && <span className="text-amber-600 font-bold">• External</span>}
                      </div>
                    </div>

                    {/* Price */}
                    <div className="text-right shrink-0">
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">Acquired For</span>
                      <strong className="text-sm font-black" style={{ color: isMarquee ? color : '#4f46e5' }}>
                        {player.acquiredPrice != null ? `₹${fmt(player.acquiredPrice)}` : <span className="text-slate-300">—</span>}
                      </strong>
                    </div>
                  </div>

                  {/* Role + Status Row */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border"
                      style={{ color: roleMeta.color, background: roleMeta.bg, borderColor: `${roleMeta.color}30` }}
                    >
                      {roleMeta.emoji} {roleMeta.label}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border"
                      style={{ color: statusMeta.color, background: statusMeta.bg, borderColor: `${statusMeta.color}30` }}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  {/* Stats Row */}
                  {player.stats && (
                    <div className="grid grid-cols-3 gap-1.5 bg-slate-50 rounded-xl p-2.5">
                      {player.stats.runs !== undefined && (
                        <div className="text-center">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Runs</span>
                          <strong className="text-xs font-black text-slate-800">{player.stats.runs}</strong>
                        </div>
                      )}
                      {player.stats.wickets !== undefined && (
                        <div className="text-center">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Wkts</span>
                          <strong className="text-xs font-black text-slate-800">{player.stats.wickets}</strong>
                        </div>
                      )}
                      {player.stats.strikeRate !== undefined && (
                        <div className="text-center">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">SR</span>
                          <strong className="text-xs font-black text-slate-800">{player.stats.strikeRate}</strong>
                        </div>
                      )}
                      {player.stats.economy !== undefined && player.stats.strikeRate === undefined && (
                        <div className="text-center">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Econ</span>
                          <strong className="text-xs font-black text-slate-800">{player.stats.economy}</strong>
                        </div>
                      )}
                      {player.stats.highestScore !== undefined && (
                        <div className="text-center">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">HS</span>
                          <strong className="text-xs font-black text-slate-800">{player.stats.highestScore}</strong>
                        </div>
                      )}
                      {player.stats.goals !== undefined && (
                        <div className="text-center">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Goals</span>
                          <strong className="text-xs font-black text-slate-800">{player.stats.goals}</strong>
                        </div>
                      )}
                      {player.stats.assists !== undefined && (
                        <div className="text-center">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Assists</span>
                          <strong className="text-xs font-black text-slate-800">{player.stats.assists}</strong>
                        </div>
                      )}
                      {player.stats.matches !== undefined && (
                        <div className="text-center">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Matches</span>
                          <strong className="text-xs font-black text-slate-800">{player.stats.matches}</strong>
                        </div>
                      )}
                      {player.stats.points !== undefined && (
                        <div className="text-center">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Pts</span>
                          <strong className="text-xs font-black text-slate-800">{player.stats.points}</strong>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const body = (
    <div className="flex flex-col lg:flex-row gap-5 items-start text-left">
      {sidebar}
      {main}
    </div>
  );

  if (isModal) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
        onClick={onClose}
      >
        <div
          className="relative w-full min-h-full bg-slate-50 animate-in slide-in-from-bottom-4 duration-250"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Sticky Top Bar */}
          <div
            className="sticky top-0 z-30 flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-white/90 backdrop-blur-md shadow-xs"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center text-base font-black text-white shrink-0 shadow-xs"
                style={{ background: color }}
              >
                {team.emoji || team.name.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-black text-slate-900 truncate">{team.name} — Squad Roster</h1>
                <p className="text-[10px] text-slate-500 font-medium">
                  {squad.length} player{squad.length !== 1 ? 's' : ''}
                  {team.tournamentName ? ` · ${team.tournamentName}` : ''}
                  {team.season ? ` (${team.season})` : ''}
                </p>
              </div>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer border-none shrink-0"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Page Content */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
            {body}
          </div>
        </div>
      </div>
    );
  }

  return body;
};
