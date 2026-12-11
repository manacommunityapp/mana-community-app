import { useState } from 'react';
import Papa from 'papaparse';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';

interface Props {
  institutionId: number;
  institutionCode?: string;
  mode: 'students' | 'academics' | 'campus';
  branches?: EducationRecord[];
  students?: EducationRecord[];
  courses?: EducationRecord[];
  years?: EducationRecord[];
  sections?: EducationRecord[];
}

const val = (r: EducationRecord | undefined, ...keys: string[]) => {
  for (const k of keys) if (r?.[k] !== undefined && r?.[k] !== null && r?.[k] !== '') return String(r[k]);
  return 'â€”';
};

/**
 * P1 High-Value EduSys Parity Panel (V630):
 * - students: Bulk Academic-Year Promotion, Client-side CSV (papaparse) & Server Excel (.xlsx) Bulk Import, Public Admission Link + 1-click Enquiry -> Student conversion
 * - academics: OBE CO-PO Attainment Calculator, Exam Invigilator Allocation, Question-Paper & Consolidated-Marks PDFs
 * - campus: QR Bus Boarding / Drop-off Logger, Student Bus QR Payload, Boarding History Feed
 */
export function EducationP1ParityPanel({
  institutionId,
  institutionCode = '',
  mode,
  branches = [],
  students = [],
  courses = [],
  years = [],
  sections = [],
}: Props) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState('');

  // Students: Promotions + CSV/Excel Import + 1-click Enquiry Conversion
  const [promoForm, setPromoForm] = useState({
    fromAcademicYearId: '',
    fromSectionId: '',
    toAcademicYearId: '',
    toSectionId: '',
    mode: 'PROMOTE' as 'PROMOTE' | 'GRADUATE',
    reason: 'Annual promotion',
  });
  const [importBranchId, setImportBranchId] = useState('');
  const [csvPreviewRows, setCsvPreviewRows] = useState<EducationRecord[]>([]);
  const [convertSectionId, setConvertSectionId] = useState('');
  const [convertYearId, setConvertYearId] = useState('');

  // Academics: OBE Attainment + Invigilators + PDFs
  const [obeCourseId, setObeCourseId] = useState('');
  const [obeTarget, setObeTarget] = useState('60');
  const [invigExamId, setInvigExamId] = useState('');
  const [invigForm, setInvigForm] = useState({ teacherUserId: '', room: '', dutyRole: 'INVIGILATOR' });
  const [marksSectionId, setMarksSectionId] = useState('');
  const [marksYearId, setMarksYearId] = useState('');

  // Campus: QR Bus Boarding
  const [qrStudentId, setQrStudentId] = useState('');
  const [boardForm, setBoardForm] = useState({ vehicleId: '', qrPayload: '', studentId: '', eventType: 'BOARDED', stopName: '' });

  // EDU-015: External EduSys API & Webhook Connector POC (disabled unless VITE_ENABLE_EDUSYS_POC=true)
  const edusysPocEnabled = import.meta.env.VITE_ENABLE_EDUSYS_POC === 'true';
  const [edusysForm, setEdusysForm] = useState({
    tenantCode: '',
    baseUrl: 'sandbox://edusys.local',
    healthPath: '/health',
    syncPath: '/api/v1/sync',
    endpointsVerified: false,
    apiKey: '',
    syncMode: 'DRY_RUN' as 'DRY_RUN' | 'LIVE',
    enabledScopes: 'STUDENTS,ATTENDANCE,FEES,MARKS',
  });
  const [edusysDirection, setEdusysDirection] = useState<'EXPORT_TO_EDUSYS' | 'IMPORT_FROM_EDUSYS'>('EXPORT_TO_EDUSYS');
  const [edusysDryRun, setEdusysDryRun] = useState(true);

  const invalidate = () => qc.invalidateQueries({ queryKey: ['education'] });
  const useEducationMutation = <T = void,>(fn: (arg: T) => Promise<any>, ok: (res: any) => string) =>
    useMutation({
      mutationFn: fn,
      onSuccess: async (res) => {
        setMsg(ok(res));
        await invalidate();
      },
      onError: (e: Error) => setMsg(e.message),
    });

  const promosQ = useQuery({
    queryKey: ['education', institutionId, 'promotions'],
    queryFn: () => educationService.promotions(institutionId),
    enabled: institutionId > 0 && mode === 'students',
    retry: false,
  });
  const enquiriesQ = useQuery({
    queryKey: ['education', institutionId, 'enquiries'],
    queryFn: () => educationService.enquiries(institutionId),
    enabled: institutionId > 0 && mode === 'students',
    retry: false,
  });
  const edusysConnQ = useQuery({
    queryKey: ['education', institutionId, 'edusys-connector'],
    queryFn: () => educationService.edusysConnector(institutionId),
    enabled: edusysPocEnabled && institutionId > 0 && mode === 'students',
    retry: false,
  });
  const edusysRunsQ = useQuery({
    queryKey: ['education', institutionId, 'edusys-runs'],
    queryFn: () => educationService.edusysSyncRuns(institutionId),
    enabled: edusysPocEnabled && institutionId > 0 && mode === 'students',
    retry: false,
  });

  const activeObeCourse = Number(obeCourseId || courses[0]?.id || 0);
  const obeQ = useQuery({
    queryKey: ['education', institutionId, 'obe-attainment', activeObeCourse, obeTarget],
    queryFn: () => educationService.courseObeAttainment(institutionId, activeObeCourse, { targetPercent: Number(obeTarget || 60) }),
    enabled: institutionId > 0 && mode === 'academics' && activeObeCourse > 0,
    retry: false,
  });
  const invigQ = useQuery({
    queryKey: ['education', institutionId, 'invigilators', invigExamId],
    queryFn: () => educationService.invigilators(institutionId, Number(invigExamId)),
    enabled: institutionId > 0 && mode === 'academics' && !!invigExamId,
    retry: false,
  });

  const activeQrStu = Number(qrStudentId || students[0]?.id || 0);
  const qrQ = useQuery({
    queryKey: ['education', institutionId, 'transport-qr', activeQrStu],
    queryFn: () => educationService.studentTransportQr(institutionId, activeQrStu),
    enabled: institutionId > 0 && mode === 'campus' && activeQrStu > 0,
    retry: false,
  });
  const boardingQ = useQuery({
    queryKey: ['education', institutionId, 'boarding-logs'],
    queryFn: () => educationService.boardingLogs(institutionId),
    enabled: institutionId > 0 && mode === 'campus',
    retry: false,
  });

  const runPromotion = useEducationMutation(
    () =>
      educationService.promoteStudents(institutionId, {
        fromAcademicYearId: Number(promoForm.fromAcademicYearId),
        fromSectionId: Number(promoForm.fromSectionId),
        ...(promoForm.mode === 'PROMOTE'
          ? { toAcademicYearId: Number(promoForm.toAcademicYearId), toSectionId: Number(promoForm.toSectionId) }
          : {}),
        mode: promoForm.mode,
        reason: promoForm.reason,
      }),
    (r) => `Promotion complete: ${r.promotedCount ?? 0} promoted, ${r.graduatedCount ?? 0} graduated, ${r.skippedCount ?? 0} skipped.`,
  );

  const importCsvPreview = useEducationMutation(
    () => educationService.bulkImportStudents(institutionId, csvPreviewRows),
    (r) => {
      setCsvPreviewRows([]);
      return `Imported ${r.imported ?? 0} students from CSV.`;
    },
  );

  const importExcelFile = useEducationMutation(
    (file: File) => educationService.bulkImportStudentsFile(institutionId, Number(importBranchId || branches[0]?.id), file),
    (r) => `Imported ${r.imported ?? 0} students from Excel/CSV file.`,
  );

  const convertEnquiry = useEducationMutation(
    (enquiryId: number) =>
      educationService.convertEnquiryToStudent(institutionId, enquiryId, {
        ...(convertSectionId ? { sectionId: Number(convertSectionId) } : {}),
        ...(convertYearId ? { academicYearId: Number(convertYearId) } : {}),
      }),
    (r) => `Enquiry converted to student ${val(r.student, 'student_code', 'given_name')}.`,
  );

  const addInvigilator = useEducationMutation(
    () =>
      educationService.assignInvigilator(institutionId, Number(invigExamId), {
        teacherUserId: Number(invigForm.teacherUserId),
        room: invigForm.room,
        dutyRole: invigForm.dutyRole,
      }),
    () => 'Invigilator assigned.',
  );
  const delInvigilator = useEducationMutation(
    (invId: number) => educationService.removeInvigilator(institutionId, Number(invigExamId), invId),
    () => 'Invigilator removed.',
  );

  const logBoarding = useEducationMutation(
    () =>
      educationService.recordBoardingEvent(institutionId, Number(boardForm.vehicleId), {
        ...(boardForm.qrPayload ? { qrPayload: boardForm.qrPayload } : { studentId: Number(boardForm.studentId || students[0]?.id) }),
        eventType: boardForm.eventType,
        stopName: boardForm.stopName || undefined,
      }),
    (r) => `Bus ${val(r, 'event_type')} logged via ${val(r, 'scan_method')} (parents notified).`,
  );

  const saveEdusys = useEducationMutation(
    () =>
      educationService.saveEdusysConnector(institutionId, {
        tenantCode: edusysForm.tenantCode || `INST-${institutionId}`,
        baseUrl: edusysForm.baseUrl || 'sandbox://edusys.local',
        healthPath: edusysForm.healthPath || '/health',
        syncPath: edusysForm.syncPath || '/api/v1/sync',
        endpointsVerified: edusysForm.endpointsVerified,
        ...(edusysForm.apiKey ? { apiKey: edusysForm.apiKey } : {}),
        syncMode: edusysForm.syncMode,
        enabledScopes: edusysForm.enabledScopes,
      }),
    (r) => `EduSys connector saved (${val(r, 'status')} · ${val(r, 'sync_mode', 'syncMode')}).`,
  );
  const testEdusys = useEducationMutation(
    () => educationService.testEdusysConnection(institutionId),
    (r) => `${r.connected ? 'Connected' : 'Error'}: ${val(r, 'detail')} (${val(r, 'latencyMs')} ms).`,
  );
  const syncEdusys = useEducationMutation(
    () =>
      educationService.runEdusysSync(institutionId, {
        direction: edusysDirection,
        dryRun: edusysDryRun,
        entityScope: 'ALL',
      }),
    (r) => `EduSys sync ${val(r, 'status')}: ${val(r, 'records_succeeded')}/${val(r, 'records_processed')} records processed.`,
  );
  const simEdusysWebhook = useEducationMutation(
    () => educationService.simulateEdusysWebhook(institutionId, { eventType: 'EDUSYS_ATTENDANCE_PULSE', recordsCount: 3 }),
    (r) => `HMAC-SHA256 webhook verified & logged (run #${val(r, 'id')}, ${val(r, 'status')}).`,
  );

  const handleFilePick = (file: File | null) => {
    if (!file) return;
    const branchId = Number(importBranchId || branches[0]?.id || 0);
    if (!branchId) {
      setMsg('Select a target branch first.');
      return;
    }
    if (file.name.toLowerCase().endsWith('.csv')) {
      Papa.parse<Record<string, string>>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (parsed) => {
          const mapped = parsed.data
            .map((row) => ({
              branchId,
              admissionNumber: row.admissionNumber || row.admission_number || row.admNo || '',
              givenName: row.givenName || row.given_name || row.firstName || row.name || '',
              familyName: row.familyName || row.family_name || row.lastName || '',
              email: row.email || '',
              phone: row.phone || row.mobile || '',
            }))
            .filter((r) => r.admissionNumber && r.givenName);
          setCsvPreviewRows(mapped);
          setMsg(`Parsed ${mapped.length} CSV rows via PapaParse. Click Confirm CSV Import to save.`);
        },
        error: (err) => setMsg(`CSV parse error: ${err.message}`),
      });
    } else {
      importExcelFile.mutate(file);
    }
  };

  const publicUrl = institutionCode ? `${window.location.origin}/education/apply/${institutionCode}` : '';

  return (
    <div className="mt-6 space-y-4">
      {msg && <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm text-indigo-900">{msg}</div>}

      {mode === 'students' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">Bulk Academic-Year Student Promotion</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              <select value={promoForm.fromAcademicYearId} onChange={(e) => setPromoForm((p) => ({ ...p, fromAcademicYearId: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs">
                <option value="">From academic year</option>
                {years.map((y) => <option key={y.id} value={y.id}>{val(y, 'name')}</option>)}
              </select>
              <select value={promoForm.fromSectionId} onChange={(e) => setPromoForm((p) => ({ ...p, fromSectionId: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs">
                <option value="">From section</option>
                {sections.map((s) => <option key={s.id} value={s.id}>{val(s, 'name')} (#{s.id})</option>)}
              </select>
              <select value={promoForm.mode} onChange={(e) => setPromoForm((p) => ({ ...p, mode: e.target.value as 'PROMOTE' | 'GRADUATE' }))} className="rounded-lg border px-2 py-2 text-xs">
                <option value="PROMOTE">PROMOTE to next section/year</option>
                <option value="GRADUATE">GRADUATE section</option>
              </select>
              <input placeholder="Reason" value={promoForm.reason} onChange={(e) => setPromoForm((p) => ({ ...p, reason: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs" />
              {promoForm.mode === 'PROMOTE' && (
                <>
                  <select value={promoForm.toAcademicYearId} onChange={(e) => setPromoForm((p) => ({ ...p, toAcademicYearId: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs">
                    <option value="">To academic year</option>
                    {years.map((y) => <option key={y.id} value={y.id}>{val(y, 'name')}</option>)}
                  </select>
                  <select value={promoForm.toSectionId} onChange={(e) => setPromoForm((p) => ({ ...p, toSectionId: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs">
                    <option value="">To section</option>
                    {sections.map((s) => <option key={s.id} value={s.id}>{val(s, 'name')} (#{s.id})</option>)}
                  </select>
                </>
              )}
            </div>
            <button
              disabled={!promoForm.fromAcademicYearId || !promoForm.fromSectionId || (promoForm.mode === 'PROMOTE' && (!promoForm.toAcademicYearId || !promoForm.toSectionId)) || runPromotion.isPending}
              onClick={() => runPromotion.mutate()}
              className="rounded-lg bg-indigo-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              Run Bulk {promoForm.mode === 'PROMOTE' ? 'Promotion' : 'Graduation'}
            </button>
            <div className="text-xs text-slate-500">Recent promotion records: {(promosQ.data ?? []).length}</div>
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">Excel (.xlsx) &amp; CSV Bulk Student Import</h4>
            <p className="text-xs text-slate-500">Columns: <code>admissionNumber, givenName, familyName, email, phone</code>. CSV parses client-side via PapaParse; .xlsx uploads directly to Apache POI.</p>
            <div className="flex flex-wrap gap-2 items-center">
              <select value={importBranchId} onChange={(e) => setImportBranchId(e.target.value)} className="rounded-lg border px-2 py-2 text-xs">
                <option value="">Branch ({val(branches[0], 'name')})</option>
                {branches.map((b) => <option key={b.id} value={b.id}>{val(b, 'name')}</option>)}
              </select>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
                className="text-xs"
              />
            </div>
            {csvPreviewRows.length > 0 && (
              <div className="rounded-lg bg-slate-50 p-2 text-xs space-y-1">
                <div>Ready to import <strong>{csvPreviewRows.length}</strong> parsed CSV rows.</div>
                <button disabled={importCsvPreview.isPending} onClick={() => importCsvPreview.mutate()} className="rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white">
                  Confirm CSV Import
                </button>
              </div>
            )}
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-3 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-bold">Public Admission Portal &amp; 1-Click Enquiry â†’ Student Conversion</h4>
              {publicUrl && (
                <a href={publicUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                  Open Public Form ({publicUrl})
                </a>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <select value={convertYearId} onChange={(e) => setConvertYearId(e.target.value)} className="rounded-lg border px-2 py-2 text-xs">
                <option value="">Auto-admit academic year (optional)</option>
                {years.map((y) => <option key={y.id} value={y.id}>{val(y, 'name')}</option>)}
              </select>
              <select value={convertSectionId} onChange={(e) => setConvertSectionId(e.target.value)} className="rounded-lg border px-2 py-2 text-xs">
                <option value="">Auto-admit section (optional)</option>
                {sections.map((s) => <option key={s.id} value={s.id}>{val(s, 'name')} (#{s.id})</option>)}
              </select>
            </div>
            <div className="max-h-48 overflow-auto divide-y text-xs">
              {(enquiriesQ.data ?? []).map((enq) => (
                <div key={enq.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div>
                    <strong>{val(enq, 'applicant_name')}</strong> Â· {val(enq, 'enquiry_code')} Â· {val(enq, 'target_class_name')} Â· <span className="text-slate-500">{val(enq, 'status')}</span>
                  </div>
                  {enq.converted_student_id ? (
                    <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">Student #{String(enq.converted_student_id)}</span>
                  ) : (
                    <button onClick={() => convertEnquiry.mutate(Number(enq.id))} disabled={convertEnquiry.isPending} className="rounded-lg bg-blue-700 px-2.5 py-1 font-semibold text-white">
                      1-Click Convert to Student
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-3 lg:col-span-2">
            {!edusysPocEnabled || edusysConnQ.isError ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold">External EduSys API &amp; Webhook Sync (Gated Proof of Concept)</h4>
                  <p className="text-xs text-slate-600 mt-1">
                    External EduSys synchronization is currently disabled on this deployment
                    (<code className="rounded bg-slate-100 px-1">app.education.edusys.enabled=false</code> /{' '}
                    <code className="rounded bg-slate-100 px-1">VITE_ENABLE_EDUSYS_POC=false</code>). Deferred
                    connector schema provisioning (<code className="rounded bg-slate-100 px-1">V636</code>–<code className="rounded bg-slate-100 px-1">V637</code>),
                    official vendor EduSys API documentation review, and valid credentials are required before enabling live sync.
                    Internal Mana Education workflows operate standalone without EduSys.
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
                  POC Disabled (Internal ERP Active)
                </span>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold">External EduSys API &amp; Webhook Sync POC (EDU-015)</h4>
                    <p className="text-xs text-slate-500">
                      Bidirectional connector for syncing Students, Attendance, Fee Dues, &amp; Marks with external EduSys instances or Sandbox Dry-Run.
                    </p>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                    Status: {val(edusysConnQ.data, 'status')} · Key: {val(edusysConnQ.data, 'api_key_masked')}
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <input
                    placeholder={`Tenant Code (INST-${institutionId})`}
                    value={edusysForm.tenantCode}
                    onChange={(e) => setEdusysForm((p) => ({ ...p, tenantCode: e.target.value }))}
                    className="rounded-lg border px-2.5 py-2 text-xs"
                  />
                  <input
                    placeholder="Base URL (sandbox://edusys.local)"
                    value={edusysForm.baseUrl}
                    onChange={(e) => setEdusysForm((p) => ({ ...p, baseUrl: e.target.value }))}
                    className="rounded-lg border px-2.5 py-2 text-xs"
                  />
                  <input
                    type="password"
                    placeholder="API Key (optional in Sandbox)"
                    value={edusysForm.apiKey}
                    onChange={(e) => setEdusysForm((p) => ({ ...p, apiKey: e.target.value }))}
                    className="rounded-lg border px-2.5 py-2 text-xs"
                  />
                  <select
                    value={edusysForm.syncMode}
                    onChange={(e) => setEdusysForm((p) => ({ ...p, syncMode: e.target.value as 'DRY_RUN' | 'LIVE' }))}
                    className="rounded-lg border px-2.5 py-2 text-xs"
                  >
                    <option value="DRY_RUN">DRY_RUN (Sandbox Preview)</option>
                    <option value="LIVE">LIVE (HTTP Sync)</option>
                  </select>
                  <input
                    placeholder="Health Path (/health)"
                    value={edusysForm.healthPath}
                    onChange={(e) => setEdusysForm((p) => ({ ...p, healthPath: e.target.value }))}
                    className="rounded-lg border px-2.5 py-2 text-xs"
                  />
                  <input
                    placeholder="Sync Path (/api/v1/sync)"
                    value={edusysForm.syncPath}
                    onChange={(e) => setEdusysForm((p) => ({ ...p, syncPath: e.target.value }))}
                    className="rounded-lg border px-2.5 py-2 text-xs"
                  />
                  <label className="flex items-center gap-1.5 text-xs sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={edusysForm.endpointsVerified}
                      onChange={(e) => setEdusysForm((p) => ({ ...p, endpointsVerified: e.target.checked }))}
                    />
                    Confirmed healthPath &amp; syncPath against official vendor EduSys API docs
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    disabled={saveEdusys.isPending || (edusysForm.syncMode === 'LIVE' && !edusysForm.baseUrl.startsWith('sandbox://') && !edusysForm.endpointsVerified)}
                    onClick={() => saveEdusys.mutate()}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    Save Connector
                  </button>
                  <button
                    disabled={testEdusys.isPending}
                    onClick={() => testEdusys.mutate()}
                    className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                  >
                    Test Connection
                  </button>
                  <select
                    value={edusysDirection}
                    onChange={(e) => setEdusysDirection(e.target.value as 'EXPORT_TO_EDUSYS' | 'IMPORT_FROM_EDUSYS')}
                    className="rounded-lg border px-2 py-1.5 text-xs"
                  >
                    <option value="EXPORT_TO_EDUSYS">Export Mana → EduSys</option>
                    <option value="IMPORT_FROM_EDUSYS">Import EduSys → Mana</option>
                  </select>
                  <label className="flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={edusysDryRun}
                      onChange={(e) => setEdusysDryRun(e.target.checked)}
                    />
                    Dry Run
                  </label>
                  <button
                    disabled={syncEdusys.isPending}
                    onClick={() => syncEdusys.mutate()}
                    className="rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Run Sync POC
                  </button>
                  <button
                    disabled={simEdusysWebhook.isPending}
                    onClick={() => simEdusysWebhook.mutate()}
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Simulate Signed Webhook
                  </button>
                </div>
                <div className="max-h-32 overflow-auto divide-y text-xs">
                  {(edusysRunsQ.data ?? []).slice(0, 6).map((run) => (
                    <div key={run.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                      <span>
                        <strong>{val(run, 'direction')}</strong> ({val(run, 'entity_scope')}) · {run.dry_run ? 'DRY RUN' : 'COMMITTED'}
                      </span>
                      <span className="text-slate-600">
                        {val(run, 'records_succeeded')}/{val(run, 'records_processed')} · <strong>{val(run, 'status')}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {mode === 'academics' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">OBE CO-PO Attainment Calculator (NBA / NAAC)</h4>
            <div className="flex flex-wrap gap-2">
              <select value={obeCourseId} onChange={(e) => setObeCourseId(e.target.value)} className="flex-1 rounded-lg border px-2 py-2 text-xs">
                {courses.map((c) => <option key={c.id} value={c.id}>{val(c, 'code')} Â· {val(c, 'name')}</option>)}
              </select>
              <input value={obeTarget} onChange={(e) => setObeTarget(e.target.value)} placeholder="Target %" className="w-24 rounded-lg border px-2 py-2 text-xs" />
            </div>
            {obeQ.data && (
              <div className="space-y-2 text-xs">
                <div className="rounded-lg bg-slate-50 p-3 flex flex-wrap gap-4">
                  <span>Evaluated: <strong>{val(obeQ.data, 'evaluatedMarks')}</strong></span>
                  <span>Direct Attainment: <strong>{val(obeQ.data, 'directAttainmentPercent')}%</strong></span>
                  <span>Level: <strong className="text-indigo-700">L{val(obeQ.data, 'directAttainmentLevel')}</strong></span>
                  <span>Avg Score: <strong>{val(obeQ.data, 'averageScorePercent')}%</strong></span>
                </div>
                <div className="space-y-1">
                  {((obeQ.data.poAttainments as EducationRecord[]) ?? []).map((po) => (
                    <div key={String(po.poCode)} className="flex items-center justify-between rounded border px-2.5 py-1.5">
                      <span><strong>{String(po.poCode)}</strong> ({String(po.mappedCoCount)} COs)</span>
                      <span className="font-semibold text-emerald-700">Level {String(po.attainedLevel)} ({String(po.attainedPercent)}%)</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">Invigilator Allocation &amp; Exam PDFs</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              <input placeholder="Exam ID" value={invigExamId} onChange={(e) => setInvigExamId(e.target.value)} className="rounded-lg border px-2 py-2 text-xs" />
              <input placeholder="Teacher User ID" value={invigForm.teacherUserId} onChange={(e) => setInvigForm((p) => ({ ...p, teacherUserId: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs" />
              <input placeholder="Room / Hall" value={invigForm.room} onChange={(e) => setInvigForm((p) => ({ ...p, room: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs" />
              <select value={invigForm.dutyRole} onChange={(e) => setInvigForm((p) => ({ ...p, dutyRole: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs">
                <option value="INVIGILATOR">INVIGILATOR</option>
                <option value="CHIEF">CHIEF</option>
                <option value="RELIEVER">RELIEVER</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <button disabled={!invigExamId || !invigForm.teacherUserId} onClick={() => addInvigilator.mutate()} className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white">
                Assign Invigilator
              </button>
              <button disabled={!invigExamId} onClick={() => educationService.downloadQuestionPaperPdf(institutionId, Number(invigExamId)).catch((e) => setMsg(e.message))} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">
                Download Question Paper PDF
              </button>
            </div>
            <div className="space-y-1 text-xs">
              {(invigQ.data ?? []).map((iv) => (
                <div key={iv.id} className="flex items-center justify-between rounded bg-slate-50 px-2.5 py-1">
                  <span>{val(iv, 'teacher_name', 'teacher_email')} Â· {val(iv, 'duty_role')} Â· Room {val(iv, 'room')}</span>
                  <button onClick={() => delInvigilator.mutate(Number(iv.id))} className="text-rose-600 font-semibold">Remove</button>
                </div>
              ))}
            </div>
            <div className="border-t pt-2 flex flex-wrap gap-2 items-center">
              <select value={marksSectionId} onChange={(e) => setMarksSectionId(e.target.value)} className="rounded-lg border px-2 py-1.5 text-xs">
                <option value="">Section for marks sheet</option>
                {sections.map((s) => <option key={s.id} value={s.id}>{val(s, 'name')} (#{s.id})</option>)}
              </select>
              <select value={marksYearId} onChange={(e) => setMarksYearId(e.target.value)} className="rounded-lg border px-2 py-1.5 text-xs">
                <option value="">Year (optional)</option>
                {years.map((y) => <option key={y.id} value={y.id}>{val(y, 'name')}</option>)}
              </select>
              <button
                disabled={!marksSectionId}
                onClick={() => educationService.downloadConsolidatedMarksPdf(institutionId, Number(marksSectionId), marksYearId ? Number(marksYearId) : undefined).catch((e) => setMsg(e.message))}
                className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                Consolidated Marks PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {mode === 'campus' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">QR Bus Boarding &amp; Drop-off Logger</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              <input placeholder="Vehicle ID" value={boardForm.vehicleId} onChange={(e) => setBoardForm((p) => ({ ...p, vehicleId: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs" />
              <select value={boardForm.eventType} onChange={(e) => setBoardForm((p) => ({ ...p, eventType: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs">
                <option value="BOARDED">BOARDED</option>
                <option value="DROPPED">DROPPED</option>
              </select>
              <input placeholder="Scanned QR payload (MANA-BUS:...)" value={boardForm.qrPayload} onChange={(e) => setBoardForm((p) => ({ ...p, qrPayload: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs sm:col-span-2 font-mono" />
              <select value={boardForm.studentId} onChange={(e) => setBoardForm((p) => ({ ...p, studentId: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs">
                <option value="">Or select student (manual)</option>
                {students.map((s) => <option key={s.id} value={s.id}>{val(s, 'given_name')} ({val(s, 'admission_number')})</option>)}
              </select>
              <input placeholder="Stop name" value={boardForm.stopName} onChange={(e) => setBoardForm((p) => ({ ...p, stopName: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs" />
            </div>
            <button disabled={!boardForm.vehicleId || logBoarding.isPending} onClick={() => logBoarding.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">
              Log {boardForm.eventType} &amp; Notify Parents
            </button>
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">Student Bus QR Token &amp; Boarding Feed ({(boardingQ.data ?? []).length})</h4>
            <div className="flex gap-2 items-center">
              <select value={qrStudentId} onChange={(e) => setQrStudentId(e.target.value)} className="rounded-lg border px-2 py-1.5 text-xs">
                {students.map((s) => <option key={s.id} value={s.id}>{val(s, 'given_name')} {val(s, 'family_name')}</option>)}
              </select>
              {qrQ.data?.qrPayload && (
                <button onClick={() => setBoardForm((p) => ({ ...p, qrPayload: String(qrQ.data?.qrPayload ?? '') }))} className="rounded border px-2 py-1 text-xs font-mono text-indigo-700">
                  Use QR: {String(qrQ.data.qrPayload)}
                </button>
              )}
            </div>
            <div className="max-h-40 overflow-auto divide-y text-xs">
              {(boardingQ.data ?? []).slice(0, 15).map((l) => (
                <div key={l.id} className="py-1.5 flex justify-between">
                  <span><strong>{val(l, 'given_name')} {val(l, 'family_name')}</strong> Â· {val(l, 'event_type')} ({val(l, 'scan_method')})</span>
                  <span className="text-slate-500">{val(l, 'registration_number')} Â· {val(l, 'stop_name')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
