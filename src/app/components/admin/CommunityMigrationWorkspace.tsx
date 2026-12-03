import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AlertTriangle, CheckCircle2, ClipboardCheck, Loader2, Plus, RefreshCw, Workflow } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import {
  communityMigrationService,
  MIGRATION_MODULES,
  type MigrationModule,
  type MigrationImportBatch,
  type MigrationProject,
} from "../../../services/communityMigration/communityMigrationService";

const NEW_PROJECT_MODULES: MigrationModule[] = ["RESIDENTS", "FINANCE", "VISITORS", "HELPDESK", "AMENITIES", "MOVE_IN_OUT"];

export function CommunityMigrationWorkspace() {
  const { user, isAdmin, isSuperAdmin, hasPermission } = useAuth();
  const canManageMigrations = isAdmin || isSuperAdmin || hasPermission("Manage Communities");
  const userCommunityId = Number(user?.communityId || 0);
  const [communityIdText, setCommunityIdText] = useState(userCommunityId ? String(userCommunityId) : "");
  const communityId = Number(communityIdText);
  const [projects, setProjects] = useState<MigrationProject[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const selectedProject = useMemo(() => projects.find((p) => p.id === selectedId) ?? null, [projects, selectedId]);

  const refresh = useCallback(async (preferId?: number) => {
    if (!communityId) return;
    setLoading(true);
    setError("");
    try {
      const result = await communityMigrationService.list(communityId);
      setProjects(result);
      const nextId = preferId ?? selectedId;
      setSelectedId(nextId && result.some((p) => p.id === nextId) ? nextId : result[0]?.id ?? null);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Could not load migration projects for this community.");
    } finally {
      setLoading(false);
    }
  }, [communityId, selectedId]);

  useEffect(() => { refresh(); }, [refresh]);

  const onCreated = async (projectId: number) => {
    setShowCreate(false);
    await refresh(projectId);
  };

  if (!canManageMigrations) {
    return <div className="p-8 text-center text-muted-foreground">Community administrator access is required.</div>;
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-primary/10 p-3 text-primary"><Workflow className="h-6 w-6" /></div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Community migration workspace</h1>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
              Coordinate data mapping, configuration, module reconciliation, training, and cutover with the committee.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {isSuperAdmin && <label className="flex items-center gap-2 text-sm text-muted-foreground">Community ID
            <input className="w-24 rounded-lg border border-border bg-background px-2.5 py-2 text-foreground" value={communityIdText} onChange={(e) => setCommunityIdText(e.target.value)} inputMode="numeric" />
          </label>}
          <button onClick={() => refresh()} disabled={loading || !communityId} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button onClick={() => setShowCreate(true)} disabled={!communityId} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">
            <Plus className="h-4 w-4" /> New migration
          </button>
        </div>
      </header>

      {!communityId && <div className="rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm text-warning-foreground">Choose a community before creating or viewing a migration.</div>}
      {error && <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{error}</div>}
      {showCreate && <CreateProjectForm communityId={communityId} onCancel={() => setShowCreate(false)} onCreated={onCreated} />}

      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Migration projects</h2>
          {loading && projects.length === 0 && <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>}
          {!loading && projects.length === 0 && <div className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">No migration plan exists for this community yet.</div>}
          {projects.map((project) => (
            <button key={project.id} onClick={() => setSelectedId(project.id)} className={`w-full rounded-xl border p-4 text-left transition-colors ${selectedId === project.id ? "border-primary bg-primary/5" : "border-border bg-card hover:bg-muted/50"}`}>
              <div className="flex items-center justify-between gap-2"><span className="truncate font-semibold text-foreground">{project.sourceSystem}</span><StatusBadge value={project.status} /></div>
              <div className="mt-2 text-xs text-muted-foreground">{project.targetUnitCount.toLocaleString()} units · {project.modules.length} modules</div>
              {project.targetCutoverAt && <div className="mt-1 text-xs text-muted-foreground">Target cutover {new Date(project.targetCutoverAt).toLocaleDateString()}</div>}
            </button>
          ))}
        </aside>

        <main className="min-w-0">
          {selectedProject ? <ProjectDetails project={selectedProject} refresh={refresh} />
            : <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground"><ClipboardCheck className="mb-3 h-9 w-9 opacity-40" /><p>Select a migration or create a project to start planning.</p></div>}
        </main>
      </div>
    </div>
  );
}

function CreateProjectForm({ communityId, onCancel, onCreated }: { communityId: number; onCancel: () => void; onCreated: (id: number) => Promise<void> }) {
  const [sourceSystem, setSourceSystem] = useState("");
  const [targetUnitCount, setTargetUnitCount] = useState("");
  const [targetCutoverAt, setTargetCutoverAt] = useState("");
  const [modules, setModules] = useState<MigrationModule[]>(NEW_PROJECT_MODULES);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const toggleModule = (module: MigrationModule) => setModules((current) => current.includes(module) ? current.filter((m) => m !== module) : [...current, module]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true); setError("");
    try {
      const project = await communityMigrationService.create(communityId, {
        sourceSystem: sourceSystem.trim(), targetUnitCount: Number(targetUnitCount), modules,
        targetCutoverAt: targetCutoverAt ? new Date(targetCutoverAt).toISOString() : null, notes: notes.trim(),
      });
      await onCreated(project.id);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Could not create the migration plan.");
    } finally { setSaving(false); }
  };

  return <form onSubmit={submit} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
    <div className="mb-4 flex items-start justify-between gap-3"><div><h2 className="font-semibold text-foreground">New client migration</h2><p className="mt-1 text-sm text-muted-foreground">Define the legacy system, community size, and modules in scope.</p></div><button type="button" onClick={onCancel} className="text-sm text-muted-foreground hover:text-foreground">Cancel</button></div>
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="text-sm text-muted-foreground">Legacy system<input required maxLength={120} value={sourceSystem} onChange={(e) => setSourceSystem(e.target.value)} className="mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground" placeholder="e.g. Existing society ERP" /></label>
      <label className="text-sm text-muted-foreground">Homes / units<input required min={1} type="number" value={targetUnitCount} onChange={(e) => setTargetUnitCount(e.target.value)} className="mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground" placeholder="1400" /></label>
      <label className="text-sm text-muted-foreground">Target cutover<input type="date" value={targetCutoverAt} onChange={(e) => setTargetCutoverAt(e.target.value)} className="mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground" /></label>
    </div>
    <fieldset className="mt-4"><legend className="mb-2 text-sm font-medium text-foreground">Modules to migrate</legend><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {MIGRATION_MODULES.map((module) => <label key={module.key} className="flex items-center gap-2 rounded-lg border border-border/70 px-3 py-2 text-sm text-foreground"><input type="checkbox" checked={modules.includes(module.key)} onChange={() => toggleModule(module.key)} />{module.label}</label>)}
    </div></fieldset>
    <label className="mt-4 block text-sm text-muted-foreground">Notes<textarea maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground" rows={2} placeholder="Client constraints, source export owner, audit requirements…" /></label>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    <button disabled={saving || !modules.length} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">{saving && <Loader2 className="h-4 w-4 animate-spin" />} Create plan</button>
  </form>;
}

function ProjectDetails({ project, refresh }: { project: MigrationProject; refresh: (id?: number) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  const act = async (operation: () => Promise<unknown>, success: string) => {
    setBusy(true); setFailure(""); setMessage("");
    try { await operation(); setMessage(success); await refresh(project.id); }
    catch (e: any) { setFailure(e?.response?.data?.message || "Action failed."); }
    finally { setBusy(false); }
  };

  return <div className="space-y-5">
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><h2 className="text-xl font-bold text-foreground">{project.sourceSystem} migration</h2><StatusBadge value={project.status} /></div><p className="mt-1 text-sm text-muted-foreground">{project.communityName} · {project.targetUnitCount.toLocaleString()} target homes</p></div><div className="text-right text-xs text-muted-foreground">Project #{project.id}<br />Started {new Date(project.createdAt).toLocaleDateString()}</div></div>
      <div className="mt-4 flex flex-wrap gap-2">{project.modules.map((module) => <span key={module} className="rounded-full bg-muted px-2.5 py-1 text-xs text-foreground">{MIGRATION_MODULES.find((m) => m.key === module)?.label ?? module}</span>)}</div>
    </section>

    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4"><h3 className="font-semibold text-foreground">Four-week rollout milestones</h3><p className="mt-1 text-sm text-muted-foreground">Assign owners and track discovery, configuration, data loading, parallel run, training, and stabilization.</p></div>
      <div className="space-y-2">{project.milestones.map((milestone) => <MilestoneRow key={milestone.code} projectId={project.id} milestone={milestone} busy={busy} run={act} />)}</div>
    </section>

    <ImportPanel project={project} busy={busy} run={act} />
    <ReconciliationPanel project={project} busy={busy} run={act} />

    <section className={`rounded-2xl border p-5 ${project.cutoverReadiness.ready ? "border-success/30 bg-success/5" : "border-warning/30 bg-warning/5"}`}>
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="flex items-start gap-3"><div className={`mt-0.5 ${project.cutoverReadiness.ready ? "text-success" : "text-warning"}`}>{project.cutoverReadiness.ready ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}</div><div><h3 className="font-semibold text-foreground">Cutover readiness {project.cutoverReadiness.ready ? "passed" : "blocked"}</h3>{project.cutoverReadiness.blockers.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted-foreground">{project.cutoverReadiness.blockers.map((blocker) => <li key={blocker}>{blocker}</li>)}</ul>}</div></div>
        <button disabled={busy || !project.cutoverReadiness.ready || project.status !== "PLANNING"} onClick={() => act(() => communityMigrationService.startCutover(project.id), "Cutover recorded. Complete the cutover milestone and stabilization sign-off after the operational switch.")} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">Record cutover start</button>
      </div>
    </section>
    {message && <p role="status" className="text-sm text-success">{message}</p>}
    {failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}
    <p className="text-xs text-muted-foreground">Cutover readiness uses administrator-entered counts and a second administrator’s approval. It does not automatically move production traffic or import legacy records.</p>
  </div>;
}

function ImportPanel({ project, busy, run }: { project: MigrationProject; busy: boolean; run: (operation: () => Promise<unknown>, success: string) => Promise<void> }) {
  const [moduleKey, setModuleKey] = useState<MigrationModule>(project.modules[0] ?? "RESIDENTS");
  const [file, setFile] = useState<File | null>(null);
  const [batches, setBatches] = useState<MigrationImportBatch[]>([]);
  const [error, setError] = useState("");

  const refreshBatches = useCallback(async () => {
    try { setBatches(await communityMigrationService.listImports(project.id)); }
    catch (e: any) { setError(e?.response?.data?.message || "Could not load staged import batches."); }
  }, [project.id]);
  useEffect(() => { refreshBatches(); }, [refreshBatches]);
  useEffect(() => { if (!project.modules.includes(moduleKey)) setModuleKey(project.modules[0] ?? "RESIDENTS"); }, [project.modules, moduleKey]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) { setError("Choose a CSV file to stage."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("CSV files must be 5 MiB or smaller."); return; }
    setError("");
    await run(async () => { await communityMigrationService.stageImport(project.id, moduleKey, file); await refreshBatches(); setFile(null); }, `Validated ${file.name} for ${moduleKey}.`);
  };

  return <section className="rounded-2xl border border-border bg-card p-5">
    <div className="mb-4"><h3 className="font-semibold text-foreground">Secure source file staging</h3><p className="mt-1 text-sm text-muted-foreground">Upload a CSV export for validation and reconciliation. Files are encrypted at rest; an external ID column is required, with debit and credit columns for finance.</p></div>
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
      <label className="text-xs text-muted-foreground">Module<select value={moduleKey} onChange={(e) => setModuleKey(e.target.value as MigrationModule)} className="mt-1 block rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">{project.modules.map((key) => <option key={key} value={key}>{MIGRATION_MODULES.find((m) => m.key === key)?.label ?? key}</option>)}</select></label>
      <label className="min-w-56 flex-1 text-xs text-muted-foreground">CSV file<input type="file" accept=".csv,text/csv" disabled={project.status !== "PLANNING"} onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-2 file:py-1" /></label>
      <button disabled={busy || !file || project.status !== "PLANNING"} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">Validate and stage</button>
      {project.status !== "PLANNING" && <span className="text-xs text-muted-foreground">Uploads are locked after cutover starts.</span>}
    </form>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    <div className="mt-4 space-y-3">
      {batches.map((batch) => <div key={batch.id} className="rounded-xl border border-border/70 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="min-w-0"><span className="font-medium text-foreground">{batch.fileName}</span><span className="ml-2 text-xs text-muted-foreground">{batch.moduleKey} · {new Date(batch.createdAt).toLocaleString()}</span></div><StatusBadge value={batch.status} /></div>
        <div className="mt-1 break-all text-[11px] text-muted-foreground">SHA-256 {batch.sha256}</div>
        <div className="mt-2 text-xs text-muted-foreground">{batch.validRows.toLocaleString()} valid · {batch.errorRows.toLocaleString()} errors · {batch.duplicateRows.toLocaleString()} duplicate IDs{batch.moduleKey === "FINANCE" ? ` · debit ${batch.debitTotal ?? 0} / credit ${batch.creditTotal ?? 0}` : ""}</div>
        {batch.validationErrors.length > 0 && <details className="mt-2 text-xs text-destructive"><summary className="cursor-pointer">Validation details ({batch.validationErrors.length})</summary><ul className="mt-1 list-disc space-y-1 pl-4">{batch.validationErrors.map((item, i) => <li key={`${i}-${item}`}>{item}</li>)}</ul></details>}
      </div>)}
      {batches.length === 0 && <p className="text-sm text-muted-foreground">No source files staged.</p>}
    </div>
    <p className="mt-3 text-xs text-muted-foreground">Staging validates source structure and stores an encrypted audit copy. It does not write imported rows into live Mana modules; module mapping and approved loading still need to happen before cutover.</p>
  </section>;
}

function MilestoneRow({ projectId, milestone, busy, run }: { projectId: number; milestone: MigrationProject["milestones"][number]; busy: boolean; run: (operation: () => Promise<unknown>, success: string) => Promise<void> }) {
  const [status, setStatus] = useState(milestone.status);
  const [ownerName, setOwnerName] = useState(milestone.ownerName || "");
  const [notes, setNotes] = useState(milestone.notes || "");
  useEffect(() => { setStatus(milestone.status); setOwnerName(milestone.ownerName || ""); setNotes(milestone.notes || ""); }, [milestone]);
  return <div className="grid gap-2 rounded-xl border border-border/70 p-3 sm:grid-cols-[minmax(0,1fr)_160px_160px_auto] sm:items-center">
    <div><div className="font-medium text-foreground">{milestone.sequenceNo}. {milestone.title}</div><div className="mt-0.5 text-xs text-muted-foreground">{milestone.dueAt ? `Due ${new Date(milestone.dueAt).toLocaleDateString()}` : "Due date not set"}{milestone.completedAt ? ` · Completed ${new Date(milestone.completedAt).toLocaleDateString()}` : ""}</div><input aria-label={`${milestone.title} notes`} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} placeholder="Checkpoint notes" className="mt-1 w-full border-0 bg-transparent p-0 text-xs text-muted-foreground outline-none placeholder:text-muted-foreground/60" /></div>
    <input aria-label={`${milestone.title} owner`} value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Owner" maxLength={120} className="rounded-lg border border-border bg-background px-2.5 py-2 text-sm text-foreground" />
    <select aria-label={`${milestone.title} status`} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="rounded-lg border border-border bg-background px-2.5 py-2 text-sm text-foreground"><option>PLANNED</option><option>IN_PROGRESS</option><option>BLOCKED</option><option>COMPLETED</option></select>
    <button disabled={busy} onClick={() => run(() => communityMigrationService.updateMilestone(projectId, milestone.code, { status, ownerName, notes, dueAt: milestone.dueAt }), `Saved ${milestone.code} milestone.`)} className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">Save</button>
  </div>;
}

function ReconciliationPanel({ project, busy, run }: { project: MigrationProject; busy: boolean; run: (operation: () => Promise<unknown>, success: string) => Promise<void> }) {
  const [moduleKey, setModuleKey] = useState<MigrationModule>(project.modules[0] ?? "RESIDENTS");
  const [sourceRows, setSourceRows] = useState("");
  const [targetRows, setTargetRows] = useState("");
  const [errorRows, setErrorRows] = useState("0");
  const [duplicateRows, setDuplicateRows] = useState("0");
  const [sourceTotal, setSourceTotal] = useState("");
  const [targetTotal, setTargetTotal] = useState("");
  const [evidenceReference, setEvidenceReference] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => { if (!project.modules.includes(moduleKey)) setModuleKey(project.modules[0] ?? "RESIDENTS"); }, [project.modules, moduleKey]);

  const submit = (event: FormEvent) => {
    event.preventDefault(); setFormError("");
    if (!sourceRows || !targetRows || !evidenceReference.trim()) { setFormError("Enter both row counts and an audit evidence reference."); return; }
    if ((sourceTotal && !targetTotal) || (!sourceTotal && targetTotal)) { setFormError("Enter both control totals or leave both blank."); return; }
    run(() => communityMigrationService.recordReconciliation(project.id, {
      moduleKey, sourceRows: Number(sourceRows), targetRows: Number(targetRows), errorRows: Number(errorRows || 0), duplicateRows: Number(duplicateRows || 0),
      sourceControlTotal: sourceTotal ? Number(sourceTotal) : null, targetControlTotal: targetTotal ? Number(targetTotal) : null, evidenceReference: evidenceReference.trim(),
    }), `Recorded ${moduleKey} reconciliation. A different administrator must approve a clean match.`);
  };

  return <section className="rounded-2xl border border-border bg-card p-5">
    <div className="mb-4"><h3 className="font-semibold text-foreground">Module reconciliation</h3><p className="mt-1 text-sm text-muted-foreground">Record source-to-Mana row counts and financial control totals. Clean matches require independent sign-off.</p></div>
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-4">
      <label className="text-xs text-muted-foreground">Module<select value={moduleKey} onChange={(e) => setModuleKey(e.target.value as MigrationModule)} className="mt-1 block w-full rounded-lg border border-border bg-background px-2.5 py-2 text-sm text-foreground">{project.modules.map((key) => <option key={key} value={key}>{MIGRATION_MODULES.find((m) => m.key === key)?.label ?? key}</option>)}</select></label>
      <NumberField label="Source rows" value={sourceRows} onChange={setSourceRows} />
      <NumberField label="Mana rows" value={targetRows} onChange={setTargetRows} />
      <NumberField label="Error rows" value={errorRows} onChange={setErrorRows} />
      <NumberField label="Duplicate rows" value={duplicateRows} onChange={setDuplicateRows} />
      <NumberField label="Source control total (optional)" value={sourceTotal} onChange={setSourceTotal} decimal />
      <NumberField label="Mana control total (optional)" value={targetTotal} onChange={setTargetTotal} decimal />
      <label className="text-xs text-muted-foreground md:col-span-2">Audit evidence reference<input required value={evidenceReference} onChange={(e) => setEvidenceReference(e.target.value)} maxLength={500} placeholder="Approved reconciliation sheet / sign-off reference" className="mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" /></label>
      <div className="flex items-end"><button disabled={busy} className="w-full rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">Record reconciliation</button></div>
      {formError && <p role="alert" className="text-sm text-destructive md:col-span-4">{formError}</p>}
    </form>
    <div className="mt-5 overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm"><thead><tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground"><th className="py-2 pr-3">Module</th><th className="py-2 pr-3">Source / Mana</th><th className="py-2 pr-3">Issues</th><th className="py-2 pr-3">Totals</th><th className="py-2 pr-3">Evidence</th><th className="py-2 pr-3">State</th><th className="py-2">Action</th></tr></thead>
        <tbody>{project.reconciliations.map((item) => <tr key={item.id} className="border-b border-border/60"><td className="py-3 pr-3 font-medium text-foreground">{MIGRATION_MODULES.find((m) => m.key === item.moduleKey)?.label ?? item.moduleKey}</td><td className="py-3 pr-3 text-muted-foreground">{item.sourceRows.toLocaleString()} / {item.targetRows.toLocaleString()}</td><td className="py-3 pr-3 text-muted-foreground">{item.errorRows} errors · {item.duplicateRows} duplicates</td><td className="py-3 pr-3 text-muted-foreground">{item.sourceControlTotal ?? "—"} / {item.targetControlTotal ?? "—"}</td><td className="max-w-40 truncate py-3 pr-3 text-muted-foreground" title={item.evidenceReference}>{item.evidenceReference}</td><td className="py-3 pr-3"><StatusBadge value={item.status} /></td><td className="py-3">{item.status === "MATCHED_PENDING_APPROVAL" ? <button disabled={busy} onClick={() => run(() => communityMigrationService.approveReconciliation(project.id, item.id), "Reconciliation approved.")} className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50">Approve</button> : <span className="text-xs text-muted-foreground">{item.approvedBy ? `Approved by #${item.approvedBy}` : "—"}</span>}</td></tr>)}
          {project.reconciliations.length === 0 && <tr><td colSpan={7} className="py-5 text-center text-sm text-muted-foreground">No module reconciliations recorded.</td></tr>}
        </tbody></table>
    </div>
  </section>;
}

function NumberField({ label, value, onChange, decimal = false }: { label: string; value: string; onChange: (value: string) => void; decimal?: boolean }) {
  return <label className="text-xs text-muted-foreground">{label}<input type="number" min="0" step={decimal ? "0.01" : "1"} required={!label.includes("optional")} value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" /></label>;
}

function StatusBadge({ value }: { value: string }) {
  const tone = value === "COMPLETED" || value === "RECONCILED" ? "bg-success/10 text-success border-success/20"
    : value === "EXCEPTION" || value === "BLOCKED" || value === "CANCELLED" ? "bg-destructive/10 text-destructive border-destructive/20"
    : value === "MATCHED_PENDING_APPROVAL" ? "bg-warning/10 text-warning-foreground border-warning/20"
    : "bg-muted text-muted-foreground border-border";
  return <span className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tone}`}>{value.replaceAll("_", " ")}</span>;
}
