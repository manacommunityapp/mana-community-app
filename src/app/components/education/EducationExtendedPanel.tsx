import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';

interface Props {
  institutionId: number;
  mode: 'students' | 'attendance' | 'academics' | 'fees' | 'campus' | 'family' | 'ecosystem';
  branches: EducationRecord[];
  students: EducationRecord[];
  courses: EducationRecord[];
  years: EducationRecord[];
}

const val = (r: EducationRecord | undefined, ...keys: string[]) => {
  for (const k of keys) if (r?.[k] !== undefined && r?.[k] !== null && r?.[k] !== '') return String(r[k]);
  return 'â€”';
};

export function EducationExtendedPanel({ institutionId, mode, branches, students, courses, years }: Props) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState('');
  const bid = Number(branches[0]?.id ?? 0);
  const sid = Number(students[0]?.id ?? 0);
  const crs = Number(courses[0]?.id ?? 0);
  const yr = Number(years[0]?.id ?? 0);

  const [enq, setEnq] = useState({ applicantName: '', guardianName: '', phone: '', targetClassName: '' });
  const [meritTitle, setMeritTitle] = useState('');
  const [bulkCsv, setBulkCsv] = useState('');
  const [medForm, setMedForm] = useState({ bloodGroup: '', allergies: '', emergencyNotes: '', doctorName: '' });
  const [preForm, setPreForm] = useState({ mealStatus: 'ATE_ALL', napMinutes: '45', mood: 'HAPPY', activities: '' });
  const [pickupOtpIn, setPickupOtpIn] = useState('');
  const [issuedOtp, setIssuedOtp] = useState('');
  const [leaveForm, setLeaveForm] = useState({ startsOn: '', endsOn: '', reason: '' });
  const [staffAttForm, setStaffAttForm] = useState({ userId: '', status: 'PRESENT' });
  const [coCode, setCoCode] = useState('CO1');
  const [coDesc, setCoDesc] = useState('');
  const [poCode, setPoCode] = useState('PO1');
  const [poDesc, setPoDesc] = useState('');
  const [examId, setExamId] = useState('');
  const [hallForm, setHallForm] = useState({ hallNumber: 'A1', seatNumber: '01' });
  const [revForm, setRevForm] = useState({ reason: '', updatedScore: '' });
  const [revId, setRevId] = useState('');
  const [exportOut, setExportOut] = useState<string>('');
  const [exportIds, setExportIds] = useState({ reportId: '', certId: '', invoiceId: '' });
  const [stopForm, setStopForm] = useState({ routeId: '', stopOrder: '1', stopName: '', monthlyFee: '500' });
  const [ticketForm, setTicketForm] = useState({ subject: '', description: '' });
  const [tutorForm, setTutorForm] = useState({ displayName: '', subjects: '', hourlyRate: '500' });
  const [reviewForm, setReviewForm] = useState({ listingId: '', rating: '5', reviewText: '' });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['education'] });
  const useEducationMutation = (fn: () => Promise<any>, ok: string) =>
    useMutation({ mutationFn: fn, onSuccess: async () => { setMsg(ok); await invalidate(); }, onError: (e: Error) => setMsg(e.message) });

  const enqQ = useQuery({ queryKey: ['education', institutionId, 'enquiries'], queryFn: () => educationService.enquiries(institutionId), enabled: mode === 'students' && institutionId > 0, retry: false });
  const meritQ = useQuery({ queryKey: ['education', institutionId, 'merit-lists'], queryFn: () => educationService.meritLists(institutionId), enabled: mode === 'students' && institutionId > 0, retry: false });
  const medQ = useQuery({ queryKey: ['education', institutionId, 'medical', sid], queryFn: () => educationService.medical(institutionId, sid), enabled: mode === 'students' && sid > 0, retry: false });
  const preQ = useQuery({ queryKey: ['education', institutionId, 'preschool', sid], queryFn: () => educationService.preschoolLogs(institutionId, sid), enabled: mode === 'students' && sid > 0, retry: false });
  const leavesQ = useQuery({ queryKey: ['education', institutionId, 'leaves'], queryFn: () => educationService.leaves(institutionId), enabled: mode === 'attendance' && institutionId > 0, retry: false });
  const staffAttQ = useQuery({ queryKey: ['education', institutionId, 'staff-att'], queryFn: () => educationService.staffAttendance(institutionId), enabled: mode === 'attendance' && institutionId > 0, retry: false });
  const coPoQ = useQuery({ queryKey: ['education', institutionId, 'co-po'], queryFn: () => educationService.coPoMappings(institutionId), enabled: mode === 'academics' && institutionId > 0, retry: false });
  const htQ = useQuery({ queryKey: ['education', institutionId, 'hall-tickets', examId], queryFn: () => educationService.hallTickets(institutionId, Number(examId)), enabled: mode === 'academics' && !!examId && institutionId > 0, retry: false });
  const revQ = useQuery({ queryKey: ['education', institutionId, 'reeval', examId], queryFn: () => educationService.reevaluations(institutionId, Number(examId)), enabled: mode === 'academics' && !!examId && institutionId > 0, retry: false });
  const stopsQ = useQuery({ queryKey: ['education', institutionId, 'stops', stopForm.routeId], queryFn: () => educationService.transportStops(institutionId, Number(stopForm.routeId)), enabled: mode === 'campus' && !!stopForm.routeId && institutionId > 0, retry: false });
  const ticketsQ = useQuery({ queryKey: ['education', institutionId, 'tickets'], queryFn: () => educationService.tickets(institutionId), enabled: mode === 'family' && institutionId > 0, retry: false });
  const tutorsQ = useQuery({ queryKey: ['education', 'tutors'], queryFn: () => educationService.tutors(), enabled: mode === 'ecosystem', retry: false });

  const createEnq = useEducationMutation(() => educationService.createEnquiry(institutionId, { branchId: bid, ...(yr ? { academicYearId: yr } : {}), ...enq }), 'Admission enquiry logged.');
  const createMerit = useEducationMutation(() => educationService.createMeritList(institutionId, { branchId: bid, academicYearId: yr, title: meritTitle, cutoffScore: 60, published: true }), 'Merit list created.');
  const runBulk = useEducationMutation(() => {
    const lines = bulkCsv.split('\n').map((l) => l.trim()).filter(Boolean);
    const rows = lines.map((l) => {
      const [admissionNumber, givenName, familyName = ''] = l.split(',').map((s) => s.trim());
      return { branchId: bid, admissionNumber, givenName, familyName };
    });
    return educationService.bulkImportStudents(institutionId, rows);
  }, 'Students bulk-imported.');
  const saveMed = useEducationMutation(() => educationService.upsertMedical(institutionId, sid, medForm), 'Medical record saved.');
  const addPre = useEducationMutation(() => educationService.logPreschool(institutionId, sid, { ...preForm, napMinutes: Number(preForm.napMinutes || 0) }), 'Pre-school daily log saved.');
  const genOtp = useMutation({
    mutationFn: () => educationService.issuePickupOtp(institutionId, sid),
    onSuccess: (r) => { setIssuedOtp(String(r.otp ?? '')); setMsg('Pickup OTP issued (30 min).'); },
    onError: (e: Error) => setMsg(e.message),
  });
  const checkOtp = useEducationMutation(() => educationService.verifyPickupOtp(institutionId, sid, pickupOtpIn), 'Guardian pickup verified.');

  const submitLeave = useEducationMutation(() => educationService.createLeave(institutionId, leaveForm), 'Leave request submitted.');
  const markStaffAtt = useEducationMutation(() => educationService.recordStaffAttendance(institutionId, { userId: Number(staffAttForm.userId), status: staffAttForm.status }), 'Staff attendance recorded.');

  const addCo = useEducationMutation(() => educationService.createCourseOutcome(institutionId, crs, { code: coCode, description: coDesc }), 'Course Outcome added.');
  const addPo = useEducationMutation(() => educationService.createProgramOutcome(institutionId, { code: poCode, description: poDesc }), 'Program Outcome added.');
  const addHall = useEducationMutation(() => educationService.issueHallTicket(institutionId, Number(examId), { studentId: sid, ...hallForm }), 'Hall ticket issued.');
  const reqRev = useEducationMutation(() => educationService.requestReevaluation(institutionId, Number(examId), { studentId: sid, requestType: 'REVALUATION', reason: revForm.reason }), 'Re-evaluation requested.');
  const compRev = useEducationMutation(() => educationService.reviewReevaluation(institutionId, Number(revId), { status: 'COMPLETED', ...(revForm.updatedScore ? { updatedScore: Number(revForm.updatedScore) } : {}) }), 'Re-evaluation completed & marks updated.');

  const exportRc = useMutation({ mutationFn: () => educationService.exportReportCard(institutionId, sid, Number(exportIds.reportId)), onSuccess: (r) => setExportOut(JSON.stringify(r, null, 2)), onError: (e: Error) => setMsg(e.message) });
  const exportCert = useMutation({ mutationFn: () => educationService.exportCertificate(institutionId, Number(exportIds.certId)), onSuccess: (r) => setExportOut(JSON.stringify(r, null, 2)), onError: (e: Error) => setMsg(e.message) });
  const exportReceipt = useMutation({ mutationFn: () => educationService.invoiceReceipt(institutionId, Number(exportIds.invoiceId)), onSuccess: (r) => setExportOut(JSON.stringify(r, null, 2)), onError: (e: Error) => setMsg(e.message) });
  const genCampusDues = useEducationMutation(() => educationService.generateCampusDues(institutionId, 10), 'Overdue library fine invoices generated.');

  const addStop = useEducationMutation(() => educationService.addTransportStop(institutionId, Number(stopForm.routeId), { stopOrder: Number(stopForm.stopOrder), stopName: stopForm.stopName, monthlyFee: Number(stopForm.monthlyFee) }), 'Route stop added.');
  const addTicket = useEducationMutation(() => educationService.createTicket(institutionId, ticketForm), 'Support ticket logged.');
  const addTutor = useEducationMutation(() => educationService.createTutor(institutionId, { ...tutorForm, hourlyRate: Number(tutorForm.hourlyRate) }), 'Tutor profile published.');
  const addReview = useEducationMutation(() => educationService.reviewMarketplaceListing(Number(reviewForm.listingId), { rating: Number(reviewForm.rating), reviewText: reviewForm.reviewText }), 'Listing review saved.');

  return (
    <div className="mt-6 space-y-4">
      {msg && <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-900">{msg}</div>}

      {mode === 'students' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Admissions CRM ({(enqQ.data ?? []).length}) & Merit Lists ({(meritQ.data ?? []).length})</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              <input placeholder="Applicant name" value={enq.applicantName} onChange={(e) => setEnq((p) => ({ ...p, applicantName: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Guardian phone" value={enq.phone} onChange={(e) => setEnq((p) => ({ ...p, phone: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!bid || !enq.applicantName} onClick={() => createEnq.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Add enquiry</button>
            </div>
            <div className="flex gap-2 border-t pt-2">
              <input placeholder="Merit list title" value={meritTitle} onChange={(e) => setMeritTitle(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!bid || !yr || !meritTitle} onClick={() => createMerit.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Publish merit list</button>
            </div>
            <textarea rows={2} placeholder="Bulk CSV: ADM101,Asha,Rao (one per line)" value={bulkCsv} onChange={(e) => setBulkCsv(e.target.value)} className="w-full rounded-lg border p-2 text-xs" />
            <button disabled={!bid || !bulkCsv.trim()} onClick={() => runBulk.mutate()} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Bulk import students</button>
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Medical Record, Pre-School Log ({(preQ.data ?? []).length}) & Pickup OTP</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              <input placeholder={`Blood (${val(medQ.data, 'blood_group')})`} value={medForm.bloodGroup} onChange={(e) => setMedForm((p) => ({ ...p, bloodGroup: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Allergies" value={medForm.allergies} onChange={(e) => setMedForm((p) => ({ ...p, allergies: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!sid} onClick={() => saveMed.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Save medical</button>
            </div>
            <div className="grid gap-2 sm:grid-cols-3 border-t pt-2">
              <input placeholder="Meal status" value={preForm.mealStatus} onChange={(e) => setPreForm((p) => ({ ...p, mealStatus: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Activities" value={preForm.activities} onChange={(e) => setPreForm((p) => ({ ...p, activities: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!sid} onClick={() => addPre.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Log day sheet</button>
            </div>
            <div className="flex flex-wrap gap-2 border-t pt-2">
              <button disabled={!sid} onClick={() => genOtp.mutate()} className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white">Issue pickup OTP</button>
              <input placeholder="Verify 6-digit OTP" value={pickupOtpIn} onChange={(e) => setPickupOtpIn(e.target.value)} className="w-36 rounded-lg border px-3 py-1.5 text-xs" />
              <button disabled={!sid || !pickupOtpIn} onClick={() => checkOtp.mutate()} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Verify</button>
              {issuedOtp && <span className="text-xs font-bold text-emerald-700">OTP: {issuedOtp}</span>}
            </div>
          </div>
        </div>
      )}

      {mode === 'attendance' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Leave Requests ({(leavesQ.data ?? []).length})</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              <input type="date" value={leaveForm.startsOn} onChange={(e) => setLeaveForm((p) => ({ ...p, startsOn: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input type="date" value={leaveForm.endsOn} onChange={(e) => setLeaveForm((p) => ({ ...p, endsOn: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Reason" value={leaveForm.reason} onChange={(e) => setLeaveForm((p) => ({ ...p, reason: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!leaveForm.startsOn || !leaveForm.endsOn || !leaveForm.reason} onClick={() => submitLeave.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-3">Submit leave request</button>
            </div>
          </div>
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Staff Attendance ({(staffAttQ.data ?? []).length})</h4>
            <div className="flex gap-2">
              <input placeholder="Staff user ID" value={staffAttForm.userId} onChange={(e) => setStaffAttForm((p) => ({ ...p, userId: e.target.value }))} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
              <select value={staffAttForm.status} onChange={(e) => setStaffAttForm((p) => ({ ...p, status: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="PRESENT">PRESENT</option><option value="ABSENT">ABSENT</option><option value="LATE">LATE</option><option value="ON_LEAVE">ON_LEAVE</option></select>
              <button disabled={!staffAttForm.userId} onClick={() => markStaffAtt.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Mark staff</button>
            </div>
          </div>
        </div>
      )}

      {mode === 'academics' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Higher-Ed OBE (CO-PO Mappings: {(coPoQ.data ?? []).length})</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              <input placeholder="CO Code" value={coCode} onChange={(e) => setCoCode(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Course Outcome description" value={coDesc} onChange={(e) => setCoDesc(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!crs || !coDesc} onClick={() => addCo.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Add CO</button>
              <input placeholder="PO Code" value={poCode} onChange={(e) => setPoCode(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Program Outcome description" value={poDesc} onChange={(e) => setPoDesc(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!poDesc} onClick={() => addPo.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Add PO</button>
            </div>
          </div>
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Hall Tickets ({(htQ.data ?? []).length}), Re-evaluation ({(revQ.data ?? []).length}) & Print Exports</h4>
            <div className="grid gap-2 sm:grid-cols-4">
              <input placeholder="Exam ID" value={examId} onChange={(e) => setExamId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Hall #" value={hallForm.hallNumber} onChange={(e) => setHallForm((p) => ({ ...p, hallNumber: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Seat #" value={hallForm.seatNumber} onChange={(e) => setHallForm((p) => ({ ...p, seatNumber: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!examId || !sid} onClick={() => addHall.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">Issue ticket</button>
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              <input placeholder="Re-eval reason" value={revForm.reason} onChange={(e) => setRevForm((p) => ({ ...p, reason: e.target.value }))} className="rounded-lg border px-3 py-2 text-xs" />
              <button disabled={!examId || !sid || !revForm.reason} onClick={() => reqRev.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Request re-eval</button>
              <input placeholder="Rev ID / Score" value={revId} onChange={(e) => setRevId(e.target.value)} className="rounded-lg border px-3 py-2 text-xs" />
              <button disabled={!revId} onClick={() => compRev.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Complete</button>
            </div>
            <div className="flex flex-wrap gap-2 border-t pt-2">
              <input placeholder="Report ID" value={exportIds.reportId} onChange={(e) => setExportIds((p) => ({ ...p, reportId: e.target.value }))} className="w-24 rounded-lg border px-2 py-1 text-xs" />
              <button disabled={!exportIds.reportId || !sid} onClick={() => exportRc.mutate()} className="rounded-lg border px-2.5 py-1 text-xs font-semibold">Export Report</button>
              <input placeholder="Cert ID" value={exportIds.certId} onChange={(e) => setExportIds((p) => ({ ...p, certId: e.target.value }))} className="w-24 rounded-lg border px-2 py-1 text-xs" />
              <button disabled={!exportIds.certId} onClick={() => exportCert.mutate()} className="rounded-lg border px-2.5 py-1 text-xs font-semibold">Export Cert</button>
            </div>
            {exportOut && <pre className="max-h-28 overflow-auto rounded bg-slate-50 p-2 text-[11px]">{exportOut}</pre>}
          </div>
        </div>
      )}

      {mode === 'fees' && (
        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Campus Overdue Fine Automation & Printable Fee Receipt</h4>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => genCampusDues.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">Generate overdue library fine invoices</button>
            <input placeholder="Fee Invoice ID" value={exportIds.invoiceId} onChange={(e) => setExportIds((p) => ({ ...p, invoiceId: e.target.value }))} className="w-32 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!exportIds.invoiceId} onClick={() => exportReceipt.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Load printable receipt</button>
          </div>
          {exportOut && <pre className="max-h-32 overflow-auto rounded bg-slate-50 p-2 text-[11px]">{exportOut}</pre>}
        </div>
      )}

      {mode === 'campus' && (
        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h4 className="font-bold">Route Stops ({(stopsQ.data ?? []).length})</h4>
          <div className="grid gap-2 sm:grid-cols-4">
            <input placeholder="Route ID" value={stopForm.routeId} onChange={(e) => setStopForm((p) => ({ ...p, routeId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Stop name" value={stopForm.stopName} onChange={(e) => setStopForm((p) => ({ ...p, stopName: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Monthly fee" value={stopForm.monthlyFee} onChange={(e) => setStopForm((p) => ({ ...p, monthlyFee: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!stopForm.routeId || !stopForm.stopName} onClick={() => addStop.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Add stop</button>
          </div>
        </div>
      )}

      {mode === 'family' && (
        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h4 className="font-bold">Institution Support & Helpdesk Tickets ({(ticketsQ.data ?? []).length})</h4>
          <div className="grid gap-2 sm:grid-cols-3">
            <input placeholder="Ticket subject" value={ticketForm.subject} onChange={(e) => setTicketForm((p) => ({ ...p, subject: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Issue description" value={ticketForm.description} onChange={(e) => setTicketForm((p) => ({ ...p, description: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!institutionId || !ticketForm.subject || !ticketForm.description} onClick={() => addTicket.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Raise ticket</button>
          </div>
        </div>
      )}

      {mode === 'ecosystem' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Tutor & Coaching Discovery ({(tutorsQ.data ?? []).length})</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              <input placeholder="Tutor name" value={tutorForm.displayName} onChange={(e) => setTutorForm((p) => ({ ...p, displayName: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Subjects (Math, Physics)" value={tutorForm.subjects} onChange={(e) => setTutorForm((p) => ({ ...p, subjects: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!institutionId || !tutorForm.displayName || !tutorForm.subjects} onClick={() => addTutor.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">List tutor</button>
            </div>
            {(tutorsQ.data ?? []).slice(0, 4).map((t) => <div key={t.id} className="rounded bg-slate-50 px-3 py-1.5 text-xs">{val(t, 'display_name')} Â· {val(t, 'subjects')} Â· â‚¹{val(t, 'hourly_rate')}/hr</div>)}
          </div>
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Marketplace Vendor & Listing Reviews</h4>
            <div className="grid gap-2 sm:grid-cols-4">
              <input placeholder="Listing ID" value={reviewForm.listingId} onChange={(e) => setReviewForm((p) => ({ ...p, listingId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Rating 1-5" value={reviewForm.rating} onChange={(e) => setReviewForm((p) => ({ ...p, rating: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Review note" value={reviewForm.reviewText} onChange={(e) => setReviewForm((p) => ({ ...p, reviewText: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!reviewForm.listingId} onClick={() => addReview.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Post review</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
