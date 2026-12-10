import React, { useState, useEffect } from 'react';
import {
  Truck, MapPin, CheckCircle, Clock, AlertTriangle, Snowflake,
  Building, ChevronRight, UserCheck, ShieldCheck, CheckCheck, Camera, RefreshCw
} from 'lucide-react';
import { freshVendorService } from '../../../../services/freshVendorService';

interface DeliveryItem {
  id: number;
  orderId?: number;
  customerName: string;
  tower: string;
  flatNo: string;
  orderNumber: string;
  productSummary: string;
  handlingClass: 'CHILLED_COLD_CHAIN' | 'AMBIENT' | 'FROZEN';
  status: 'PENDING' | 'DELIVERED' | 'RESCHEDULED';
  deliveredAt?: string;
}

interface DeliveryBatch {
  id: number;
  batchCode: string;
  communityName: string;
  deliveryDate: string;
  assignedRunner: string;
  runnerContact: string;
  status: 'PLANNED' | 'IN_TRANSIT' | 'COMPLETED';
  totalDrops: number;
  completedDrops: number;
  handlingClass: 'CHILLED_COLD_CHAIN' | 'AMBIENT';
  items: DeliveryItem[];
}

const INITIAL_BATCHES: DeliveryBatch[] = [
  {
    id: 1,
    batchCode: 'RUN-20261104-PL01',
    communityName: 'Prestige Lakeside Habitat',
    deliveryDate: '2026-11-04',
    assignedRunner: 'Ramesh Verma',
    runnerContact: '+91 98765 43210',
    status: 'IN_TRANSIT',
    totalDrops: 4,
    completedDrops: 2,
    handlingClass: 'CHILLED_COLD_CHAIN',
    items: [
      {
        id: 101,
        customerName: 'Ananya Sharma',
        tower: 'Tower 4',
        flatNo: '802',
        orderNumber: 'ORD-9821',
        productSummary: 'Fresh Cut Papaya (250g) x 2, Idli Batter (1L)',
        handlingClass: 'CHILLED_COLD_CHAIN',
        status: 'DELIVERED',
        deliveredAt: '06:45 AM'
      },
      {
        id: 102,
        customerName: 'Vikram Joshi',
        tower: 'Tower 4',
        flatNo: '1105',
        orderNumber: 'ORD-9825',
        productSummary: 'High Protein Athlete Bowl x 1',
        handlingClass: 'CHILLED_COLD_CHAIN',
        status: 'DELIVERED',
        deliveredAt: '06:52 AM'
      },
      {
        id: 103,
        customerName: 'Kavitha Rao',
        tower: 'Tower 7',
        flatNo: '304',
        orderNumber: 'ORD-9831',
        productSummary: 'Cold Pressed Valencia Orange Juice (500ml)',
        handlingClass: 'CHILLED_COLD_CHAIN',
        status: 'PENDING'
      },
      {
        id: 104,
        customerName: 'Sunil Nair',
        tower: 'Tower 9',
        flatNo: '1401',
        orderNumber: 'ORD-9834',
        productSummary: 'Organic Ragi Dosa Batter (1L)',
        handlingClass: 'CHILLED_COLD_CHAIN',
        status: 'PENDING'
      }
    ]
  },
  {
    id: 2,
    batchCode: 'RUN-20261104-PL02',
    communityName: 'Sobha Dream Acres',
    deliveryDate: '2026-11-04',
    assignedRunner: 'Arjun Das',
    runnerContact: '+91 91234 56789',
    status: 'PLANNED',
    totalDrops: 3,
    completedDrops: 0,
    handlingClass: 'CHILLED_COLD_CHAIN',
    items: [
      {
        id: 201,
        customerName: 'Priya Iyer',
        tower: 'Wing A',
        flatNo: '402',
        orderNumber: 'ORD-9840',
        productSummary: 'Farm Fresh Strawberries (Grade A), Batter (1L)',
        handlingClass: 'CHILLED_COLD_CHAIN',
        status: 'PENDING'
      }
    ]
  }
];

