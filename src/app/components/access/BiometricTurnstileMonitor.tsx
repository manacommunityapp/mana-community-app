import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  ScanFace,
  UserCheck,
  UserX,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Lock,
  Users,
  UserPlus,
  KeyRound,
  AlertTriangle
} from "lucide-react";
import {
  turnstileService,
  type BiometricTurnstileDto,
  type BiometricAccessLogDto,
  type AccessDecision,
  type VerifierStatus
} from "../../../services/access/turnstileService";
import { BiometricEnrollModal } from "./BiometricEnrollModal";
import { useAuth } from "../../../contexts/AuthContext";
import { showError, showSuccess } from "../../../utils/ToastUtils";

interface Props {
  communityId?: number;
}

export const BiometricTurnstileMonitor: React.FC<Props> = ({ communityId = 1 }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [turnstiles, setTurnstiles] = useState<BiometricTurnstileDto[]>([]);
  const [logs, setLogs] = useState<BiometricAccessLogDto[]>([]);
  const [verifierStatus, setVerifierStatus] = useState<VerifierStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedTurnstile, setSelectedTurnstile] = useState<string>("");
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [provisioning, setProvisioning] = useState(false);

  useEffect(() => {
    void loadData();
  }, [communityId]);

  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [turnstileList, logData, status] = await Promise.all([
        turnstileService.getTurnstiles(communityId),
        turnstileService.getAccessLogs(communityId, 0, 20),
        turnstileService.getVerifierStatus().catch(() => ({ configured: false, engine: "UNCONFIGURED" })),
      ]);
      setTurnstiles(turnstileList ?? []);
      if (turnstileList && turnstileList.length > 0 && !selectedTurnstile) {
        setSelectedTurnstile(turnstileList[0].turnstileIdentifier);
      }
      setLogs(logData?.content ?? []);
      setVerifierStatus(status);
    } catch (err: any) {
      setTurnstiles([]);
      setLogs([]);
      setErrorMsg(err?.message || "Failed to load turnstile telemetry.");
    } finally {
      setLoading(false);
    }
  };

  const handleProvisionTablet = async () => {
    if (!selectedTurnstile) {
      showError("Select a turnstile first before issuing kiosk device credentials.");
      return;
    }
    setProvisioning(true);
    try {
      const creds = await turnstileService.attestKioskDevice(
        selectedTurnstile,
        `Web Kiosk (${navigator.platform || "Browser"})`
      );
      showSuccess(`Kiosk attested: ${creds.deviceId}. Launching kiosk mode.`);
      navigate("/access/kiosk");
    } catch (err: any) {
      showError(err?.message || "Could not provision kiosk attestation key.");
    } finally {
      setProvisioning(false);
    }
  };

  const getDecisionBadge = (decision: AccessDecision) => {
    if (decision === "GRANTED_OPEN") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
          Access Granted
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
        <UserX className="w-3.5 h-3.5 text-red-600" />
        {decision.replace("DENIED_", "DENIED: ")}
      </span>
    );
  };

  const activeTurnstile = turnstiles.find((t) => t.turnstileIdentifier === selectedTurnstile) ?? turnstiles[0];

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
              <ScanFace className="w-6 h-6" />
            </span>
            <h1 className="text-2xl font-bold text-slate-800">Biometric &amp; Facial Recognition Turnstiles</h1>
            {verifierStatus?.configured ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                {verifierStatus.engine} Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                <ShieldAlert className="w-3.5 h-3.5" />
                Verifier Unconfigured (Locked)
              </span>
            )}
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Attested kiosk verification, DPDP Act 2023 s.6 consent enrolment, and real-time turnstile audit logs.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => navigate("/access/kiosk")}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl text-sm transition-colors shadow-sm"
          >
            <ScanFace className="w-4 h-4" />
            Launch Tablet Kiosk
          </button>
          <button
            onClick={() => setShowEnrollModal(true)}
            disabled={!verifierStatus?.configured}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-xl text-sm transition-colors shadow-sm"
            title={verifierStatus?.configured ? "Enrol face biometric profile" : "Enable trusted vision verifier first"}
          >
            <UserPlus className="w-4 h-4" />
            Enrol Person
          </button>
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl text-sm transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Turnstile Hardware & Attestation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800">Registered Turnstile Terminals</h2>
            <span className="text-xs text-slate-500">{turnstiles.length} terminals registered</span>
          </div>

          {turnstiles.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-500 text-sm">
              No biometric turnstiles registered for community #{communityId}.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {turnstiles.map((t) => {
                const selected = t.turnstileIdentifier === activeTurnstile?.turnstileIdentifier;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTurnstile(t.turnstileIdentifier)}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      selected
                        ? "border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-500"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-xs font-bold text-indigo-700">{t.turnstileIdentifier}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          t.status === "ONLINE"
                            ? "bg-emerald-100 text-emerald-700"
                            : t.status === "LOCKDOWN"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <div className="font-semibold text-sm text-slate-800">{t.turnstileName}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{t.gateLocation} · {t.direction}</div>
                    <div className="text-[11px] text-slate-400 mt-2">
                      Relay pulse: {t.relayUnlockMs}ms {t.lastHeartbeat ? `· Heartbeat ${new Date(t.lastHeartbeat).toLocaleTimeString()}` : ""}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Kiosk Attestation Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-indigo-600" />
              Kiosk Hardware Attestation
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Every face scan and offline punch requires an HMAC-SHA256 signature issued specifically for this turnstile terminal. Client-computed confidence scores are rejected.
            </p>
            {activeTurnstile && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div className="text-slate-500">Target Turnstile</div>
                <div className="font-mono font-bold text-slate-800">{activeTurnstile.turnstileIdentifier}</div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleProvisionTablet}
            disabled={provisioning || !activeTurnstile || !verifierStatus?.configured}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold rounded-xl text-xs shadow-sm transition-colors"
          >
            {provisioning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            Provision This Device as Attested Kiosk
          </button>
        </div>
      </div>

      {/* DPDP-compliant biometric enrolment modal */}
      {showEnrollModal && user && (
        <BiometricEnrollModal
          communityId={communityId}
          currentUserId={Number(user.userId)}
          onClose={() => setShowEnrollModal(false)}
          onSuccess={loadData}
        />
      )}

      {/* Access History Log Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-800 text-base">Pedestrian Access Audit Trail</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">{logs.length} records loaded</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase tracking-wider border-b border-slate-200">
                <th className="py-3 px-6">Timestamp</th>
                <th className="py-3 px-4">Turnstile</th>
                <th className="py-3 px-4">Person / Role</th>
                <th className="py-3 px-4">Unit</th>
                <th className="py-3 px-4 text-center">Confidence</th>
                <th className="py-3 px-6 text-center">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500 text-sm">
                    No biometric access logs recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-6 font-mono text-xs text-slate-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700 text-xs">
                      {log.turnstileName}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800 text-sm">{log.personName}</div>
                      <span className="text-[10px] uppercase font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                        {log.personType}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                      {log.unitNumber || "N/A"}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono text-xs font-bold text-indigo-600">
                      {(Number(log.confidenceScore) * 100).toFixed(0)}%
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      {getDecisionBadge(log.accessDecision)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
