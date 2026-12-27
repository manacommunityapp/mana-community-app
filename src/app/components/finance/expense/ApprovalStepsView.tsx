import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { confirmAction } from "../../../../utils/AlertUtils";
import { expenseApprovalService, roleLabel, type ExpenseApprovalSteps } from "../../../../services/finance/expenseApprovalService";

const MOST_STEPS = 5;

const reason = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

/* Approval Steps — who approves this society's expenses, in order (Expenses group). */
export function ApprovalStepsView() {
  const [saved, setSaved] = useState<ExpenseApprovalSteps | null>(null);
  const [problem, setProblem] = useState("");
  const [steps, setSteps] = useState<string[]>([]);
  const [below, setBelow] = useState("");
  const [saving, setSaving] = useState(false);

  const show = (next: ExpenseApprovalSteps) => {
    setSaved(next);
    setSteps(next.steps);
    setBelow(next.autoApproveBelow ? String(next.autoApproveBelow) : "");
  };

  const load = useCallback(async () => {
    setProblem("");
    try {
      show(await expenseApprovalService.getSteps());
    } catch (err) {
      setProblem(reason(err, "The approval steps could not be loaded."));
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const save = async () => {
    if (steps.some((role) => !role)) {
      toast.error("Choose a role for every step.");
      return;
    }
    if (steps.length === 0 && saved?.steps.length && !(await confirmAction({
      title: "Stop asking for approval?",
      text: "New expenses will go straight into the books. Those already waiting still need their approvals.",
      confirmButtonText: "Stop asking",
      cancelButtonText: "Keep the steps",
    }))) return;
    setSaving(true);
    try {
      show(await expenseApprovalService.saveSteps(steps, steps.length && below ? Number(below) : null));
      toast.success(steps.length ? "Approval steps saved." : "Approval is no longer asked for.");
    } catch (err) {
      toast.error(reason(err, "The approval steps could not be saved."));
    } finally {
      setSaving(false);
    }
  };

  const mayChange = saved?.mayChange ?? false;
  const people = (role: string) => saved?.roles.find((r) => r.role === role)?.people ?? 0;

  return (
    <section className="view">
      <div className="masthead">
        <div>
          <p className="masthead-eyebrow">Expenses</p>
          <h1>Approval Steps</h1>
          <p className="masthead-desc">Choose who approves an expense before it goes into the books</p>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h2>Who approves, in order</h2></div>
        <div className="card-body">
          {problem ? (
            <div role="alert">
              <p>{problem}</p>
              <button type="button" className="btn btn-outline" onClick={() => void load()}>Try again</button>
            </div>
          ) : !saved ? (
            <p role="status">Loading the approval steps…</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 560, textAlign: "left" }}>
              {steps.length === 0 && (
                <p className="m-0">No steps yet. New expenses go into the books as soon as they are saved.</p>
              )}
              {steps.map((role, index) => (
                <div className="field" key={index}>
                  <label htmlFor={`approval-step-${index}`}>Step {index + 1}</label>
                  <div style={{ display: "flex", gap: 10 }}>
                    <select
                      id={`approval-step-${index}`}
                      style={{ flex: 1, minWidth: 0 }}
                      value={role}
                      disabled={!mayChange}
                      onChange={(e) => setSteps((all) => all.map((r, i) => (i === index ? e.target.value : r)))}
                    >
                      <option value="">Choose a role</option>
                      {role && !saved.roles.some((r) => r.role === role) && <option value={role}>{roleLabel(role)}</option>}
                      {saved.roles.map((r) => (
                        <option key={r.role} value={r.role} disabled={r.people === 0}>
                          {roleLabel(r.role)} ({r.people === 0 ? "nobody has this role" : r.people === 1 ? "1 person" : `${r.people} people`})
                        </option>
                      ))}
                    </select>
                    {mayChange && (
                      <button type="button" className="btn btn-ghost" aria-label={`Remove step ${index + 1}`}
                        onClick={() => setSteps((all) => all.filter((_, i) => i !== index))}>
                        Remove
                      </button>
                    )}
                  </div>
                  {role && people(role) === 1 && (
                    <small>Only one person has this role. They cannot approve an expense they recorded themselves.</small>
                  )}
                </div>
              ))}
              {mayChange && steps.length < MOST_STEPS && (
                <div>
                  <button type="button" className="btn btn-outline" onClick={() => setSteps((all) => [...all, ""])}>
                    {steps.length ? "Add another step" : "Add a step"}
                  </button>
                </div>
              )}
              {steps.length > 0 && (
                <div className="field">
                  <label htmlFor="approve-below">Approve without asking below (₹)</label>
                  <input id="approve-below" type="number" min={1} step="0.01" value={below} disabled={!mayChange}
                    placeholder="Leave empty to always ask" onChange={(e) => setBelow(e.target.value)} />
                </div>
              )}
              <p className="m-0" style={{ color: "var(--muted)", fontSize: 13 }}>
                Each step needs a different person, and nobody can approve an expense they recorded.
                Changes apply to new expenses. Those already waiting keep the steps they started with.
              </p>
              {mayChange ? (
                <div>
                  <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void save()}>
                    {saving ? "Saving…" : "Save steps"}
                  </button>
                </div>
              ) : (
                <p className="m-0">Only a society administrator can change these steps.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
