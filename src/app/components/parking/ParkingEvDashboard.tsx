import React, { useCallback, useEffect, useState } from 'react';
import {
  Car, Zap, AlertTriangle, MapPin, Battery, Shield,
  CheckCircle, XCircle, Users, Plug, Eye,
  ParkingCircle, Gauge
} from 'lucide-react';
import type {
  AllocationResult, ParkingBay, ReservationResult, SessionEndResult,
  ViolationResult, ViolationCheckResult
} from '../../../services/parking/parkingEvService';
import * as api from '../../../services/parking/parkingEvService';
import { useAuth } from '../../../contexts/AuthContext';

/** Who may charge a session to any flat; the server bills everybody else's to their own. */
const OFFICE_ROLES = ['SUPER_ADMIN', 'ADMIN', 'SOCIETY_ADMIN', 'COMMUNITY_ADMIN', 'ESTATE_MANAGER', 'FACILITY_MANAGER', 'FACILITY_ADMIN'];

const messageOf = (error: unknown) =>
  error instanceof Error && error.message ? error.message : 'Something went wrong. Please try again.';

/** What the server holds, or its reason for not giving it. */
function useServerData<T>(load: () => Promise<T>) {
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  const reload = useCallback(
    () => load().then(data => setState({ data }), error => setState({ error: messageOf(error) })),
    [load]);
  useEffect(() => { void reload(); }, [reload]);
  return { ...state, reload };
}

/** Runs one request at a time and keeps its answer or the reason it was refused, never both. */
function useAction<T>() {
  const [state, setState] = useState<{ result?: T; error?: string; busy?: boolean }>({});
  const run = async (action: () => Promise<T>) => {
    setState({ busy: true });
    try {
      setState({ result: await action() });
      return true;
    } catch (error) {
      setState({ error: messageOf(error) });
      return false;
    }
  };
  return { ...state, run };
}

type Tab = 'visitor' | 'ev' | 'violation';

export function ParkingEvDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('visitor');

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'visitor', label: 'Visitor Parking', icon: <Car size={18} /> },
    { key: 'ev', label: 'EV Charging', icon: <Zap size={18} /> },
    { key: 'violation', label: 'Violations', icon: <AlertTriangle size={18} /> },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ParkingCircle className="text-indigo-600" size={28} />
          Parking, EV Charging & Vehicle Management
        </h1>
        <p className="text-gray-500 mt-1">Visitor bays, shared EV chargers and parking violations</p>
      </div>

      <div className="flex gap-2 mb-6 border-b">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
              activeTab === tab.key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'visitor' && <VisitorPanel />}
      {activeTab === 'ev' && <EvChargingPanel />}
      {activeTab === 'violation' && <ViolationPanel />}
    </div>
  );
}

const loadVisitorParking = async () => {
  const [status, bays] = await Promise.all([api.getParkingStatus(), api.getBays()]);
  return { status, basements: byBasement(bays.filter(bay => bay.bayType === 'VISITOR')) };
};

function byBasement(bays: ParkingBay[]) {
  return [...new Set(bays.map(bay => bay.basement))].sort().map(name => {
    const here = bays.filter(bay => bay.basement === name);
    return {
      name,
      total: here.length,
      available: here.filter(bay => bay.status === 'AVAILABLE').length,
      clearance: [...new Set(here.map(bay => bay.vehicleClearance))].filter(Boolean).join(', '),
    };
  });
}

const EMPTY_VISIT = { vehicleNumber: '', vehicleType: 'SEDAN', visitorName: '', hostFlat: '', preferredBasement: '' };

