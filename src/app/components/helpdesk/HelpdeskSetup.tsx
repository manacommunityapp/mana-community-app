import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  helpdeskSetupService,
  type ClosureRow,
  type EscalationLevel,
  type SocietyCategory,
} from "../../../services/helpdesk/helpdeskSetupService";

const BUILT_IN = ["GENERAL", "PLUMBING", "ELECTRICAL", "CARPENTRY", "SECURITY", "PARKING", "NOISE", "CLEANLINESS", "ELEVATOR", "OTHER"];
const ROLES = ["ESTATE_MANAGER", "FACILITY_MANAGER", "HELPDESK_ADMIN", "COMMUNITY_ADMIN", "ADMIN", "SECRETARY", "PRESIDENT", "TREASURER", "STAFF"];
const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const words = (value: string) => value.replace(/_/g, " ").toLowerCase();

export default function HelpdeskSetup() {
  const [categories, setCategories] = useState<SocietyCategory[]>([]);
  const [draft, setDraft] = useState({ name: "", baseCategory: "GENERAL", department: "" });
  const [ladderFor, setLadderFor] = useState("ALL");
  const [levels, setLevels] = useState<{ hours: string; role: string }[]>([]);
  const [groupBy, setGroupBy] = useState("category");
  const [report, setReport] = useState<ClosureRow[]>([]);
  const [message, setMessage] = useState("");

  const fail = (error: unknown) => setMessage(error instanceof Error && error.message ? error.message : "That could not be done.");

  const loadCategories = useCallback(() => helpdeskSetupService.allCategories().then(setCategories).catch(fail), []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    let cancelled = false;
    helpdeskSetupService
      .ladder(ladderFor)
      .then((found) => !cancelled && setLevels(found.map((l) => ({ hours: String(l.afterMinutes / 60), role: l.role }))))
      .catch(fail);
    return () => {
      cancelled = true;
    };
  }, [ladderFor]);

  useEffect(() => {
    let cancelled = false;
    helpdeskSetupService
      .closureReport(groupBy)
      .then((rows) => !cancelled && setReport(rows))
      .catch(fail);
    return () => {
      cancelled = true;
    };
  }, [groupBy]);

  const save = async (category: Parameters<typeof helpdeskSetupService.saveCategory>[0]) => {
    try {
      await helpdeskSetupService.saveCategory(category);
      setMessage("Saved.");
      await loadCategories();
      return true;
    } catch (error) {
      fail(error);
      return false;
    }
  };

  const saveLadder = async () => {
    const payload: EscalationLevel[] = levels.map((l) => ({ afterMinutes: Math.round(Number(l.hours) * 60), role: l.role }));
    try {
      await helpdeskSetupService.saveLadder(ladderFor, payload);
      setMessage(payload.length ? "Escalation levels saved." : "Default timings will be used.");
    } catch (error) {
      fail(error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5 text-slate-800">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-slate-900">Helpdesk setup</h2>
        <Link to="/helpdesk" className="text-sm text-indigo-600 underline">Back to tickets</Link>
      </div>
      {message && <p role="status" className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-sm text-blue-900">{message}</p>}

      <section className={card}>
        <h3 className="font-bold text-slate-900">Categories and departments</h3>
        {categories.map((c) => (
          <div key={c.id} className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-1.5 text-sm">
            <span>
              <strong>{c.name}</strong> · {words(c.baseCategory)}
              {c.department ? ` · ${c.department}` : ""}
              {c.active ? "" : " (retired)"}
            </span>
            <button type="button" className="text-indigo-600 underline" onClick={() => void save({ ...c, active: !c.active })}>
              {c.active ? "Retire" : "Restore"}
            </button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <input aria-label="Category name" placeholder="Category name" maxLength={80} className={field} value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
          <select aria-label="Works like" className={field} value={draft.baseCategory} onChange={(e) => setDraft((d) => ({ ...d, baseCategory: e.target.value }))}>
            {BUILT_IN.map((c) => <option key={c} value={c}>Works like {words(c)}</option>)}
          </select>
          <input aria-label="Department" placeholder="Department" maxLength={80} className={field} value={draft.department} onChange={(e) => setDraft((d) => ({ ...d, department: e.target.value }))} />
          <button
            type="button"
            className={button}
            disabled={!draft.name.trim()}
            onClick={async () => {
              if (await save({ ...draft, active: true })) setDraft({ name: "", baseCategory: "GENERAL", department: "" });
            }}
          >
            Add category
          </button>
        </div>
      </section>

      <section className={card}>
        <h3 className="font-bold text-slate-900">Escalation levels</h3>
        <p className="text-sm text-slate-500">Up to four levels. With none set, the default two-level timings apply. Time on hold is not counted.</p>
        <select aria-label="Escalation applies to" className={field} value={ladderFor} onChange={(e) => setLadderFor(e.target.value)}>
          <option value="ALL">All categories</option>
          {BUILT_IN.map((c) => <option key={c} value={c}>{words(c)}</option>)}
        </select>
        {levels.map((level, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="w-16 font-semibold">Level {i + 1}</span>
            <span>after</span>
            <input aria-label={`Level ${i + 1} hours`} type="number" min="0.1" step="0.5" className={`${field} w-24`} value={level.hours} onChange={(e) => setLevels((all) => all.map((l, j) => (j === i ? { ...l, hours: e.target.value } : l)))} />
            <span>hours, tell</span>
            <select aria-label={`Level ${i + 1} role`} className={field} value={level.role} onChange={(e) => setLevels((all) => all.map((l, j) => (j === i ? { ...l, role: e.target.value } : l)))}>
              {ROLES.map((r) => <option key={r} value={r}>{words(r)}</option>)}
            </select>
          </div>
        ))}
        <div className="flex gap-2">
          <button type="button" className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-50" disabled={levels.length >= 4} onClick={() => setLevels((all) => [...all, { hours: String((Number(all[all.length - 1]?.hours) || 0) + 12), role: ROLES[Math.min(all.length, 3)] }])}>
            Add level
          </button>
          <button type="button" className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-50" disabled={!levels.length} onClick={() => setLevels((all) => all.slice(0, -1))}>
            Remove last
          </button>
          <button type="button" className={button} onClick={() => void saveLadder()}>Save levels</button>
        </div>
      </section>

      <section className={card}>
        <h3 className="font-bold text-slate-900">Closure report, last three months</h3>
        <select aria-label="Group by" className={field} value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
          <option value="category">By category</option>
          <option value="department">By department</option>
          <option value="tower">By tower</option>
        </select>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-400">
              <tr>{["Group", "Raised", "Open", "Closed", "Average hours to close", "Past SLA"].map((h) => <th key={h} className="py-1 pr-3">{h}</th>)}</tr>
            </thead>
            <tbody>
              {report.map((r) => (
                <tr key={r.group} className="border-t border-slate-100">
                  <td className="py-1.5 pr-3">{groupBy === "category" ? words(r.group) : r.group}</td>
                  <td className="pr-3">{r.raised}</td>
                  <td className="pr-3">{r.stillOpen}</td>
                  <td className="pr-3">{r.closed}</td>
                  <td className="pr-3">{r.averageHoursToClose ?? "-"}</td>
                  <td>{r.breachedSla}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {report.length === 0 && <p className="text-sm text-slate-500 py-2">No tickets in this period.</p>}
        </div>
      </section>
    </div>
  );
}
