import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Activity, Plus, RefreshCw, Save, ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../../contexts/AuthContext";
import { useTenantContext } from "../../../contexts/TenantContext";
import {
  communityIntegrationRegistryService,
  type CommunityIntegrationEnvironment,
  type CommunityIntegrationRegistryEntry,
  type CommunityIntegrationRegistryInput,
  type CommunityIntegrationStatus,
} from "../../../services/partner/communityIntegrationRegistryService";

const categories = [
  "GATE_HARDWARE",
  "SMART_METER",
  "PAYMENT_COLLECTION",
  "SOCIETY_PAYOUTS",
  "ACCOUNTING",
  "E_INVOICING",
  "DELIVERY_ACCESS",
  "TRANSPORT",
  "RESIDENT_SERVICES",
  "PROPERTY_SERVICES",
  "OTHER",
];

const statuses: CommunityIntegrationStatus[] = [
  "PLANNED", "CONFIGURED", "TESTING", "ACTIVE", "DEGRADED", "DISABLED", "BLOCKED",
];

const emptyForm: CommunityIntegrationRegistryInput = {
  integrationCode: "",
  category: "GATE_HARDWARE",
  providerName: "",
  instanceName: "default",
  integrationModel: "API",
  environment: "SANDBOX",
  status: "PLANNED",
  supportOwner: "",
  secretReference: "",
  notes: "",
  evidenceReference: "",
};

function inputFromEntry(entry: CommunityIntegrationRegistryEntry): CommunityIntegrationRegistryInput {
  return {
    integrationCode: entry.integrationCode,
    category: entry.category,
    providerName: entry.providerName,
    instanceName: entry.instanceName,
    integrationModel: entry.integrationModel ?? "",
    environment: entry.environment,
    status: entry.status,
    supportOwner: entry.supportOwner ?? "",
    secretReference: entry.secretReference ?? "",
    notes: entry.notes ?? "",
    evidenceReference: entry.evidenceReference ?? "",
  };
}

