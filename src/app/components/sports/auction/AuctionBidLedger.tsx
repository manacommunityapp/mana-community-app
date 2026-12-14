import { useMemo, useState } from 'react';
import { Download, RefreshCw, Search } from 'lucide-react';
import type { AuctionActionHistoryEntry } from '../../../../types/api';

interface AuctionBidLedgerProps {
  entries: AuctionActionHistoryEntry[];
  onRefresh?: () => void;
  seasonName?: string;
}

const ACTION_BADGES: Record<string, { label: string; cls: string }> = {
  BID_PLACED: { label: 'Bid', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  PLAYER_SOLD: { label: 'Sold', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  PLAYER_PASSED: { label: 'Unsold / Passed', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  PLAYER_PICKED: { label: 'On Block', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  PLAYER_WITHDRAWN: { label: 'Withdrawn', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  PLAYER_UNDONE: { label: 'Undone', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export function AuctionBidLedger({ entries, onRefresh, seasonName }: AuctionBidLedgerProps) {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [teamFilter, setTeamFilter] = useState('ALL');

  const teamOptions = useMemo(() => {
    const names = new Set<string>();
    for (const e of entries) {
      if (e.teamName?.trim()) names.add(e.teamName.trim());
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [entries]);

  const actionOptions = useMemo(() => {
    const actions = new Set<string>();
    for (const e of entries) {
      if (e.action) actions.add(e.action);
    }
    return Array.from(actions);
  }, [entries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (actionFilter !== 'ALL' && e.action !== actionFilter) return false;
      if (teamFilter !== 'ALL' && (e.teamName || '').trim() !== teamFilter) return false;
      if (!q) return true;
      return [e.playerName, e.teamName, e.performedBy, e.notes, e.action]
        .some((v) => v?.toLowerCase().includes(q));
    });
  }, [entries, search, actionFilter, teamFilter]);

  const totalBids = useMemo(() => filtered.filter((e) => e.action === 'BID_PLACED').length, [filtered]);
  const totalSales = useMemo(() => filtered.filter((e) => e.action === 'PLAYER_SOLD').length, [filtered]);

  const handleExportCsv = () => {
    const headers = ['Action', 'Player', 'Team', 'Amount', 'Performed By', 'Notes', 'Timestamp'];
    const rows = filtered.map((e) => [
      e.action,
      e.playerName || '',
      e.teamName || '',
      e.amount != null ? String(e.amount) : '',
      e.performedBy || '',
      e.notes || '',
      e.loggedAt ? new Date(e.loggedAt).toISOString() : '',
    ]);
    const csv = [
      headers.join(','),
      ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bid-ledger-${(seasonName || 'auction').replace(/\s+/g, '-').toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card card-gold space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="sec-title !m-0">Bid &amp; Action Ledger</div>
          <div className="text-xs text-[var(--muted)] mt-0.5">
            Read-only audit trail of bids, sales, passes, and organizer actions ({filtered.length} of {entries.length})
          </div>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <span className="tag tag-gold" style={{ fontSize: 10 }}>Bids: {totalBids}</span>
          <span className="tag tag-green" style={{ fontSize: 10 }}>Sales: {totalSales}</span>
          {onRefresh && (
            <button type="button" className="btn btn-outline btn-sm flex items-center gap-1.5 min-h-[36px]" onClick={onRefresh}>
              <RefreshCw size={12} /> Refresh
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline btn-sm flex items-center gap-1.5 min-h-[36px]"
            disabled={filtered.length === 0}
            onClick={handleExportCsv}
          >
            <Download size={12} /> Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="relative">
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
          <input
            className="finput w-full"
            style={{ paddingLeft: 32, fontSize: 12 }}
            placeholder="Search player, team, organizer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter by Action"
          className="fselect w-full py-1.5 px-3 text-xs"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
        >
          <option value="ALL">All Actions</option>
          {actionOptions.map((act) => (
            <option key={act} value={act}>
              {ACTION_BADGES[act]?.label || act.replaceAll('_', ' ')}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by Team"
          className="fselect w-full py-1.5 px-3 text-xs"
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
        >
          <option value="ALL">All Teams</option>
          {teamOptions.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="text-sm text-[var(--muted)] text-center py-8">
          {entries.length === 0 ? 'No bid or auction actions recorded yet.' : 'No ledger entries match the current filters.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse min-w-[560px] text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-left text-[10px] uppercase tracking-wider text-[var(--muted)]">
                <th className="py-2 px-3">Action</th>
                <th className="py-2 px-3">Player</th>
                <th className="py-2 px-3">Team</th>
                <th className="py-2 px-3 text-right">Amount</th>
                <th className="py-2 px-3 hidden sm:table-cell">By</th>
                <th className="py-2 px-3 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => {
                const badge = ACTION_BADGES[item.action] || {
                  label: item.action.replaceAll('_', ' '),
                  cls: 'bg-slate-100 text-slate-700 border-slate-200',
                };
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{item.playerName || '—'}</td>
                    <td className="py-2.5 px-3 text-slate-700">{item.teamName || '—'}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-emerald-700 whitespace-nowrap">
                      {item.amount != null ? `₹${item.amount.toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 hidden sm:table-cell">{item.performedBy || '—'}</td>
                    <td className="py-2.5 px-3 text-right text-[11px] text-[var(--muted)] whitespace-nowrap">
                      {item.loggedAt ? new Date(item.loggedAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
