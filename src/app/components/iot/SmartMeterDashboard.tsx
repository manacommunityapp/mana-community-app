import React, { useState, useEffect, useCallback } from "react";
import { NavLink } from "react-router";
import { useTenantContext } from "../../../contexts/TenantContext";
import { automationService, type IotMeterHealthSummaryResponse } from "../../../services/automation/automationService";
import {
  Droplets,
  Sparkles,
  Loader2,
  Zap,
  Flame,
  Activity,
  AlertTriangle,
  RefreshCw,
  CheckCircle,
  Database,
  Radio,
  Clock,
  Send,
  Battery,
  Layers,
  Download
} from "lucide-react";
import {
  meteringService,
  type SmartMeterDto,
  type MeterType,
  type IngestTelemetryResult,
  type UtilityConsumptionSummary
} from "../../../services/iot/meteringService";

interface Props {
  communityId?: number;
}

export const SmartMeterDashboard: React.FC<Props> = ({ communityId: requestedCommunityId }) => {
  const { communityId: tenantCommunityId } = useTenantContext();
  const communityId = requestedCommunityId ?? tenantCommunityId;
  // AI IoT Fleet Health State
  const [isAuditingFleet, setIsAuditingFleet] = useState(false);
  const [fleetAuditResult, setFleetAuditResult] = useState<IotMeterHealthSummaryResponse | null>(null);
  const [showFleetModal, setShowFleetModal] = useState(false);

  const handleAiFleetAudit = async () => {
    if (!communityId) return;
    try {
      setIsAuditingFleet(true);
      const res = await automationService.summarizeIotMeterHealth({
        communityId: String(communityId),
        meters: meters.map(m => ({
          meterSerialNumber: m.meterSerialNumber,
          meterType: m.meterType,
          unitNumber: m.unitNumber || 'Common',
          blockName: m.blockName || 'Main',
          status: m.status,
          lastReading: m.lastReading,
          batteryLevel: m.batteryLevel,
        })),
      });
      setFleetAuditResult(res);
      setShowFleetModal(true);
    } catch (err: any) {
      alert(err.message || 'Failed to audit IoT meter fleet');
    } finally {
      setIsAuditingFleet(false);
    }
  };

  const [meters, setMeters] = useState<SmartMeterDto[]>([]);
  const [consumption, setConsumption] = useState<UtilityConsumptionSummary[]>([]);
  const [consumptionError, setConsumptionError] = useState<string | null>(null);
  const [loadingConsumption, setLoadingConsumption] = useState(false);
  const [meterLoadError, setMeterLoadError] = useState<string | null>(null);
  const [loadingMeters, setLoadingMeters] = useState(false);
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [billingMonth, setBillingMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [syncingCfbos, setSyncingCfbos] = useState<boolean>(false);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);

  // Pulse simulation modal
  const [simModalOpen, setSimModalOpen] = useState<boolean>(false);
  const [simMeterSerial, setSimMeterSerial] = useState<string>("");
  const [simPulses, setSimPulses] = useState<number>(100);
  const [simInstantFlow, setSimInstantFlow] = useState<number>(2.5);
  const [simResult, setSimResult] = useState<IngestTelemetryResult | null>(null);
  const [simulating, setSimulating] = useState<boolean>(false);

  const loadMeters = useCallback(async () => {
    if (!communityId) {
      setMeters([]);
      setMeterLoadError("Community scope is unavailable. Sign in to a community to view its meters.");
      return;
    }
    setLoadingMeters(true);
    try {
      const data = await meteringService.getCommunityMeters(communityId);
      setMeters(data ?? []);
      setMeterLoadError(null);
    } catch (err) {
      console.error("Failed to load meters", err);
      setMeters([]);
      setMeterLoadError("Live meter data could not be loaded. Check the connection and refresh.");
    } finally {
      setLoadingMeters(false);
    }
  }, [communityId]);

  useEffect(() => {
    setMeters([]);
    setMeterLoadError(null);
    void loadMeters();
  }, [loadMeters]);

  useEffect(() => {
    if (!communityId || !/^\d{4}-\d{2}$/.test(billingMonth)) {
      setConsumption([]);
      setConsumptionError(null);
      return;
    }
    let active = true;
    const [year, month] = billingMonth.split("-").map(Number);
    const from = `${billingMonth}-01`;
    const to = `${billingMonth}-${String(new Date(year, month, 0).getDate()).padStart(2, "0")}`;
    setConsumption([]);
    setLoadingConsumption(true);
    setConsumptionError(null);
    meteringService.getConsumptionSummary(communityId, from, to)
      .then((rows) => { if (active) setConsumption(rows); })
      .catch(() => { if (active) { setConsumption([]); setConsumptionError("Recorded utility consumption could not be loaded for this month."); } })
      .finally(() => { if (active) setLoadingConsumption(false); });
    return () => { active = false; };
  }, [communityId, billingMonth]);

  const handleSyncToCfbos = async () => {
    if (!communityId) {
      setMeterLoadError("Community scope is unavailable. Sign in to a community before syncing utility data.");
      return;
    }
    setSyncingCfbos(true);
    setSyncSuccessMsg(null);
    try {
      const results = await meteringService.syncToCfbos(communityId, billingMonth);
      setSyncSuccessMsg(`Successfully synced ${results.length || meters.length} meter utility charges into CFBOS General Ledger for ${billingMonth}!`);
      setTimeout(() => setSyncSuccessMsg(null), 5000);
    } catch (err) {
      console.error("CFBOS sync failed", err);
    } finally {
      setSyncingCfbos(false);
    }
  };

  const exportConsumption = () => {
    const [year, month] = billingMonth.split("-").map(Number);
    const from = `${billingMonth}-01`;
    const to = `${billingMonth}-${String(new Date(year, month, 0).getDate()).padStart(2, "0")}`;
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const rows = [
      ["Community", "Period from", "Period to", "Utility", "Total units", "Meters", "Readings"],
      ...consumption.map((row) => [communityId, from, to, row.meterType, row.totalUnits, row.meterCount, row.readingCount]),
    ];
    const url = URL.createObjectURL(new Blob([`\uFEFF${rows.map((row) => row.map(escape).join(",")).join("\r\n")}`], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `utility-consumption-${billingMonth}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleSimulatePulse = async () => {
    if (!simMeterSerial) return;
    setSimulating(true);
    try {
      const res = await meteringService.ingestTelemetry({
        meterSerialNumber: simMeterSerial,
        pulseCount: simPulses,
        instantaneousFlow: simInstantFlow,
      });
      setSimResult(res);
      loadMeters();
    } catch (err) {
      console.error("Pulse simulation failed", err);
    } finally {
      setSimulating(false);
    }
  };

  const getMeterIcon = (type: MeterType) => {
    switch (type) {
      case "WATER_METER":
        return <Droplets className="w-5 h-5 text-blue-500" />;
      case "ELECTRICITY_METER":
        return <Zap className="w-5 h-5 text-amber-500" />;
      case "DIESEL_GENERATOR":
        return <Flame className="w-5 h-5 text-rose-500" />;
      default:
        return <Activity className="w-5 h-5 text-indigo-500" />;
    }
  };

  const filteredMeters = selectedType === "ALL" ? meters : meters.filter((m) => m.meterType === selectedType);

  const totalWaterConsumption = consumption.find((row) => row.meterType === "WATER_METER")?.totalUnits ?? 0;
  const totalElectricityConsumption = consumption.find((row) => row.meterType === "ELECTRICITY_METER")?.totalUnits ?? 0;

  const leakAlertsCount = meters.filter((m) => m.leakDetected || m.status === "TAMPERED" || m.status === "FAULT").length;
  const activeMetersCount = meters.filter((m) => m.status === "ACTIVE").length;
  const telemetryAge = (timestamp?: string) => {
    if (!timestamp) return "No telemetry received";
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(timestamp).getTime()) / 60000));
    if (minutes < 1) return "Reported just now";
    if (minutes < 60) return `Reported ${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `Reported ${hours} hr${hours === 1 ? "" : "s"} ago`;
    const days = Math.floor(hours / 24);
    return `Reported ${days} day${days === 1 ? "" : "s"} ago`;
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
              <Activity className="w-6 h-6" />
            </span>
            <h1 className="text-2xl font-bold text-slate-800">IoT Smart Metering & CFBOS Utility Telemetry</h1>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Real-time MQTT & Modbus telemetry ingestion for Water, Electricity, and DG Backup with automated CFBOS billing sync.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={exportConsumption}
            disabled={loadingConsumption || consumption.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium rounded-xl text-sm transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Export usage
          </button>
          {import.meta.env.DEV && <button
            onClick={() => {
              setSimResult(null);
              setSimMeterSerial(meters[0]?.meterSerialNumber || "");
              setSimModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl text-sm transition-colors"
          >
            <Radio className="w-4 h-4 text-indigo-600" />
            Simulate Pulse Telemetry
          </button>}

          <button
            onClick={() => void loadMeters()}
            disabled={loadingMeters}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl text-sm transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loadingMeters ? "animate-spin" : ""}`} />
            Refresh live readings
          </button>

          <button
            onClick={handleSyncToCfbos}
            disabled={syncingCfbos}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl text-sm shadow-sm transition-colors disabled:opacity-50"
          >
            {syncingCfbos ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
            Sync Monthly Utility to CFBOS
          </button>
        </div>
      </div>

      {syncSuccessMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl flex items-center gap-3 text-sm animate-fade-in">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{syncSuccessMsg}</span>
        </div>
      )}

      {meterLoadError && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{meterLoadError}</div>}
      {!loadingMeters && !meterLoadError && meters.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
          No live meters are registered for this community yet. Readings will appear after meters are provisioned and connected.
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Droplets className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">Water used in {billingMonth}</div>
            <div className="text-xl font-bold text-slate-800 mt-0.5">
              {loadingConsumption || consumptionError ? "—" : (totalWaterConsumption / 1000).toFixed(1)} <span className="text-xs font-normal text-slate-500">kL</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">Power used in {billingMonth}</div>
            <div className="text-xl font-bold text-slate-800 mt-0.5">
              {loadingConsumption || consumptionError ? "—" : totalElectricityConsumption.toFixed(1)} <span className="text-xs font-normal text-slate-500">kWh</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">Connected Meters</div>
            <div className="text-xl font-bold text-slate-800 mt-0.5">{activeMetersCount} Active</div>
            <div className="text-xs text-slate-500">of {meters.length} registered</div>
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${
          leakAlertsCount > 0 ? "bg-red-50 border-red-200 text-red-700" : "bg-white border-slate-200"
        }`}>
          <div className={`p-3 rounded-xl ${leakAlertsCount > 0 ? "bg-red-100 text-red-600" : "bg-slate-50 text-slate-600"}`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-medium uppercase tracking-wider">Leak / Tamper Alerts</div>
            <div className="text-xl font-bold mt-0.5">{leakAlertsCount} Detected</div>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-800">Recorded utility consumption</h2>
            <p className="mt-1 text-xs text-slate-500">Sum of stored meter deltas for {billingMonth}. This report excludes unmetered utilities and does not estimate savings or emissions.</p>
          </div>
          {loadingConsumption && <span className="flex items-center gap-2 text-xs text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Loading readings</span>}
        </div>
        {consumptionError && <p role="alert" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{consumptionError}</p>}
        {!loadingConsumption && !consumptionError && consumption.length === 0 && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">No recorded meter deltas for the selected month.</p>}
        {consumption.length > 0 && <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead className="border-b text-xs text-slate-500"><tr><th className="py-2">Utility meter</th><th>Recorded units</th><th>Telemetry records</th><th>Meters reporting</th></tr></thead><tbody>{consumption.map((row) => <tr key={row.meterType} className="border-b last:border-0"><td className="py-3 font-semibold">{row.meterType.replaceAll("_", " ")}</td><td>{row.totalUnits.toLocaleString(undefined, { maximumFractionDigits: 3 })}</td><td>{row.readingCount.toLocaleString()}</td><td>{row.meterCount.toLocaleString()}</td></tr>)}</tbody></table></div>}
      </section>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-sm">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedType("ALL")}
            className={`px-3.5 py-1.5 rounded-lg font-medium text-xs transition-colors ${
              selectedType === "ALL" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            All Meters ({meters.length})
          </button>
          <button
            onClick={() => setSelectedType("WATER_METER")}
            className={`px-3.5 py-1.5 rounded-lg font-medium text-xs transition-colors ${
              selectedType === "WATER_METER" ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-700 hover:bg-blue-100"
            }`}
          >
            Water Meters
          </button>
          <button
            onClick={() => setSelectedType("ELECTRICITY_METER")}
            className={`px-3.5 py-1.5 rounded-lg font-medium text-xs transition-colors ${
              selectedType === "ELECTRICITY_METER" ? "bg-amber-600 text-white" : "bg-amber-50 text-amber-700 hover:bg-amber-100"
            }`}
          >
            Electricity Meters
          </button>
          <button
            onClick={() => setSelectedType("DIESEL_GENERATOR")}
            className={`px-3.5 py-1.5 rounded-lg font-medium text-xs transition-colors ${
              selectedType === "DIESEL_GENERATOR" ? "bg-rose-600 text-white" : "bg-rose-50 text-rose-700 hover:bg-rose-100"
            }`}
          >
            DG Power
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-500 font-medium">Billing Cycle:</span>
          <input
            type="month"
            value={billingMonth}
            onChange={(e) => setBillingMonth(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-800 font-mono text-xs focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Grid of Smart Meters */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMeters.map((meter) => (
          <div
            key={meter.id}
            className={`bg-white rounded-2xl border p-5 shadow-sm space-y-4 transition-all hover:shadow-md ${
              meter.leakDetected ? "border-red-300 ring-1 ring-red-300" : "border-slate-200"
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                  {getMeterIcon(meter.meterType)}
                </span>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">{meter.unitNumber || "Common Area"}</h3>
                  <div className="text-xs text-slate-400 font-mono">{meter.meterSerialNumber}</div>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  meter.status === "ACTIVE" && meter.lastTelemetryTime
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : meter.status === "TAMPERED" || meter.status === "FAULT" || meter.status === "OFFLINE"
                      ? "bg-red-50 text-red-700 border border-red-200"
                      : "bg-slate-100 text-slate-600 border border-slate-200"
                }`}
              >
                {meter.lastTelemetryTime ? meter.status : "NO DATA"}
              </span>
            </div>

            {/* Reading Gauge */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Cumulative Reading</div>
                <div className="text-2xl font-black text-slate-800 font-mono mt-0.5">
                  {meter.lastReading.toLocaleString()}
                  <span className="text-xs font-normal text-slate-500 ml-1">
                    {meter.meterType === "WATER_METER" ? "L" : "kWh"}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Protocol</div>
                <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 font-mono text-xs rounded font-bold">
                  {meter.protocol}
                </span>
              </div>
            </div>

            {(meter.leakDetected || meter.status === "TAMPERED" || meter.status === "FAULT") && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2 text-xs font-semibold animate-pulse">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{meter.leakDetected ? "Water leak reported by meter" : `${meter.status} status reported by meter`}</span>
              </div>
            )}

            {meter.meterType === "DIESEL_GENERATOR" && (
              <NavLink
                to="/maintenance/generator"
                className="p-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-xl flex items-center justify-between text-xs font-semibold transition"
              >
                <span className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-rose-600" />
                  Generator Maintenance & Logbook
                </span>
                <span className="text-[11px] underline">Open →</span>
              </NavLink>
            )}

            {meter.meterType === "WATER_METER" && (
              <NavLink
                to="/maintenance/water"
                className="p-2.5 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 text-cyan-800 rounded-xl flex items-center justify-between text-xs font-semibold transition"
              >
                <span className="flex items-center gap-1.5">
                  <Droplets className="w-4 h-4 text-cyan-600" />
                  Water Sump Telemetry & Tankers
                </span>
                <span className="text-[11px] underline">Open →</span>
              </NavLink>
            )}

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center gap-1.5">
                <Battery className="w-3.5 h-3.5 text-emerald-500" />
                <span>{meter.batteryLevel ?? 100}% Battery</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span title={meter.lastTelemetryTime ? new Date(meter.lastTelemetryTime).toLocaleString() : undefined}>{telemetryAge(meter.lastTelemetryTime)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pulse Simulator Modal */}
      {import.meta.env.DEV && simModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-4 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Radio className="w-5 h-5 text-indigo-600" />
                Simulate Telemetry Pulse
              </h3>
              <button
                onClick={() => setSimModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-semibold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Select Smart Meter</label>
                <select
                  value={simMeterSerial}
                  onChange={(e) => setSimMeterSerial(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 text-sm font-mono focus:outline-none focus:border-indigo-500"
                >
                  {meters.map((m) => (
                    <option key={m.id} value={m.meterSerialNumber}>
                      {m.meterSerialNumber} ({m.unitNumber || "Common"} - {m.meterType})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">New Total Pulse Count</label>
                <input
                  type="number"
                  value={simPulses}
                  onChange={(e) => setSimPulses(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 font-mono text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Instantaneous Flow / Power (kW or L/min)</label>
                <input
                  type="number"
                  step="0.1"
                  value={simInstantFlow}
                  onChange={(e) => setSimInstantFlow(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 font-mono text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {simResult && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-xs">
                <div className="font-semibold text-slate-700">Analysis Result:</div>
                <div className="text-slate-600">Delta Consumed: <strong className="font-mono">{simResult.deltaConsumed}</strong></div>
                <div className="text-slate-600">New Total: <strong className="font-mono">{simResult.cumulativeReading}</strong></div>
                {simResult.anomalyDetected && (
                  <div className="text-red-600 font-bold mt-1">⚠️ {simResult.alertMessage}</div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setSimModalOpen(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-sm font-medium"
              >
                Close
              </button>
              <button
                onClick={handleSimulatePulse}
                disabled={simulating}
                className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium disabled:opacity-50"
              >
                {simulating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Transmit MQTT Pulse
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
