import React, { useState } from "react";
import { maintenanceDuesService } from "../../../services/finance/maintenanceDuesService";

const CHARGE_FIELDS = [
  { key: "maintenancePerSqft", label: "Maintenance per sq.ft (₹)" },
  { key: "flatRate", label: "Fixed charge per flat (₹)" },
  { key: "sinkingFund", label: "Sinking fund (₹)" },
  { key: "waterCharges", label: "Water charges (₹)" },
  { key: "parkingCharges", label: "Parking charges (₹)" },
] as const;

type ChargeKey = (typeof CHARGE_FIELDS)[number]["key"];

const currentPeriod = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

interface Props {
  communityId: number;
  onGenerated: () => void;
}

/** Raises one maintenance invoice per flat for a month. */
export function GenerateDuesPanel({ communityId, onGenerated }: Props) {
  const [month, setMonth] = useState(currentPeriod);
  const [amounts, setAmounts] = useState<Record<ChargeKey, string>>({
    maintenancePerSqft: "",
    flatRate: "",
    sinkingFund: "",
    waterCharges: "",
    parkingCharges: "",
  });
  const [applyGst, setApplyGst] = useState(true);
  const [dueDays, setDueDays] = useState("15");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const hasCharge = Object.values(amounts).some(value => Number(value) > 0);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const charges = Object.fromEntries(
        Object.entries(amounts).map(([key, value]) => [key, Number(value) || 0]),
      ) as Record<ChargeKey, number>;
      const response = await maintenanceDuesService.generateBulkDues(communityId, {
        month,
        ...charges,
        applyGst,
        dueDays: Number(dueDays) || 15,
      });
      if (response.status === "ALREADY_GENERATED") {
        setResult({ ok: false, text: response.message ?? `Dues for ${month} were already generated.` });
        return;
      }
      setResult({
        ok: response.status === "SUCCESS",
        text:
          response.status === "PARTIAL"
            ? `Generated ${response.generated} invoices for ${month}; ${response.failed ?? 0} flats failed. Run again to retry them.`
            : `Generated ${response.generated} invoices for ${month}.`,
      });
      onGenerated();
    } catch (error) {
      setResult({ ok: false, text: error instanceof Error ? error.message : "Could not generate dues." });
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs";

  return (
    <form
      onSubmit={submit}
      className="space-y-4 bg-white dark:bg-[#1E1E36] p-5 rounded-2xl border border-slate-200 dark:border-slate-800"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Billing month
          <input type="month" required value={month} onChange={e => setMonth(e.target.value)} className={inputClass} />
        </label>
        {CHARGE_FIELDS.map(field => (
          <label key={field.key} className="text-xs font-bold text-slate-600 dark:text-slate-300">
            {field.label}
            <input
              type="number"
              min="0"
              step="0.01"
              value={amounts[field.key]}
              onChange={e => setAmounts(prev => ({ ...prev, [field.key]: e.target.value }))}
              className={inputClass}
            />
          </label>
        ))}
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Days until due
          <input type="number" min="0" value={dueDays} onChange={e => setDueDays(e.target.value)} className={inputClass} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <input type="checkbox" checked={applyGst} onChange={e => setApplyGst(e.target.checked)} />
        Apply GST where the monthly charge crosses ₹7,500
      </label>
      <button
        type="submit"
        disabled={busy || !hasCharge}
        className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl"
      >
        {busy ? "Generating..." : "Generate invoices"}
      </button>
      {result && (
        <p
          role="status"
          className={`text-xs font-semibold ${result.ok ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300"}`}
        >
          {result.text}
        </p>
      )}
    </form>
  );
}
