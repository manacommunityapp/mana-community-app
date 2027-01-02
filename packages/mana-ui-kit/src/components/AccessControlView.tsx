import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ACCESS_ACTIONS,
  ADMINISTRATOR_ROLE,
  changeTitle,
  messageOf,
  permissionChanges,
  permissionRows,
  roleLabel,
  roleNameFrom,
  runsTheSociety,
  searchModules,
  unlistedPermissions,
  type AccessChange,
  type AccessChangePage,
  type AccessModule,
  type AccessPerson,
  type AccessRole,
  type TemporaryRole,
} from "../lib/accessControl";
import { cn } from "../lib/cn";
import { AccessRequestsPanel, type AccessRequestsClient } from "./AccessRequests";
import { AccessReviewsPanel, type AccessReviewsClient } from "./AccessReviews";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card, CardContent } from "./Card";
import { DataTable } from "./DataTable";
import { DialogForm } from "./DialogForm";
import { EmptyState } from "./EmptyState";
import { Input, Select } from "./Input";
import { Modal } from "./Modal";
import { NotificationBanner } from "./NotificationBanner";
import { PageHeader } from "./PageHeader";
import { Spinner } from "./Spinner";
import { GiveTemporaryRoleDialog, TemporaryRoleBadge, TemporaryRolesPanel, type TemporaryRolesClient } from "./TemporaryRoles";

/**
 * The Requests and Reviews tabs show only when the client can list and decide them, and the People tab offers temporary
 * roles only when the client can list and give them.
 */
export interface AccessControlClient extends Partial<AccessRequestsClient>, Partial<TemporaryRolesClient>, Partial<AccessReviewsClient> {
  getCatalogue(): Promise<AccessModule[]>;
  getRoles(): Promise<AccessRole[]>;
  createRole(name: string): Promise<void>;
  saveRole(name: string, permissions: string[]): Promise<void>;
  deleteRole(name: string): Promise<void>;
  /** The People tab shows only when all three of these are given. */
  getRoleHolders?(name: string): Promise<AccessPerson[]>;
  searchPeople?(query: string): Promise<AccessPerson[]>;
  setPersonRoles?(id: number, roles: string[]): Promise<void>;
  /** The History tab shows only when this is given. Newest first; the first page is 0. */
  getHistory?(role: string | null, page: number): Promise<AccessChangePage>;
}

export interface AccessControlViewProps {
  client: AccessControlClient;
  /** "society" edits one society's roles, "platform" the shared templates every society starts from. */
  scope: "society" | "platform";
  /** Names of the workspaces a role lets its holder into. */
  portalsOpenedBy?(role: string, permissions: string[]): string[];
  /** The tab a link in a notification opens: "requests", "reviews" or "people". Anything else opens the roles. */
  startTab?: string | null;
}

type Tab = "roles" | "people" | "requests" | "reviews" | "permissions" | "history";
type Notice = { variant: "success" | "error"; text: string };

function people(count: number): string {
  return count === 1 ? "1 person" : `${count} people`;
}

function sourceNote(role: AccessRole, scope: "society" | "platform"): string {
  if (scope === "platform") {
    return role.source === "BUILT_IN"
      ? "Uses the app's built-in permissions. Saving stores them as the shared template."
      : "Shared template. Societies that have not changed this role follow it.";
  }
  if (role.source === "SOCIETY") return "Set for your society.";
  return "Follows the shared settings. Saving a change makes it your society's own.";
}