function isWebUrl(value: string): boolean {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

const fieldClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

export function CommunityIntegrationRegistry() {
  const { isSuperAdmin } = useAuth();
  const { communityId: tenantCommunityId } = useTenantContext();
  const [communityInput, setCommunityInput] = useState(tenantCommunityId ? String(tenantCommunityId) : "");
  const [entries, setEntries] = useState<CommunityIntegrationRegistryEntry[]>([]);
  const [form, setForm] = useState<CommunityIntegrationRegistryInput>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const communityId = useMemo(() => {
    const selected = Number(communityInput);
    if (isSuperAdmin && Number.isSafeInteger(selected) && selected > 0) return selected;
    return tenantCommunityId ?? 0;
  }, [communityInput, isSuperAdmin, tenantCommunityId]);

  const load = useCallback(async () => {
    if (!communityId) {
      setEntries([]);
      return;
    }
    setLoading(true);
    try {
      setEntries(await communityIntegrationRegistryService.list(communityId));
    } catch {
      toast.error("Could not load this community's integration registry.");
    } finally {
      setLoading(false);
    }
  }, [communityId]);

  useEffect(() => { void load(); }, [load]);

  const setField = <K extends keyof CommunityIntegrationRegistryInput>(
    key: K,
    value: CommunityIntegrationRegistryInput[K],
  ) => setForm((current) => ({ ...current, [key]: value }));

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const beginEdit = (entry: CommunityIntegrationRegistryEntry) => {
    setForm(inputFromEntry(entry));
    setEditingId(entry.id);
    document.getElementById("community-integration-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!communityId) {
      toast.error("Select a community before saving.");
      return;
    }
    if (form.status === "ACTIVE" && !form.evidenceReference?.trim()) {
      toast.error("Add a verification evidence link before setting an integration to Active.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        secretReference: form.secretReference?.trim() || undefined,
        evidenceReference: form.evidenceReference?.trim() || undefined,
      };
      if (editingId) {
        await communityIntegrationRegistryService.update(communityId, editingId, payload);
        toast.success("Integration record updated.");
      } else {
        await communityIntegrationRegistryService.create(communityId, payload);
        toast.success("Integration record added.");
      }
      resetForm();
      await load();
    } catch {
      toast.error("Could not save the integration record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-black text-slate-900 dark:text-white">
            <Activity className="h-4 w-4 text-indigo-600" /> Community integration registry
          </h2>
          <p className="mt-1 max-w-3xl text-xs text-slate-600 dark:text-slate-400">
            Record the vendors and services a community uses, who supports them, and the evidence for their readiness.
            Registry status is staff-recorded; saving it does not run a live vendor health check.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isSuperAdmin && <label className="text-xs text-slate-500">Community ID<input aria-label="Community ID" type="number" min="1" value={communityInput} onChange={(e) => setCommunityInput(e.target.value)} className={`${fieldClass} mt-1 w-32`} /></label>}
          <button type="button" onClick={() => void load()} disabled={loading || !communityId} className="mt-4 inline-flex items-center gap-1 rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm disabled:opacity-50 dark:bg-slate-900 dark:text-slate-200">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Never enter passwords, API keys, or tokens here. Store credentials in the approved secret manager and save only its reference. Record a test report or sign-off link as readiness evidence.</span>
      </div>

      <form id="community-integration-form" onSubmit={save} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-2 xl:grid-cols-4">
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Integration code<input className={`${fieldClass} mt-1`} value={form.integrationCode} onChange={(e) => setField("integrationCode", e.target.value.toUpperCase().replace(/\s+/g, "_"))} placeholder="GATE_VENDOR_X" required maxLength={80} /></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Provider<input className={`${fieldClass} mt-1`} value={form.providerName} onChange={(e) => setField("providerName", e.target.value)} placeholder="Vendor or service name" required maxLength={160} /></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Category<select className={`${fieldClass} mt-1`} value={form.category} onChange={(e) => setField("category", e.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Instance name<input className={`${fieldClass} mt-1`} value={form.instanceName} onChange={(e) => setField("instanceName", e.target.value)} placeholder="Main gate / East tower" required maxLength={100} /></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Integration model<input className={`${fieldClass} mt-1`} value={form.integrationModel ?? ""} onChange={(e) => setField("integrationModel", e.target.value)} placeholder="API, webhook, device, manual" maxLength={100} /></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Environment<select className={`${fieldClass} mt-1`} value={form.environment} onChange={(e) => setField("environment", e.target.value as CommunityIntegrationEnvironment)}><option value="SANDBOX">Sandbox</option><option value="LIVE">Live</option><option value="LOCAL">Local</option></select></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Recorded status<select className={`${fieldClass} mt-1`} value={form.status} onChange={(e) => setField("status", e.target.value as CommunityIntegrationStatus)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Support owner<input className={`${fieldClass} mt-1`} value={form.supportOwner ?? ""} onChange={(e) => setField("supportOwner", e.target.value)} placeholder="Team or vendor contact" maxLength={160} /></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 md:col-span-2">Secret manager reference<input className={`${fieldClass} mt-1`} value={form.secretReference ?? ""} onChange={(e) => setField("secretReference", e.target.value)} placeholder="vault://community/vendor/credential" maxLength={500} /></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 md:col-span-2">Readiness evidence URL<input className={`${fieldClass} mt-1`} value={form.evidenceReference ?? ""} onChange={(e) => setField("evidenceReference", e.target.value)} placeholder="Ticket, test report, or vendor sign-off" maxLength={1000} required={form.status === "ACTIVE"} /></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 md:col-span-4">Notes<textarea className={`${fieldClass} mt-1 min-h-16`} value={form.notes ?? ""} onChange={(e) => setField("notes", e.target.value)} maxLength={2000} /></label>
        <div className="flex gap-2 md:col-span-4">
          <button type="submit" disabled={saving || !communityId} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
            {editingId ? <Save className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}{saving ? "Saving…" : editingId ? "Save changes" : "Add integration"}
          </button>
          {editingId && <button type="button" onClick={resetForm} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold dark:border-slate-700">Cancel edit</button>}
        </div>
      </form>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700">
          {!communityId ? "Community scope is unavailable for this account." : loading ? "Loading integration records…" : "No integrations recorded for this community yet."}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {entries.map((entry) => (
            <article key={entry.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white">{entry.providerName}<span className="ml-2 text-xs font-normal text-slate-500">{entry.instanceName}</span></h3>
                  <p className="mt-1 text-xs text-slate-500">{entry.integrationCode} · {entry.category} · {entry.environment}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-black ${entry.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : entry.status === "DEGRADED" || entry.status === "BLOCKED" ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"}`}>{entry.status}</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
                <div><span className="font-semibold">Model:</span> {entry.integrationModel || "Not recorded"}</div>
                <div><span className="font-semibold">Support:</span> {entry.supportOwner || "Not assigned"}</div>
                <div className="col-span-2"><span className="font-semibold">Secret reference:</span> {entry.secretReference || "Not configured"}</div>
                <div className="col-span-2"><span className="font-semibold">Evidence:</span> {entry.evidenceReference ? isWebUrl(entry.evidenceReference) ? <a className="break-all text-indigo-600 underline dark:text-indigo-400" href={entry.evidenceReference} target="_blank" rel="noreferrer">{entry.evidenceReference}</a> : <span className="break-all">{entry.evidenceReference}</span> : "No evidence linked"}</div>
                {entry.notes && <div className="col-span-2 whitespace-pre-wrap">{entry.notes}</div>}
                <div className="col-span-2 text-[10px]">Last verified record: {entry.lastVerifiedAt ? new Date(entry.lastVerifiedAt).toLocaleString() : "Not recorded"}</div>
              </div>
              <button type="button" onClick={() => beginEdit(entry)} className="mt-3 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200">Edit record</button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
