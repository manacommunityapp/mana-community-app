import { useCallback, useEffect, useState } from "react";
import { useHrmOrg } from "../../../contexts/HrmOrgContext";
import { hrmService } from "../../../services/hrm/hrmService";
import type { ContractorAgency, ContractorHours, ContractorWorker } from "../../../types/hrm";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const thisMonth = () => new Date().toLocaleDateString("en-CA").slice(0, 7);

const TABS = [
  ["agencies", "Agencies"],
  ["workers", "Workers"],
  ["hours", "Hours worked"],
] as const;

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function hoursCsv(rows: ContractorHours[]) {
  const cell = (v: string | number) => {
    const text = String(v);
    // A leading = + - @ would run as a formula when the file is opened in a spreadsheet.
    const safe = typeof v === "string" && /^[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return [
    ["Agency", "Month", "Hours", "Rate per hour", "Amount", "Entries with no exit"],
    ...rows.map((r) => [r.agencyName, r.billingPeriod, r.hours, r.hourlyRate, r.amount, r.unclosedShifts]),
  ]
    .map((row) => row.map(cell).join(","))
    .join("\n");
}

const emptyAgency = { agencyName: "", contactPerson: "", phone: "", billingRatePerHour: "", maxHeadcountQuota: "" };
const emptyWorker = {
  agencyId: "",
  fullName: "",
  workerCode: "",
  phone: "",
  category: "",
  shiftName: "",
  kycVerified: false,
  dpdpConsentSigned: false,
  safetyTrainingPassed: false,
};

/** Contractor agencies and their workers. Entry and exit are recorded by the guard in the mobile app. */
export function ContractorWorkforceManagement() {
  const { activeOrgId: orgId } = useHrmOrg();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("agencies");
  const [agencies, setAgencies] = useState<ContractorAgency[]>([]);
  const [workers, setWorkers] = useState<ContractorWorker[]>([]);
  const [month, setMonth] = useState(thisMonth);
  const [hours, setHours] = useState<ContractorHours[]>([]);
  const [agencyForm, setAgencyForm] = useState(emptyAgency);
  const [workerForm, setWorkerForm] = useState(emptyWorker);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      const [a, w] = await Promise.all([hrmService.getContractorAgencies(orgId), hrmService.getContractorWorkers(orgId)]);
      setAgencies(a);
      setWorkers(w);
      setMessage("");
    } catch (e) {
      setAgencies([]);
      setWorkers([]);
      setMessage(reason(e, "Could not load contractor records."));
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!orgId || tab !== "hours" || !month) return;
    setHours([]);
    hrmService
      .getContractorHours(orgId, month)
      .then(setHours)
      .catch((e) => setMessage(reason(e, "Could not work out the hours.")));
  }, [orgId, tab, month]);

  const save = async (work: () => Promise<unknown>, done: string) => {
    setSaving(true);
    try {
      await work();
      await load();
      setMessage(done);
    } catch (e) {
      setMessage(reason(e, "Could not save."));
    } finally {
      setSaving(false);
    }
  };

  if (!orgId) {
    return <p className="p-6 text-sm text-slate-600">Choose an organisation to see its contractors.</p>;
  }

  const addAgency = () =>
    save(async () => {
      await hrmService.createContractorAgency(orgId, {
        agencyName: agencyForm.agencyName,
        contactPerson: agencyForm.contactPerson,
        phone: agencyForm.phone,
        billingRatePerHour: Number(agencyForm.billingRatePerHour) || 0,
        maxHeadcountQuota: Number(agencyForm.maxHeadcountQuota) || 0,
      });
      setAgencyForm(emptyAgency);
    }, "Agency added.");

  const addWorker = () =>
    save(async () => {
      await hrmService.createContractorWorker(orgId, {
        ...workerForm,
        agencyId: Number(workerForm.agencyId),
      });
      setWorkerForm({ ...emptyWorker, agencyId: workerForm.agencyId });
    }, "Worker added.");

  const download = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([hoursCsv(hours)], { type: "text/csv" }));
    link.download = `contractor-hours-${month}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const input = <T extends Record<string, string>>(
    form: T,
    set: (next: T) => void,
    key: keyof T & string,
    label: string,
    type = "text",
  ) => (
    <input
      aria-label={label}
      placeholder={label}
      type={type}
      min={type === "number" ? 0 : undefined}
      className={field}
      value={form[key]}
      onChange={(e) => set({ ...form, [key]: e.target.value })}
    />
  );

  const found = workers.filter((w) =>
    [w.fullName, w.workerCode, w.agencyName, w.category].some((v) => v?.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Contractor workforce</h1>
        <p className="text-sm text-slate-500">
          Guards record each worker's entry and exit in the mobile app. Hours below come from those records.
        </p>
      </div>
      <div className="flex gap-2">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${tab === key ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {message && <p role="status" className="text-sm text-slate-700 dark:text-slate-200">{message}</p>}
      {loading && <p className="text-sm text-slate-500">Loading…</p>}

      {tab === "agencies" && (
        <section className={card}>
          <div className="flex flex-wrap gap-2">
            {input(agencyForm, setAgencyForm, "agencyName", "Agency name")}
            {input(agencyForm, setAgencyForm, "contactPerson", "Contact person")}
            {input(agencyForm, setAgencyForm, "phone", "Contact phone", "tel")}
            {input(agencyForm, setAgencyForm, "billingRatePerHour", "Rate per hour (₹)", "number")}
            {input(agencyForm, setAgencyForm, "maxHeadcountQuota", "Agreed headcount", "number")}
            <button
              type="button"
              className={button}
              disabled={saving || !agencyForm.agencyName.trim() || !agencyForm.contactPerson.trim() || !agencyForm.phone.trim()}
              onClick={addAgency}
            >
              Add agency
            </button>
          </div>
          {!loading && agencies.length === 0 && <p className="text-sm text-slate-500">No agencies yet.</p>}
          {agencies.map((a) => (
            <div key={a.id} className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-2 text-sm">
              <div>
                <p className="font-semibold">{a.agencyName}</p>
                <p className="text-xs text-slate-500">{a.agencyCode} · {a.contactPerson} · {a.phone}</p>
              </div>
              <div className="text-right">
                <p>{rupees(a.billingRatePerHour ?? 0)} per hour</p>
                <p className={a.maxHeadcountQuota && a.activeHeadcount > a.maxHeadcountQuota ? "text-xs font-semibold text-rose-600" : "text-xs text-slate-500"}>
                  Inside now: {a.activeHeadcount}
                  {a.maxHeadcountQuota ? ` of ${a.maxHeadcountQuota} agreed` : ""}
                </p>
              </div>
            </div>
          ))}
        </section>
      )}

      {tab === "workers" && (
        <section className={card}>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Worker's agency"
              className={field}
              value={workerForm.agencyId}
              onChange={(e) => setWorkerForm({ ...workerForm, agencyId: e.target.value })}
            >
              <option value="">Choose agency…</option>
              {agencies.map((a) => <option key={a.id} value={a.id}>{a.agencyName}</option>)}
            </select>
            {input(workerForm, setWorkerForm, "fullName", "Worker name")}
            {input(workerForm, setWorkerForm, "workerCode", "Worker code (optional)")}
            {input(workerForm, setWorkerForm, "phone", "Phone (optional)", "tel")}
            {input(workerForm, setWorkerForm, "category", "Job (optional)")}
            {input(workerForm, setWorkerForm, "shiftName", "Shift (optional)")}
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 px-2">
              <input
                type="checkbox"
                checked={workerForm.kycVerified}
                onChange={(e) => setWorkerForm({ ...workerForm, kycVerified: e.target.checked })}
              />
              KYC Verified
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 px-2">
              <input
                type="checkbox"
                checked={workerForm.dpdpConsentSigned}
                onChange={(e) => setWorkerForm({ ...workerForm, dpdpConsentSigned: e.target.checked })}
              />
              DPDP s.6 Consent
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 px-2">
              <input
                type="checkbox"
                checked={workerForm.safetyTrainingPassed}
                onChange={(e) => setWorkerForm({ ...workerForm, safetyTrainingPassed: e.target.checked })}
              />
              Safety Trained
            </label>
            <button type="button" className={button} disabled={saving || !workerForm.agencyId || !workerForm.fullName.trim()} onClick={addWorker}>
              Add worker
            </button>
          </div>
          <input aria-label="Search workers" placeholder="Search workers" className={field} value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500">
                  <th className="py-1 pr-3">Worker</th><th className="pr-3">Agency</th><th className="pr-3">Job and shift</th><th className="pr-3">Compliance</th><th className="pr-3">Face Kiosk</th><th className="pr-3">Now</th><th>Last record</th>
                </tr>
              </thead>
              <tbody>
                {found.map((w) => (
                  <tr key={w.id} className="border-t border-slate-100">
                    <td className="py-1 pr-3">{w.fullName}<span className="block text-xs text-slate-500">{w.workerCode}</span></td>
                    <td className="pr-3">{w.agencyName}</td>
                    <td className="pr-3">{[w.category, w.shiftName].filter(Boolean).join(" · ") || "—"}</td>
                    <td className="pr-3 text-xs">
                      {[w.kycVerified && "KYC", w.dpdpConsentSigned && "DPDP", w.safetyTrainingPassed && "Safety"].filter(Boolean).join(" · ") || "Pending"}
                    </td>
                    <td className="pr-3 text-xs">
                      {w.biometricEnrolled ? (
                        <span className="inline-block rounded-full bg-emerald-100 text-emerald-700 px-2 py-0.5 font-semibold">Enrolled</span>
                      ) : (
                        <label className="inline-block cursor-pointer rounded-md border border-indigo-300 bg-indigo-50 px-2 py-0.5 text-indigo-700 font-medium hover:bg-indigo-100">
                          Enrol Face
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === "string") {
                                  const b64 = reader.result;
                                  void save(
                                    () => hrmService.enrollContractorWorkerFace(orgId, w.id, b64, true),
                                    `Enrolled ${w.fullName} with DPDP s.6 consent.`
                                  );
                                }
                              };
                              reader.readAsDataURL(file);
                            }}
                          />
                        </label>
                      )}
                    </td>
                    <td className="pr-3">{w.onDuty ? "Inside" : "Out"}</td>
                    <td>{w.lastPunchTime ? new Date(w.lastPunchTime).toLocaleString("en-IN") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!loading && found.length === 0 && <p className="text-sm text-slate-500">No workers to show.</p>}
        </section>
      )}

      {tab === "hours" && (
        <section className={card}>
          <div className="flex flex-wrap items-center gap-2">
            <input aria-label="Month" type="month" className={field} value={month} onChange={(e) => setMonth(e.target.value)} />
            <button type="button" className={button} disabled={hours.length === 0} onClick={download}>Download CSV</button>
          </div>
          <p className="text-xs text-slate-500">
            Counted from each entry to the next exit. An entry with no exit within 18 hours is not counted: check it with the agency.
          </p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="py-1">Agency</th><th>Hours</th><th>Amount</th><th>Entries with no exit</th>
              </tr>
            </thead>
            <tbody>
              {hours.map((r) => (
                <tr key={r.agencyId} className="border-t border-slate-100">
                  <td className="py-1">{r.agencyName}</td>
                  <td>{r.hours}</td>
                  <td>{rupees(r.amount)}</td>
                  <td>{r.unclosedShifts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