export function AccessControlView({ client, scope, portalsOpenedBy, startTab }: AccessControlViewProps) {
  const [tab, setTab] = useState<Tab>(startTab === "requests" && client.getRequests ? "requests" : startTab === "reviews" && client.getReviews ? "reviews" : startTab === "people" && client.searchPeople ? "people" : "roles");
  const [catalogue, setCatalogue] = useState<AccessModule[]>([]);
  const [roles, setRoles] = useState<AccessRole[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<ReadonlySet<string>>(new Set());
  const [creating, setCreating] = useState(false);
  const [leavingFor, setLeavingFor] = useState<(() => void) | null>(null);

  const role = roles?.find((entry) => entry.name === selected) ?? null;
  const changes = useMemo(() => permissionChanges(role?.permissions ?? [], draft), [role, draft]);
  const changed = role !== null && changes.added.length + changes.removed.length > 0;
  const requestsClient = client.getRequests && client.approveRequest && client.declineRequest ? client as AccessRequestsClient : null;
  const reviewsClient = client.getReviews && client.getReviewItems && client.decideReview && client.startReview && client.finishReview && client.scheduleReviews ? client as AccessReviewsClient : null;
  const hasPeople = Boolean(client.getRoleHolders && client.searchPeople && client.setPersonRoles);

  const load = useCallback(async (open?: string) => {
    setLoadError("");
    try {
      const [modules, list] = await Promise.all([client.getCatalogue(), client.getRoles()]);
      const sorted = [...list].sort((a, b) => a.name.localeCompare(b.name));
      setCatalogue(modules);
      setRoles(sorted);
      const next = sorted.find((entry) => entry.name === open) ?? sorted[0] ?? null;
      setSelected(next?.name ?? null);
      setDraft(new Set(next?.permissions ?? []));
    } catch (cause) {
      setLoadError(messageOf(cause));
    }
  }, [client]);

  useEffect(() => { void load(); }, [load]);

  /** Runs a change, says what happened, and reloads so the page shows what the server stored. */
  const run = useCallback(async (done: string, change: () => Promise<void>, open?: string): Promise<boolean> => {
    setNotice(null);
    try {
      await change();
    } catch (cause) {
      setNotice({ variant: "error", text: messageOf(cause) });
      return false;
    }
    await load(open);
    setNotice({ variant: "success", text: done });
    return true;
  }, [load]);

  function leave(action: () => void) {
    if (changed) setLeavingFor(() => action);
    else action();
  }

  function openRole(name: string) {
    setSelected(name);
    setDraft(new Set(roles?.find((entry) => entry.name === name)?.permissions ?? []));
    setNotice(null);
  }

  if (loadError) {
    return (
      <div className="space-y-4 text-left">
        <PageHeader title="Roles & permissions" />
        <NotificationBanner variant="error" title="Roles could not be loaded">{loadError}</NotificationBanner>
        <Button variant="outline" onClick={() => void load()}>Try again</Button>
      </div>
    );
  }
  if (!roles) return <div className="grid min-h-64 place-items-center"><Spinner label="Loading roles" /></div>;

  const tabs: [Tab, string][] = [["roles", "Roles"], ...(hasPeople ? [["people", "People"] as [Tab, string]] : []), ...(requestsClient ? [["requests", "Requests"] as [Tab, string]] : []), ...(reviewsClient ? [["reviews", "Reviews"] as [Tab, string]] : []), ["permissions", "All permissions"], ...(client.getHistory ? [["history", "History"] as [Tab, string]] : [])];
  return (
    <div className="space-y-5 text-left">
      <PageHeader
        title={scope === "platform" ? "Role templates" : "Roles & permissions"}
        description={scope === "platform"
          ? "The starting permissions of each role. A society that changes a role keeps its own version."
          : "Choose what each role in your society can see, create, change, delete and approve."}
        actions={<Button onClick={() => leave(() => setCreating(true))}>New role</Button>}
      />
      {notice ? <NotificationBanner variant={notice.variant} onDismiss={() => setNotice(null)}>{notice.text}</NotificationBanner> : null}
      <div role="tablist" aria-label="Access control" className="flex flex-wrap gap-1 border-b border-[var(--border)]">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => (tab === id ? undefined : leave(() => { if (role) openRole(role.name); setTab(id); }))}
            className={cn(
              "-mb-px border-b-2 px-4 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
              tab === id ? "border-[var(--primary)] text-[var(--foreground)]" : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "roles" ? (
        roles.length === 0 ? <EmptyState title="No roles yet" description="Create a role to choose what its holders can do." /> : (
          <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
            <RoleList roles={roles} selected={selected} onSelect={(name) => { if (name !== selected) leave(() => openRole(name)); }} />
            {role ? (
              <RoleEditor
                key={role.name}
                role={role}
                scope={scope}
                catalogue={catalogue}
                draft={draft}
                changes={changes}
                portals={portalsOpenedBy?.(role.name, [...draft])}
                onDraft={setDraft}
                onDiscard={() => openRole(role.name)}
                onSave={() => run(`${roleLabel(role.name)} saved.`, () => client.saveRole(role.name, [...draft]), role.name)}
                onReset={() => run(`${roleLabel(role.name)} follows the ${scope === "society" ? "shared" : "built-in"} settings again.`, () => client.saveRole(role.name, []), role.name)}
                onDelete={() => run(`${roleLabel(role.name)} deleted.`, () => client.deleteRole(role.name))}
              />
            ) : null}
          </div>
        )
      ) : null}
      {tab === "people" ? <PeoplePanel client={client} roles={roles} onChanged={() => void load(selected ?? undefined)} /> : null}
      {tab === "permissions" ? <PermissionList catalogue={catalogue} roles={roles} /> : null}
      {tab === "requests" && requestsClient ? <AccessRequestsPanel client={requestsClient} onApproved={() => void load(selected ?? undefined)} /> : null}
      {tab === "reviews" && reviewsClient ? <AccessReviewsPanel client={reviewsClient} onRemoved={() => void load(selected ?? undefined)} /> : null}
      {tab === "history" ? <HistoryPanel client={client} roles={roles} /> : null}

      <CreateRoleDialog
        open={creating}
        roles={roles}
        onClose={() => setCreating(false)}
        onCreate={async (name, copyFrom) => {
          const permissions = roles.find((entry) => entry.name === copyFrom)?.permissions ?? [];
          await client.createRole(name);
          setCreating(false);
          setTab("roles");
          if (permissions.length) {
            const copied = await run(`${roleLabel(name)} created with the permissions of ${roleLabel(copyFrom)}.`, () => client.saveRole(name, permissions), name);
            if (!copied) await load(name);
          } else {
            await run(`${roleLabel(name)} created. Tick what it can do, then save.`, async () => {}, name);
          }
        }}
      />
      <Modal
        open={leavingFor !== null}
        onClose={() => setLeavingFor(null)}
        title="Discard your changes?"
        description={role ? `Your changes to ${roleLabel(role.name)} have not been saved.` : undefined}
        size="sm"
        footer={<>
          <Button variant="outline" onClick={() => setLeavingFor(null)}>Keep editing</Button>
          <Button variant="danger" onClick={() => { const next = leavingFor; setLeavingFor(null); if (role) openRole(role.name); next?.(); }}>Discard</Button>
        </>}
      >
        <p className="text-sm">{changes.added.length} added, {changes.removed.length} removed.</p>
      </Modal>
    </div>
  );
}

function RoleList({ roles, selected, onSelect }: { roles: AccessRole[]; selected: string | null; onSelect(name: string): void }) {
  const [query, setQuery] = useState("");
  const wanted = query.trim().toLowerCase();
  const shown = roles.filter((role) => roleLabel(role.name).toLowerCase().includes(wanted));
  return (
    <div className="space-y-3">
      <Input type="search" aria-label="Find a role" placeholder="Find a role" value={query} onChange={(event) => setQuery(event.target.value)} />
      <ul className="max-h-60 space-y-1 overflow-y-auto lg:max-h-[70vh]">
        {shown.map((role) => (
          <li key={role.name}>
            <button
              type="button"
              aria-current={role.name === selected ? "true" : undefined}
              onClick={() => onSelect(role.name)}
              className={cn(
                "w-full rounded-lg px-3 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
                role.name === selected ? "bg-[var(--mana-accent-soft)] font-semibold" : "hover:bg-[var(--muted)]",
              )}
            >
              <span className="block">{roleLabel(role.name)}</span>
              <span className="block text-xs font-normal text-[var(--muted-foreground)]">
                {people(role.userCount)} · {role.permissions.length === 1 ? "1 permission" : `${role.permissions.length} permissions`}
              </span>
            </button>
          </li>
        ))}
        {shown.length === 0 ? <li className="px-3 py-2 text-sm text-[var(--muted-foreground)]">No role matches.</li> : null}
      </ul>
    </div>
  );
}

interface RoleEditorProps {
  role: AccessRole;
  scope: "society" | "platform";
  catalogue: AccessModule[];
  draft: ReadonlySet<string>;
  changes: { added: string[]; removed: string[] };
  portals?: string[];
  onDraft(next: ReadonlySet<string>): void;
  onDiscard(): void;
  onSave(): Promise<boolean>;
  onReset(): Promise<boolean>;
  onDelete(): Promise<boolean>;
}

function RoleEditor({ role, scope, catalogue, draft, changes, portals, onDraft, onDiscard, onSave, onReset, onDelete }: RoleEditorProps) {
  const [query, setQuery] = useState("");
  const [asking, setAsking] = useState<"reset" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const modules = useMemo(() => searchModules(catalogue, query), [catalogue, query]);
  const unlisted = useMemo(() => unlistedPermissions(new Set([...role.permissions, ...draft]), catalogue), [role, draft, catalogue]);
  const count = changes.added.length + changes.removed.length;
  // With nothing ticked a standard role goes back to the shared settings, which is the opposite of taking everything away.
  const wouldReset = draft.size === 0 && role.resettable;
  const canReset = role.resettable && role.source === (scope === "society" ? "SOCIETY" : "SHARED");
  const canDelete = !role.standard && role.userCount === 0;
  const fallback = scope === "society" ? "shared" : "built-in";

  function set(keys: string[], held: boolean) {
    const next = new Set(draft);
    keys.forEach((key) => (held ? next.add(key) : next.delete(key)));
    onDraft(next);
  }

  async function act(action: () => Promise<boolean>) {
    setBusy(true);
    await action();
    setBusy(false);
    setAsking(null);
  }

  return (
    <section aria-label={roleLabel(role.name)} className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="font-heading text-xl font-semibold">{roleLabel(role.name)}</h2>
          <p className="text-sm text-[var(--muted-foreground)]">{sourceNote(role, scope)}</p>
          {role.name === "ADMIN" ? <p className="text-sm text-[var(--muted-foreground)]">Administrators keep some admin tools whatever is ticked here.</p> : null}
        </div>
        <div className="flex gap-2">
          {canReset ? <Button size="sm" variant="outline" onClick={() => setAsking("reset")}>Use {fallback} settings</Button> : null}
          {canDelete ? <Button size="sm" variant="outline" onClick={() => setAsking("delete")}>Delete role</Button> : null}
        </div>
      </div>
      {portals?.length ? (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-[var(--muted-foreground)]">Can open</span>
          {portals.map((portal) => <Badge key={portal} variant="outline">{portal}</Badge>)}
        </p>
      ) : null}
      <Input type="search" aria-label="Find a permission" placeholder="Find a permission or module" value={query} onChange={(event) => setQuery(event.target.value)} />
      <div className="space-y-2">
        {modules.map((module) => (
          <ModulePermissions key={module.key} module={module} draft={draft} forceOpen={query.trim() !== ""} onSet={set} />
        ))}
        {modules.length === 0 ? <EmptyState title="No permission matches" description="Try another word, such as visitors or approve." /> : null}
        {unlisted.length && !query.trim() ? (
          <Card><CardContent className="space-y-2 p-4">
            <h3 className="text-sm font-semibold">Older permissions</h3>
            <p className="text-sm text-[var(--muted-foreground)]">This role holds these, but they are no longer offered. They stay until you untick them.</p>
            {unlisted.map((key) => <PermissionBox key={key} label={key} name={key} held={draft.has(key)} onChange={(held) => set([key], held)} />)}
          </CardContent></Card>
        ) : null}
      </div>
      {count ? (
        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-lg">
          <p className="min-w-0 text-sm" aria-live="polite">
            <span className="font-semibold">{changes.added.length} added, {changes.removed.length} removed.</span>{" "}
            {wouldReset
              ? `With nothing ticked, this role would go back to the ${fallback} settings. Leave at least one permission.`
              : role.userCount ? `This reaches ${people(role.userCount)}, except anyone with their own permissions.` : "Nobody holds this role yet."}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" disabled={busy} onClick={onDiscard}>Discard</Button>
            <Button loading={busy} disabled={wouldReset} onClick={() => void act(onSave)}>Save changes</Button>
          </div>
        </div>
      ) : null}
      <Modal
        open={asking !== null}
        onClose={() => setAsking(null)}
        size="sm"
        title={asking === "delete" ? `Delete ${roleLabel(role.name)}?` : `Use the ${fallback} settings?`}
        footer={<>
          <Button variant="outline" disabled={busy} onClick={() => setAsking(null)}>Cancel</Button>
          <Button variant="danger" loading={busy} onClick={() => void act(asking === "delete" ? onDelete : onReset)}>{asking === "delete" ? "Delete role" : `Use ${fallback} settings`}</Button>
        </>}
      >
        <p className="text-sm">
          {asking === "delete"
            ? "Nobody holds this role. Deleting it cannot be undone."
            : `The permissions set here for ${roleLabel(role.name)} are dropped. ${scope === "society" ? `${people(role.userCount)} will get the shared ones.` : "Societies that follow this template will get the built-in ones."}`}
        </p>
      </Modal>
    </section>
  );
}

function PermissionBox({ label, name, held, onChange }: { label: string; name: string; held: boolean; onChange(held: boolean): void }) {
  return (
    <label className="flex cursor-pointer items-start gap-2 py-0.5 text-sm" title={name}>
      <input type="checkbox" aria-label={name} checked={held} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]" />
      <span>{label}</span>
    </label>
  );
}

