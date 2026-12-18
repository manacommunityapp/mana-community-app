import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';
import { box, button, card, day, errText, ghost, heading, input, money, useRefresh, val } from './educationPanelKit';
import { Notice } from './EducationNotice';

/**
 * P3 gap panel (Vikku School Management System parity):
 * - dashboard: management dashboard for all campuses or one, showing only what the signed-in role may see, plus what is waiting on someone
 * - roles:     staff roles, campus scope, class teachers, the role-by-permission matrix and the access change log
 *
 * Authorisation is enforced by the API; hiding a control here is a convenience, never the protection.
 */
interface Props {
  institutionId: number;
  mode: 'dashboard' | 'roles';
  /** Selected campus (branch) id for the dashboard; empty means all campuses. */
  branchId?: string;
  onNavigate?: (tab: string) => void;
  branches?: EducationRecord[];
  sections?: EducationRecord[];
}

const pct = (v: unknown) => (v === null || v === undefined ? '-' : `${Number(v).toFixed(1)}%`);
const n = (v: unknown) => String(v ?? 0);

function Tile({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'warn' }) {
  return (
    <div className={`rounded-xl border p-3 ${tone === 'warn' ? 'border-amber-300 bg-amber-50' : 'bg-slate-50'}`}>
      <div className="text-[11px] uppercase text-slate-500">{label}</div>
      <div className="text-lg font-bold">{value}</div>
      {sub && <div className="text-[11px] text-slate-500">{sub}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- dashboard

function DashboardSection({ institutionId, branchId, onNavigate }: { institutionId: number; branchId?: string; onNavigate?: (tab: string) => void }) {
  const q = useQuery({
    queryKey: ['education', institutionId, 'campus-dashboard', branchId ?? ''],
    queryFn: () => educationService.campusDashboard(institutionId, branchId ? Number(branchId) : undefined),
    enabled: institutionId > 0,
    retry: false,
    refetchInterval: 60_000,
  });
  if (q.isError) return null; // roles without dashboard access simply do not see the panel
  const d = q.data;
  if (!d) return null;
  const t: EducationRecord = d.totals ?? {};
  const campuses: EducationRecord[] = d.campuses ?? [];
  const waiting = ((d.attention ?? []) as EducationRecord[]).filter((i) => Number(i.count) > 0);
  const scope: EducationRecord = d.scope ?? {};

  return (
    <section className={`mb-5 ${card}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">Management dashboard <span className="text-sm font-normal text-slate-500">{scope.allCampuses ? 'all campuses' : campuses.length === 1 ? String(campuses[0].name) : `${campuses.length} campuses`}</span></h3>
        <button className={ghost} onClick={() => q.refetch()} disabled={q.isFetching}>Refresh</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {t.students && <Tile label="Admitted students" value={n(t.students.admitted)} sub={`${n(t.students.applicants)} applicants`} />}
        {t.attendance && <Tile label="Attendance today" value={pct(t.attendance.percentPresent)} sub={`${n(t.attendance.absent)} absent, ${n(t.attendance.late)} late`} />}
        {t.attendance && <Tile label="Periods not yet marked" value={n(t.attendance.periodsPending)} tone={Number(t.attendance.periodsPending) > 0 ? 'warn' : undefined} />}
        {t.staffAttendance && <Tile label="Staff present" value={n(t.staffAttendance.present)} sub={`${n(t.staffAttendance.absent)} absent`} />}
        {t.fees && <Tile label="Fee collection" value={pct(t.fees.collectionPercent)} sub={`${money(t.fees.collected)} of ${money(t.fees.billed)}`} />}
        {t.fees && <Tile label="Outstanding fees" value={money(t.fees.outstanding)} sub={`${n(t.fees.openInvoices)} open invoices`} tone={Number(t.fees.outstanding) > 0 ? 'warn' : undefined} />}
        {t.examsNext7Days !== undefined && <Tile label="Exams in 7 days" value={n(t.examsNext7Days)} />}
      </div>

      {campuses.length > 1 && (
        <div className="overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-500"><tr><th className="py-1">Campus</th>{campuses[0].students && <th>Admitted</th>}{campuses[0].attendance && <th>Attendance</th>}{campuses[0].attendance && <th>Pending periods</th>}{campuses[0].fees && <th>Collected</th>}{campuses[0].fees && <th>Outstanding</th>}</tr></thead>
            <tbody>
              {campuses.map((c) => (
                <tr key={String(c.branchId)} className="border-t">
                  <td className="py-1 font-semibold">{val(c, 'name')}</td>
                  {c.students && <td>{n(c.students.admitted)}</td>}
                  {c.attendance && <td>{pct(c.attendance.percentPresent)}</td>}
                  {c.attendance && <td className={Number(c.attendance.periodsPending) > 0 ? 'font-semibold text-amber-700' : ''}>{n(c.attendance.periodsPending)}</td>}
                  {c.fees && <td>{money(c.fees.collected)} ({pct(c.fees.collectionPercent)})</td>}
                  {c.fees && <td>{money(c.fees.outstanding)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className={box}>
        <div className={heading}>Waiting on someone ({waiting.length})</div>
        {waiting.map((i) => (
          <button key={String(i.key)} className="flex w-full items-center justify-between border-t py-1 text-left text-xs hover:bg-slate-50" onClick={() => onNavigate?.(String(i.tab))}>
            <span>{val(i, 'label')}</span><strong className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">{n(i.count)}</strong>
          </button>
        ))}
        {!waiting.length && <p className="text-xs text-emerald-700">Nothing is waiting for you.</p>}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- roles & access

function RolesSection({ institutionId, branches, sections }: { institutionId: number; branches: EducationRecord[]; sections: EducationRecord[] }) {
  const refresh = useRefresh();
  const [msg, setMsg] = useState('');
  const done = (text: string) => async () => { setMsg(text); await refresh(); };
  const fail = (e: Error) => setMsg(errText(e));
  const [editUser, setEditUser] = useState(0);
  const [roleDraft, setRoleDraft] = useState<string[]>([]);
  const [campusDraft, setCampusDraft] = useState<number[]>([]);
  const [matrixRole, setMatrixRole] = useState('TEACHER');
  const [permDraft, setPermDraft] = useState<string[] | null>(null);
  const [ct, setCt] = useState({ sectionId: '', userId: '' });

  const accessQ = useQuery({ queryKey: ['education', institutionId, 'access-me'], queryFn: () => educationService.myAccess(institutionId), enabled: institutionId > 0, retry: false });
  const allowed = Boolean(accessQ.data?.administrator);
  const catalogueQ = useQuery({ queryKey: ['education', institutionId, 'access-catalogue'], queryFn: () => educationService.accessCatalogue(institutionId), enabled: institutionId > 0 && allowed, retry: false });
  const membersQ = useQuery({ queryKey: ['education', institutionId, 'access-members'], queryFn: () => educationService.accessMembers(institutionId), enabled: institutionId > 0 && allowed, retry: false });
  const auditQ = useQuery({ queryKey: ['education', institutionId, 'access-audit'], queryFn: () => educationService.accessAudit(institutionId), enabled: institutionId > 0 && allowed, retry: false });

  const saveRoles = useMutation({ mutationFn: () => educationService.assignMemberRoles(institutionId, editUser, roleDraft), onSuccess: done('Roles saved.'), onError: fail });
  const saveCampuses = useMutation({ mutationFn: () => educationService.setMemberCampuses(institutionId, editUser, campusDraft), onSuccess: done('Campus access saved.'), onError: fail });
  const savePerms = useMutation({ mutationFn: () => educationService.setRolePermissions(institutionId, matrixRole, permDraft ?? []), onSuccess: async () => { setPermDraft(null); await done('Permissions saved.')(); }, onError: fail });
  const resetPerms = useMutation({ mutationFn: () => educationService.resetRolePermissions(institutionId, matrixRole), onSuccess: async () => { setPermDraft(null); await done('Restored the default permissions.')(); }, onError: fail });
  const saveCt = useMutation({ mutationFn: () => educationService.setClassTeacher(institutionId, Number(ct.sectionId), ct.userId ? Number(ct.userId) : null), onSuccess: done('Class teacher saved.'), onError: fail });

  if (!allowed) return null;
  const catalogue = catalogueQ.data as EducationRecord | undefined;
  const roles: EducationRecord[] = catalogue?.roles ?? [];
  const permissions: EducationRecord[] = catalogue?.permissions ?? [];
  const members: EducationRecord[] = membersQ.data ?? [];
  const current = roles.find((r) => r.code === matrixRole);
  const draft = permDraft ?? ((current?.permissions ?? []) as string[]);
  const groups = Array.from(new Set(permissions.map((p) => String(p.group))));
  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">Roles & Access</h3>
      <Notice text={msg} />
      {catalogueQ.isError && <p className="text-xs text-red-700">{errText(catalogueQ.error)}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className={box}>
          <div className={heading}>Staff ({members.length})</div>
          <div className="max-h-64 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-500"><tr><th>Name</th><th>Roles</th><th>Campuses</th><th /></tr></thead>
              <tbody>
                {members.map((m) => (
                  <tr key={String(m.user_id)} className={`border-t ${Number(m.user_id) === editUser ? 'bg-blue-50' : ''}`}>
                    <td className="py-1">{val(m, 'full_name')}</td>
                    <td>{((m.roles ?? []) as string[]).join(', ') || '-'}</td>
                    <td>{((m.branch_ids ?? []) as number[]).length ? ((m.branch_ids as number[]).map((b) => branches.find((x) => Number(x.id) === b)?.name ?? b).join(', ')) : 'All'}</td>
                    <td><button className={ghost} onClick={() => { setEditUser(Number(m.user_id)); setRoleDraft((m.roles ?? []) as string[]); setCampusDraft((m.branch_ids ?? []) as number[]); }}>Edit</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {editUser > 0 && (
            <div className="space-y-2 border-t pt-2">
              <div className={heading}>Roles (a person can hold several)</div>
              <div className="grid max-h-40 grid-cols-2 gap-1 overflow-auto text-xs">
                {roles.map((r) => (
                  <label key={String(r.code)} className="flex items-center gap-1" title={String(r.description)}>
                    <input type="checkbox" checked={roleDraft.includes(String(r.code))} onChange={() => setRoleDraft(toggle(roleDraft, String(r.code)))} /> {val(r, 'title')}
                  </label>
                ))}
              </div>
              <button className={button} disabled={!roleDraft.length || saveRoles.isPending} onClick={() => saveRoles.mutate()}>Save roles</button>
              <div className={`${heading} pt-1`}>Campuses (none ticked = all campuses)</div>
              <div className="flex flex-wrap gap-3 text-xs">
                {branches.map((b) => (
                  <label key={String(b.id)} className="flex items-center gap-1"><input type="checkbox" checked={campusDraft.includes(Number(b.id))} onChange={() => setCampusDraft(toggle(campusDraft, Number(b.id)))} /> {val(b, 'name')}</label>
                ))}
              </div>
              <button className={ghost} disabled={saveCampuses.isPending} onClick={() => saveCampuses.mutate()}>Save campus access</button>
            </div>
          )}
          <div className={`${heading} pt-2`}>Class teacher</div>
          <div className="flex flex-wrap gap-2">
            <select aria-label="Section" className={input} value={ct.sectionId} onChange={(e) => setCt({ ...ct, sectionId: e.target.value })}>
              <option value="">Section</option>{sections.map((s) => <option key={String(s.id)} value={String(s.id)}>{val(s, 'name')} (#{String(s.id)})</option>)}
            </select>
            <select aria-label="Teacher" className={input} value={ct.userId} onChange={(e) => setCt({ ...ct, userId: e.target.value })}>
              <option value="">No class teacher</option>{members.map((m) => <option key={String(m.user_id)} value={String(m.user_id)}>{val(m, 'full_name')}</option>)}
            </select>
            <button className={ghost} disabled={!ct.sectionId || saveCt.isPending} onClick={() => saveCt.mutate()}>Save</button>
          </div>
        </div>

        <div className={box}>
          <div className="flex items-center justify-between gap-2">
            <div className={heading}>Permissions by role</div>
            <select aria-label="Role" className={input} value={matrixRole} onChange={(e) => { setMatrixRole(e.target.value); setPermDraft(null); }}>
              {roles.map((r) => <option key={String(r.code)} value={String(r.code)}>{val(r, 'title')}{r.matchesDefault ? '' : ' (changed)'}</option>)}
            </select>
          </div>
          {current && <p className="text-xs text-slate-500">{String(current.description)}</p>}
          {current?.administrator && <p className="text-xs font-semibold text-slate-700">This role always has every permission and cannot be edited.</p>}
          <div className="max-h-64 space-y-2 overflow-auto">
            {groups.map((g) => (
              <div key={g}>
                <div className="text-[11px] font-bold uppercase text-slate-400">{g}</div>
                <div className="grid grid-cols-1 gap-0.5 text-xs sm:grid-cols-2">
                  {permissions.filter((p) => p.group === g).map((p) => (
                    <label key={String(p.code)} className="flex items-center gap-1">
                      <input type="checkbox" disabled={!current?.editable || Boolean(p.adminOnly)} checked={draft.includes(String(p.code))} onChange={() => setPermDraft(toggle(draft, String(p.code)))} /> {val(p, 'label')}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {current?.editable && (
            <div className="space-x-2">
              <button className={button} disabled={permDraft === null || savePerms.isPending} onClick={() => savePerms.mutate()}>Save permissions</button>
              <button className={ghost} disabled={resetPerms.isPending} onClick={() => resetPerms.mutate()}>Restore defaults</button>
            </div>
          )}
        </div>
      </div>

      <div className={box}>
        <div className={heading}>Access changes</div>
        <div className="max-h-40 overflow-auto text-xs">
          {((auditQ.data ?? []) as EducationRecord[]).map((a) => (
            <div key={String(a.id)} className="border-t py-1"><strong>{day(a.created_at)}</strong> {val(a, 'actor_name')} - {val(a, 'action')}{a.target_name ? ` for ${a.target_name}` : ''}: <span className="text-slate-500">{String(a.detail).slice(0, 140)}</span></div>
          ))}
          {!(auditQ.data ?? []).length && !auditQ.isLoading && <p className="py-2 text-slate-400">No changes recorded.</p>}
        </div>
      </div>
    </section>
  );
}

export function EducationP3OperationsPanel({ institutionId, mode, branchId, onNavigate, branches = [], sections = [] }: Props) {
  if (institutionId <= 0) return null;
  if (mode === 'dashboard') return <DashboardSection institutionId={institutionId} branchId={branchId} onNavigate={onNavigate} />;
  return <RolesSection institutionId={institutionId} branches={branches} sections={sections} />;
}
