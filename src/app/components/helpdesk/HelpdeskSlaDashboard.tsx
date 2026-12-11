import React, { useState } from 'react';
import {
  Clock, Wrench, Shield, ArrowUpCircle,
  XCircle, Play, Pause, UserCheck, Zap, Layers,
  Timer, Target, CheckCircle
} from 'lucide-react';
import type {
  HelpdeskTicket, EscalationSweepResult, ClusterResult,
  DispatchResult, Technician
} from '../../../services/helpdesk/helpdeskSlaService';
import * as api from '../../../services/helpdesk/helpdeskSlaService';
import { useAuth } from '../../../contexts/AuthContext';

type Tab = 'escalation' | 'clustering' | 'dispatch';

export function HelpdeskSlaDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('escalation');

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'escalation', label: 'SLA Escalation', icon: <ArrowUpCircle size={18} /> },
    { key: 'clustering', label: 'Duplicate Clustering', icon: <Layers size={18} /> },
    { key: 'dispatch', label: 'Technician Dispatch', icon: <Wrench size={18} /> },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Shield className="text-red-600" size={28} />
          Helpdesk SLA & Dispatch Engine
        </h1>
        <p className="text-gray-500 mt-1">Multi-level escalation, duplicate clustering, and smart technician dispatch</p>
      </div>

      <div className="flex gap-2 mb-6 border-b">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
              activeTab === tab.key
                ? 'border-red-600 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'escalation' && <EscalationPanel />}
      {activeTab === 'clustering' && <ClusteringPanel />}
      {activeTab === 'dispatch' && <DispatchPanel />}
    </div>
  );
}

