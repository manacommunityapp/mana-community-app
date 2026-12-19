import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';
import { box, button, card, day, errText, ghost, heading, input, studentName, today, useRefresh, val } from './educationPanelKit';
import { Notice } from './EducationNotice';

/**
 * P2 gap panel (Vikku School Management System parity):
 * - houses:    house leaderboard, membership, point awards and reversals (read-only view for guardians)
 * - documents: templates, generation with a safe placeholder preview, signing, PDF, integrity check and expiry list
 * - hr:        link to the platform HR organisation, provision staff, vacancies, appraisal progress and offboarding
 *
 * Authorisation is enforced by the API; an action the signed-in role may not perform comes back as a message.
 */
interface Props {
  institutionId: number;
  mode: 'houses' | 'documents' | 'hr';
  students?: EducationRecord[];
  /** Guardian view: leaderboard and issued documents only, with no management controls. */
  readOnly?: boolean;
}

function useActions(setMsg: (v: string) => void) {
  const refresh = useRefresh();
  const done = (text: string) => async () => { setMsg(text); await refresh(); };
  const fail = (e: Error) => setMsg(errText(e));
  return { done, fail };
}

function useMyChildren(institutionId: number): EducationRecord[] {
  const q = useQuery({ queryKey: ['education', 'parent-dashboard'], queryFn: () => educationService.dashboard('parents'), retry: false });
  return ((q.data?.children ?? []) as EducationRecord[])
    .filter((c) => Number(c.institution_id) === institutionId)
    .map((c) => ({ id: c.student_id, admission_number: c.admission_number, given_name: c.given_name, family_name: c.family_name }));
}

// ---------------------------------------------------------------- houses

