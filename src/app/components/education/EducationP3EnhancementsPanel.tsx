import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';

interface Props {
  institutionId: number;
  mode: 'overview' | 'academics' | 'ecosystem';
  students?: EducationRecord[];
  sections?: EducationRecord[];
}

const val = (r: EducationRecord | undefined, ...keys: string[]) => {
  for (const k of keys) if (r?.[k] !== undefined && r?.[k] !== null && r?.[k] !== '') return String(r[k]);
  return 'â€”';
};

/**
 * Post-P2 Education ERP Enhancements Panel (V632):
 * - overview: Time-Series Attendance, Monthly Fee Collection & Section Cohort Exam Analytics
 * - academics: Exam Seating Auto-Assignment + PDF, OMR Batch Evaluator, AI Report Card Explainer
 * - ecosystem: Cross-Community Moderation Queue & Mana Commerce / SchoolBus Bridges
 */
export function EducationP3EnhancementsPanel({ institutionId, mode, students = [], sections = [] }: Props) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState('');
  const [seatExamId, setSeatExamId] = useState('');
  const [roomsCsv, setRoomsCsv] = useState('Hall-A,Hall-B');
  const [seatsPerRoom, setSeatsPerRoom] = useState('30');
  const [omrExamId, setOmrExamId] = useState('');
  const [omrAnswerKey, setOmrAnswerKey] = useState('1:A,2:B,3:C,4:D');
  const [omrResponses, setOmrResponses] = useState('1:A,2:B,3:C,4:D');
  const [omrStudentId, setOmrStudentId] = useState('');
  const [explainReportId, setExplainReportId] = useState('');
  const [explainStudentId, setExplainStudentId] = useState('');
  const [explainOut, setExplainOut] = useState<EducationRecord | null>(null);
  const [notifyParents, setNotifyParents] = useState(false);

  const [modTargetType, setModTargetType] = useState('NETWORK_POST');
  const [modTargetId, setModTargetId] = useState('');
  const [modReason, setModReason] = useState('');
  const [commerceListingId, setCommerceListingId] = useState('');
  const [commerceProductId, setCommerceProductId] = useState('');
  const [busRouteId, setBusRouteId] = useState('');
  const [schoolbusRouteId, setSchoolbusRouteId] = useState('');

  const sec = Number(sections[0]?.id ?? 0);
  const stu = Number(explainStudentId || omrStudentId || students[0]?.id || 0);

  const trendsQ = useQuery({
    queryKey: ['education', institutionId, 'trends'],
    queryFn: () => educationService.reportsTrends(institutionId, 30),
    enabled: institutionId > 0 && mode === 'overview',
    retry: false,
  });

  const examsQ = useQuery({
    queryKey: ['education', institutionId, 'exams', sec],
    queryFn: () => educationService.examinations(institutionId, sec),
    enabled: institutionId > 0 && mode === 'academics' && sec > 0,
    retry: false,
  });

  const activeSeatExamId = Number(seatExamId || examsQ.data?.[0]?.id || 0);
  const seatingQ = useQuery({
    queryKey: ['education', institutionId, 'seating', activeSeatExamId],
    queryFn: () => educationService.seatingAllocations(institutionId, activeSeatExamId),
    enabled: institutionId > 0 && mode === 'academics' && activeSeatExamId > 0,
    retry: false,
  });

  const modQ = useQuery({
    queryKey: ['education', institutionId, 'moderation'],
    queryFn: () => educationService.moderationReports(institutionId),
    enabled: institutionId > 0 && mode === 'ecosystem',
    retry: false,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['education'] });
  const useEducationMutation = <T = void,>(fn: (arg: T) => Promise<any>, ok: string) =>
    useMutation({ mutationFn: fn, onSuccess: async () => { setMsg(ok); await invalidate(); }, onError: (e: Error) => setMsg(e.message) });

  const parsePairs = (csv: string) => {
    const out: Record<string, string> = {};
    for (const part of csv.split(',')) {
      const [k, v] = part.split(':').map((s) => s.trim());
      if (k && v) out[k] = v;
    }
    return out;
  };

  const assignSeating = useEducationMutation(() => educationService.autoAssignSeating(institutionId, activeSeatExamId, {
    roomsCsv,
    seatsPerRoom: Number(seatsPerRoom) || 30,
  }), 'Exam seating auto-assigned.');

  const evaluateOmr = useEducationMutation(() => educationService.evaluateOmrBatch(institutionId, Number(omrExamId || activeSeatExamId), {
    answerKey: parsePairs(omrAnswerKey),
    sheets: [{ studentId: Number(omrStudentId || stu), responses: parsePairs(omrResponses) }],
  }), 'OMR batch evaluated into exam marks.');

  const explainReport = useMutation({
    mutationFn: () => educationService.explainReportCard(institutionId, stu, Number(explainReportId), { notifyParents }),
    onSuccess: async (res) => { setExplainOut(res); setMsg('Report card narrative generated.'); await invalidate(); },
    onError: (e: Error) => setMsg(e.message),
  });

  const fileModReport = useEducationMutation(() => educationService.createModerationReport({
    targetType: modTargetType,
    targetId: Number(modTargetId),
    reason: modReason,
  }), 'Moderation report filed.');

  const resolveMod = useEducationMutation<{ id: number; status: string; hide?: boolean }>(
    ({ id, status, hide }) => educationService.reviewModerationReport(institutionId, id, { status, hideTarget: !!hide }),
    'Moderation report updated.',
  );

  const linkCommerce = useEducationMutation(() => educationService.linkListingToCommerce(institutionId, Number(commerceListingId), Number(commerceProductId)), 'Listing linked to Mana Commerce.');
  const linkSchoolBus = useEducationMutation(() => educationService.linkTransportToSchoolBus(institutionId, Number(busRouteId), Number(schoolbusRouteId)), 'Route linked to Mana SchoolBus.');

  if (mode === 'overview') {
    const attDaily = (trendsQ.data?.attendanceDaily as EducationRecord[] | undefined) ?? [];
    const finMonthly = (trendsQ.data?.financeMonthly as EducationRecord[] | undefined) ?? [];
    const cohortExams = (trendsQ.data?.cohortExams as EducationRecord[] | undefined) ?? [];
    return (
      <section className="mt-4 rounded-2xl border bg-white p-5 space-y-4">
        <h3 className="text-lg font-bold">Time-Series & Cohort Analytics (Last 30 Days)</h3>
        {msg && <div className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-900">{msg}</div>}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-xl border p-3 space-y-2">
            <div className="text-xs font-bold uppercase text-slate-500">Daily Attendance Rate</div>
            {attDaily.slice(-7).map((d) => {
              const total = Number(d.total || 0);
              const pct = total > 0 ? Math.round((Number(d.present || 0) * 100) / total) : 0;
              return (
                <div key={String(d.day)} className="text-xs">
                  <div className="flex justify-between"><span>{val(d, 'day')}</span><strong>{pct}%</strong></div>
                  <div className="mt-1 h-1.5 rounded bg-slate-100"><div className="h-1.5 rounded bg-emerald-600" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
            {!attDaily.length && <p className="text-xs text-slate-400">No attendance history in window.</p>}
          </div>
          <div className="rounded-xl border p-3 space-y-2">
            <div className="text-xs font-bold uppercase text-slate-500">Monthly Fee Collection</div>
            {finMonthly.map((m) => {
              const inv = Number(m.invoiced || 0);
              const col = Number(m.collected || 0);
              const pct = inv > 0 ? Math.min(100, Math.round((col * 100) / inv)) : 0;
              return (
                <div key={String(m.month)} className="text-xs">
                  <div className="flex justify-between"><span>{val(m, 'month')}</span><strong>â‚¹{col} / â‚¹{inv}</strong></div>
                  <div className="mt-1 h-1.5 rounded bg-slate-100"><div className="h-1.5 rounded bg-blue-700" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
            {!finMonthly.length && <p className="text-xs text-slate-400">No invoices yet.</p>}
          </div>
          <div className="rounded-xl border p-3 space-y-2">
            <div className="text-xs font-bold uppercase text-slate-500">Section Exam Cohort Avg %</div>
            {cohortExams.slice(0, 6).map((c) => {
              const pct = Math.min(100, Math.round(Number(c.avg_percent || 0)));
              return (
                <div key={String(c.section_id)} className="text-xs">
                  <div className="flex justify-between"><span>{val(c, 'class_name')} Â· {val(c, 'section_name')}</span><strong>{pct}%</strong></div>
                  <div className="mt-1 h-1.5 rounded bg-slate-100"><div className="h-1.5 rounded bg-indigo-600" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
            {!cohortExams.length && <p className="text-xs text-slate-400">No exam cohort data yet.</p>}
          </div>
        </div>
      </section>
    );
  }

  if (mode === 'academics') {
    return (
      <div className="mt-4 space-y-4">
        <section className="rounded-2xl border bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold">Exam Seating Allocation & PDF ({(seatingQ.data ?? []).length} seated)</h3>
            {activeSeatExamId > 0 && (
              <button onClick={() => educationService.downloadSeatingChartPdf(institutionId, activeSeatExamId)} className="rounded-lg border px-3 py-1.5 text-xs font-semibold text-blue-700">
                Download Seating Chart PDF
              </button>
            )}
          </div>
          {msg && <div className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-900">{msg}</div>}
          <div className="grid gap-2 sm:grid-cols-4">
            <input placeholder="Exam ID" value={seatExamId || (activeSeatExamId ? String(activeSeatExamId) : '')} onChange={(e) => setSeatExamId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Rooms CSV (Hall-A,Hall-B)" value={roomsCsv} onChange={(e) => setRoomsCsv(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Seats / room" value={seatsPerRoom} onChange={(e) => setSeatsPerRoom(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!activeSeatExamId} onClick={() => assignSeating.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Auto-assign seating</button>
          </div>
          {(seatingQ.data ?? []).slice(0, 6).map((a) => (
            <div key={String(a.id)} className="flex justify-between border-t py-2 text-xs">
              <span><strong>{val(a, 'room_number')} Â· {val(a, 'seat_number')}</strong> â€” {val(a, 'given_name')} {val(a, 'family_name')}</span>
              <span className="text-slate-500">{val(a, 'roll_label')}</span>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border bg-white p-5 space-y-3">
          <h3 className="text-lg font-bold">OMR Batch Evaluator & AI Report Card Explainer</h3>
          <div className="grid gap-2 sm:grid-cols-5">
            <input placeholder="Exam ID" value={omrExamId || (activeSeatExamId ? String(activeSeatExamId) : '')} onChange={(e) => setOmrExamId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Student ID" value={omrStudentId || (stu ? String(stu) : '')} onChange={(e) => setOmrStudentId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Key (1:A,2:B...)" value={omrAnswerKey} onChange={(e) => setOmrAnswerKey(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Sheet (1:A,2:B...)" value={omrResponses} onChange={(e) => setOmrResponses(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!stu || !(omrExamId || activeSeatExamId)} onClick={() => evaluateOmr.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Evaluate OMR sheet</button>
          </div>
          <div className="grid gap-2 border-t pt-3 sm:grid-cols-4">
            <input placeholder="Student ID" value={explainStudentId || (stu ? String(stu) : '')} onChange={(e) => setExplainStudentId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Report card ID" value={explainReportId} onChange={(e) => setExplainReportId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <label className="flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" checked={notifyParents} onChange={(e) => setNotifyParents(e.target.checked)} /> Notify guardians</label>
            <button disabled={!stu || !explainReportId} onClick={() => explainReport.mutate()} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white">Explain report card</button>
          </div>
          {explainOut && (
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-800">
              <div className="font-semibold">{val(explainOut, 'generationMode')} Â· Attendance {val(explainOut, 'attendancePercent')}% Â· Avg {val(explainOut, 'averageExamPercent')}%</div>
              <p className="mt-1">{val(explainOut, 'narrative')}</p>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-4">
      <section className="rounded-2xl border bg-white p-5 space-y-3">
        <h3 className="text-lg font-bold">Cross-Community Moderation & Bridge Links ({(modQ.data ?? []).length} reports)</h3>
        {msg && <div className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-900">{msg}</div>}
        <div className="grid gap-2 sm:grid-cols-4">
          <select value={modTargetType} onChange={(e) => setModTargetType(e.target.value)} className="rounded-lg border px-3 py-2 text-sm">
            <option value="NETWORK_POST">NETWORK_POST</option>
            <option value="MARKETPLACE_LISTING">MARKETPLACE_LISTING</option>
            <option value="ALUMNI_PROFILE">ALUMNI_PROFILE</option>
            <option value="TUTOR_PROFILE">TUTOR_PROFILE</option>
          </select>
          <input placeholder="Target ID" value={modTargetId} onChange={(e) => setModTargetId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
          <input placeholder="Abuse / spam reason" value={modReason} onChange={(e) => setModReason(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
          <button disabled={!modTargetId || !modReason} onClick={() => fileModReport.mutate()} className="rounded-lg bg-rose-700 px-3 py-2 text-sm font-semibold text-white">Report item</button>
        </div>
        {(modQ.data ?? []).slice(0, 5).map((r) => (
          <div key={String(r.id)} className="flex flex-wrap items-center justify-between gap-2 border-t py-2 text-xs">
            <span><strong>[{val(r, 'target_type')} #{val(r, 'target_id')}]</strong> {val(r, 'reason')} Â· <em>{val(r, 'status')}</em></span>
            {val(r, 'status') === 'OPEN' && (
              <div className="flex gap-2">
                <button onClick={() => resolveMod.mutate({ id: Number(r.id), status: 'RESOLVED', hide: true })} className="rounded border px-2 py-1 font-semibold text-rose-700">Resolve & hide</button>
                <button onClick={() => resolveMod.mutate({ id: Number(r.id), status: 'DISMISSED' })} className="rounded border px-2 py-1">Dismiss</button>
              </div>
            )}
          </div>
        ))}
        <div className="grid gap-2 border-t pt-3 sm:grid-cols-6">
          <input placeholder="Marketplace listing ID" value={commerceListingId} onChange={(e) => setCommerceListingId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
          <input placeholder="Mana Commerce Product ID" value={commerceProductId} onChange={(e) => setCommerceProductId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
          <button disabled={!commerceListingId || !commerceProductId} onClick={() => linkCommerce.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Link Commerce</button>
          <input placeholder="Transport Route ID" value={busRouteId} onChange={(e) => setBusRouteId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
          <input placeholder="Mana SchoolBus Route ID" value={schoolbusRouteId} onChange={(e) => setSchoolbusRouteId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
          <button disabled={!busRouteId || !schoolbusRouteId} onClick={() => linkSchoolBus.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Link SchoolBus</button>
        </div>
      </section>
    </div>
  );
}