function VisitorPanel() {
  const { data, error: loadError, reload } = useServerData(loadVisitorParking);
  const { result, error, busy, run } = useAction<AllocationResult>();
  const [form, setForm] = useState(EMPTY_VISIT);
  const status = data?.status;
  const basements = data?.basements ?? [];

  const handleAllocate = async () => {
    const { preferredBasement, ...visit } = form;
    if (await run(() => api.allocateVisitor(preferredBasement ? { ...visit, preferredBasement } : visit))) await reload();
  };

  return (
    <div className="space-y-6">
      <Refusal message={loadError} />
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard icon={<ParkingCircle />} label="Total Visitor Bays" value={status?.totalVisitorBays} color="indigo" />
        <StatCard icon={<Car />} label="Available" value={status?.available} color="green" />
        <StatCard icon={<MapPin />} label="Occupied" value={status?.occupied} color="amber" />
        <StatCard icon={<Users />} label="Active Bookings" value={status?.activeBookings} color="blue" />
      </div>

      {data && basements.length === 0 && <EmptyNote>No visitor bays have been set up for this society yet.</EmptyNote>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {basements.map(b => (
          <div key={b.name} className="bg-white rounded-xl border shadow-sm p-4">
            <div className="flex justify-between items-center mb-3">
              <span className="text-lg font-bold text-gray-900">Basement {b.name}</span>
              <span className="text-xs px-2 py-1 rounded bg-indigo-50 text-indigo-700">{b.clearance}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-gray-200 rounded-full h-3">
                <div className="bg-indigo-500 h-3 rounded-full" style={{ width: `${((b.total - b.available) / b.total) * 100}%` }} />
              </div>
              <span className="text-sm font-mono text-gray-600">{b.available} of {b.total} free</span>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Car size={20} /> Gate Check-In Allocation
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
          <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Vehicle Number" value={form.vehicleNumber}
            onChange={e => setForm(f => ({ ...f, vehicleNumber: e.target.value }))} />
          <select className="border rounded-lg px-3 py-2 text-sm" value={form.vehicleType}
            onChange={e => setForm(f => ({ ...f, vehicleType: e.target.value }))}>
            <option value="SEDAN">Sedan</option>
            <option value="SUV">SUV</option>
            <option value="BIKE">Bike</option>
            <option value="EV">EV</option>
          </select>
          <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Visitor Name" value={form.visitorName}
            onChange={e => setForm(f => ({ ...f, visitorName: e.target.value }))} />
          <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Host Flat" value={form.hostFlat}
            onChange={e => setForm(f => ({ ...f, hostFlat: e.target.value }))} />
          <select className="border rounded-lg px-3 py-2 text-sm" value={form.preferredBasement}
            onChange={e => setForm(f => ({ ...f, preferredBasement: e.target.value }))}>
            <option value="">Any Basement</option>
            {basements.map(b => <option key={b.name} value={b.name}>{b.name}</option>)}
          </select>
        </div>
        <button onClick={handleAllocate} disabled={busy || !form.vehicleNumber.trim() || !form.visitorName.trim() || !form.hostFlat.trim()}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2">
          <MapPin size={16} /> Allocate Nearest Bay
        </button>
        <Refusal message={error} />

        {result && (
          <div className={`mt-4 rounded-lg p-4 border ${result.allocated ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center gap-2 text-sm font-medium">
              {result.allocated ? <CheckCircle size={16} className="text-green-600" /> : <XCircle size={16} className="text-red-600" />}
              <span className={result.allocated ? 'text-green-800' : 'text-red-800'}>{result.message}</span>
            </div>
            {result.allocated && (
              <div className="text-xs mt-2 space-y-1 text-green-700">
                <div>Bay: <span className="font-mono font-bold">{result.basement}-{result.bayNumber}</span></div>
                <div>Booking ID: #{result.bookingId}</div>
                <div>Remaining visitor spots: {result.remainingSpots}</div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const loadChargers = () => api.getChargers();

function EvChargingPanel() {
  const { user } = useAuth();
  const isOffice = (user?.roles ?? []).some(role => OFFICE_ROLES.includes(role.trim().toUpperCase().replace(/^ROLE_/, '')));
  const { data: chargers, error: loadError, reload } = useServerData(loadChargers);
  const reserve = useAction<ReservationResult>();
  const end = useAction<SessionEndResult>();
  const [form, setForm] = useState({ flatNumber: '', vehicleNumber: '' });
  const [sessionId, setSessionId] = useState('');
  const count = (status: string) => chargers?.filter(c => c.status === status).length;

  const handleReserve = async () => {
    const flatNumber = isOffice ? form.flatNumber.trim() : '';
    const request = { vehicleNumber: form.vehicleNumber, ...(flatNumber ? { flatNumber } : {}) };
    if (await reserve.run(() => api.reserveCharger(request))) await reload();
  };

  const handleEnd = async () => {
    if (await end.run(() => api.endSession(Number(sessionId)))) await reload();
  };

  return (
    <div className="space-y-6">
      <Refusal message={loadError} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard icon={<Plug />} label="Total Chargers" value={chargers?.length} color="green" />
        <StatCard icon={<Zap />} label="Charging Now" value={count('CHARGING')} color="amber" />
        <StatCard icon={<Battery />} label="Available" value={count('AVAILABLE')} color="blue" />
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Plug size={20} className="text-green-600" /> Charger Status
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left px-4 py-2 font-medium text-gray-600">Charger</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Power</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Connector</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody>
              {chargers?.map(c => (
                <tr key={c.chargerCode} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-2 font-mono font-medium">{c.chargerCode}</td>
                  <td className="px-4 py-2">{c.powerKw} kW</td>
                  <td className="px-4 py-2 text-xs">{c.connectorType || '-'}</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      c.status === 'AVAILABLE' ? 'bg-green-100 text-green-700' :
                      c.status === 'CHARGING' ? 'bg-amber-100 text-amber-700' :
                      'bg-red-100 text-red-700'
                    }`}>{c.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {chargers?.length === 0 && <EmptyNote>No chargers have been set up for this society yet.</EmptyNote>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Zap size={20} className="text-green-600" /> Reserve Charger
          </h3>
          <div className="space-y-3 mb-4">
            {isOffice && (
              <input className="border rounded-lg px-3 py-2 text-sm w-full" placeholder="Flat to bill (leave empty for your own)" value={form.flatNumber}
                onChange={e => setForm(f => ({ ...f, flatNumber: e.target.value }))} />
            )}
            <input className="border rounded-lg px-3 py-2 text-sm w-full" placeholder="Vehicle Number" value={form.vehicleNumber}
              onChange={e => setForm(f => ({ ...f, vehicleNumber: e.target.value }))} />
          </div>
          <button onClick={handleReserve} disabled={reserve.busy || !form.vehicleNumber.trim()}
            className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 flex items-center gap-2">
            <Plug size={16} /> Reserve & Start
          </button>
          <Refusal message={reserve.error} />
          {reserve.result && (
            <div className={`mt-4 rounded-lg p-3 border ${reserve.result.startedCharging ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
              <div className="text-sm font-medium">{reserve.result.message}</div>
              <div className="text-xs mt-1">Session #{reserve.result.sessionId}
                {reserve.result.queuePosition > 0 && ` | Queue position: ${reserve.result.queuePosition}`}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border shadow-sm p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Gauge size={20} className="text-amber-600" /> End Session & Bill
          </h3>
          <div className="flex gap-3 mb-4">
            <input className="border rounded-lg px-3 py-2 text-sm flex-1" placeholder="Session ID" value={sessionId}
              onChange={e => setSessionId(e.target.value)} />
            <button onClick={handleEnd} disabled={end.busy || !/^[1-9]\d*$/.test(sessionId.trim())}
              className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-700 disabled:opacity-50">
              End & Calculate
            </button>
          </div>
          <Refusal message={end.error} />
          {end.result && (
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm"><span>Energy consumed</span><span className="font-mono">{end.result.energyKwh} kWh</span></div>
              <div className="flex justify-between text-sm"><span>Energy cost</span><span className="font-mono">₹{end.result.energyCost}</span></div>
              {end.result.overstayMinutes > 0 && (
                <div className="flex justify-between text-sm text-red-600"><span>Overstay penalty ({end.result.overstayMinutes}min)</span><span className="font-mono">₹{end.result.overstayPenalty}</span></div>
              )}
              <div className="flex justify-between text-sm font-bold border-t pt-2"><span>Total to bill</span><span className="font-mono">₹{end.result.totalAmount}</span></div>
              <div className={`text-xs mt-1 px-2 py-1 rounded inline-block ${end.result.status === 'OVERSTAY' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                {end.result.status}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const loadViolations = () => api.getViolations();

function ViolationPanel() {
  const { data: violations, error: loadError, reload } = useServerData(loadViolations);
  const report = useAction<ViolationResult>();
  const check = useAction<ViolationCheckResult>();
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [violationType, setViolationType] = useState('FIRE_LANE');
  const busy = report.busy || check.busy;
  const count = (type: string) => violations?.filter(v => v.violationType === type).length;

  const handleReport = async () => {
    if (await report.run(() => api.reportViolation({ vehicleNumber, violationType }))) await reload();
  };

  const handleCheck = () => check.run(() => api.checkVehicle(vehicleNumber));

  return (
    <div className="space-y-6">
      <Refusal message={loadError} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard icon={<AlertTriangle />} label="Reported Violations" value={violations?.length} color="red" />
        <StatCard icon={<Shield />} label="Fire Lane" value={count('FIRE_LANE')} color="amber" />
        <StatCard icon={<Eye />} label="Wrong Slot" value={count('WRONG_SLOT')} color="purple" />
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Shield size={20} className="text-red-600" /> Report Violation
        </h3>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 text-xs text-amber-800">
          A registered vehicle's owner gets a message in the app. For a visitor, contact the host flat yourself.
        </div>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Vehicle Number" value={vehicleNumber}
            onChange={e => setVehicleNumber(e.target.value)} />
          <select className="border rounded-lg px-3 py-2 text-sm" value={violationType}
            onChange={e => setViolationType(e.target.value)}>
            <option value="FIRE_LANE">Fire Lane</option>
            <option value="WRONG_SLOT">Wrong Slot</option>
            <option value="DOUBLE_PARK">Double Park</option>
            <option value="OVERSTAY">Overstay</option>
          </select>
        </div>
        <div className="flex gap-3">
          <button onClick={handleReport} disabled={busy || !vehicleNumber.trim()}
            className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 flex items-center gap-2">
            <AlertTriangle size={16} /> Report Violation
          </button>
          <button onClick={handleCheck} disabled={busy || !vehicleNumber.trim()}
            className="bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50 flex items-center gap-2">
            <Eye size={16} /> Check Vehicle
          </button>
        </div>
        <Refusal message={check.error} />
        <Refusal message={report.error} />

        {check.result && (
          <div className={`mt-4 rounded-lg p-3 border ${check.result.inCorrectSpot ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
            <div className="text-sm font-medium">{check.result.message}</div>
            <div className="text-xs mt-1">{check.result.flatNumber && <>Flat: {check.result.flatNumber} | Assigned: {check.result.assignedBay} | </>}Registered: {check.result.registered ? 'Yes' : 'No'}</div>
          </div>
        )}

        {report.result && (
          <div role="status" className={`mt-4 border rounded-lg p-4 text-sm ${report.result.recorded || report.result.ownerNotified ? 'bg-green-50 border-green-200 text-green-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
            <div className="font-medium">{report.result.vehicleNumber}: {report.result.violationType.replace(/_/g, ' ')}</div>
            <div className="mt-1">{report.result.message}</div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4">Reported Violations</h3>
        {violations?.length === 0 && <EmptyNote>No visitor vehicles are reported at the moment.</EmptyNote>}
        <ul className="divide-y">
          {violations?.map(v => (
            <li key={v.id} className="py-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className="font-mono font-medium">{v.vehicleNumber}</span>
              <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-700">{(v.violationType ?? '').replace(/_/g, ' ')}</span>
              <span className="text-gray-600">Bay {v.assignedBasement}-{v.assignedBayNumber}</span>
              {v.hostFlat && <span className="text-gray-600">Visiting {v.hostFlat}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Why the server did not do what was asked, in its own words. */
function Refusal({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="mt-4 rounded-lg p-3 border bg-red-50 border-red-200 text-sm text-red-800 flex items-center gap-2">
      <XCircle size={16} className="shrink-0" /> {message}
    </div>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-gray-500 py-2">{children}</p>;
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value?: number; color: string }) {
  const colors: Record<string, string> = {
    red: 'bg-red-50 text-red-600', blue: 'bg-blue-50 text-blue-600', green: 'bg-green-50 text-green-600',
    amber: 'bg-amber-50 text-amber-600', purple: 'bg-purple-50 text-purple-600', indigo: 'bg-indigo-50 text-indigo-600',
  };
  return (
    <div className="bg-white rounded-xl border shadow-sm p-4 flex items-center gap-3">
      <div className={`p-2 rounded-lg ${colors[color]}`}>{icon}</div>
      <div><div className="text-2xl font-bold text-gray-900">{value ?? '–'}</div><div className="text-xs text-gray-500">{label}</div></div>
    </div>
  );
}

export default ParkingEvDashboard;
