import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';
import { button, card, day, errText, ghost, input, studentName, useRefresh, val } from './educationPanelKit';
import { Notice } from './EducationNotice';

/**
 * P0 gap panel (Vikku School Management System parity):
 * - discipline:   discipline & behaviour register with follow-ups and parent sharing
 * - corrections:  attendance correction requests and the approver inbox
 * - reports:      report centre with filters, preview, Excel / PDF export and print
 * - family:       parent-teacher meetings and the complaint workflow (staff and guardians)
 *
 * Authorisation is enforced by the API; actions the signed-in role is not allowed to perform come back as a message.
 */
interface Props {
  institutionId: number;
  mode: 'discipline' | 'corrections' | 'reports' | 'family';
  students?: EducationRecord[];
  sections?: EducationRecord[];
  /** Guardian view: show only what has been shared with the parent, with no reporting or review controls. */
  readOnly?: boolean;
}

const severityClass: Record<string, string> = {
  MINOR: 'bg-slate-100 text-slate-700',
  MAJOR: 'bg-amber-100 text-amber-800',
  CRITICAL: 'bg-red-100 text-red-800',
};

// ---------------------------------------------------------------- discipline

function DisciplineSection({ institutionId, students, readOnly }: { institutionId: number; students: EducationRecord[]; readOnly?: boolean }) {
  const refresh = useRefresh();
  const [msg, setMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [form, setForm] = useState({ studentId: '', category: 'GENERAL', severity: 'MINOR', title: '', description: '', incidentDate: '' });
  const [selectedId, setSelectedId] = useState(0);
  const [manage, setManage] = useState({ status: 'UNDER_REVIEW', actionTaken: '', parentVisible: false });
  const [followup, setFollowup] = useState({ followupType: 'COUNSELLING', dueDate: '', notes: '' });

  const incidentsQ = useQuery({
    queryKey: ['education', institutionId, 'discipline', statusFilter],
    queryFn: () => educationService.disciplineIncidents(institutionId, statusFilter ? { status: statusFilter } : {}),
    enabled: institutionId > 0,
    retry: false,
  });
  const followupsQ = useQuery({
    queryKey: ['education', institutionId, 'discipline-followups', selectedId],
    queryFn: () => educationService.disciplineFollowups(institutionId, selectedId),
    enabled: institutionId > 0 && selectedId > 0,
    retry: false,
  });
  const done = (text: string) => async () => { setMsg(text); await refresh(); };
  const fail = (e: Error) => setMsg(errText(e));

  const create = useMutation({
    mutationFn: () => educationService.createDisciplineIncident(institutionId, {
      ...form,
      studentId: Number(form.studentId),
      incidentDate: form.incidentDate || undefined,
    }),
    onSuccess: async () => { setForm({ ...form, title: '', description: '' }); await done('Incident recorded.')(); },
    onError: fail,
  });
  const update = useMutation({
    mutationFn: () => educationService.updateDisciplineIncident(institutionId, selectedId, manage),
    onSuccess: done('Incident updated.'),
    onError: fail,
  });
  const addFollowup = useMutation({
    mutationFn: () => educationService.addDisciplineFollowup(institutionId, selectedId, { ...followup, dueDate: followup.dueDate || undefined }),
    onSuccess: async () => { setFollowup({ ...followup, notes: '' }); await done('Follow-up added.')(); },
    onError: fail,
  });
  const complete = useMutation({
    mutationFn: (id: number) => educationService.completeDisciplineFollowup(institutionId, id),
    onSuccess: done('Follow-up completed.'),
    onError: fail,
  });

  const incidents = incidentsQ.data ?? [];
  const selected = readOnly ? undefined : incidents.find((i) => Number(i.id) === selectedId);
  const canSubmit = Number(form.studentId) > 0 && form.title.trim() && form.description.trim();

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">{readOnly ? 'Behaviour Notices' : 'Discipline & Behaviour Register'}</h3>
      <Notice text={msg} />
      <div className="grid gap-4 lg:grid-cols-3">
        {!readOnly && <div className="space-y-2 rounded-xl border p-3">
          <div className="text-xs font-bold uppercase text-slate-500">Report an incident</div>
          <select aria-label="Student" className={`${input} w-full`} value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>
            <option value="">Select student</option>
            {students.map((s) => <option key={String(s.id)} value={String(s.id)}>{studentName(s)}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select aria-label="Severity" className={input} value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
              <option>MINOR</option><option>MAJOR</option><option>CRITICAL</option>
            </select>
            <input aria-label="Incident date" type="date" className={input} value={form.incidentDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setForm({ ...form, incidentDate: e.target.value })} />
          </div>
          <input aria-label="Category" placeholder="Category (e.g. PUNCTUALITY)" className={`${input} w-full`} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <input aria-label="Title" placeholder="Title" maxLength={180} className={`${input} w-full`} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea aria-label="Description" placeholder="What happened?" rows={3} maxLength={2000} className={`${input} w-full`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button className={button} disabled={!canSubmit || create.isPending} onClick={() => create.mutate()}>Record incident</button>
        </div>}

        <div className={`space-y-2 rounded-xl border p-3 ${readOnly ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase text-slate-500">Incidents ({incidents.length})</div>
            <select aria-label="Status filter" className={input} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option><option>OPEN</option><option>UNDER_REVIEW</option><option>ACTION_TAKEN</option><option>CLOSED</option>
            </select>
          </div>
          {incidentsQ.isError && <p className="text-xs text-red-700">{errText(incidentsQ.error)}</p>}
          <div className="max-h-72 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-500"><tr><th className="py-1">Date</th><th>Student</th><th>Title</th><th>Severity</th><th>Status</th><th>Parent</th><th /></tr></thead>
              <tbody>
                {incidents.map((i) => (
                  <tr key={String(i.id)} className={`border-t ${Number(i.id) === selectedId ? 'bg-blue-50' : ''}`}>
                    <td className="py-1">{day(i.incident_date)}</td>
                    <td>{studentName(i)}</td>
                    <td>{val(i, 'title')}</td>
                    <td><span className={`rounded px-1.5 py-0.5 font-semibold ${severityClass[String(i.severity)] ?? ''}`}>{val(i, 'severity')}</span></td>
                    <td>{val(i, 'status')}</td>
                    <td>{i.parent_visible ? 'Shared' : 'Private'}</td>
                    <td>{readOnly ? (i.action_taken ? <span className="text-slate-600">{String(i.action_taken)}</span> : null) : <button className={ghost} onClick={() => { setSelectedId(Number(i.id)); setManage({ status: String(i.status), actionTaken: String(i.action_taken ?? ''), parentVisible: Boolean(i.parent_visible) }); }}>Manage</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!incidents.length && !incidentsQ.isLoading && <p className="py-3 text-xs text-slate-400">No incidents recorded.</p>}
          </div>
        </div>
      </div>

      {selected && (
        <div className="grid gap-4 rounded-xl border p-3 lg:grid-cols-2">
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-slate-500">Review: {val(selected, 'title')}</div>
            <p className="text-xs text-slate-600">{val(selected, 'description')}</p>
            <select aria-label="Incident status" className={`${input} w-full`} value={manage.status} onChange={(e) => setManage({ ...manage, status: e.target.value })}>
              <option>OPEN</option><option>UNDER_REVIEW</option><option>ACTION_TAKEN</option><option>CLOSED</option>
            </select>
            <textarea aria-label="Action taken" placeholder="Action taken (required to mark ACTION_TAKEN or CLOSED)" rows={2} maxLength={1000} className={`${input} w-full`} value={manage.actionTaken} onChange={(e) => setManage({ ...manage, actionTaken: e.target.value })} />
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={manage.parentVisible} onChange={(e) => setManage({ ...manage, parentVisible: e.target.checked })} /> Share with parents (they are notified)</label>
            <button className={button} disabled={update.isPending} onClick={() => update.mutate()}>Save review</button>
          </div>
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-slate-500">Follow-ups</div>
            {(followupsQ.data ?? []).map((f) => (
              <div key={String(f.id)} className="flex items-center justify-between rounded border px-2 py-1 text-xs">
                <span>{val(f, 'followup_type')} {f.due_date ? `- due ${day(f.due_date)}` : ''} {f.notes ? `- ${f.notes}` : ''}</span>
                {f.completed_at ? <span className="text-emerald-700">Done</span> : <button className={ghost} onClick={() => complete.mutate(Number(f.id))}>Mark done</button>}
              </div>
            ))}
            <div className="grid grid-cols-2 gap-2">
              <select aria-label="Follow-up type" className={input} value={followup.followupType} onChange={(e) => setFollowup({ ...followup, followupType: e.target.value })}>
                <option>COUNSELLING</option><option>PARENT_MEETING</option><option>WARNING</option><option>DETENTION</option><option>SUSPENSION</option><option>OTHER</option>
              </select>
              <input aria-label="Follow-up due date" type="date" className={input} value={followup.dueDate} onChange={(e) => setFollowup({ ...followup, dueDate: e.target.value })} />
            </div>
            <input aria-label="Follow-up notes" placeholder="Notes" maxLength={1000} className={`${input} w-full`} value={followup.notes} onChange={(e) => setFollowup({ ...followup, notes: e.target.value })} />
            <button className={ghost} disabled={addFollowup.isPending} onClick={() => addFollowup.mutate()}>Add follow-up</button>
          </div>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- attendance corrections

function CorrectionsSection({ institutionId, students }: { institutionId: number; students: EducationRecord[] }) {
  const refresh = useRefresh();
  const [msg, setMsg] = useState('');
  const [status, setStatus] = useState('PENDING');
  const [note, setNote] = useState('');
  const [form, setForm] = useState({ entryId: '', studentId: '', attendanceDate: '', requestedStatus: 'ABSENT', reason: '' });

  const listQ = useQuery({
    queryKey: ['education', institutionId, 'attendance-corrections', status],
    queryFn: () => educationService.attendanceCorrections(institutionId, status || undefined),
    enabled: institutionId > 0,
    retry: false,
  });
  const done = (text: string) => async () => { setMsg(text); await refresh(); };
  const fail = (e: Error) => setMsg(errText(e));

  const request = useMutation({
    mutationFn: () => educationService.requestAttendanceCorrection(institutionId, Number(form.entryId), {
      studentId: Number(form.studentId), attendanceDate: form.attendanceDate, requestedStatus: form.requestedStatus, reason: form.reason,
    }),
    onSuccess: async () => { setForm({ ...form, reason: '' }); await done('Correction request sent for approval.')(); },
    onError: fail,
  });
  const decide = useMutation({
    mutationFn: ({ id, decision }: { id: number; decision: 'APPROVED' | 'REJECTED' }) => educationService.decideAttendanceCorrection(institutionId, id, decision, note.trim() || undefined),
    onSuccess: async () => { setNote(''); await done('Decision recorded.')(); },
    onError: fail,
  });
  const cancel = useMutation({
    mutationFn: (id: number) => educationService.cancelAttendanceCorrection(institutionId, id),
    onSuccess: done('Request cancelled.'),
    onError: fail,
  });

  const rows = listQ.data ?? [];
  const canSubmit = Number(form.entryId) > 0 && Number(form.studentId) > 0 && form.attendanceDate && form.reason.trim().length >= 5;

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">Attendance Corrections & Approvals</h3>
      <Notice text={msg} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-2 rounded-xl border p-3">
          <div className="text-xs font-bold uppercase text-slate-500">Request a correction</div>
          <input aria-label="Timetable entry id" type="number" min={1} placeholder="Timetable entry (period) id" className={`${input} w-full`} value={form.entryId} onChange={(e) => setForm({ ...form, entryId: e.target.value })} />
          <select aria-label="Student" className={`${input} w-full`} value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>
            <option value="">Select student</option>
            {students.map((s) => <option key={String(s.id)} value={String(s.id)}>{studentName(s)}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input aria-label="Attendance date" type="date" className={input} max={new Date().toISOString().slice(0, 10)} value={form.attendanceDate} onChange={(e) => setForm({ ...form, attendanceDate: e.target.value })} />
            <select aria-label="Correct status" className={input} value={form.requestedStatus} onChange={(e) => setForm({ ...form, requestedStatus: e.target.value })}>
              <option>PRESENT</option><option>ABSENT</option><option>LATE</option><option>EXCUSED</option>
            </select>
          </div>
          <textarea aria-label="Reason" placeholder="Reason (at least 5 characters)" rows={2} maxLength={500} className={`${input} w-full`} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          <button className={button} disabled={!canSubmit || request.isPending} onClick={() => request.mutate()}>Send for approval</button>
        </div>
        <div className="space-y-2 rounded-xl border p-3 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold uppercase text-slate-500">Requests ({rows.length})</div>
            <select aria-label="Request status" className={input} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All</option><option>PENDING</option><option>APPROVED</option><option>REJECTED</option><option>CANCELLED</option>
            </select>
          </div>
          <input aria-label="Decision note" placeholder="Decision note (required when rejecting)" maxLength={500} className={`${input} w-full`} value={note} onChange={(e) => setNote(e.target.value)} />
          {listQ.isError && <p className="text-xs text-red-700">{errText(listQ.error)}</p>}
          <div className="max-h-72 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-500"><tr><th className="py-1">Date</th><th>Student</th><th>Change</th><th>Reason</th><th>Status</th><th /></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={String(r.id)} className="border-t">
                    <td className="py-1">{day(r.attendance_date)}</td>
                    <td>{studentName(r)}</td>
                    <td>{val(r, 'current_status')} to {val(r, 'requested_status')}</td>
                    <td>{val(r, 'reason')}{r.decision_note ? ` (${r.decision_note})` : ''}</td>
                    <td>{val(r, 'status')}</td>
                    <td className="space-x-1 whitespace-nowrap">
                      {r.status === 'PENDING' && (
                        <>
                          <button className={ghost} disabled={decide.isPending} onClick={() => decide.mutate({ id: Number(r.id), decision: 'APPROVED' })}>Approve</button>
                          <button className={ghost} disabled={decide.isPending} onClick={() => decide.mutate({ id: Number(r.id), decision: 'REJECTED' })}>Reject</button>
                          <button className={ghost} disabled={cancel.isPending} onClick={() => cancel.mutate(Number(r.id))}>Cancel</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && !listQ.isLoading && <p className="py-3 text-xs text-slate-400">No correction requests.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- reports

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);

function ReportsSection({ institutionId, sections }: { institutionId: number; sections: EducationRecord[] }) {
  const [msg, setMsg] = useState('');
  const [code, setCode] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [result, setResult] = useState<EducationRecord | null>(null);

  const catalogQ = useQuery({ queryKey: ['education', institutionId, 'report-catalog'], queryFn: () => educationService.reportCatalog(institutionId), enabled: institutionId > 0, retry: false });
  const catalog = catalogQ.data ?? [];
  const active = catalog.find((r) => r.code === code);
  const clean = () => Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
  const missing = (active?.params ?? []).some((p: EducationRecord) => p.required && !filters[p.key]);

  const preview = useMutation({
    mutationFn: () => educationService.reportPreview(institutionId, code, clean()),
    onSuccess: (r) => { setResult(r); setMsg(r.truncated ? `Showing the first ${r.limit} rows; export for more.` : ''); },
    onError: (e: Error) => { setResult(null); setMsg(errText(e)); },
  });
  const exportFile = useMutation({
    mutationFn: (format: 'xlsx' | 'pdf') => educationService.downloadReport(institutionId, code, format, clean()),
    onSuccess: () => setMsg('Export downloaded.'),
    onError: (e: Error) => setMsg(errText(e)),
  });

  const printResult = () => {
    if (!result) return;
    const cols: EducationRecord[] = result.columns ?? [];
    const head = cols.map((c) => `<th>${escapeHtml(c.label)}</th>`).join('');
    const body = (result.rows ?? []).map((r: EducationRecord) => `<tr>${cols.map((c) => `<td>${escapeHtml(r[c.key])}</td>`).join('')}</tr>`).join('');
    const w = window.open('', '_blank');
    if (!w) { setMsg('Allow pop-ups to print this report.'); return; }
    w.document.write(`<!doctype html><title>${escapeHtml(result.title)}</title><style>body{font:12px sans-serif}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:4px;text-align:left}</style><h2>${escapeHtml(result.title)}</h2><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`);
    w.document.close();
    w.focus();
    w.print();
  };

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">Report Centre</h3>
      <Notice text={msg} />
      {catalogQ.isError && <p className="text-xs text-red-700">{errText(catalogQ.error)}</p>}
      <div className="flex flex-wrap items-end gap-2">
        <select aria-label="Report" className={input} value={code} onChange={(e) => { setCode(e.target.value); setFilters({}); setResult(null); setMsg(''); }}>
          <option value="">Choose a report</option>
          {catalog.map((r) => <option key={String(r.code)} value={String(r.code)}>{String(r.title)}</option>)}
        </select>
        {(active?.params ?? []).map((p: EducationRecord) => (
          <label key={String(p.key)} className="text-xs">
            <span className="block text-slate-500">{String(p.label)}{p.required ? ' *' : ''}</span>
            {p.key === 'sectionId' ? (
              <select className={input} value={filters.sectionId ?? ''} onChange={(e) => setFilters({ ...filters, sectionId: e.target.value })}>
                <option value="">Select section</option>
                {sections.map((s) => <option key={String(s.id)} value={String(s.id)}>{val(s, 'name')} (#{String(s.id)})</option>)}
              </select>
            ) : (
              <input
                className={input}
                type={p.type === 'date' ? 'date' : p.type === 'month' ? 'month' : p.type === 'number' ? 'number' : 'text'}
                value={filters[String(p.key)] ?? ''}
                onChange={(e) => setFilters({ ...filters, [String(p.key)]: e.target.value })}
              />
            )}
          </label>
        ))}
        <button className={button} disabled={!code || missing || preview.isPending} onClick={() => preview.mutate()}>Preview</button>
        <button className={ghost} disabled={!result || exportFile.isPending} onClick={() => exportFile.mutate('xlsx')}>Excel</button>
        <button className={ghost} disabled={!result || exportFile.isPending} onClick={() => exportFile.mutate('pdf')}>PDF</button>
        <button className={ghost} disabled={!result} onClick={printResult}>Print</button>
      </div>
      {active && <p className="text-xs text-slate-500">{String(active.description)}</p>}
      {result && (
        <div className="max-h-96 overflow-auto rounded-xl border">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 text-slate-600">
              <tr>{(result.columns ?? []).map((c: EducationRecord) => <th key={String(c.key)} className={`px-2 py-1 ${c.numeric ? 'text-right' : ''}`}>{String(c.label)}</th>)}</tr>
            </thead>
            <tbody>
              {(result.rows ?? []).map((r: EducationRecord, idx: number) => (
                <tr key={idx} className="border-t">
                  {(result.columns ?? []).map((c: EducationRecord) => <td key={String(c.key)} className={`px-2 py-1 ${c.numeric ? 'text-right' : ''}`}>{r[c.key] ?? ''}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          {!(result.rows ?? []).length && <p className="p-3 text-xs text-slate-400">No records for the selected filters.</p>}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- family: PTM + complaints

function FamilySection({ institutionId, students, sections }: { institutionId: number; students: EducationRecord[]; sections: EducationRecord[] }) {
  const refresh = useRefresh();
  const [msg, setMsg] = useState('');
  const [childId, setChildId] = useState('');
  const [agenda, setAgenda] = useState('');
  const [slotForm, setSlotForm] = useState({ slotDate: '', startsAt: '10:00', slotMinutes: '15', count: '4', mode: 'IN_PERSON', location: '', sectionId: '' });
  const [complaint, setComplaint] = useState({ subject: '', description: '', priority: 'MEDIUM', category: 'GENERAL', studentId: '' });
  const [ticketId, setTicketId] = useState(0);
  const [comment, setComment] = useState({ body: '', internalNote: false });
  const [assignee, setAssignee] = useState('');

  const parentQ = useQuery({ queryKey: ['education', 'parent-dashboard'], queryFn: () => educationService.dashboard('parents'), retry: false });
  const myChildren: EducationRecord[] = ((parentQ.data?.children ?? []) as EducationRecord[])
    .filter((c) => Number(c.institution_id) === institutionId)
    .map((c) => ({ id: c.student_id, admission_number: c.admission_number, given_name: c.given_name, family_name: c.family_name }));
  const pickable = myChildren.length ? myChildren : students;

  const slotsQ = useQuery({ queryKey: ['education', institutionId, 'ptm-slots'], queryFn: () => educationService.ptmSlots(institutionId), enabled: institutionId > 0, retry: false });
  const bookingsQ = useQuery({ queryKey: ['education', institutionId, 'ptm-bookings'], queryFn: () => educationService.ptmBookings(institutionId), enabled: institutionId > 0, retry: false });
  const complaintsQ = useQuery({ queryKey: ['education', institutionId, 'complaints'], queryFn: () => educationService.complaints(institutionId), enabled: institutionId > 0, retry: false });
  const commentsQ = useQuery({ queryKey: ['education', institutionId, 'complaint-comments', ticketId], queryFn: () => educationService.complaintComments(institutionId, ticketId), enabled: institutionId > 0 && ticketId > 0, retry: false });

  const done = (text: string) => async () => { setMsg(text); await refresh(); };
  const fail = (e: Error) => setMsg(errText(e));

  const publish = useMutation({
    mutationFn: () => {
      const [h, m] = slotForm.startsAt.split(':').map(Number);
      const length = Math.max(5, Number(slotForm.slotMinutes) || 15);
      const count = Math.min(40, Math.max(1, Number(slotForm.count) || 1));
      const fmt = (mins: number) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
      const start = h * 60 + m;
      const slots = Array.from({ length: count }, (_, i) => ({ startsAt: fmt(start + i * length), endsAt: fmt(start + (i + 1) * length) }));
      return educationService.createPtmSlots(institutionId, {
        slotDate: slotForm.slotDate, mode: slotForm.mode, location: slotForm.location || undefined,
        sectionId: slotForm.sectionId ? Number(slotForm.sectionId) : undefined, slots,
      });
    },
    onSuccess: done('Meeting slots published.'),
    onError: fail,
  });
  const book = useMutation({
    mutationFn: (slotId: number) => educationService.bookPtmSlot(institutionId, slotId, { studentId: Number(childId), agenda: agenda || undefined }),
    onSuccess: async () => { setAgenda(''); await done('Meeting booked.')(); },
    onError: fail,
  });
  const cancelBooking = useMutation({ mutationFn: (id: number) => educationService.cancelPtmBooking(institutionId, id), onSuccess: done('Booking cancelled.'), onError: fail });
  const completeBooking = useMutation({
    mutationFn: ({ id, outcome }: { id: number; outcome: 'COMPLETED' | 'NO_SHOW' }) => educationService.completePtmBooking(institutionId, id, { outcome }),
    onSuccess: done('Meeting updated.'),
    onError: fail,
  });
  const cancelSlot = useMutation({ mutationFn: (id: number) => educationService.cancelPtmSlot(institutionId, id), onSuccess: done('Slot cancelled.'), onError: fail });

  const raise = useMutation({
    mutationFn: () => educationService.createComplaint(institutionId, { ...complaint, studentId: complaint.studentId ? Number(complaint.studentId) : undefined }),
    onSuccess: async () => { setComplaint({ ...complaint, subject: '', description: '' }); await done('Complaint submitted.')(); },
    onError: fail,
  });
  const addComment = useMutation({
    mutationFn: () => educationService.addComplaintComment(institutionId, ticketId, comment),
    onSuccess: async () => { setComment({ body: '', internalNote: false }); await done('Reply added.')(); },
    onError: fail,
  });
  const assign = useMutation({
    mutationFn: () => educationService.assignComplaint(institutionId, ticketId, Number(assignee)),
    onSuccess: done('Complaint assigned.'),
    onError: fail,
  });
  const setStatus = useMutation({
    mutationFn: (status: string) => educationService.updateTicketStatus(institutionId, ticketId, status),
    onSuccess: done('Status updated.'),
    onError: fail,
  });

  const slots = slotsQ.data ?? [];
  const bookings = bookingsQ.data ?? [];
  const complaints = complaintsQ.data ?? [];
  const today = new Date().toISOString().slice(0, 10);

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">Parent-Teacher Meetings & Complaints</h3>
      <Notice text={msg} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border p-3">
          <div className="text-xs font-bold uppercase text-slate-500">Meeting slots</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <input aria-label="Slot date" type="date" min={today} className={input} value={slotForm.slotDate} onChange={(e) => setSlotForm({ ...slotForm, slotDate: e.target.value })} />
            <input aria-label="First slot starts" type="time" className={input} value={slotForm.startsAt} onChange={(e) => setSlotForm({ ...slotForm, startsAt: e.target.value })} />
            <input aria-label="Minutes per slot" type="number" min={5} className={input} value={slotForm.slotMinutes} onChange={(e) => setSlotForm({ ...slotForm, slotMinutes: e.target.value })} />
            <input aria-label="Number of slots" type="number" min={1} max={40} className={input} value={slotForm.count} onChange={(e) => setSlotForm({ ...slotForm, count: e.target.value })} />
            <select aria-label="Mode" className={input} value={slotForm.mode} onChange={(e) => setSlotForm({ ...slotForm, mode: e.target.value })}><option>IN_PERSON</option><option>ONLINE</option></select>
            <select aria-label="Section" className={input} value={slotForm.sectionId} onChange={(e) => setSlotForm({ ...slotForm, sectionId: e.target.value })}>
              <option value="">Any section</option>
              {sections.map((s) => <option key={String(s.id)} value={String(s.id)}>{val(s, 'name')} (#{String(s.id)})</option>)}
            </select>
          </div>
          <input aria-label="Location or meeting link" placeholder="Room or meeting location" className={`${input} w-full`} value={slotForm.location} onChange={(e) => setSlotForm({ ...slotForm, location: e.target.value })} />
          <button className={button} disabled={!slotForm.slotDate || publish.isPending} onClick={() => publish.mutate()}>Publish slots (teachers)</button>

          <div className="grid grid-cols-2 gap-2">
            <select aria-label="Child" className={input} value={childId} onChange={(e) => setChildId(e.target.value)}>
              <option value="">Child (for booking)</option>
              {pickable.map((s) => <option key={String(s.id)} value={String(s.id)}>{studentName(s)}</option>)}
            </select>
            <input aria-label="Agenda" placeholder="Agenda (optional)" maxLength={500} className={input} value={agenda} onChange={(e) => setAgenda(e.target.value)} />
          </div>
          {slotsQ.isError && <p className="text-xs text-red-700">{errText(slotsQ.error)}</p>}
          <div className="max-h-56 overflow-auto">
            {slots.map((s) => (
              <div key={String(s.id)} className="flex items-center justify-between border-t py-1 text-xs">
                <span>{day(s.slot_date)} {String(s.starts_at).slice(0, 5)}-{String(s.ends_at).slice(0, 5)} - {val(s, 'teacher_email')} - {val(s, 'mode')} - <strong>{val(s, 'status')}</strong></span>
                <span className="space-x-1">
                  {s.status === 'OPEN' && <button className={ghost} disabled={!childId || book.isPending} onClick={() => book.mutate(Number(s.id))}>Book</button>}
                  {(s.status === 'OPEN' || s.status === 'BOOKED') && <button className={ghost} onClick={() => cancelSlot.mutate(Number(s.id))}>Cancel slot</button>}
                </span>
              </div>
            ))}
            {!slots.length && !slotsQ.isLoading && <p className="py-2 text-xs text-slate-400">No upcoming slots.</p>}
          </div>
        </div>

        <div className="space-y-2 rounded-xl border p-3">
          <div className="text-xs font-bold uppercase text-slate-500">Bookings ({bookings.length})</div>
          {bookingsQ.isError && <p className="text-xs text-red-700">{errText(bookingsQ.error)}</p>}
          <div className="max-h-72 overflow-auto">
            {bookings.map((b) => (
              <div key={String(b.id)} className="flex items-center justify-between border-t py-1 text-xs">
                <span>{day(b.slot_date)} {String(b.starts_at).slice(0, 5)} - {studentName(b)} - <strong>{val(b, 'status')}</strong>{b.agenda ? ` - ${b.agenda}` : ''}</span>
                {b.status === 'BOOKED' && (
                  <span className="space-x-1">
                    <button className={ghost} onClick={() => completeBooking.mutate({ id: Number(b.id), outcome: 'COMPLETED' })}>Done</button>
                    <button className={ghost} onClick={() => completeBooking.mutate({ id: Number(b.id), outcome: 'NO_SHOW' })}>No-show</button>
                    <button className={ghost} onClick={() => cancelBooking.mutate(Number(b.id))}>Cancel</button>
                  </span>
                )}
              </div>
            ))}
            {!bookings.length && !bookingsQ.isLoading && <p className="py-2 text-xs text-slate-400">No bookings yet.</p>}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-2 rounded-xl border p-3">
          <div className="text-xs font-bold uppercase text-slate-500">Raise a complaint</div>
          <select aria-label="Complaint student" className={`${input} w-full`} value={complaint.studentId} onChange={(e) => setComplaint({ ...complaint, studentId: e.target.value })}>
            <option value="">About a student (optional)</option>
            {pickable.map((s) => <option key={String(s.id)} value={String(s.id)}>{studentName(s)}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select aria-label="Priority" className={input} value={complaint.priority} onChange={(e) => setComplaint({ ...complaint, priority: e.target.value })}><option>LOW</option><option>MEDIUM</option><option>HIGH</option></select>
            <input aria-label="Category" className={input} value={complaint.category} onChange={(e) => setComplaint({ ...complaint, category: e.target.value })} />
          </div>
          <input aria-label="Subject" placeholder="Subject" maxLength={180} className={`${input} w-full`} value={complaint.subject} onChange={(e) => setComplaint({ ...complaint, subject: e.target.value })} />
          <textarea aria-label="Complaint details" placeholder="Describe the issue" rows={3} maxLength={1500} className={`${input} w-full`} value={complaint.description} onChange={(e) => setComplaint({ ...complaint, description: e.target.value })} />
          <button className={button} disabled={!complaint.subject.trim() || !complaint.description.trim() || raise.isPending} onClick={() => raise.mutate()}>Submit complaint</button>
          <p className="text-[11px] text-slate-500">Target response: High 24h, Medium 72h, Low 7 days. Overdue complaints are escalated to the principal.</p>
        </div>

        <div className="space-y-2 rounded-xl border p-3 lg:col-span-2">
          <div className="text-xs font-bold uppercase text-slate-500">Complaints ({complaints.length})</div>
          {complaintsQ.isError && <p className="text-xs text-red-700">{errText(complaintsQ.error)}</p>}
          <div className="max-h-48 overflow-auto">
            {complaints.map((c) => (
              <button key={String(c.id)} onClick={() => setTicketId(Number(c.id))} className={`flex w-full items-center justify-between border-t py-1 text-left text-xs ${Number(c.id) === ticketId ? 'bg-blue-50' : ''}`}>
                <span>#{String(c.id)} {val(c, 'subject')} - {val(c, 'priority')}</span>
                <span>{c.overdue ? <strong className="text-red-700">OVERDUE </strong> : null}{val(c, 'status')}{c.assignee_email ? ` - ${c.assignee_email}` : ''}</span>
              </button>
            ))}
            {!complaints.length && !complaintsQ.isLoading && <p className="py-2 text-xs text-slate-400">No complaints.</p>}
          </div>
          {ticketId > 0 && (
            <div className="space-y-2 border-t pt-2">
              {(commentsQ.data ?? []).map((c) => (
                <div key={String(c.id)} className={`rounded px-2 py-1 text-xs ${c.internal_note ? 'bg-amber-50' : 'bg-slate-50'}`}>
                  <strong>{val(c, 'author_email')}</strong>{c.internal_note ? ' (internal)' : ''}: {val(c, 'body')}
                </div>
              ))}
              <div className="flex gap-2">
                <input aria-label="Reply" placeholder="Reply" maxLength={1500} className={`${input} flex-1`} value={comment.body} onChange={(e) => setComment({ ...comment, body: e.target.value })} />
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={comment.internalNote} onChange={(e) => setComment({ ...comment, internalNote: e.target.checked })} />Internal</label>
                <button className={button} disabled={!comment.body.trim() || addComment.isPending} onClick={() => addComment.mutate()}>Send</button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input aria-label="Assignee user id" type="number" min={1} placeholder="Assignee user id" className={`${input} w-36`} value={assignee} onChange={(e) => setAssignee(e.target.value)} />
                <button className={ghost} disabled={!assignee || assign.isPending} onClick={() => assign.mutate()}>Assign</button>
                <button className={ghost} onClick={() => setStatus.mutate('RESOLVED')}>Resolve</button>
                <button className={ghost} onClick={() => setStatus.mutate('CLOSED')}>Close</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function EducationP0OperationsPanel({ institutionId, mode, students = [], sections = [], readOnly }: Props) {
  if (institutionId <= 0) return null;
  if (mode === 'discipline') return <DisciplineSection institutionId={institutionId} students={students} readOnly={readOnly} />;
  if (mode === 'corrections') return <CorrectionsSection institutionId={institutionId} students={students} />;
  if (mode === 'reports') return <ReportsSection institutionId={institutionId} sections={sections} />;
  return <FamilySection institutionId={institutionId} students={students} sections={sections} />;
}