export const FreshDispatchRoutingHub: React.FC = () => {
  const [batches, setBatches] = useState<DeliveryBatch[]>(INITIAL_BATCHES);
  const [selectedBatchId, setSelectedBatchId] = useState<number>(INITIAL_BATCHES[0].id);
  const [syncing, setSyncing] = useState(false);
  const [otpTarget, setOtpTarget] = useState<DeliveryItem | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [submittingOtp, setSubmittingOtp] = useState(false);
  const [failTarget, setFailTarget] = useState<DeliveryItem | null>(null);
  const [failOrderId, setFailOrderId] = useState<string>('');
  const [failIsPerishable, setFailIsPerishable] = useState(true);
  const [failCalls, setFailCalls] = useState(2);
  const [failWait, setFailWait] = useState(15);
  const [failReason, setFailReason] = useState('Resident unreachable');
  const [submittingFail, setSubmittingFail] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadRoutes = async () => {
    setSyncing(true);
    try {
      const routes = await freshVendorService.getDeliveryRoutes();
      if (Array.isArray(routes) && routes.length > 0) {
        const mapped: DeliveryBatch[] = routes.map((r: any) => {
          let stops: any[] = [];
          try {
            stops = typeof r.routeStopsJson === 'string' ? JSON.parse(r.routeStopsJson) : [];
          } catch {
            stops = [];
          }
          return {
            id: Number(r.id),
            batchCode: r.routeRef || `RTE-${r.id}`,
            communityName: r.community?.name || 'Community Route',
            deliveryDate: r.manifestDate || new Date().toISOString().split('T')[0],
            assignedRunner: r.runnerName || 'Assigned Runner',
            runnerContact: r.slotLabel || '06:00_08:00',
            status: r.status === 'COMPLETED' ? 'COMPLETED' : 'IN_TRANSIT',
            totalDrops: stops.length,
            completedDrops: 0,
            handlingClass: 'CHILLED_COLD_CHAIN',
            items: stops.map((s: any, idx: number) => ({
              id: Number(s.fulfilmentGroupId || idx + 1),
              orderId: s.orderId ? Number(s.orderId) : undefined,
              customerName: s.residentName || 'Resident',
              tower: s.address?.split('-')[0]?.trim() || `Stop #${s.sequence || idx + 1}`,
              flatNo: s.address || '',
              orderNumber: s.orderNumber || `ORD-${idx + 1}`,
              productSummary: `${s.specialInstructions || 'Ring doorbell'}${s.isCod ? ` • COD ₹${s.cashToCollect}` : ''}`,
              handlingClass: 'CHILLED_COLD_CHAIN',
              status: 'PENDING',
            })),
          };
        });
        setBatches(mapped);
        setSelectedBatchId(mapped[0].id);
      }
    } catch {
      // Fallback to initial demo batches when offline
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    loadRoutes();
  }, []);

  const handleGenerateManifests = async () => {
    setSyncing(true);
    try {
      await freshVendorService.generateManifests();
      await loadRoutes();
    } finally {
      setSyncing(false);
    }
  };

  const selectedBatch = batches.find(b => b.id === selectedBatchId) || batches[0];

  const submitOtpHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpTarget || !otpInput.trim()) return;
    setSubmittingOtp(true);
    setActionError(null);
    try {
      await freshVendorService.verifyFulfilmentHandover(otpTarget.id, otpInput.trim());
      setBatches(batches.map(b => {
        if (b.id === selectedBatchId) {
          const updatedItems = b.items.map(it =>
            it.id === otpTarget.id
              ? {
                  ...it,
                  status: 'DELIVERED' as const,
                  deliveredAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }
              : it
          );
          const completed = updatedItems.filter(i => i.status === 'DELIVERED').length;
          return {
            ...b,
            items: updatedItems,
            completedDrops: completed,
            status: completed === b.totalDrops ? 'COMPLETED' : 'IN_TRANSIT'
          };
        }
        return b;
      }));
      setOtpTarget(null);
      setOtpInput('');
    } catch (err: any) {
      setActionError(err?.message || 'OTP verification failed.');
    } finally {
      setSubmittingOtp(false);
    }
  };

  const submitFailedDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!failTarget) return;
    const oid = Number(failOrderId || failTarget.orderId);
    if (!oid) {
      setActionError('Numeric Order ID is required to log a failed delivery.');
      return;
    }
    setSubmittingFail(true);
    setActionError(null);
    try {
      await freshVendorService.markDeliveryFailed(oid, {
        fulfilmentGroupId: failTarget.id,
        isPerishable: failIsPerishable,
        callAttempts: failCalls,
        doorWaitMinutes: failWait,
        reason: failReason,
      });
      setBatches(batches.map(b =>
        b.id === selectedBatchId
          ? {
              ...b,
              items: b.items.map(it => it.id === failTarget.id ? { ...it, status: 'RESCHEDULED' as const } : it)
            }
          : b
      ));
      setFailTarget(null);
    } catch (err: any) {
      setActionError(err?.message || 'Could not record failed delivery.');
    } finally {
      setSubmittingFail(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-50 text-cyan-600 rounded-xl">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Mana Fresh Dispatch & Route Logistics</h1>
              <p className="text-sm text-gray-500">Community gate dispatch, cold-chain handover & TSP doorstep sort sequencing</p>
            </div>
          </div>
        </div>
        <button
          onClick={handleGenerateManifests}
          disabled={syncing}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-semibold transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Generating TSP Routes...' : 'Generate Daily Manifests'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Dispatch Runs List */}
        <div className="space-y-4">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Active Community Runs</h2>
          {batches.map(batch => (
            <div
              key={batch.id}
              onClick={() => setSelectedBatchId(batch.id)}
              className={`p-4 rounded-2xl border cursor-pointer transition ${
                selectedBatchId === batch.id
                  ? 'bg-white border-cyan-500 shadow-md ring-2 ring-cyan-100'
                  : 'bg-white border-gray-100 hover:border-gray-200'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="font-semibold text-gray-900 text-sm">{batch.communityName}</div>
                  <div className="text-xs font-mono text-cyan-600 mt-0.5">{batch.batchCode}</div>
                </div>
                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  batch.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' :
                  batch.status === 'IN_TRANSIT' ? 'bg-cyan-50 text-cyan-700' : 'bg-gray-100 text-gray-600'
                }`}>
                  {batch.status.replace('_', ' ')}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                <UserCheck className="w-3.5 h-3.5 text-gray-400" />
                <span>Runner: {batch.assignedRunner}</span>
              </div>

              {/* Progress bar */}
              <div>
                <div className="flex justify-between text-[11px] text-gray-500 mb-1 font-medium">
                  <span>Drop Progress</span>
                  <span>{batch.completedDrops} / {batch.totalDrops} completed</span>
                </div>
                <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-cyan-500 h-full transition-all"
                    style={{ width: `${(batch.completedDrops / (batch.totalDrops || 1)) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Right: Selected Batch Drop Sequence */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-100 gap-2">
              <div>
                <h3 className="font-bold text-gray-900 text-base">{selectedBatch.communityName} Doorstep Manifest</h3>
                <p className="text-xs text-gray-400">Optimized Tower & Flat sequencing for morning delivery run</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-3 py-1 bg-cyan-50 text-cyan-700 text-xs font-medium rounded-lg">
                  <Snowflake className="w-3.5 h-3.5" /> Chilled Cold Chain
                </div>
              </div>
            </div>

            {/* Stops list */}
            <div className="space-y-3">
              {selectedBatch.items.map((item, idx) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    item.status === 'DELIVERED' ? 'bg-emerald-50/40 border-emerald-100' : 'bg-white border-gray-100'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center font-bold text-xs shrink-0">
                      {idx + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900 text-sm">{item.customerName}</span>
                        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-medium">
                          {item.tower} - {item.flatNo}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">{item.productSummary}</div>
                      <div className="text-[11px] text-gray-400 font-mono mt-0.5">{item.orderNumber}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-center">
                    {item.status === 'DELIVERED' ? (
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-100 px-3 py-1.5 rounded-xl">
                        <CheckCheck className="w-4 h-4" /> Delivered at {item.deliveredAt}
                      </span>
                    ) : item.status === 'RESCHEDULED' ? (
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-100 px-3 py-1.5 rounded-xl">
                        <AlertTriangle className="w-4 h-4" /> Delivery Failed / Logged
                      </span>
                    ) : (
                      <>
                        <button
                          onClick={() => { setActionError(null); setOtpTarget(item); setOtpInput(''); }}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition"
                        >
                          <CheckCircle className="w-3.5 h-3.5" /> Verify OTP & Deliver
                        </button>
                        <button
                          onClick={() => {
                            setActionError(null);
                            setFailTarget(item);
                            setFailOrderId(item.orderId ? String(item.orderId) : '');
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold transition"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" /> Mark Failed
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* OTP Handover Modal */}
      {otpTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <form onSubmit={submitOtpHandover} className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl">
            <h3 className="font-bold text-gray-900 text-base">Verify Resident Handover OTP</h3>
            <p className="text-xs text-gray-500">
              {otpTarget.customerName} ({otpTarget.orderNumber})
            </p>
            {actionError && <div className="text-xs text-rose-600 bg-rose-50 p-2 rounded-lg">{actionError}</div>}
            <input
              type="text"
              required
              value={otpInput}
              onChange={e => setOtpInput(e.target.value)}
              placeholder="Enter 6-digit Handover OTP"
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-mono"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOtpTarget(null)} className="px-3 py-1.5 text-xs font-semibold text-gray-600">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingOtp}
                className="px-4 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-semibold disabled:opacity-50"
              >
                {submittingOtp ? 'Verifying...' : 'Confirm Delivery'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Failed Delivery Modal */}
      {failTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <form onSubmit={submitFailedDelivery} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 shadow-xl">
            <h3 className="font-bold text-gray-900 text-base">Log Failed Delivery Attempt</h3>
            <p className="text-xs text-gray-500">
              {failTarget.customerName} ({failTarget.orderNumber})
            </p>
            {actionError && <div className="text-xs text-rose-600 bg-rose-50 p-2 rounded-lg">{actionError}</div>}
            {!failTarget.orderId && (
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Order ID *</label>
                <input
                  type="number"
                  required
                  value={failOrderId}
                  onChange={e => setFailOrderId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Perishable?</label>
                <select
                  value={failIsPerishable ? 'YES' : 'NO'}
                  onChange={e => setFailIsPerishable(e.target.value === 'YES')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
                >
                  <option value="YES">Perishable (Auto-Refund)</option>
                  <option value="NO">Non-Perishable (Retry 24h)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Call Attempts</label>
                <input
                  type="number"
                  value={failCalls}
                  onChange={e => setFailCalls(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Door Wait (minutes)</label>
              <input
                type="number"
                value={failWait}
                onChange={e => setFailWait(Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Failure Reason</label>
              <input
                type="text"
                value={failReason}
                onChange={e => setFailReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setFailTarget(null)} className="px-3 py-1.5 text-xs font-semibold text-gray-600">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingFail}
                className="px-4 py-1.5 bg-amber-600 text-white rounded-xl text-xs font-semibold disabled:opacity-50"
              >
                {submittingFail ? 'Logging...' : 'Submit Failed Attempt'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default FreshDispatchRoutingHub;