import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';

interface Props {
  institutionId: number;
  mode: 'students' | 'attendance' | 'academics' | 'fees' | 'family' | 'ecosystem';
  branches: EducationRecord[];
  students: EducationRecord[];
  courses: EducationRecord[];
  years: EducationRecord[];
  sections: EducationRecord[];
}

const val = (r: EducationRecord | undefined, ...keys: string[]) => {
  for (const k of keys) if (r?.[k] !== undefined && r?.[k] !== null && r?.[k] !== '') return String(r[k]);
  return 'â€”';
};

export function EducationEnhancementsPanel({ institutionId, mode, branches, students, courses, years, sections }: Props) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [msg, setMsg] = useState('');
  const bid = Number(branches[0]?.id ?? 0);
  const sid = Number(students[0]?.id ?? 0);
  const crs = Number(courses[0]?.id ?? 0);
  const yr = Number(years[0]?.id ?? 0);
  const sec = Number(sections[0]?.id ?? 0);

  const [safety, setSafety] = useState({ directoryVisible: false, photoReleaseConsent: false, liveTransportTrackingShared: true, requirePickupOtp: true, emergencyMedicalShare: true });
  const [delegateForm, setDelegateForm] = useState({ delegateName: '', phone: '', relationship: 'AUNT' });
  const [subQuery, setSubQuery] = useState({ dayOfWeek: '1', startsAt: '09:00:00', endsAt: '10:00:00', substitutionDate: new Date().toISOString().slice(0, 10) });
  const [subAssign, setSubAssign] = useState({ timetableEntryId: '', substituteTeacherUserId: '', notes: '' });
  const [draftTopic, setDraftTopic] = useState('');
  const [draftResult, setDraftResult] = useState('');
  const [pdfIds, setPdfIds] = useState({ reportId: '', certId: '', hallTicketId: '', invoiceId: '' });
  const [recPlan, setRecPlan] = useState({ chargeType: 'TRANSPORT', name: 'Monthly Bus Fee', amount: '1500' });
  const [billingPeriod, setBillingPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [dunning, setDunning] = useState({ name: '7-Day Overdue Rule', graceDays: '7', lateFeeFlat: '100', lateFeePercent: '2' });
  const [mentorForm, setMentorForm] = useState({ alumniProfileId: '', topic: '', scheduledAt: '2026-12-10T10:00:00Z' });
  const [endowForm, setEndowForm] = useState({ title: '', description: '', goalAmount: '500000' });
  const [pledgeForm, setPledgeForm] = useState({ campaignId: '', amount: '5000', message: '' });
  const [sportBridgeForm, setSportBridgeForm] = useState({ name: '', sportsTournamentId: '', division: 'INTER_SCHOOL', eventDateStart: new Date().toISOString().slice(0, 10) });
  const [eventBridgeForm, setEventBridgeForm] = useState({ title: '', eventId: '', eventCategory: 'ANNUAL_DAY', startDate: new Date().toISOString().slice(0, 10), venue: '' });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['education'] });
  const useEducationMutation = (fn: () => Promise<any>, ok: string) =>
    useMutation({ mutationFn: fn, onSuccess: async () => { setMsg(ok); await invalidate(); }, onError: (e: Error) => setMsg(e.message) });

  const safetyQ = useQuery({ queryKey: ['education', institutionId, 'safety', sid], queryFn: () => educationService.safetyControls(institutionId, sid), enabled: (mode === 'students' || mode === 'family') && sid > 0, retry: false });
  const delegatesQ = useQuery({ queryKey: ['education', institutionId, 'delegates', sid], queryFn: () => educationService.pickupDelegates(institutionId, sid), enabled: (mode === 'students' || mode === 'family') && sid > 0, retry: false });
  const subsQ = useQuery({ queryKey: ['education', institutionId, 'substitutions'], queryFn: () => educationService.substitutions(institutionId), enabled: mode === 'attendance' && institutionId > 0, retry: false });
  const candQ = useQuery({
    queryKey: ['education', institutionId, 'sub-cands', subQuery],
    queryFn: () => educationService.substitutionCandidates(institutionId, { dayOfWeek: Number(subQuery.dayOfWeek || 1), startsAt: subQuery.startsAt, endsAt: subQuery.endsAt, substitutionDate: subQuery.substitutionDate }),
    enabled: mode === 'attendance' && institutionId > 0 && !!subQuery.substitutionDate,
    retry: false,
  });
  const plansQ = useQuery({ queryKey: ['education', institutionId, 'rec-plans'], queryFn: () => educationService.recurringPlans(institutionId), enabled: mode === 'fees' && institutionId > 0, retry: false });
  const dunningQ = useQuery({ queryKey: ['education', institutionId, 'dunning-rules'], queryFn: () => educationService.dunningRules(institutionId), enabled: mode === 'fees' && institutionId > 0, retry: false });
  const mentorsQ = useQuery({ queryKey: ['education', institutionId, 'mentorships'], queryFn: () => educationService.mentorships(institutionId), enabled: mode === 'ecosystem' && institutionId > 0, retry: false });
  const endowQ = useQuery({ queryKey: ['education', 'public-endowments'], queryFn: () => educationService.publicEndowments(), enabled: mode === 'ecosystem', retry: false });
  const bridgedSportsQ = useQuery({ queryKey: ['education', institutionId, 'bridged-sports'], queryFn: () => educationService.bridgedSportsTournaments(institutionId), enabled: mode === 'ecosystem' && institutionId > 0, retry: false });
  const bridgedEventsQ = useQuery({ queryKey: ['education', institutionId, 'bridged-events'], queryFn: () => educationService.bridgedCommunityEvents(institutionId), enabled: mode === 'ecosystem' && institutionId > 0, retry: false });

  const saveSafety = useEducationMutation(() => educationService.upsertSafetyControls(institutionId, sid, safety), 'Minor safety & OTP consent settings updated.');
  const addDelegate = useEducationMutation(() => educationService.addPickupDelegate(institutionId, sid, delegateForm), 'Authorized pickup delegate added.');
  const removeDelegate = useMutation({ mutationFn: (did: number) => educationService.revokePickupDelegate(institutionId, sid, did), onSuccess: async () => { setMsg('Delegate revoked.'); await invalidate(); } });
  const assignSub = useEducationMutation(() => educationService.assignSubstitution(institutionId, { timetableEntryId: Number(subAssign.timetableEntryId), substituteTeacherUserId: Number(subAssign.substituteTeacherUserId), substitutionDate: subQuery.substitutionDate, notes: subAssign.notes }), 'Substitute teacher assigned.');
  const runDraftMcq = useMutation({
    mutationFn: () => educationService.draftMcqs(institutionId, crs, { topic: draftTopic, count: 3, difficulty: 'MEDIUM', autoSave: true }),
    onSuccess: async (r) => { setDraftResult(JSON.stringify(r, null, 2)); setMsg(`MCQs drafted (${r.generationMode}) and saved.`); await invalidate(); },
    onError: (e: Error) => setMsg(e.message),
  });
  const runDraftLp = useMutation({
    mutationFn: () => educationService.draftLessonPlan(institutionId, crs, { topic: draftTopic, branchId: bid, sectionId: sec, academicYearId: yr, lessonDate: new Date().toISOString().slice(0, 10), autoSave: true }),
    onSuccess: async (r) => { setDraftResult(JSON.stringify(r, null, 2)); setMsg(`Lesson plan drafted (${r.generationMode}) and saved.`); await invalidate(); },
    onError: (e: Error) => setMsg(e.message),
  });
  const dlReport = useEducationMutation(() => educationService.downloadReportCardPdf(institutionId, sid, Number(pdfIds.reportId)), 'Report card PDF downloaded.');
  const dlCert = useEducationMutation(() => educationService.downloadCertificatePdf(institutionId, sid, Number(pdfIds.certId)), 'Certificate PDF downloaded.');
  const dlHt = useEducationMutation(() => educationService.downloadHallTicketPdf(institutionId, Number(pdfIds.hallTicketId)), 'Hall ticket PDF downloaded.');
  const dlInv = useEducationMutation(() => educationService.downloadInvoicePdf(institutionId, Number(pdfIds.invoiceId)), 'Fee receipt PDF downloaded.');
  const addRecPlan = useEducationMutation(() => educationService.createRecurringPlan(institutionId, { ...recPlan, amount: Number(recPlan.amount || 0), ...(bid ? { branchId: bid } : {}) }), 'Recurring hostel/mess/transport plan created.');
  const runRecBilling = useEducationMutation(() => educationService.generateRecurringBilling(institutionId, { billingPeriod }), 'Recurring hostel/mess/transport invoices generated.');
  const addDunning = useEducationMutation(() => educationService.createDunningRule(institutionId, { name: dunning.name, graceDays: Number(dunning.graceDays || 7), lateFeeFlat: Number(dunning.lateFeeFlat || 0), lateFeePercent: Number(dunning.lateFeePercent || 0) }), 'Overdue dunning rule saved.');
  const execDunning = useEducationMutation(() => educationService.runDunning(institutionId), 'Overdue dunning executed and parent notices queued.');
  const bookMentor = useEducationMutation(() => educationService.requestMentorship(institutionId, Number(mentorForm.alumniProfileId), { topic: mentorForm.topic, scheduledAt: mentorForm.scheduledAt }), 'Mentorship session requested.');
  const addEndow = useEducationMutation(() => educationService.createEndowment(institutionId, { title: endowForm.title, description: endowForm.description, goalAmount: Number(endowForm.goalAmount || 0) }), 'Endowment campaign created.');
  const pledge = useEducationMutation(() => educationService.pledgeEndowment(Number(pledgeForm.campaignId), { amount: Number(pledgeForm.amount || 0), message: pledgeForm.message }), 'Endowment pledge recorded.');
  const bridgeSport = useEducationMutation(() => educationService.linkOrCreateSportsTournament(institutionId, {
    ...(sportBridgeForm.sportsTournamentId ? { sportsTournamentId: Number(sportBridgeForm.sportsTournamentId) } : { name: sportBridgeForm.name, eventDateStart: sportBridgeForm.eventDateStart }),
    division: sportBridgeForm.division,
    visibility: 'NETWORK',
  }), 'Bridged with Mana Sports tournament.');
  const unlinkSport = useMutation({ mutationFn: (linkId: number) => educationService.unlinkSportsTournament(institutionId, linkId), onSuccess: async () => { setMsg('Unlinked Mana Sports tournament.'); await invalidate(); } });
  const bridgeEvent = useEducationMutation(() => educationService.linkOrCreateCommunityEvent(institutionId, {
    ...(eventBridgeForm.eventId ? { eventId: Number(eventBridgeForm.eventId) } : { title: eventBridgeForm.title, startDate: eventBridgeForm.startDate, venue: eventBridgeForm.venue }),
    eventCategory: eventBridgeForm.eventCategory,
    visibility: 'INSTITUTION',
  }), 'Bridged with Mana Events & Ticketing.');
  const unlinkEvent = useMutation({ mutationFn: (linkId: number) => educationService.unlinkCommunityEvent(institutionId, linkId), onSuccess: async () => { setMsg('Unlinked Mana Event.'); await invalidate(); } });

  return (
    <div className="mt-4 space-y-4">
      {msg && <div className="rounded-xl bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800">{msg}</div>}

      {(mode === 'students' || mode === 'family') && sid > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Minor-Safety & Privacy Consent Controls</h4>
            <p className="text-xs text-slate-500">Current: Pickup OTP {String(safetyQ.data?.require_pickup_otp ?? true)} Â· Directory {String(safetyQ.data?.directory_visible ?? false)} Â· Photo release {String(safetyQ.data?.photo_release_consent ?? false)}</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {([['directoryVisible', 'Directory visible'], ['photoReleaseConsent', 'Photo release'], ['liveTransportTrackingShared', 'Live bus tracking'], ['requirePickupOtp', 'Require pickup OTP'], ['emergencyMedicalShare', 'Emergency medical share']] as const).map(([k, label]) => (
                <label key={k} className="flex items-center gap-2 rounded bg-slate-50 px-2 py-1.5">
                  <input type="checkbox" checked={safety[k]} onChange={(e) => setSafety((p) => ({ ...p, [k]: e.target.checked }))} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <button onClick={() => saveSafety.mutate()} className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white">Save safety preferences</button>
          </div>
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Authorized Pickup Delegates ({(delegatesQ.data ?? []).length})</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              <input placeholder="Delegate name" value={delegateForm.delegateName} onChange={(e) => setDelegateForm((p) => ({ ...p, delegateName: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <input placeholder="Phone" value={delegateForm.phone} onChange={(e) => setDelegateForm((p) => ({ ...p, phone: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <button disabled={!delegateForm.delegateName || !delegateForm.phone} onClick={() => addDelegate.mutate()} className="rounded-lg border px-2 py-1.5 text-xs font-semibold">Add delegate</button>
            </div>
            {(delegatesQ.data ?? []).slice(0, 3).map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded bg-slate-50 px-3 py-1 text-xs">
                <span>{val(d, 'delegate_name')} Â· {val(d, 'relationship')} Â· {val(d, 'phone')}</span>
                <button onClick={() => removeDelegate.mutate(Number(d.id))} className="text-rose-700 font-semibold">Revoke</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === 'attendance' && (
        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Substitute-Teacher Swap Finder ({(candQ.data ?? []).length} free Â· {(subsQ.data ?? []).length} assigned)</h4>
          <div className="grid gap-2 sm:grid-cols-4">
            <input placeholder="Day (1-7)" value={subQuery.dayOfWeek} onChange={(e) => setSubQuery((p) => ({ ...p, dayOfWeek: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
            <input placeholder="Starts (HH:mm:ss)" value={subQuery.startsAt} onChange={(e) => setSubQuery((p) => ({ ...p, startsAt: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
            <input placeholder="Ends (HH:mm:ss)" value={subQuery.endsAt} onChange={(e) => setSubQuery((p) => ({ ...p, endsAt: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
            <input placeholder="Date (YYYY-MM-DD)" value={subQuery.substitutionDate} onChange={(e) => setSubQuery((p) => ({ ...p, substitutionDate: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
          </div>
          <div className="grid gap-2 sm:grid-cols-4">
            <input placeholder="Timetable Entry ID" value={subAssign.timetableEntryId} onChange={(e) => setSubAssign((p) => ({ ...p, timetableEntryId: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
            <input placeholder="Substitute Teacher User ID" value={subAssign.substituteTeacherUserId} onChange={(e) => setSubAssign((p) => ({ ...p, substituteTeacherUserId: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
            <input placeholder="Notes" value={subAssign.notes} onChange={(e) => setSubAssign((p) => ({ ...p, notes: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
            <button disabled={!subAssign.timetableEntryId || !subAssign.substituteTeacherUserId} onClick={() => assignSub.mutate()} className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white">Assign substitute</button>
          </div>
          {(candQ.data ?? []).length > 0 && <div className="text-xs text-slate-600">Free teachers: {(candQ.data ?? []).map((c) => `${val(c, 'full_name', 'email')} (#${c.user_id})`).join(', ')}</div>}
        </div>
      )}

      {mode === 'academics' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">AI / Syllabus-Assisted MCQ & Lesson-Plan Drafter</h4>
            <div className="flex flex-wrap gap-2">
              <input placeholder="Topic (e.g. Quadratic Equations)" value={draftTopic} onChange={(e) => setDraftTopic(e.target.value)} className="min-w-0 flex-1 rounded-lg border px-3 py-1.5 text-xs" />
              <button disabled={!crs || !draftTopic} onClick={() => runDraftMcq.mutate()} className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white">Draft & Save MCQs</button>
              <button disabled={!crs || !draftTopic || !sec || !yr || !bid} onClick={() => runDraftLp.mutate()} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Draft Lesson Plan</button>
            </div>
            {draftResult && <pre className="max-h-32 overflow-auto rounded bg-slate-50 p-2 text-[11px]">{draftResult}</pre>}
          </div>
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Official PDF Downloads (Report Card, Certificate, Hall Ticket)</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              <input placeholder="Report ID" value={pdfIds.reportId} onChange={(e) => setPdfIds((p) => ({ ...p, reportId: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <input placeholder="Cert ID" value={pdfIds.certId} onChange={(e) => setPdfIds((p) => ({ ...p, certId: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <input placeholder="Hall Ticket ID" value={pdfIds.hallTicketId} onChange={(e) => setPdfIds((p) => ({ ...p, hallTicketId: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
            </div>
            <div className="flex flex-wrap gap-2">
              <button disabled={!sid || !pdfIds.reportId} onClick={() => dlReport.mutate()} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Report Card PDF</button>
              <button disabled={!sid || !pdfIds.certId} onClick={() => dlCert.mutate()} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Certificate PDF</button>
              <button disabled={!pdfIds.hallTicketId} onClick={() => dlHt.mutate()} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Hall Ticket PDF</button>
            </div>
          </div>
        </div>
      )}

      {mode === 'fees' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Automated Hostel / Mess / Transport / Canteen Billing ({(plansQ.data ?? []).length} plans)</h4>
            <div className="grid gap-2 sm:grid-cols-4">
              <select value={recPlan.chargeType} onChange={(e) => setRecPlan((p) => ({ ...p, chargeType: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs"><option value="TRANSPORT">TRANSPORT</option><option value="HOSTEL">HOSTEL</option><option value="MESS">MESS</option><option value="CANTEEN">CANTEEN</option></select>
              <input placeholder="Plan name" value={recPlan.name} onChange={(e) => setRecPlan((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <input placeholder="Amount" value={recPlan.amount} onChange={(e) => setRecPlan((p) => ({ ...p, amount: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <button onClick={() => addRecPlan.mutate()} className="rounded-lg border px-2 py-1.5 text-xs font-semibold">Add plan</button>
            </div>
            <div className="flex gap-2">
              <input placeholder="Billing Period (YYYY-MM)" value={billingPeriod} onChange={(e) => setBillingPeriod(e.target.value)} className="rounded-lg border px-2 py-1.5 text-xs" />
              <button onClick={() => runRecBilling.mutate()} className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white">Generate period invoices</button>
            </div>
          </div>
          <div className="rounded-xl border bg-white p-4 space-y-2">
            <h4 className="font-bold">Overdue Dunning Rules ({(dunningQ.data ?? []).length}) & Fee Receipt PDF</h4>
            <div className="grid gap-2 sm:grid-cols-4">
              <input placeholder="Rule name" value={dunning.name} onChange={(e) => setDunning((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <input placeholder="Grace days" value={dunning.graceDays} onChange={(e) => setDunning((p) => ({ ...p, graceDays: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <input placeholder="Flat fee" value={dunning.lateFeeFlat} onChange={(e) => setDunning((p) => ({ ...p, lateFeeFlat: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <button onClick={() => addDunning.mutate()} className="rounded-lg border px-2 py-1.5 text-xs font-semibold">Save rule</button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => execDunning.mutate()} className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white">Run Overdue Dunning</button>
              <input placeholder="Fee Invoice ID" value={pdfIds.invoiceId} onChange={(e) => setPdfIds((p) => ({ ...p, invoiceId: e.target.value }))} className="w-28 rounded-lg border px-2 py-1.5 text-xs" />
              <button disabled={!pdfIds.invoiceId} onClick={() => dlInv.mutate()} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Receipt PDF</button>
            </div>
          </div>
        </div>
      )}

      {mode === 'ecosystem' && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border bg-white p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-bold">Mana Sports Bridge ({(bridgedSportsQ.data ?? []).length} tournaments)</h4>
                <button onClick={() => navigate('/sports')} className="text-xs font-semibold text-blue-700 underline">Open Mana Sports â†’</button>
              </div>
              <p className="text-xs text-slate-500">Create or link an inter-school / inter-college tournament directly inside Mana Sports (fixtures, live scoring, leaderboards, venues, sponsors).</p>
              <div className="grid gap-2 sm:grid-cols-4">
                <input placeholder="New tournament name" value={sportBridgeForm.name} onChange={(e) => setSportBridgeForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                <input placeholder="Or existing ID" value={sportBridgeForm.sportsTournamentId} onChange={(e) => setSportBridgeForm((p) => ({ ...p, sportsTournamentId: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                <select value={sportBridgeForm.division} onChange={(e) => setSportBridgeForm((p) => ({ ...p, division: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs"><option value="INTER_SCHOOL">INTER_SCHOOL</option><option value="INTER_COLLEGE">INTER_COLLEGE</option><option value="SCHOOL">SCHOOL</option><option value="COLLEGE">COLLEGE</option><option value="OPEN">OPEN</option></select>
                <button disabled={!institutionId || (!sportBridgeForm.name && !sportBridgeForm.sportsTournamentId)} onClick={() => bridgeSport.mutate()} className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white">Create / Link</button>
              </div>
              {(bridgedSportsQ.data ?? []).slice(0, 4).map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded bg-slate-50 px-3 py-1.5 text-xs">
                  <span><strong>{val(t, 'tournament_name')}</strong> Â· {val(t, 'division')} Â· {val(t, 'sports_events_count')} events</span>
                  <div className="flex gap-2">
                    <button onClick={() => navigate('/sports')} className="font-semibold text-blue-700">Manage</button>
                    <button onClick={() => unlinkSport.mutate(Number(t.id))} className="font-semibold text-rose-700">Unlink</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-xl border bg-white p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-bold">Mana Events & Ticketing Bridge ({(bridgedEventsQ.data ?? []).length})</h4>
                <button onClick={() => navigate('/events')} className="text-xs font-semibold text-blue-700 underline">Open Mana Events â†’</button>
              </div>
              <p className="text-xs text-slate-500">Launch Annual Days, Cultural Fests, or Science Expos in Mana Events with built-in ticketing, sponsors, budgets, and gallery.</p>
              <div className="grid gap-2 sm:grid-cols-4">
                <input placeholder="Event title" value={eventBridgeForm.title} onChange={(e) => setEventBridgeForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                <input placeholder="Or existing Event ID" value={eventBridgeForm.eventId} onChange={(e) => setEventBridgeForm((p) => ({ ...p, eventId: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                <select value={eventBridgeForm.eventCategory} onChange={(e) => setEventBridgeForm((p) => ({ ...p, eventCategory: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs"><option value="ANNUAL_DAY">ANNUAL_DAY</option><option value="CULTURAL_FEST">CULTURAL_FEST</option><option value="SPORTS_DAY">SPORTS_DAY</option><option value="CONVOCATION">CONVOCATION</option><option value="SCIENCE_EXPO">SCIENCE_EXPO</option><option value="ALUMNI_MEET">ALUMNI_MEET</option></select>
                <button disabled={!institutionId || (!eventBridgeForm.title && !eventBridgeForm.eventId)} onClick={() => bridgeEvent.mutate()} className="rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white">Create / Link</button>
              </div>
              {(bridgedEventsQ.data ?? []).slice(0, 4).map((ev) => (
                <div key={ev.id} className="flex items-center justify-between rounded bg-slate-50 px-3 py-1.5 text-xs">
                  <span><strong>{val(ev, 'title')}</strong> Â· {val(ev, 'event_category')} Â· {val(ev, 'registrations_count')} reg Â· {val(ev, 'sponsors_count')} sponsors</span>
                  <div className="flex gap-2">
                    <button onClick={() => navigate(`/event-register/${ev.event_id}`)} className="font-semibold text-blue-700">Tickets</button>
                    <button onClick={() => unlinkEvent.mutate(Number(ev.id))} className="font-semibold text-rose-700">Unlink</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border bg-white p-4 space-y-2">
              <h4 className="font-bold">Alumni Mentorship Scheduling ({(mentorsQ.data ?? []).length})</h4>
              <div className="grid gap-2 sm:grid-cols-3">
                <input placeholder="Alumni Profile ID" value={mentorForm.alumniProfileId} onChange={(e) => setMentorForm((p) => ({ ...p, alumniProfileId: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                <input placeholder="Session topic" value={mentorForm.topic} onChange={(e) => setMentorForm((p) => ({ ...p, topic: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                <button disabled={!institutionId || !mentorForm.alumniProfileId || !mentorForm.topic} onClick={() => bookMentor.mutate()} className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white">Book session</button>
              </div>
            </div>
            <div className="rounded-xl border bg-white p-4 space-y-2">
              <h4 className="font-bold">Alumni Endowments & Pledges ({(endowQ.data ?? []).length} active)</h4>
              <div className="grid gap-2 sm:grid-cols-3">
                <input placeholder="Campaign title" value={endowForm.title} onChange={(e) => setEndowForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                <input placeholder="Description" value={endowForm.description} onChange={(e) => setEndowForm((p) => ({ ...p, description: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                <button disabled={!institutionId || !endowForm.title || !endowForm.description} onClick={() => addEndow.mutate()} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Launch fund</button>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <input placeholder="Campaign ID" value={pledgeForm.campaignId} onChange={(e) => setPledgeForm((p) => ({ ...p, campaignId: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                <input placeholder="Pledge amount" value={pledgeForm.amount} onChange={(e) => setPledgeForm((p) => ({ ...p, amount: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                <button disabled={!pledgeForm.campaignId} onClick={() => pledge.mutate()} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white">Pledge donation</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
