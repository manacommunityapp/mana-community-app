import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';
import { EducationS3UploadField } from './EducationS3UploadField';

interface Props {
  institutionId: number;
  communityId?: number;
  students: EducationRecord[];
  branches: EducationRecord[];
  sections: EducationRecord[];
  years: EducationRecord[];
  courses: EducationRecord[];
}

const val = (r: EducationRecord | undefined, ...keys: string[]) => {
  for (const k of keys) if (r?.[k] !== undefined && r?.[k] !== null && r?.[k] !== '') return String(r[k]);
  return 'â€”';
};

export function EducationStudentPanel({ institutionId, communityId = 0, students, branches, sections, years, courses }: Props) {
  const qc = useQueryClient();
  const [selectedStudentId, setSelectedStudentId] = useState<number>(0);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [guardianForm, setGuardianForm] = useState({ guardianUserId: '', relationship: 'PARENT', primaryContact: true, pickupAuthorized: true });
  const [consentDecision, setConsentDecision] = useState<'ACCEPT' | 'DECLINE' | 'REVOKE'>('ACCEPT');
  const [consentGuardianId, setConsentGuardianId] = useState('');
  const [profilePatch, setProfilePatch] = useState({ preferredName: '', phone: '', email: '', emergencyContactName: '', emergencyContactPhone: '' });
  const [docForm, setDocForm] = useState({ mediaId: '', documentType: 'BIRTH_CERTIFICATE', displayName: '', guardianVisible: true });
  const [reviewDocId, setReviewDocId] = useState('');
  const [reviewDocStatus, setReviewDocStatus] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [idExpiry, setIdExpiry] = useState('');
  const [verifyToken, setVerifyToken] = useState('');
  const [verifiedCard, setVerifiedCard] = useState<EducationRecord | null>(null);
  const [issuedToken, setIssuedToken] = useState<string>('');
  const [recordForm, setRecordForm] = useState({ academicYearId: '', courseId: '', recordType: 'GRADE', title: '', grade: '', score: '', maximumScore: '', comments: '' });
  const [transferForm, setTransferForm] = useState({ branchId: '', sectionId: '', academicYearId: '', reason: '' });
  const [accountUserId, setAccountUserId] = useState('');

  const sid = selectedStudentId || Number(students[0]?.id ?? 0);
  const invalidate = () => qc.invalidateQueries({ queryKey: ['education'] });

  const profileQ = useQuery({ queryKey: ['education', institutionId, 'student', sid], queryFn: () => educationService.studentProfile(institutionId, sid), enabled: sid > 0, retry: false });
  const guardiansQ = useQuery({ queryKey: ['education', institutionId, 'guardians', sid], queryFn: () => educationService.guardians(institutionId, sid), enabled: sid > 0, retry: false });
  const idCardQ = useQuery({ queryKey: ['education', institutionId, 'id-card', sid], queryFn: () => educationService.idCard(institutionId, sid), enabled: sid > 0, retry: false });
  const docsQ = useQuery({ queryKey: ['education', institutionId, 'docs', sid], queryFn: () => educationService.documents(institutionId, sid), enabled: sid > 0, retry: false });
  const attHistQ = useQuery({ queryKey: ['education', institutionId, 'att-hist', sid], queryFn: () => educationService.studentAttendanceHistory(institutionId, sid), enabled: sid > 0, retry: false });
  const attAuditQ = useQuery({ queryKey: ['education', institutionId, 'att-audit', sid], queryFn: () => educationService.studentAttendanceAudit(institutionId, sid), enabled: sid > 0, retry: false });
  const acadHistQ = useQuery({ queryKey: ['education', institutionId, 'acad-hist', sid], queryFn: () => educationService.academicHistory(institutionId, sid), enabled: sid > 0, retry: false });
  const transferHistQ = useQuery({ queryKey: ['education', institutionId, 'transfer-hist', sid], queryFn: () => educationService.transferHistory(institutionId, sid), enabled: sid > 0, retry: false });

  const useStudentMutation = (fn: () => Promise<any>, ok: string) =>
    useMutation({
      mutationFn: fn,
      onSuccess: async () => { setStatusMsg(ok); await invalidate(); },
      onError: (e: Error) => setStatusMsg(e.message),
    });

  const updateProfile = useStudentMutation(() => educationService.updateStudentProfile(institutionId, sid, Object.fromEntries(Object.entries(profilePatch).filter(([, v]) => v !== ''))), 'Student profile updated.');
  const addGuardian = useStudentMutation(() => educationService.addGuardian(institutionId, sid, { guardianUserId: Number(guardianForm.guardianUserId), relationship: guardianForm.relationship, primaryContact: guardianForm.primaryContact, pickupAuthorized: guardianForm.pickupAuthorized }), 'Guardian linked (pending consent).');
  const submitConsent = useStudentMutation(() => educationService.guardianConsent(institutionId, sid, Number(consentGuardianId), consentDecision), `Guardian consent ${consentDecision.toLowerCase()}ed.`);
  const issueCard = useMutation({
    mutationFn: () => educationService.issueIdCard(institutionId, sid, idExpiry ? { expiresOn: idExpiry } : {}),
    onSuccess: async (res) => { setIssuedToken(String(res.verificationToken ?? '')); setStatusMsg('Digital ID card issued.'); await invalidate(); },
    onError: (e: Error) => setStatusMsg(e.message),
  });
  const revokeCard = useStudentMutation(() => educationService.revokeIdCard(institutionId, sid), 'Active ID card revoked.');
  const checkCard = useMutation({
    mutationFn: () => educationService.verifyIdCard(verifyToken),
    onSuccess: (res) => { setVerifiedCard(res); setStatusMsg('ID card verified.'); },
    onError: (e: Error) => { setVerifiedCard(null); setStatusMsg(e.message); },
  });
  const attachDoc = useStudentMutation(() => educationService.attachDocument(institutionId, sid, docForm), 'Document attached.');
  const reviewDoc = useStudentMutation(() => educationService.reviewDocument(institutionId, Number(reviewDocId), { status: reviewDocStatus }), `Document marked ${reviewDocStatus}.`);
  const addRecord = useStudentMutation(() => educationService.addAcademicRecord(institutionId, sid, {
    academicYearId: Number(recordForm.academicYearId),
    ...(recordForm.courseId ? { courseId: Number(recordForm.courseId) } : {}),
    recordType: recordForm.recordType,
    title: recordForm.title,
    grade: recordForm.grade || undefined,
    ...(recordForm.score ? { score: Number(recordForm.score) } : {}),
    ...(recordForm.maximumScore ? { maximumScore: Number(recordForm.maximumScore) } : {}),
    comments: recordForm.comments || undefined,
  }), 'Academic record saved.');
  const transferStudent = useStudentMutation(() => educationService.transfer(institutionId, sid, {
    branchId: Number(transferForm.branchId),
    sectionId: Number(transferForm.sectionId),
    academicYearId: Number(transferForm.academicYearId),
    reason: transferForm.reason || undefined,
  }), 'Student transferred.');
  const linkAccount = useStudentMutation(() => educationService.linkStudentAccount(institutionId, sid, Number(accountUserId)), 'Student login account linked.');

  if (!students.length) return <div className="mt-4 rounded-xl border border-dashed p-4 text-sm text-slate-500">Add a student above to manage profiles, guardians, ID cards, documents, and transfers.</div>;

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-slate-50 p-4">
        <div>
          <h3 className="font-bold text-slate-900">Student workspace</h3>
          <p className="text-xs text-slate-500">Select a student to manage profile, guardians, ID card, documents, records & transfers.</p>
        </div>
        <select value={sid} onChange={(e) => setSelectedStudentId(Number(e.target.value))} className="rounded-lg border bg-white px-3 py-2 text-sm">
          {students.map((s) => <option key={s.id} value={s.id}>{val(s, 'given_name', 'givenName')} {val(s, 'family_name', 'familyName')} ({val(s, 'admission_number', 'admissionNumber')})</option>)}
        </select>
      </div>

      {statusMsg && <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-900">{statusMsg}</div>}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Profile & Student Account</h4>
          {profileQ.data && <div className="rounded-lg bg-slate-50 p-3 text-xs space-y-1">
            <div><strong>Code:</strong> {val(profileQ.data, 'student_code')} Â· <strong>Status:</strong> {val(profileQ.data, 'status')}</div>
            <div><strong>Email / Phone:</strong> {val(profileQ.data, 'email')} Â· {val(profileQ.data, 'phone')}</div>
            <div><strong>Emergency:</strong> {val(profileQ.data, 'emergency_contact_name')} ({val(profileQ.data, 'emergency_contact_phone')})</div>
          </div>}
          <div className="grid gap-2 sm:grid-cols-2">
            <input placeholder="Preferred name" value={profilePatch.preferredName} onChange={(e) => setProfilePatch((p) => ({ ...p, preferredName: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Phone" value={profilePatch.phone} onChange={(e) => setProfilePatch((p) => ({ ...p, phone: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Email" value={profilePatch.email} onChange={(e) => setProfilePatch((p) => ({ ...p, email: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Emergency contact name" value={profilePatch.emergencyContactName} onChange={(e) => setProfilePatch((p) => ({ ...p, emergencyContactName: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Emergency phone" value={profilePatch.emergencyContactPhone} onChange={(e) => setProfilePatch((p) => ({ ...p, emergencyContactPhone: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button onClick={() => updateProfile.mutate()} disabled={updateProfile.isPending} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Update profile</button>
          </div>
          <div className="flex gap-2 pt-2 border-t">
            <input placeholder="Link student app user ID" value={accountUserId} onChange={(e) => setAccountUserId(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!accountUserId || linkAccount.isPending} onClick={() => linkAccount.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Link account</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Guardians & Consent</h4>
          <div className="space-y-1 text-xs">
            {(guardiansQ.data ?? []).map((g) => (
              <div key={g.id} className="flex justify-between rounded bg-slate-50 px-3 py-2">
                <span>User #{val(g, 'guardian_user_id')} Â· {val(g, 'relationship')} ({val(g, 'guardian_name')})</span>
                <span className="font-semibold">{val(g, 'status')}</span>
              </div>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <input placeholder="Guardian user ID" value={guardianForm.guardianUserId} onChange={(e) => setGuardianForm((p) => ({ ...p, guardianUserId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Relationship" value={guardianForm.relationship} onChange={(e) => setGuardianForm((p) => ({ ...p, relationship: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!guardianForm.guardianUserId || addGuardian.isPending} onClick={() => addGuardian.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Link guardian</button>
          </div>
          <div className="flex flex-wrap gap-2 pt-2 border-t">
            <input placeholder="Guardian user ID" value={consentGuardianId} onChange={(e) => setConsentGuardianId(e.target.value)} className="w-36 rounded-lg border px-3 py-2 text-sm" />
            <select value={consentDecision} onChange={(e) => setConsentDecision(e.target.value as 'ACCEPT' | 'DECLINE' | 'REVOKE')} className="rounded-lg border px-3 py-2 text-sm">
              <option value="ACCEPT">ACCEPT</option><option value="DECLINE">DECLINE</option><option value="REVOKE">REVOKE</option>
            </select>
            <button disabled={!consentGuardianId || submitConsent.isPending} onClick={() => submitConsent.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Submit consent</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Digital ID Card & Verification</h4>
          {idCardQ.data ? <div className="rounded-lg bg-emerald-50 p-3 text-xs">Card <strong>{val(idCardQ.data, 'card_number')}</strong> Â· {val(idCardQ.data, 'status')} Â· Expires {val(idCardQ.data, 'expires_at')}</div> : <div className="text-xs text-slate-500">No active ID card.</div>}
          {issuedToken && <div className="rounded-lg bg-amber-50 p-2 text-xs break-all"><strong>One-time verification token:</strong> {issuedToken}</div>}
          <div className="flex flex-wrap gap-2">
            <input type="date" value={idExpiry} onChange={(e) => setIdExpiry(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <button onClick={() => issueCard.mutate()} disabled={issueCard.isPending} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Issue card</button>
            <button onClick={() => educationService.downloadStudentIdCardPdf(institutionId, sid)} disabled={!sid || !idCardQ.data} className="rounded-lg border px-3 py-2 text-sm font-semibold text-blue-700 disabled:opacity-50">ID Card PDF</button>
            <button onClick={() => revokeCard.mutate()} disabled={revokeCard.isPending} className="rounded-lg border px-3 py-2 text-sm font-semibold text-rose-700">Revoke</button>
          </div>
          <div className="flex gap-2 pt-2 border-t">
            <input placeholder="Verify token" value={verifyToken} onChange={(e) => setVerifyToken(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!verifyToken || checkCard.isPending} onClick={() => checkCard.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Verify</button>
          </div>
          {verifiedCard && <div className="rounded bg-slate-50 p-2 text-xs">{val(verifiedCard, 'given_name')} {val(verifiedCard, 'family_name')} Â· {val(verifiedCard, 'institution_name')} ({val(verifiedCard, 'student_status')})</div>}
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Student Documents</h4>
          <EducationS3UploadField
            communityId={communityId}
            moduleId={`student-${sid}`}
            label="Upload document to S3"
            onUploaded={(mediaId, fileName) => setDocForm((p) => ({ ...p, mediaId, displayName: p.displayName || fileName }))}
          />
          <div className="max-h-32 overflow-y-auto space-y-1 text-xs">
            {(docsQ.data ?? []).map((d) => <div key={d.id} className="flex justify-between rounded bg-slate-50 px-3 py-2"><span>#{d.id} {val(d, 'display_name')} ({val(d, 'document_type')})</span><span className="font-semibold">{val(d, 'status')}</span></div>)}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input placeholder="Media UUID" value={docForm.mediaId} onChange={(e) => setDocForm((p) => ({ ...p, mediaId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Document type" value={docForm.documentType} onChange={(e) => setDocForm((p) => ({ ...p, documentType: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Display name" value={docForm.displayName} onChange={(e) => setDocForm((p) => ({ ...p, displayName: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!docForm.mediaId || !docForm.displayName || attachDoc.isPending} onClick={() => attachDoc.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Attach document</button>
          </div>
          <div className="flex gap-2 pt-2 border-t">
            <input placeholder="Document ID" value={reviewDocId} onChange={(e) => setReviewDocId(e.target.value)} className="w-28 rounded-lg border px-3 py-2 text-sm" />
            <select value={reviewDocStatus} onChange={(e) => setReviewDocStatus(e.target.value as 'APPROVED' | 'REJECTED')} className="rounded-lg border px-3 py-2 text-sm"><option value="APPROVED">APPROVED</option><option value="REJECTED">REJECTED</option></select>
            <button disabled={!reviewDocId || reviewDoc.isPending} onClick={() => reviewDoc.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Review</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Academic Records & Attendance History</h4>
          <div className="grid gap-2 sm:grid-cols-2">
            <select value={recordForm.academicYearId} onChange={(e) => setRecordForm((p) => ({ ...p, academicYearId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">Academic year</option>{years.map((y) => <option key={y.id} value={y.id}>{val(y, 'name')}</option>)}</select>
            <select value={recordForm.courseId} onChange={(e) => setRecordForm((p) => ({ ...p, courseId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">Course (optional)</option>{courses.map((c) => <option key={c.id} value={c.id}>{val(c, 'name')}</option>)}</select>
            <input placeholder="Title" value={recordForm.title} onChange={(e) => setRecordForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Grade / Score" value={recordForm.grade} onChange={(e) => setRecordForm((p) => ({ ...p, grade: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!recordForm.academicYearId || !recordForm.title || addRecord.isPending} onClick={() => addRecord.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-2">Add academic record</button>
          </div>
          <div className="text-xs text-slate-600">Records: {(acadHistQ.data ?? []).length} Â· Attendance entries: {(attHistQ.data ?? []).length} Â· Correction audits: {(attAuditQ.data ?? []).length}</div>
          {(attAuditQ.data ?? []).length > 0 && (
            <div className="max-h-24 overflow-y-auto space-y-1 text-xs">
              {(attAuditQ.data ?? []).slice(0, 5).map((a) => (
                <div key={a.id} className="rounded bg-amber-50 px-2 py-1">{val(a, 'attendance_date')}: {val(a, 'previous_status')} â†’ {val(a, 'new_status')} Â· {val(a, 'reason')}</div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Student Transfer & History</h4>
          <div className="grid gap-2 sm:grid-cols-2">
            <select value={transferForm.branchId} onChange={(e) => setTransferForm((p) => ({ ...p, branchId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">Target branch</option>{branches.map((b) => <option key={b.id} value={b.id}>{val(b, 'name')}</option>)}</select>
            <select value={transferForm.sectionId} onChange={(e) => setTransferForm((p) => ({ ...p, sectionId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">Target section</option>{sections.map((s) => <option key={s.id} value={s.id}>{val(s, 'name')}</option>)}</select>
            <select value={transferForm.academicYearId} onChange={(e) => setTransferForm((p) => ({ ...p, academicYearId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">Academic year</option>{years.map((y) => <option key={y.id} value={y.id}>{val(y, 'name')}</option>)}</select>
            <input placeholder="Reason" value={transferForm.reason} onChange={(e) => setTransferForm((p) => ({ ...p, reason: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!transferForm.branchId || !transferForm.sectionId || !transferForm.academicYearId || transferStudent.isPending} onClick={() => transferStudent.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-2">Transfer student</button>
          </div>
          <div className="max-h-24 overflow-y-auto space-y-1 text-xs">
            {(transferHistQ.data ?? []).map((t) => <div key={t.id} className="rounded bg-slate-50 px-2 py-1">{val(t, 'from_section')} â†’ {val(t, 'to_section')} ({val(t, 'transferred_on')})</div>)}
          </div>
        </div>
      </div>
    </div>
  );
}