function HousesSection({ institutionId, students, readOnly }: { institutionId: number; students: EducationRecord[]; readOnly?: boolean }) {
  const [msg, setMsg] = useState('');
  const { done, fail } = useActions(setMsg);
  const [house, setHouse] = useState({ name: '', color: '#2471A3', motto: '' });
  const [award, setAward] = useState({ studentId: '', categoryId: '', points: '', reason: '' });
  const [reverseReason, setReverseReason] = useState('');
  const children = useMyChildren(institutionId);
  const [childId, setChildId] = useState('');
  const sid = Number(childId || children[0]?.id || 0);

  const boardQ = useQuery({ queryKey: ['education', institutionId, 'house-board'], queryFn: () => educationService.houseLeaderboard(institutionId), enabled: institutionId > 0, retry: false });
  const catsQ = useQuery({ queryKey: ['education', institutionId, 'house-cats'], queryFn: () => educationService.houseCategories(institutionId), enabled: institutionId > 0 && !readOnly, retry: false });
  const ledgerQ = useQuery({ queryKey: ['education', institutionId, 'house-ledger'], queryFn: () => educationService.housePointsLedger(institutionId), enabled: institutionId > 0 && !readOnly, retry: false });
  const mineQ = useQuery({ queryKey: ['education', institutionId, 'house-mine', sid], queryFn: () => educationService.houseStudent(institutionId, sid), enabled: institutionId > 0 && readOnly === true && sid > 0, retry: false });

  const createHouse = useMutation({ mutationFn: () => educationService.createHouse(institutionId, { name: house.name, color: house.color, motto: house.motto || undefined }), onSuccess: async () => { setHouse({ ...house, name: '', motto: '' }); await done('House created.')(); }, onError: fail });
  const autoAssign = useMutation({ mutationFn: () => educationService.autoAssignHouses(institutionId), onSuccess: async (r) => { await done(`${r.placed} student(s) placed into houses.`)(); }, onError: fail });
  const giveAward = useMutation({
    mutationFn: () => educationService.awardHousePoints(institutionId, { studentId: Number(award.studentId), categoryId: Number(award.categoryId), points: award.points === '' ? undefined : Number(award.points), reason: award.reason }),
    onSuccess: async () => { setAward({ ...award, points: '', reason: '' }); await done('Points recorded.')(); },
    onError: fail,
  });
  const reverse = useMutation({ mutationFn: (id: number) => educationService.reverseHousePoints(institutionId, id, reverseReason), onSuccess: async () => { setReverseReason(''); await done('Entry reversed.')(); }, onError: fail });

  const board: EducationRecord[] = boardQ.data ?? [];
  const top = Math.max(1, ...board.map((h) => Math.abs(Number(h.total_points) || 0)));
  const ledger: EducationRecord[] = ledgerQ.data ?? [];

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">House Points & Leaderboard</h3>
      <Notice text={msg} />
      {boardQ.isError && <p className="text-xs text-red-700">{errText(boardQ.error)}</p>}
      <div className="space-y-2">
        {board.map((h) => (
          <div key={String(h.house_id)} className="text-xs">
            <div className="flex justify-between"><span><strong>#{String(h.rank)}</strong> {val(h, 'name')} <span className="text-slate-400">({val(h, 'members')} members)</span></span><strong>{val(h, 'total_points')}</strong></div>
            <div className="mt-1 h-2 rounded bg-slate-100"><div className="h-2 rounded" style={{ width: `${Math.max(2, Math.round((Math.max(0, Number(h.total_points)) / top) * 100))}%`, background: String(h.color ?? '#2471A3') }} /></div>
          </div>
        ))}
        {!board.length && !boardQ.isLoading && <p className="text-xs text-slate-400">No houses yet.</p>}
      </div>

      {readOnly && children.length > 0 && (
        <div className={box}>
          <select aria-label="Child" className={`${input} w-64`} value={String(sid)} onChange={(e) => setChildId(e.target.value)}>
            {children.map((c) => <option key={String(c.id)} value={String(c.id)}>{studentName(c)}</option>)}
          </select>
          <p className="text-xs">{mineQ.data?.house ? <>House <strong>{String(mineQ.data.house.name)}</strong>, personal contribution <strong>{String(mineQ.data.points)}</strong> points.</> : 'Not placed in a house for this year.'}</p>
        </div>
      )}

      {!readOnly && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className={box}>
            <div className={heading}>Houses</div>
            <div className="grid grid-cols-3 gap-2">
              <input aria-label="House name" placeholder="Name" maxLength={80} className={`${input} col-span-2`} value={house.name} onChange={(e) => setHouse({ ...house, name: e.target.value })} />
              <input aria-label="House colour" type="color" className="h-9 w-full rounded-lg border" value={house.color} onChange={(e) => setHouse({ ...house, color: e.target.value })} />
            </div>
            <input aria-label="House motto" placeholder="Motto (optional)" maxLength={200} className={`${input} w-full`} value={house.motto} onChange={(e) => setHouse({ ...house, motto: e.target.value })} />
            <div className="space-x-2">
              <button className={button} disabled={!house.name.trim() || createHouse.isPending} onClick={() => createHouse.mutate()}>Add house</button>
              <button className={ghost} disabled={autoAssign.isPending} onClick={() => autoAssign.mutate()}>Auto-assign students</button>
            </div>
          </div>
          <div className={box}>
            <div className={heading}>Award points</div>
            <select aria-label="Student" className={`${input} w-full`} value={award.studentId} onChange={(e) => setAward({ ...award, studentId: e.target.value })}>
              <option value="">Student</option>{students.map((s) => <option key={String(s.id)} value={String(s.id)}>{studentName(s)}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select aria-label="Category" className={input} value={award.categoryId} onChange={(e) => setAward({ ...award, categoryId: e.target.value })}>
                <option value="">Category</option>{(catsQ.data ?? []).map((c: EducationRecord) => <option key={String(c.id)} value={String(c.id)}>{val(c, 'name')} ({val(c, 'default_points')})</option>)}
              </select>
              <input aria-label="Points" type="number" placeholder="Points (default)" className={input} value={award.points} onChange={(e) => setAward({ ...award, points: e.target.value })} />
            </div>
            <input aria-label="Reason" placeholder="Reason" maxLength={300} className={`${input} w-full`} value={award.reason} onChange={(e) => setAward({ ...award, reason: e.target.value })} />
            <button className={button} disabled={!award.studentId || !award.categoryId || !award.reason.trim() || giveAward.isPending} onClick={() => giveAward.mutate()}>Record</button>
          </div>
          <div className={box}>
            <div className={heading}>Recent entries</div>
            <input aria-label="Reversal reason" placeholder="Reason to reverse an entry" maxLength={280} className={`${input} w-full`} value={reverseReason} onChange={(e) => setReverseReason(e.target.value)} />
            <div className="max-h-40 overflow-auto text-xs">
              {ledger.slice(0, 30).map((p) => (
                <div key={String(p.id)} className="flex items-center justify-between border-t py-1">
                  <span>{val(p, 'house_name')} {Number(p.points) > 0 ? '+' : ''}{val(p, 'points')} - {val(p, 'reason')}{p.given_name ? ` (${p.given_name})` : ''}</span>
                  {p.source_type !== 'REVERSAL' && <button className={ghost} disabled={!reverseReason.trim()} onClick={() => reverse.mutate(Number(p.id))}>Reverse</button>}
                </div>
              ))}
              {!ledger.length && !ledgerQ.isLoading && <p className="py-2 text-slate-400">No entries yet.</p>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- documents

const STARTER = 'This is to certify that {{student.name}} (Admission No. {{student.admission_number}}) is a bonafide student of {{institution.name}}, class {{student.class}} for {{student.academic_year}}.';

function DocumentsSection({ institutionId, students, readOnly }: { institutionId: number; students: EducationRecord[]; readOnly?: boolean }) {
  const [msg, setMsg] = useState('');
  const { done, fail } = useActions(setMsg);
  const [tpl, setTpl] = useState({ code: '', title: '', docType: 'BONAFIDE', subjectType: 'STUDENT', body: STARTER, validityDays: '', requiresSignature: true });
  const [gen, setGen] = useState({ templateId: '', studentId: '', staffUserId: '', extra: '', overrideReason: '' });
  const [preview, setPreview] = useState('');
  const [reason, setReason] = useState('');
  const [integrity, setIntegrity] = useState<EducationRecord | null>(null);
  const [expiry, setExpiry] = useState({ documentId: '', expiresOn: '' });
  const children = useMyChildren(institutionId);

  const templatesQ = useQuery({ queryKey: ['education', institutionId, 'doc-templates'], queryFn: () => educationService.documentTemplates(institutionId), enabled: institutionId > 0 && !readOnly, retry: false });
  const docsQ = useQuery({ queryKey: ['education', institutionId, 'generated-docs'], queryFn: () => educationService.generatedDocuments(institutionId), enabled: institutionId > 0, retry: false });
  const expiringQ = useQuery({ queryKey: ['education', institutionId, 'expiring-docs'], queryFn: () => educationService.expiringDocuments(institutionId, 30), enabled: institutionId > 0 && !readOnly, retry: false });

  const extraObject = () => Object.fromEntries(gen.extra.split('\n').map((l) => l.trim()).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
  const subject = (templatesQ.data ?? []).find((t: EducationRecord) => String(t.id) === gen.templateId)?.subject_type;
  const request = () => ({
    templateId: Number(gen.templateId),
    ...(subject === 'STAFF' ? { staffUserId: Number(gen.staffUserId) } : { studentId: Number(gen.studentId) }),
    extra: extraObject(),
    ...(gen.overrideReason.trim() ? { overrideClearance: true, overrideReason: gen.overrideReason } : {}),
  });

  const saveTemplate = useMutation({ mutationFn: () => educationService.saveDocumentTemplate(institutionId, { ...tpl, validityDays: tpl.validityDays ? Number(tpl.validityDays) : undefined }), onSuccess: done('Template saved.'), onError: fail });
  const previewDoc = useMutation({ mutationFn: () => educationService.previewDocument(institutionId, request()), onSuccess: (r) => { setPreview(String(r.text)); setMsg(''); }, onError: (e: Error) => { setPreview(''); setMsg(errText(e)); } });
  const generate = useMutation({ mutationFn: () => educationService.generateDocument(institutionId, request()), onSuccess: async () => { setPreview(''); await done('Document generated.')(); }, onError: fail });
  const sign = useMutation({ mutationFn: (id: number) => educationService.signDocument(institutionId, id), onSuccess: done('Signed.'), onError: fail });
  const revoke = useMutation({ mutationFn: (id: number) => educationService.revokeDocument(institutionId, id, reason), onSuccess: async () => { setReason(''); await done('Document revoked.')(); }, onError: fail });
  const check = useMutation({ mutationFn: (id: number) => educationService.documentIntegrity(institutionId, id), onSuccess: (r) => setIntegrity(r), onError: fail });
  const download = useMutation({ mutationFn: ({ id, number }: { id: number; number: string }) => educationService.downloadGeneratedDocument(institutionId, id, number), onError: fail });
  const setExp = useMutation({ mutationFn: () => educationService.setStudentDocumentExpiry(institutionId, Number(expiry.documentId), expiry.expiresOn || null), onSuccess: done('Expiry saved.'), onError: fail });

  const docs: EducationRecord[] = docsQ.data ?? [];
  const statusClass: Record<string, string> = { ISSUED: 'text-emerald-700', PENDING_SIGNATURE: 'text-amber-700', REVOKED: 'text-red-700' };

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">{readOnly ? 'Documents for my child' : 'Documents: Templates, Signatures & Expiry'}</h3>
      <Notice text={msg} />
      {!readOnly && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={box}>
            <div className={heading}>Template</div>
            <div className="grid grid-cols-2 gap-2">
              <input aria-label="Template code" placeholder="Code, e.g. BONAFIDE" maxLength={40} className={input} value={tpl.code} onChange={(e) => setTpl({ ...tpl, code: e.target.value })} />
              <input aria-label="Template title" placeholder="Title" maxLength={160} className={input} value={tpl.title} onChange={(e) => setTpl({ ...tpl, title: e.target.value })} />
              <select aria-label="Document type" className={input} value={tpl.docType} onChange={(e) => setTpl({ ...tpl, docType: e.target.value })}>
                {['BONAFIDE', 'TRANSFER_CERTIFICATE', 'NOC', 'CHARACTER', 'FEE_CERTIFICATE', 'STAFF_LETTER', 'CUSTOM'].map((t) => <option key={t}>{t}</option>)}
              </select>
              <select aria-label="Subject" className={input} value={tpl.subjectType} onChange={(e) => setTpl({ ...tpl, subjectType: e.target.value })}><option>STUDENT</option><option>STAFF</option></select>
              <input aria-label="Validity days" type="number" min={1} placeholder="Valid for (days)" className={input} value={tpl.validityDays} onChange={(e) => setTpl({ ...tpl, validityDays: e.target.value })} />
              <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={tpl.requiresSignature} onChange={(e) => setTpl({ ...tpl, requiresSignature: e.target.checked })} /> Needs signature</label>
            </div>
            <textarea aria-label="Template body" rows={5} maxLength={8000} className={`${input} w-full font-mono`} value={tpl.body} onChange={(e) => setTpl({ ...tpl, body: e.target.value })} />
            <p className="text-[11px] text-slate-500">Placeholders: student.name, student.admission_number, student.dob, student.gender, student.class, student.section, student.academic_year, student.admission_date, guardian.name, staff.name, staff.role, staff.joined_on, institution.name, doc.number, today, and extra.anything you supply when generating.</p>
            <button className={button} disabled={!tpl.code.trim() || !tpl.title.trim() || saveTemplate.isPending} onClick={() => saveTemplate.mutate()}>Save template</button>
            <div className="max-h-24 overflow-auto text-xs">
              {(templatesQ.data ?? []).map((t: EducationRecord) => (
                <button key={String(t.id)} className="flex w-full justify-between border-t py-1 text-left" onClick={() => setTpl({ code: String(t.code), title: String(t.title), docType: String(t.doc_type), subjectType: String(t.subject_type), body: String(t.body), validityDays: t.validity_days ? String(t.validity_days) : '', requiresSignature: Boolean(t.requires_signature) })}>
                  <span>{val(t, 'code')} - {val(t, 'title')}</span><span className="text-slate-400">v{val(t, 'version')}</span>
                </button>
              ))}
            </div>
          </div>

          <div className={box}>
            <div className={heading}>Generate</div>
            <select aria-label="Template" className={`${input} w-full`} value={gen.templateId} onChange={(e) => setGen({ ...gen, templateId: e.target.value })}>
              <option value="">Template</option>{(templatesQ.data ?? []).filter((t: EducationRecord) => t.active).map((t: EducationRecord) => <option key={String(t.id)} value={String(t.id)}>{val(t, 'title')}</option>)}
            </select>
            {subject === 'STAFF'
              ? <input aria-label="Staff user id" type="number" min={1} placeholder="Staff user id" className={`${input} w-full`} value={gen.staffUserId} onChange={(e) => setGen({ ...gen, staffUserId: e.target.value })} />
              : <select aria-label="Student" className={`${input} w-full`} value={gen.studentId} onChange={(e) => setGen({ ...gen, studentId: e.target.value })}><option value="">Student</option>{students.map((s) => <option key={String(s.id)} value={String(s.id)}>{studentName(s)}</option>)}</select>}
            <textarea aria-label="Extra values" rows={2} placeholder={'One per line, e.g.\npurpose=bank account\nreason=Relocation'} className={`${input} w-full font-mono`} value={gen.extra} onChange={(e) => setGen({ ...gen, extra: e.target.value })} />
            <input aria-label="Clearance override reason" placeholder="Transfer certificate only: reason to override pending dues" maxLength={300} className={`${input} w-full`} value={gen.overrideReason} onChange={(e) => setGen({ ...gen, overrideReason: e.target.value })} />
            <div className="space-x-2">
              <button className={ghost} disabled={!gen.templateId || previewDoc.isPending} onClick={() => previewDoc.mutate()}>Preview</button>
              <button className={button} disabled={!gen.templateId || generate.isPending} onClick={() => generate.mutate()}>Generate</button>
            </div>
            {preview && <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded border bg-slate-50 p-2 text-xs">{preview}</pre>}
          </div>
        </div>
      )}

      <div className={box}>
        <div className="flex items-center justify-between"><div className={heading}>Documents ({docs.length})</div>
          {!readOnly && <input aria-label="Revoke reason" placeholder="Reason (to revoke)" maxLength={300} className={`${input} w-64`} value={reason} onChange={(e) => setReason(e.target.value)} />}
        </div>
        {docsQ.isError && <p className="text-xs text-red-700">{errText(docsQ.error)}</p>}
        <div className="max-h-56 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-500"><tr><th>No.</th><th>Title</th><th>For</th><th>Status</th><th>Expires</th><th /></tr></thead>
            <tbody>
              {docs.map((d) => (
                <tr key={String(d.id)} className="border-t">
                  <td className="py-1">{val(d, 'doc_number')}</td><td>{val(d, 'title')}</td>
                  <td>{d.admission_number ? studentName(d) : d.staff_user_id ? `Staff #${d.staff_user_id}` : '-'}</td>
                  <td className={statusClass[String(d.status)] ?? ''}>{val(d, 'status')} ({val(d, 'signatures')} sig.)</td><td>{day(d.expires_on)}</td>
                  <td className="space-x-1 whitespace-nowrap">
                    <button className={ghost} onClick={() => download.mutate({ id: Number(d.id), number: String(d.doc_number ?? '') })}>PDF</button>
                    {(d.status === 'PENDING_SIGNATURE' || (readOnly && d.status === 'ISSUED')) && <button className={ghost} onClick={() => sign.mutate(Number(d.id))}>{readOnly ? 'Acknowledge' : 'Sign'}</button>}
                    {!readOnly && <button className={ghost} onClick={() => check.mutate(Number(d.id))}>Verify</button>}
                    {!readOnly && d.status !== 'REVOKED' && <button className={ghost} disabled={!reason.trim()} onClick={() => revoke.mutate(Number(d.id))}>Revoke</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!docs.length && !docsQ.isLoading && <p className="py-2 text-xs text-slate-400">{readOnly && !children.length ? 'No documents.' : 'No documents yet.'}</p>}
        </div>
        {integrity && <p className={`text-xs ${integrity.allValid ? 'text-emerald-700' : 'font-semibold text-red-700'}`}>{integrity.allValid ? 'Integrity check passed: content and all signatures are intact.' : 'Integrity check FAILED: the content or a signature does not match what was signed.'}</p>}
      </div>

      {!readOnly && (
        <div className={box}>
          <div className={heading}>Expiring within 30 days ({(expiringQ.data ?? []).length})</div>
          {(expiringQ.data ?? []).map((x: EducationRecord, i: number) => (
            <div key={i} className="flex justify-between border-t py-1 text-xs"><span>{val(x, 'title')} ({val(x, 'source')}) {x.admission_number ? `- ${studentName(x)}` : ''}</span><span className={new Date(String(x.expires_on)) < new Date(today()) ? 'font-semibold text-red-700' : ''}>{day(x.expires_on)}</span></div>
          ))}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input aria-label="Student document id" type="number" min={1} placeholder="Uploaded document id" className={`${input} w-44`} value={expiry.documentId} onChange={(e) => setExpiry({ ...expiry, documentId: e.target.value })} />
            <input aria-label="Expiry date" type="date" className={input} value={expiry.expiresOn} onChange={(e) => setExpiry({ ...expiry, expiresOn: e.target.value })} />
            <button className={ghost} disabled={!expiry.documentId || setExp.isPending} onClick={() => setExp.mutate()}>Set expiry on an uploaded document</button>
          </div>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- HR bridge

function HrSection({ institutionId }: { institutionId: number }) {
  const [msg, setMsg] = useState('');
  const { done, fail } = useActions(setMsg);
  const [orgId, setOrgId] = useState('');
  const [exit, setExit] = useState({ userId: 0, status: 'RESIGNED', exitDate: '' });

  const statusQ = useQuery({ queryKey: ['education', institutionId, 'hr-status'], queryFn: () => educationService.hrStatus(institutionId), enabled: institutionId > 0, retry: false });
  const linked = Boolean(statusQ.data?.linked);
  const on = institutionId > 0 && linked;
  const dirQ = useQuery({ queryKey: ['education', institutionId, 'hr-dir'], queryFn: () => educationService.hrDirectory(institutionId), enabled: on, retry: false });
  const vacQ = useQuery({ queryKey: ['education', institutionId, 'hr-vac'], queryFn: () => educationService.hrVacancies(institutionId), enabled: on, retry: false });
  const apprQ = useQuery({ queryKey: ['education', institutionId, 'hr-appr'], queryFn: () => educationService.hrAppraisals(institutionId), enabled: on, retry: false });
  const offQ = useQuery({ queryKey: ['education', institutionId, 'hr-off'], queryFn: () => educationService.hrOffboarding(institutionId), enabled: on, retry: false });

  const link = useMutation({ mutationFn: () => educationService.hrLink(institutionId, Number(orgId)), onSuccess: done('Institution linked to the HR organisation.'), onError: fail });
  const unlink = useMutation({ mutationFn: () => educationService.hrUnlink(institutionId), onSuccess: done('Link removed.'), onError: fail });
  const provision = useMutation({
    mutationFn: () => educationService.hrProvision(institutionId, { allUnlinked: true, employmentType: 'FULL_TIME' }),
    onSuccess: async (r) => { await done(`${(r.created ?? []).length} staff added to HR (onboarding tasks started).`)(); },
    onError: fail,
  });
  const offboard = useMutation({
    mutationFn: () => educationService.hrOffboard(institutionId, { userId: exit.userId, status: exit.status, exitDate: exit.exitDate || undefined }),
    onSuccess: async () => { setExit({ ...exit, userId: 0 }); await done('Offboarding started.')(); },
    onError: fail,
  });

  const s = statusQ.data;
  const directory: EducationRecord[] = dirQ.data ?? [];

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">Staff & HR (HRM bridge)</h3>
      <Notice text={msg} />
      {statusQ.isError && <p className="text-xs text-red-700">{errText(statusQ.error)}</p>}
      {s && !linked && (
        <div className={box}>
          <p className="text-xs text-slate-600">Link this institution to an HR organisation to reuse HR recruitment, appraisals and offboarding for school staff.</p>
          <div className="flex gap-2">
            <select aria-label="HR organisation" className={`${input} w-64`} value={orgId} onChange={(e) => setOrgId(e.target.value)}>
              <option value="">HR organisation</option>
              {((s.availableOrganisations ?? []) as EducationRecord[]).map((o) => <option key={String(o.id)} value={String(o.id)}>{val(o, 'organization_name')}</option>)}
            </select>
            <button className={button} disabled={!orgId || link.isPending} onClick={() => link.mutate()}>Link</button>
          </div>
        </div>
      )}
      {s && linked && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>Linked to <strong>{val(s.link, 'organization_name')}</strong>. {String(s.provisioned)} of {String(s.activeMembers)} staff are in HR.</span>
            <span className="space-x-2">
              <button className={button} disabled={provision.isPending} onClick={() => provision.mutate()}>Add all unlinked staff to HR</button>
              <button className={ghost} disabled={unlink.isPending} onClick={() => unlink.mutate()}>Unlink</button>
            </span>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className={box}>
              <div className={heading}>Staff directory</div>
              <div className="max-h-56 overflow-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-500"><tr><th>Name</th><th>Role</th><th>HR code</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {directory.map((d) => (
                      <tr key={String(d.user_id)} className="border-t">
                        <td className="py-1">{val(d, 'full_name')}</td><td>{val(d, 'role')}</td><td>{val(d, 'employee_code')}</td><td>{val(d, 'employment_status')}</td>
                        <td>{d.linked && d.employment_status === 'ACTIVE' && <button className={ghost} onClick={() => setExit({ ...exit, userId: Number(d.user_id) })}>Offboard</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {exit.userId > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-t pt-2">
                  <span className="text-xs">Offboard user #{exit.userId}</span>
                  <select aria-label="Exit type" className={input} value={exit.status} onChange={(e) => setExit({ ...exit, status: e.target.value })}><option>RESIGNED</option><option>TERMINATED</option><option>RETIRED</option></select>
                  <input aria-label="Last working day" type="date" className={input} value={exit.exitDate} onChange={(e) => setExit({ ...exit, exitDate: e.target.value })} />
                  <button className={button} disabled={offboard.isPending} onClick={() => offboard.mutate()}>Start offboarding</button>
                  <button className={ghost} onClick={() => setExit({ ...exit, userId: 0 })}>Cancel</button>
                </div>
              )}
            </div>
            <div className={box}>
              <div className={heading}>Vacancies ({(vacQ.data ?? []).length})</div>
              {(vacQ.data ?? []).map((v: EducationRecord) => (
                <div key={String(v.id)} className="flex justify-between border-t py-1 text-xs"><span>{val(v, 'title')} <span className="text-slate-400">({val(v, 'status')})</span></span><span>{val(v, 'applicants')} applicant(s){Number(v.new_applicants) > 0 ? `, ${v.new_applicants} new` : ''}</span></div>
              ))}
              {!(vacQ.data ?? []).length && !vacQ.isLoading && <p className="text-xs text-slate-400">No postings. Create them in HR recruitment.</p>}
              <div className={`${heading} pt-2`}>Appraisal progress</div>
              {(apprQ.data ?? []).map((c: EducationRecord) => (
                <div key={String(c.cycle_id)} className="flex justify-between border-t py-1 text-xs"><span>{val(c, 'name')} <span className="text-slate-400">({val(c, 'cycle_status')})</span></span><span>{val(c, 'completed')}/{val(c, 'forms')} done, {val(c, 'pending_self')} awaiting self-review</span></div>
              ))}
              <div className={`${heading} pt-2`}>Pending offboarding tasks ({(offQ.data ?? []).length})</div>
              {(offQ.data ?? []).map((t: EducationRecord) => (
                <div key={String(t.id)} className="flex justify-between border-t py-1 text-xs"><span>{val(t, 'first_name')} - {val(t, 'task_title')}</span><span>{day(t.due_date)}</span></div>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export function EducationP2OperationsPanel({ institutionId, mode, students = [], readOnly }: Props) {
  if (institutionId <= 0) return null;
  if (mode === 'houses') return <HousesSection institutionId={institutionId} students={students} readOnly={readOnly} />;
  if (mode === 'documents') return <DocumentsSection institutionId={institutionId} students={students} readOnly={readOnly} />;
  return <HrSection institutionId={institutionId} />;
}