function EscalationPanel() {
  const { user } = useAuth();
  const [sweepResult, setSweepResult] = useState<EscalationSweepResult | null>(null);
  const [pauseStatus, setPauseStatus] = useState<string>('');
  const [ticketForm, setTicketForm] = useState({
    title: 'Water leakage in bathroom',
    category: 'WATER_LEAKAGE',
    priority: 'MEDIUM',
    tower: user?.tower ?? '',
    flatNumber: user?.flatNo ?? user?.flatNumber ?? '',
    description: ''
  });
  const [createdTicket, setCreatedTicket] = useState<HelpdeskTicket | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreateTicket = async () => {
    setLoading(true);
    setError('');
    if (!user?.communityId || !Number.isFinite(Number(user.userId))) {
      setError('Your account is missing its active community or user identity. Refresh your profile before creating a ticket.');
      setLoading(false);
      return;
    }
    try {
      const ticket = await api.createTicket({
        ...ticketForm,
        communityId: user.communityId,
        reportedByUserId: Number(user.userId)
      });
      setCreatedTicket(ticket);
    } catch {
      setError('Ticket creation failed. No ticket was recorded; check the connection and retry.');
    }
    setLoading(false);
  };

  const handleSweep = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api.runEscalationSweep();
      setSweepResult(result);
    } catch {
      setError('The escalation service did not respond. No sweep result is available.');
    }
    setLoading(false);
  };

  const handlePauseCheck = async () => {
    setLoading(true);
    setError('');
    try {
      const r = await api.runPauseCheck();
      setPauseStatus(r.status);
    } catch {
      setError('The pause check could not be completed by the server.');
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Timer size={20} /> Create SLA-Tracked Ticket
        </h3>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Title" value={ticketForm.title}
            onChange={e => setTicketForm(f => ({ ...f, title: e.target.value }))} />
          <select className="border rounded-lg px-3 py-2 text-sm" value={ticketForm.category}
            onChange={e => setTicketForm(f => ({ ...f, category: e.target.value }))}>
            <option value="WATER_LEAKAGE">Water Leakage</option>
            <option value="ELECTRICAL">Electrical</option>
            <option value="PLUMBING">Plumbing</option>
            <option value="SECURITY">Security</option>
            <option value="GENERAL">General</option>
          </select>
          <select className="border rounded-lg px-3 py-2 text-sm" value={ticketForm.priority}
            onChange={e => setTicketForm(f => ({ ...f, priority: e.target.value }))}>
            <option value="LOW">Low (pauses off-hours)</option>
            <option value="MEDIUM">Medium (pauses off-hours)</option>
            <option value="HIGH">High (no pause)</option>
            <option value="CRITICAL">Critical (no pause)</option>
          </select>
          <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Tower" value={ticketForm.tower}
            onChange={e => setTicketForm(f => ({ ...f, tower: e.target.value }))} />
          <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Flat number" value={ticketForm.flatNumber}
            onChange={e => setTicketForm(f => ({ ...f, flatNumber: e.target.value }))} />
          <textarea className="col-span-2 border rounded-lg px-3 py-2 text-sm" placeholder="Describe the issue" value={ticketForm.description}
            onChange={e => setTicketForm(f => ({ ...f, description: e.target.value }))} />
        </div>
        <button onClick={handleCreateTicket} disabled={loading}
          className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50">
          Create Ticket with SLA
        </button>

        {createdTicket && (
          <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="text-sm font-medium text-green-800">Ticket Created</div>
            <div className="text-xs text-green-700 mt-1 space-y-1">
              <div>ID: #{createdTicket.id} | Status: {createdTicket.status} | SLA: {createdTicket.slaMinutes}min</div>
              <div>Escalation Level: {createdTicket.escalationLevel} | Paused: {createdTicket.slaPaused ? 'Yes' : 'No'}</div>
              <div>Deadline: {createdTicket.slaDeadline}</div>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <ArrowUpCircle size={20} className="text-amber-600" /> Escalation Sweep
          </h3>
          <p className="text-sm text-gray-500 mb-4">Run the escalation engine to check all breached SLAs and escalate tickets.</p>
          <button onClick={handleSweep} disabled={loading}
            className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-700 disabled:opacity-50 flex items-center gap-2">
            <Play size={16} /> Run Escalation Sweep
          </button>

          {sweepResult && (
            <div className="mt-4 space-y-2">
              <div className="text-sm text-gray-600">Checked {sweepResult.ticketsChecked} tickets, {sweepResult.escalations.length} escalated</div>
              {sweepResult.escalations.map((e, i) => (
                <div key={i} className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-amber-800">
                    <ArrowUpCircle size={14} /> #{e.ticketId} escalated to Level {e.newLevel}
                  </div>
                  <div className="text-xs text-amber-700 mt-1">
                    {e.title} → {e.escalatedTo} (after {e.elapsedMinutes}min)
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border shadow-sm p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Pause size={20} className="text-gray-600" /> Off-Hours Timer Control
          </h3>
          <p className="text-sm text-gray-500 mb-4">Pause SLA timers for low/medium priority tickets during non-working hours (10 PM - 7 AM IST).</p>
          <button onClick={handlePauseCheck} disabled={loading}
            className="bg-gray-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-800 disabled:opacity-50 flex items-center gap-2">
            <Clock size={16} /> Run Off-Hours Check
          </button>
          {pauseStatus && (
            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
              {pauseStatus}
            </div>
          )}

          <div className="mt-4 bg-gray-50 rounded-lg p-4">
            <div className="text-sm font-medium text-gray-700 mb-2">SLA Rules</div>
            <div className="space-y-2 text-xs text-gray-600">
              <div className="flex justify-between"><span>Level 1 → Estate Manager</span><span className="font-mono">2 hours</span></div>
              <div className="flex justify-between"><span>Level 2 → Management Committee</span><span className="font-mono">6 hours</span></div>
              <div className="flex justify-between"><span>Level 3 → Society Chairman</span><span className="font-mono">24 hours</span></div>
              <div className="mt-2 pt-2 border-t text-amber-700">LOW/MEDIUM: Timer pauses 10 PM – 7 AM IST</div>
              <div className="text-red-700">HIGH/CRITICAL: Timer never pauses</div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 rounded-xl border border-blue-200 p-6">
        <h3 className="text-lg font-semibold mb-2 text-blue-900">Ticket resolution</h3>
        <p className="text-sm text-blue-800">Resolve requests from the Helpdesk queue. That workflow verifies technician proof and the resident handoff code before asking the resident to approve closure.</p>
      </div>
    </div>
  );
}

function ClusteringPanel() {
  const { user } = useAuth();
  const [clusterResult, setClusterResult] = useState<ClusterResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [tower, setTower] = useState(user?.tower ?? '');
  const [flatNumber, setFlatNumber] = useState(user?.flatNo ?? user?.flatNumber ?? '');

  const checkDuplicates = async () => {
    if (!user?.communityId || !Number.isFinite(Number(user.userId))) {
      setError('Your account is missing its active community or user identity. Refresh your profile before checking duplicates.');
      return;
    }
    if (!title.trim()) { setError('Enter a ticket title to check for duplicates.'); return; }
    setLoading(true);
    setError('');
    try {
      setClusterResult(await api.detectDuplicates({
        communityId: user.communityId, title: title.trim(), category: 'GENERAL', tower,
        flatNumber, priority: 'MEDIUM', description: title.trim(), reportedByUserId: Number(user.userId)
      }));
    } catch {
      setClusterResult(null);
      setError('The clustering service did not respond. No duplicate result is available.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
          <Layers size={20} className="text-purple-600" /> Check a ticket for related incidents
        </h3>
        <p className="text-sm text-gray-500 mb-4">Compare a real issue against existing tickets in the active community before creating or assigning work.</p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 mb-4">
          <input className="md:col-span-3 border rounded-lg px-3 py-2 text-sm" placeholder="Issue summary" value={title} onChange={e => setTitle(e.target.value)} />
          <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Tower" value={tower} onChange={e => setTower(e.target.value)} />
          <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Flat number" value={flatNumber} onChange={e => setFlatNumber(e.target.value)} />
        </div>
        {error && <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <button onClick={checkDuplicates} disabled={loading}
          className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2">
          <Play size={16} /> Check for duplicates
        </button>

        {clusterResult && (
          <div className={`mt-4 rounded-lg p-4 border ${clusterResult.clustered ? 'bg-purple-50 border-purple-200' : 'bg-gray-50 border-gray-200'}`}>
            <div className="flex items-center gap-2 text-sm font-medium">
              {clusterResult.clustered ? (
                <><Layers size={16} className="text-purple-600" /> <span className="text-purple-800">Cluster Formed</span></>
              ) : (
                <><XCircle size={16} className="text-gray-500" /> <span className="text-gray-700">No Cluster</span></>
              )}
            </div>
            <div className="text-xs mt-2 space-y-1">
              <div>{clusterResult.message}</div>
              {clusterResult.clustered && (
                <>
                  <div>Parent Incident ID: #{clusterResult.parentIncidentId}</div>
                  <div>Cluster Size: {clusterResult.clusterSize} tickets grouped</div>
                  <div className="mt-2 text-purple-700 font-medium">
                    When resolved, all {clusterResult.clusterSize} tickets auto-resolve together.
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4">How Clustering Works</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StepCard step={1} title="Detection" description="New ticket enters → find recent tickets in same category + tower within 15-min window" />
          <StepCard step={2} title="Similarity" description="Compute Jaccard similarity on title tokens. If ≥ 0.4 and ≥ 3 similar tickets → cluster" />
          <StepCard step={3} title="Grouping" description="First ticket becomes parent incident. All others linked. Resolution cascades to all children." />
        </div>
      </div>
    </div>
  );
}

function DispatchPanel() {
  const { user } = useAuth();
  const [dispatchResult, setDispatchResult] = useState<DispatchResult | null>(null);
  const [ticketId, setTicketId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [emergencyTechnicianId, setEmergencyTechnicianId] = useState('');

  React.useEffect(() => {
    if (!user?.communityId) return;
    api.getTechnicians(user.communityId)
      .then(setTechnicians)
      .catch(() => setError('Technician roster could not be loaded for this community.'));
  }, [user?.communityId]);

  const handleDispatch = async () => {
    if (!Number.isInteger(Number(ticketId)) || Number(ticketId) <= 0) { setError('Enter a valid ticket ID.'); return; }
    setLoading(true);
    setError('');
    try {
      const result = await api.assignTechnician(Number(ticketId));
      setDispatchResult(result);
    } catch {
      setDispatchResult(null);
      setError('Technician assignment failed. No assignment was recorded.');
    }
    setLoading(false);
  };

  const handleEmergency = async () => {
    if (!Number.isInteger(Number(ticketId)) || Number(ticketId) <= 0 || !emergencyTechnicianId) { setError('Enter a valid ticket ID and select an on-call technician.'); return; }
    setLoading(true);
    setError('');
    try {
      const result = await api.emergencyOverride(Number(ticketId), Number(emergencyTechnicianId));
      setDispatchResult(result);
    } catch {
      setDispatchResult(null);
      setError('Emergency override failed. No assignment was recorded.');
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Wrench size={20} className="text-blue-600" /> Technician Pool
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left px-4 py-2 font-medium text-gray-600">Name</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Primary Skill</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Secondary</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Tower</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Shift</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Load</th>
              </tr>
            </thead>
            <tbody>
              {technicians.length === 0 ? <tr><td colSpan={6} className="px-4 py-6 text-center text-sm text-gray-500">No live technician roster is available for the active community.</td></tr> : technicians.map(t => (
                <tr key={t.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-2 font-medium">{t.name}</td>
                  <td className="px-4 py-2"><span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs">{t.primarySkill}</span></td>
                  <td className="px-4 py-2 text-xs text-gray-500">{t.secondarySkills || '—'}</td>
                  <td className="px-4 py-2 font-mono">{t.currentTower || '—'}</td>
                  <td className="px-4 py-2 text-xs">{t.shiftStart}–{t.shiftEnd}</td>
                  <td className="px-4 py-2 text-xs">{t.activeTicketCount}/{t.maxConcurrentTickets} {t.isAvailable ? '· Available' : '· Unavailable'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Target size={20} className="text-green-600" /> Smart Dispatch
        </h3>
        <p className="text-sm text-gray-500 mb-4">
          Scoring: 40% distance (walk time / 15min) + 40% workload (active/max) + 20% skill match (primary=0, secondary=0.5). Lowest score wins.
        </p>

        <div className="flex items-center gap-4 mb-4">
          <input className="border rounded-lg px-3 py-2 text-sm w-32" placeholder="Ticket ID" value={ticketId}
            onChange={e => setTicketId(e.target.value)} />
          <select className="border rounded-lg px-3 py-2 text-sm" value={emergencyTechnicianId} onChange={e => setEmergencyTechnicianId(e.target.value)}>
            <option value="">Select emergency technician</option>
            {technicians.filter(t => t.active).map(t => <option key={t.id} value={t.id}>{t.name} · {t.primarySkill}</option>)}
          </select>
          <button onClick={handleDispatch} disabled={loading}
            className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 flex items-center gap-2">
            <UserCheck size={16} /> Auto-Assign
          </button>
          <button onClick={handleEmergency} disabled={loading}
            className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 flex items-center gap-2">
            <Zap size={16} /> Emergency Override
          </button>
        </div>

        {dispatchResult && (
          <div className={`mt-4 rounded-lg p-4 border ${dispatchResult.assigned ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center gap-2 text-sm font-medium">
              {dispatchResult.assigned ? (
                <><CheckCircle size={16} className="text-green-600" /> <span className="text-green-800">Assigned to {dispatchResult.technicianName}</span></>
              ) : (
                <><XCircle size={16} className="text-red-600" /> <span className="text-red-800">{dispatchResult.message}</span></>
              )}
            </div>

            {dispatchResult.candidates.length > 0 && (
              <div className="mt-3">
                <div className="text-xs font-medium text-gray-600 mb-2">Candidate Ranking:</div>
                <div className="space-y-1">
                  {dispatchResult.candidates.map((c, i) => (
                    <div key={c.id} className={`flex items-center gap-3 text-xs p-2 rounded ${i === 0 ? 'bg-green-100' : 'bg-gray-50'}`}>
                      <span className="w-5 text-center font-bold text-gray-500">#{i + 1}</span>
                      <span className="w-32 font-medium">{c.name}</span>
                      <span className="text-gray-500">Score: <span className="font-mono">{c.score.toFixed(3)}</span></span>
                      <span className="text-gray-500">Walk: {c.walkMinutes}min</span>
                      <span className="text-gray-500">Load: {(c.workloadPct * 100).toFixed(0)}%</span>
                      {i === 0 && <span className="bg-green-600 text-white px-2 py-0.5 rounded text-[10px]">SELECTED</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4">Dispatch Algorithm</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StepCard step={1} title="Skill Match" description="Filter technicians by required skill (primary or secondary CSV match)" />
          <StepCard step={2} title="Availability" description="Check shift hours, on-duty status, and concurrent ticket capacity" />
          <StepCard step={3} title="Scoring" description="40% distance + 40% workload + 20% skill primacy → composite score" />
          <StepCard step={4} title="Assignment" description="Lowest score wins. Emergency override bypasses all checks." />
        </div>
      </div>
    </div>
  );
}

function StepCard({ step, title, description }: { step: number; title: string; description: string }) {
  return (
    <div className="bg-gray-50 rounded-lg p-4">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-6 h-6 rounded-full bg-red-600 text-white text-xs flex items-center justify-center font-bold">{step}</div>
        <span className="text-sm font-semibold text-gray-800">{title}</span>
      </div>
      <p className="text-xs text-gray-600">{description}</p>
    </div>
  );
}

export default HelpdeskSlaDashboard;