function ModulePermissions({ module, draft, forceOpen, onSet }: { module: AccessModule; draft: ReadonlySet<string>; forceOpen: boolean; onSet(keys: string[], held: boolean): void }) {
  const [open, setOpen] = useState(false);
  const keys = module.permissions.map((permission) => permission.key);
  const held = keys.filter((key) => draft.has(key)).length;
  const rows = useMemo(() => permissionRows(module.permissions), [module]);
  const actions = ACCESS_ACTIONS.filter(({ action }) => module.permissions.some((permission) => permission.action === action));
  const shown = open || forceOpen;
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)]">
      <h3>
        <button
          type="button"
          aria-expanded={shown}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        >
          <span className="flex flex-wrap items-center gap-2 font-semibold">
            {module.label}
            {module.enabled ? null : <Badge variant="warning">Module switched off</Badge>}
          </span>
          <span className="whitespace-nowrap text-xs text-[var(--muted-foreground)]">{held} of {keys.length} <span aria-hidden="true">{shown ? "▴" : "▾"}</span></span>
        </button>
      </h3>
      {shown ? (
        <div className="overflow-x-auto border-t border-[var(--border)] px-4 pb-3">
          <div className="flex gap-3 py-2 text-xs">
            <button type="button" className="font-medium text-[var(--primary)] underline-offset-2 hover:underline" onClick={() => onSet(keys, true)}>Tick all</button>
            <button type="button" className="font-medium text-[var(--primary)] underline-offset-2 hover:underline" onClick={() => onSet(keys, false)}>Untick all</button>
          </div>
          <table className="w-full min-w-[34rem] border-collapse text-sm">
            <caption className="sr-only">{module.label} permissions</caption>
            <thead>
              <tr className="text-left text-xs text-[var(--muted-foreground)]">
                <th scope="col" className="py-2 pr-4 font-medium">For</th>
                {actions.map(({ action, label }) => <th key={action} scope="col" className="px-2 py-2 font-medium">{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.subject} className="border-t border-[var(--border)] align-top">
                  <th scope="row" className="py-2 pr-4 text-left font-normal">{row.subject}</th>
                  {actions.map(({ action }) => (
                    <td key={action} className="px-2 py-1.5">
                      {row.cells[action].map((permission) => (
                        <PermissionBox
                          key={permission.key}
                          name={permission.key}
                          // The first word tells apart, for example, "Book" and "Create" in the same column.
                          label={permission.key === permission.subject ? "Allow" : permission.key.split(" ")[0]}
                          held={draft.has(permission.key)}
                          onChange={(value) => onSet([permission.key], value)}
                        />
                      ))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

function CreateRoleDialog({ open, roles, onClose, onCreate }: { open: boolean; roles: AccessRole[]; onClose(): void; onCreate(name: string, copyFrom: string): Promise<void> }) {
  const [input, setInput] = useState("");
  const [copyFrom, setCopyFrom] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setInput(""); setCopyFrom(""); setError(""); } }, [open]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const name = roleNameFrom(input);
    if (!name) { setError("Use 2 to 49 letters, numbers and spaces, starting with a letter."); return; }
    if (roles.some((role) => role.name === name)) { setError("There is already a role with this name."); return; }
    setBusy(true);
    setError("");
    try { await onCreate(name, copyFrom); } catch (cause) { setError(messageOf(cause)); } finally { setBusy(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="New role" size="sm">
      <form className="space-y-4" onSubmit={(event) => void submit(event)}>
        <label className="block space-y-1.5 text-sm font-medium">Name
          <Input autoFocus value={input} placeholder="Pool attendant" onChange={(event) => setInput(event.target.value)} />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">Start with the permissions of
          <Select value={copyFrom} onChange={(event) => setCopyFrom(event.target.value)}>
            <option value="">No role, start empty</option>
            {roles.map((role) => <option key={role.name} value={role.name}>{roleLabel(role.name)}</option>)}
          </Select>
        </label>
        {error ? <p role="alert" className="text-sm font-medium text-[var(--destructive)]">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}>Create role</Button>
        </div>
      </form>
    </Modal>
  );
}

function PeoplePanel({ client, roles, onChanged }: { client: AccessControlClient; roles: AccessRole[]; onChanged(): void }) {
  const [query, setQuery] = useState("");
  const [holdersOf, setHoldersOf] = useState("");
  const [found, setFound] = useState<AccessPerson[] | null>(null);
  const [heading, setHeading] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<AccessPerson | null>(null);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const temporary = client.getTemporaryRoles && client.giveTemporaryRole ? client as TemporaryRolesClient : null;
  const [held, setHeld] = useState<TemporaryRole[] | null>(null);
  const [heldError, setHeldError] = useState("");
  const [givingTo, setGivingTo] = useState<AccessPerson | null>(null);
  const [appointing, setAppointing] = useState<AccessPerson | null>(null);
  const [done, setDone] = useState("");

  const loadHeld = useCallback(async () => {
    if (!temporary) return;
    setHeldError("");
    try { setHeld(await temporary.getTemporaryRoles()); } catch (cause) { setHeldError(messageOf(cause)); }
  }, [temporary]);
  useEffect(() => { void loadHeld(); }, [loadHeld]);

  function temporaryChanged(text: string) {
    setGivingTo(null);
    setDone(text);
    void loadHeld();
    onChanged();
  }

  async function show(title: string, find: () => Promise<AccessPerson[]>) {
    setBusy(true);
    setError("");
    try {
      setFound(await find());
      setHeading(title);
    } catch (cause) { setError(messageOf(cause)); } finally { setBusy(false); }
  }

  async function giveRoles(to: AccessPerson, names: string[]) {
    await client.setPersonRoles!(to.id, names);
    setFound((list) => list?.map((person) => (person.id === to.id ? { ...person, roles: names } : person)) ?? null);
    // A role given for good no longer ends on a date.
    void loadHeld();
    onChanged();
  }

  async function save() {
    if (!editing) return;
    setBusy(true);
    setError("");
    try {
      await giveRoles(editing, [...picked]);
      setEditing(null);
    } catch (cause) { setError(messageOf(cause)); } finally { setBusy(false); }
  }

  // Everyone keeps User. Roles outside the list, such as Community admin, are shown but cannot be changed here.
  const choices = roles.filter((role) => role.name !== "USER");
  const fixed = editing?.roles.filter((name) => name !== "USER" && !roles.some((role) => role.name === name)) ?? [];
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <form className="flex items-end gap-2" onSubmit={(event) => { event.preventDefault(); if (query.trim()) { setHoldersOf(""); void show(`Matches for “${query.trim()}”`, () => client.searchPeople!(query.trim())); } }}>
          <label className="block min-w-0 flex-1 space-y-1.5 text-sm font-medium">Find a person
            <Input type="search" value={query} placeholder="Name, flat, email or phone" onChange={(event) => setQuery(event.target.value)} />
          </label>
          <Button type="submit" variant="outline" disabled={busy}>Search</Button>
        </form>
        <label className="block space-y-1.5 text-sm font-medium">Or see who holds a role
          <Select value={holdersOf} disabled={busy} onChange={(event) => { const name = event.target.value; setHoldersOf(name); if (name) void show(`Holders of ${roleLabel(name)}`, () => client.getRoleHolders!(name)); }}>
            <option value="">Choose a role</option>
            {roles.map((role) => <option key={role.name} value={role.name}>{roleLabel(role.name)} ({role.userCount})</option>)}
          </Select>
        </label>
      </div>
      {done ? <NotificationBanner variant="success" onDismiss={() => setDone("")}>{done}</NotificationBanner> : null}
      {error && !editing ? <NotificationBanner variant="error">{error}</NotificationBanner> : null}
      {found ? (
        <section aria-label={heading} className="space-y-2">
          <h2 className="text-sm font-semibold">{heading}</h2>
          {found.length === 0 ? <p className="text-sm text-[var(--muted-foreground)]">Nobody found.</p> : (
            <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--card)]">
              {found.map((person) => (
                <li key={person.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold">{person.name}</p>
                    <p className="break-words text-xs text-[var(--muted-foreground)]">{person.detail}</p>
                    <p className="flex flex-wrap gap-1">
                      {person.roles.map((name) => <Badge key={name}>{roleLabel(name)}</Badge>)}
                      {held?.filter((entry) => entry.personId === person.id).map((entry) => <TemporaryRoleBadge key={entry.id} held={entry} />)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" aria-label={`Change roles of ${person.name}`} onClick={() => { setError(""); setDone(""); setEditing(person); setPicked(new Set(person.roles)); }}>Change roles</Button>
                    {temporary ? <Button size="sm" variant="outline" aria-label={`Give ${person.name} a temporary role`} onClick={() => { setDone(""); setGivingTo(person); }}>Temporary role</Button> : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : <EmptyState title="Choose who to look at" description="Search for a person, or pick a role to see everyone who holds it." />}
      {heldError ? (
        <NotificationBanner variant="error" title="The temporary roles could not be loaded">
          {heldError} <button type="button" className="font-medium underline" onClick={() => void loadHeld()}>Try again</button>
        </NotificationBanner>
      ) : null}
      {temporary && held ? <TemporaryRolesPanel client={temporary} held={held} onChanged={temporaryChanged} /> : null}
      {temporary && givingTo ? <GiveTemporaryRoleDialog person={givingTo} roles={roles} client={temporary} onClose={() => setGivingTo(null)} onDone={temporaryChanged} /> : null}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `Roles of ${editing.name}` : ""}
        description="They get everything their roles allow. Permissions given to them personally are removed when you save. Temporary roles are not changed here."
        footer={<>
          <Button variant="outline" disabled={busy} onClick={() => setEditing(null)}>Cancel</Button>
          <Button loading={busy} onClick={() => void save()}>Save roles</Button>
        </>}
      >
        {error ? <NotificationBanner variant="error" className="mb-3">{error}</NotificationBanner> : null}
        {fixed.length ? <p className="mb-3 text-sm text-[var(--muted-foreground)]">Also holds {fixed.map(roleLabel).join(", ")}, which stays.</p> : null}
        <div className="grid gap-x-4 sm:grid-cols-2">
          {choices.map((role) => (
            <PermissionBox key={role.name} name={roleLabel(role.name)} label={roleLabel(role.name)} held={picked.has(role.name)}
              onChange={(held) => { const next = new Set(picked); if (held) next.add(role.name); else next.delete(role.name); setPicked(next); }} />
          ))}
        </div>
        {editing && !editing.roles.some(runsTheSociety) ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4 text-sm">
            <p className="min-w-0 flex-1 basis-56 text-[var(--muted-foreground)]">Should they help run the society? An administrator can do everything in it.</p>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => { setAppointing(editing); setEditing(null); }}>Make administrator</Button>
          </div>
        ) : null}
      </Modal>
      {appointing ? (
        <DialogForm
          title={`Make ${appointing.name} an administrator?`}
          action="Make administrator"
          onClose={() => setAppointing(null)}
          onSubmit={async () => {
            await giveRoles(appointing, [...appointing.roles, ADMINISTRATOR_ROLE]);
            setAppointing(null);
            setDone(`${appointing.name} is now an administrator.`);
          }}
        >
          <p className="text-sm">They can see and change everything in the society at once, including who has which role, and can remove other administrators, you too.</p>
          <p className="text-sm text-[var(--muted-foreground)]">They keep their other roles. Permissions given to them personally are removed, as they are no longer needed.</p>
        </DialogForm>
      ) : null}
    </div>
  );
}

function HistoryPanel({ client, roles }: { client: AccessControlClient; roles: AccessRole[] }) {
  const [role, setRole] = useState("");
  const [page, setPage] = useState(0);
  const [found, setFound] = useState<AccessChangePage | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setError("");
    setFound(null);
    client.getHistory!(role || null, page)
      .then((result) => { if (current) setFound(result); })
      .catch((cause: unknown) => { if (current) setError(messageOf(cause)); });
    return () => { current = false; };
  }, [client, role, page, attempt]);

  return (
    <div className="space-y-4">
      <label className="block max-w-sm space-y-1.5 text-sm font-medium">Changes to
        <Select value={role} onChange={(event) => { setRole(event.target.value); setPage(0); }}>
          <option value="">Every role and person</option>
          {roles.map((entry) => <option key={entry.name} value={entry.name}>{roleLabel(entry.name)}</option>)}
        </Select>
      </label>
      {error ? (
        <NotificationBanner variant="error" title="The history could not be loaded">
          {error} <button type="button" className="font-medium underline" onClick={() => setAttempt(attempt + 1)}>Try again</button>
        </NotificationBanner>
      ) : null}
      {!found && !error ? <div className="grid min-h-40 place-items-center"><Spinner label="Loading history" /></div> : null}
      {found?.content.length === 0 ? (
        <EmptyState title="No changes yet" description="Every change to a role, or to who holds one, is listed here from now on." />
      ) : null}
      {found?.content.length ? (
        <ul aria-label="Changes, newest first" className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--card)]">
          {found.content.map((change) => <ChangeEntry key={change.id} change={change} />)}
        </ul>
      ) : null}
      {found && found.totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span>Page {found.page + 1} of {found.totalPages}, {found.totalElements} changes</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Newer</Button>
            <Button size="sm" variant="outline" disabled={page + 1 >= found.totalPages} onClick={() => setPage(page + 1)}>Older</Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ChangeEntry({ change }: { change: AccessChange }) {
  const label = change.kind === "PERSON_ROLES_CHANGED" ? roleLabel : (name: string) => name;
  const when = new Date(change.changedAt);
  return (
    <li className="space-y-1.5 p-4 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="font-semibold">{changeTitle(change)}</span>
        <span className="text-xs text-[var(--muted-foreground)]">
          {change.changedBy ? `${change.changedBy}, ` : ""}
          <time dateTime={change.changedAt}>{Number.isNaN(when.getTime()) ? change.changedAt : when.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</time>
        </span>
      </div>
      <ChangedNames word="Added" names={change.added.map(label)} />
      <ChangedNames word="Removed" names={change.removed.map(label)} />
    </li>
  );
}

/** A role can gain or lose dozens at once, so a long list opens on request. */
function ChangedNames({ word, names }: { word: string; names: string[] }) {
  if (names.length === 0) return null;
  if (names.length <= 6) return <p><span className="text-[var(--muted-foreground)]">{word}:</span> {names.join(", ")}</p>;
  return (
    <details>
      <summary className="cursor-pointer"><span className="text-[var(--muted-foreground)]">{word}:</span> {names.length}, show all</summary>
      <p className="mt-1">{names.join(", ")}</p>
    </details>
  );
}

function PermissionList({ catalogue, roles }: { catalogue: AccessModule[]; roles: AccessRole[] }) {
  const [query, setQuery] = useState("");
  const rows = searchModules(catalogue, query).flatMap((module) => module.permissions.map((permission) => ({
    ...permission,
    module: module.label,
    heldBy: roles.filter((role) => role.permissions.includes(permission.key)).map((role) => roleLabel(role.name)),
  })));
  return (
    <div className="space-y-3">
      <Input type="search" aria-label="Find a permission" placeholder="Find a permission or module" value={query} onChange={(event) => setQuery(event.target.value)} />
      <DataTable
        caption="Every permission and the roles that hold it"
        rows={rows}
        getRowId={(row) => row.key}
        emptyState="No permission matches."
        columns={[
          { key: "key", header: "Permission", cell: (row) => <span className="font-medium">{row.key}</span> },
          { key: "module", header: "Module" },
          { key: "action", header: "Allows", cell: (row) => ACCESS_ACTIONS.find((entry) => entry.action === row.action)?.label },
          { key: "heldBy", header: "Roles that hold it", cell: (row) => row.heldBy.length ? row.heldBy.join(", ") : <span className="text-[var(--muted-foreground)]">None</span> },
        ]}
      />
    </div>
  );
}
