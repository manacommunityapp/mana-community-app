import { useState, useEffect, useCallback } from "react";
import {
  KeyRound, ShieldAlert, RefreshCw, Activity, Play, RotateCcw, Terminal
} from "lucide-react";
import { toast } from "react-toastify";
import { CommunityIntegrationRegistry } from "./CommunityIntegrationRegistry";
import {
  partnerWebhookAndVersioningService,
  type PartnerWebhookKey,
  type IntegrationHealthReport,
  type GatewayWebhookInboxItem,
  type DeprecatedApiTelemetry,
} from "../../../services/partner/partnerWebhookAndVersioningService";

export function PartnerEcosystemDashboard() {
  const [keys, setKeys] = useState<PartnerWebhookKey[]>([]);
  const [health, setHealth] = useState<IntegrationHealthReport | null>(null);
  const [inbox, setInbox] = useState<GatewayWebhookInboxItem[]>([]);
  const [laggards, setLaggards] = useState<DeprecatedApiTelemetry[]>([]);
  const [loading, setLoading] = useState(true);

  const [partnerIdInput, setPartnerIdInput] = useState("BLINKIT");
  const [scopesInput, setScopesInput] = useState("delivery:write,hardware:sync");
  const [quotaInput, setQuotaInput] = useState(10000);
  const [envInput, setEnvInput] = useState<"LIVE" | "SANDBOX">("SANDBOX");
  const [simResult, setSimResult] = useState<Record<string, any> | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [kList, hReport, inboxRows, lagList] = await Promise.all([
        partnerWebhookAndVersioningService.listPartnerKeys().catch(() => []),
        partnerWebhookAndVersioningService.getIntegrationHealth().catch(() => null),
        partnerWebhookAndVersioningService.getWebhookInbox("FAILED").catch(() => []),
        partnerWebhookAndVersioningService.getDeprecatedLaggards().catch(() => []),
      ]);
      setKeys(kList);
      setHealth(hReport);
      setInbox(inboxRows);
      setLaggards(lagList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleIssueKey = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await partnerWebhookAndVersioningService.issueScopedPartnerKey({
        partnerId: partnerIdInput,
        scopes: scopesInput,
        dailyQuota: Number(quotaInput),
        environment: envInput,
      });
      toast.success(`Issued ${created.environment ?? envInput} key ${created.keyId}`);
      loadAll();
    } catch {
      toast.error("Failed to issue partner key.");
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    try {
      await partnerWebhookAndVersioningService.revokePartnerKey(keyId, "COMPROMISED_CREDENTIAL_QUARANTINE");
      toast.success(`Key ${keyId} immediately revoked.`);
      loadAll();
    } catch {
      toast.error("Failed to revoke key.");
    }
  };

  const handleSimulateSandbox = async () => {
    try {
      const res = await partnerWebhookAndVersioningService.simulateSandboxWebhook({
        partnerId: partnerIdInput,
        method: "POST",
        path: "/api/v1/partners/delivery/notify",
        payload: JSON.stringify({ orderId: "SBX-ORD-101", communityId: 1 }),
      });
      setSimResult(res);
      toast.success("Signed sandbox simulation generated.");
    } catch {
      toast.error("Generate or select a key for this partner before simulating.");
    }
  };

  const handleReplayWebhook = async (id: number) => {
    try {
      const res = await partnerWebhookAndVersioningService.replayWebhook(id);
      toast.success(res.replayed ? `Webhook #${id} replayed.` : `Webhook #${id} retry failed.`);
      loadAll();
    } catch {
      toast.error("Failed to replay webhook.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-600" /> Partner API Keys, Health & Webhook Ops
          </h1>
          <p className="text-xs text-slate-500">
            Manage scoped partner credentials, daily quotas, sandbox HMAC simulation, circuit breakers, and webhook retries.
          </p>
        </div>
        <button
          onClick={loadAll}
          className="px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <CommunityIntegrationRegistry />

      {/* Integration Health Summary */}
      {health && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1E1E36]">
            <div className="text-[11px] font-bold text-slate-500">Ecosystem Status</div>
            <div className={`text-lg font-black mt-1 ${health.overallStatus === "UP" ? "text-emerald-600" : "text-rose-600"}`}>
              {health.overallStatus}
            </div>
          </div>
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1E1E36]">
            <div className="text-[11px] font-bold text-slate-500">Partner Keys (Active / Revoked)</div>
            <div className="text-lg font-black mt-1 text-slate-900 dark:text-white">
              {health.partnerKeys?.active ?? 0} / {health.partnerKeys?.revoked ?? 0}
            </div>
          </div>
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1E1E36]">
            <div className="text-[11px] font-bold text-slate-500">Webhook Inbox (Failed / Dead)</div>
            <div className="text-lg font-black mt-1 text-amber-600">
              {health.webhooksInbox?.failedRetrying ?? 0} / {health.webhooksInbox?.deadLetter ?? 0}
            </div>
          </div>
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1E1E36]">
            <div className="text-[11px] font-bold text-slate-500">V1 Hardware Laggards</div>
            <div className="text-lg font-black mt-1 text-indigo-600">
              {health.hardwareDeprecation?.v1LaggardControllers ?? laggards.length}
            </div>
          </div>
        </div>
      )}

      {/* Key Provisioning + Sandbox Tester */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleIssueKey} className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1E1E36] space-y-3">
          <h2 className="text-sm font-black flex items-center gap-2 text-slate-900 dark:text-white">
            <KeyRound className="w-4 h-4 text-indigo-600" /> Issue / Rotate Scoped Partner Key
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Partner ID (e.g., BLINKIT)"
              value={partnerIdInput}
              onChange={(e) => setPartnerIdInput(e.target.value.toUpperCase())}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              required
            />
            <select
              value={envInput}
              onChange={(e) => setEnvInput(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
            >
              <option value="SANDBOX">SANDBOX</option>
              <option value="LIVE">LIVE</option>
            </select>
            <input
              type="text"
              placeholder="Scopes CSV"
              value={scopesInput}
              onChange={(e) => setScopesInput(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
            />
            <input
              type="number"
              placeholder="Daily Quota"
              value={quotaInput}
              onChange={(e) => setQuotaInput(Number(e.target.value))}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black cursor-pointer">
              Issue / Rotate Key
            </button>
            <button type="button" onClick={handleSimulateSandbox} className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer">
              <Play className="w-3.5 h-3.5" /> Simulate Sandbox HMAC
            </button>
          </div>
          {simResult && (
            <pre className="p-3 rounded-xl bg-slate-900 text-emerald-300 text-[10px] overflow-x-auto">
              {JSON.stringify(simResult, null, 2)}
            </pre>
          )}
        </form>

        {/* Active / Revoked Keys List */}
        <div className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1E1E36] space-y-3">
          <h2 className="text-sm font-black flex items-center gap-2 text-slate-900 dark:text-white">
            <Terminal className="w-4 h-4 text-indigo-600" /> Registered Partner Credentials ({keys.length})
          </h2>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {keys.map((k) => (
              <div key={k.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-[#262644] flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-black text-slate-900 dark:text-white">
                    {k.partnerId} · {k.keyId} ({k.environment ?? "LIVE"})
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Status: <strong>{k.status}</strong> · Quota: {k.dailyQuota ?? 10000}/day · Scopes: {k.scopes ?? "*"}
                  </div>
                </div>
                {k.status !== "REVOKED" && (
                  <button
                    onClick={() => handleRevokeKey(k.keyId)}
                    className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer"
                  >
                    <ShieldAlert className="w-3 h-3" /> Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Webhook Retry & Replay Queue */}
      <div className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1E1E36] space-y-3">
        <h2 className="text-sm font-black text-slate-900 dark:text-white">
          Failed / Pending Gateway Webhooks ({inbox.length})
        </h2>
        {inbox.length === 0 ? (
          <p className="text-xs text-slate-500">No failed webhooks queued for replay.</p>
        ) : (
          <div className="space-y-2">
            {inbox.map((item) => (
              <div key={item.id} className="p-3 rounded-xl bg-slate-50 dark:bg-[#262644] flex items-center justify-between text-xs">
                <div>
                  <span className="font-black">{item.gateway}</span> · {item.eventType} · {item.eventId} (Retries: {item.retryCount})
                  {item.errorMessage && <div className="text-[10px] text-rose-500">{item.errorMessage}</div>}
                </div>
                <button
                  onClick={() => handleReplayWebhook(item.id)}
                  className="px-3 py-1 bg-indigo-600 text-white rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Replay
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
