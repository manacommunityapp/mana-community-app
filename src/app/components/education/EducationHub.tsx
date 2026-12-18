import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Bell, BookOpen, Briefcase, Building2, CalendarDays, Check, ChevronDown, ChevronRight, CircleDollarSign, GraduationCap, LoaderCircle, Plus, School, Trophy, Users } from 'lucide-react';
import { educationService, type EducationRecord } from '../../../services/education/educationService';
import { EducationStudentPanel } from './EducationStudentPanel';
import { EducationAcademicsPanel } from './EducationAcademicsPanel';
import { EducationFinancePanel } from './EducationFinancePanel';
import { EducationCampusPanel } from './EducationCampusPanel';
import { EducationCommunityPanel } from './EducationCommunityPanel';
import { EducationExtendedPanel } from './EducationExtendedPanel';
import { EducationEnhancementsPanel } from './EducationEnhancementsPanel';
import { EducationP1ParityPanel } from './EducationP1ParityPanel';
import { EducationP2ConsolidationPanel } from './EducationP2ConsolidationPanel';
import { EducationP3EnhancementsPanel } from './EducationP3EnhancementsPanel';
import { EducationP0OperationsPanel } from './EducationP0OperationsPanel';
import { EducationP1OperationsPanel } from './EducationP1OperationsPanel';
import { EducationP2OperationsPanel } from './EducationP2OperationsPanel';
import { EducationP3OperationsPanel } from './EducationP3OperationsPanel';
import { EducationS3UploadField } from './EducationS3UploadField';
import { EducationEcosystemPortalNav, type EducationHubPortal } from './EducationEcosystemPortalNav';
import { EDUCATION_LOCALES, useEducationI18n, type EducationLocale } from '../../../services/education/educationI18n';

type Tab = EducationHubPortal;
const tabs: { id: Tab; label: string; icon: typeof School }[] = [
  { id: 'overview', label: 'Overview', icon: School },
  { id: 'student-portal', label: 'Student Portal', icon: GraduationCap },
  { id: 'parent-portal', label: 'Parent Portal', icon: Users },
  { id: 'teacher-portal', label: 'Teacher Portal', icon: Check },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'attendance', label: 'Attendance', icon: Check },
  { id: 'academics', label: 'Academics & LMS', icon: CalendarDays },
  { id: 'fees', label: 'Fees & ledger', icon: CircleDollarSign },
  { id: 'campus', label: 'Campus & payroll', icon: Building2 },
  { id: 'family', label: 'Family & Buddy', icon: Bell },
  { id: 'groups', label: 'Parent groups', icon: BookOpen },
  { id: 'career', label: 'Alumni & jobs', icon: Briefcase },
  { id: 'ecosystem', label: 'Sports & market', icon: Trophy },
];
const text = (row: EducationRecord | undefined, ...keys: string[]) => {
  for (const key of keys) if (row?.[key] !== undefined && row[key] !== null && row[key] !== '') return String(row[key]);
  return '—';
};
const errorText = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong. Please try again.');
const money = (raw: unknown) => {
  const n = Number(raw);
  return Number.isFinite(n) ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n) : '₹0';
};

export function EducationHub() {
  const qc = useQueryClient();
  const { locale, setLocale, t } = useEducationI18n();
  const [tab, setTab] = useState<Tab>('overview');
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<number>(0);
  const [campusId, setCampusId] = useState('');
  const [showSchoolForm, setShowSchoolForm] = useState(false);
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [school, setSchool] = useState({ name: '', code: '', institutionType: 'SCHOOL', contactName: '', contactEmail: '', contactPhone: '', primaryBranchName: '' });
  const [student, setStudent] = useState({ givenName: '', familyName: '', admissionNumber: '', branchId: '', sectionId: '', academicYearId: '' });
  const [branchForm, setBranchForm] = useState({ code: '', name: '', city: '', address: '' });
  const [verificationMediaIds, setVerificationMediaIds] = useState('');
  const [reviewVerifId, setReviewVerifId] = useState('');
  const [reviewDecision, setReviewDecision] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [activateYearId, setActivateYearId] = useState('');
  const [setupValues, setSetupValues] = useState<Record<string, string>>({});
  const [teacherUserId, setTeacherUserId] = useState('');
  const [teacherScheduleUserId, setTeacherScheduleUserId] = useState('');
  const [memberRole, setMemberRole] = useState('TEACHER');
  const [scheduleValues, setScheduleValues] = useState<Record<string, string>>({});
  const [calForm, setCalForm] = useState({ branchId: '', eventType: 'EVENT', title: '', startsAt: '', endsAt: '' });
  const [subBillingCycle, setSubBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [statusNotice, setStatusNotice] = useState('');

  const schools = useQuery({ queryKey: ['education', 'institutions'], queryFn: educationService.institutions });
  const institution = schools.data?.find((s) => Number(s.id) === selectedInstitutionId) ?? schools.data?.[0];
  const id = Number(institution?.id ?? 0);

  const students = useQuery({ queryKey: ['education', id, 'students'], queryFn: () => educationService.list(id, 'students'), enabled: id > 0 });
  const enrollments = useQuery({ queryKey: ['education', id, 'enrollments'], queryFn: () => educationService.list(id, 'enrollments'), enabled: id > 0 });
  const branches = useQuery({ queryKey: ['education', id, 'branches'], queryFn: () => educationService.list(id, 'branches'), enabled: id > 0 });
  const years = useQuery({ queryKey: ['education', id, 'academic-years'], queryFn: () => educationService.list(id, 'academic-years'), enabled: id > 0 });
  const classes = useQuery({ queryKey: ['education', id, 'classes'], queryFn: () => educationService.list(id, 'classes'), enabled: id > 0 });
  const sections = useQuery({ queryKey: ['education', id, 'sections'], queryFn: () => educationService.list(id, 'sections'), enabled: id > 0 });
  const courses = useQuery({ queryKey: ['education', id, 'courses'], queryFn: () => educationService.list(id, 'courses'), enabled: id > 0 });
  const curricula = useQuery({ queryKey: ['education', id, 'curricula'], queryFn: () => educationService.list(id, 'curricula'), enabled: id > 0 });
  const verifications = useQuery({ queryKey: ['education', id, 'verification'], queryFn: () => educationService.list(id, 'verification'), enabled: id > 0 && tab === 'overview', retry: false });
  const overviewReport = useQuery({ queryKey: ['education', id, 'overview-report'], queryFn: () => educationService.reportsOverview(id), enabled: id > 0 && tab === 'overview', retry: false });
  const analyticsReport = useQuery({ queryKey: ['education', id, 'analytics-report'], queryFn: () => educationService.reportsAnalytics(id), enabled: id > 0 && tab === 'overview', retry: false });
  const subPlans = useQuery({ queryKey: ['education', 'subscription-plans'], queryFn: educationService.subscriptionPlans, enabled: tab === 'overview', retry: false });
  const subscription = useQuery({ queryKey: ['education', id, 'subscription'], queryFn: () => educationService.subscription(id), enabled: id > 0 && tab === 'overview', retry: false });
  const subInvoices = useQuery({ queryKey: ['education', id, 'subscription-invoices'], queryFn: () => educationService.subscriptionInvoices(id), enabled: id > 0 && tab === 'overview', retry: false });
  const calendar = useQuery({ queryKey: ['education', id, 'calendar'], queryFn: () => educationService.list(id, 'calendar'), enabled: id > 0 && tab === 'academics' });
  const finance = useQuery({ queryKey: ['education', id, 'finance'], queryFn: () => educationService.financeSummary(id), enabled: id > 0 && tab === 'fees', retry: false });
  const dues = useQuery({ queryKey: ['education', id, 'dues'], queryFn: () => educationService.dues(id), enabled: id > 0 && tab === 'fees', retry: false });
  const parentDashboard = useQuery({ queryKey: ['education', 'parent-dashboard'], queryFn: () => educationService.dashboard('parents'), enabled: tab === 'family' || tab === 'parent-portal', retry: false });
  const studentDashboard = useQuery({ queryKey: ['education', 'student-dashboard'], queryFn: () => educationService.dashboard('students'), enabled: tab === 'family' || tab === 'student-portal', retry: false });
  const inbox = useQuery({ queryKey: ['education', 'notifications'], queryFn: educationService.notifications, enabled: tab === 'family' || tab === 'parent-portal' || tab === 'student-portal', retry: false });
  const teacherAllocations = useQuery({ queryKey: ['education', id, 'teacher-allocations'], queryFn: () => educationService.list(id, 'teacher-allocations'), enabled: id > 0 && tab === 'teacher-portal', retry: false });
  const teacherSchedule = useQuery({ queryKey: ['education', id, 'teacher-timetable', teacherScheduleUserId], queryFn: () => educationService.teacherTimetable(id, Number(teacherScheduleUserId)), enabled: id > 0 && Number(teacherScheduleUserId) > 0 && tab === 'academics', retry: false });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['education'] });
  const onboard = useMutation({
    mutationFn: () => educationService.onboard({ ...school, primaryBranchName: school.primaryBranchName || school.name }),
    onSuccess: async () => { setShowSchoolForm(false); setStatusNotice('Institution created.'); await invalidate(); },
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const addBranch = useMutation({
    mutationFn: () => educationService.addBranch(id, branchForm),
    onSuccess: async () => { setBranchForm({ code: '', name: '', city: '', address: '' }); setStatusNotice('Branch created.'); await invalidate(); },
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const submitVerification = useMutation({
    mutationFn: () => educationService.submitVerification(id, { mediaIds: verificationMediaIds.split(',').map((s) => s.trim()).filter(Boolean) }),
    onSuccess: async () => { setVerificationMediaIds(''); setStatusNotice('Verification evidence submitted.'); await invalidate(); },
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const reviewVerification = useMutation({
    mutationFn: () => educationService.reviewVerification(id, Number(reviewVerifId), { decision: reviewDecision }),
    onSuccess: async () => { setStatusNotice(`Verification ${reviewDecision.toLowerCase()}.`); await invalidate(); },
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const activateYear = useMutation({
    mutationFn: () => educationService.activateYear(id, Number(activateYearId)),
    onSuccess: async () => { setStatusNotice('Academic year activated.'); await invalidate(); },
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const saveSetup = useMutation({
    mutationFn: ({ resource, payload }: { resource: string; payload: EducationRecord }) => educationService.create(id, resource, payload),
    onSuccess: async () => { setSetupValues({}); setStatusNotice('Academic record created.'); await invalidate(); },
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const addTeacher = useMutation({
    mutationFn: () => educationService.addMember(id, { userId: Number(teacherUserId), role: memberRole }),
    onSuccess: async () => { setTeacherUserId(''); setStatusNotice(`Member (${memberRole}) added.`); await invalidate(); },
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const saveTimetable = useMutation({
    mutationFn: () => educationService.createTimetable(id, {
      ...scheduleValues,
      branchId: Number(scheduleValues.branchId),
      sectionId: Number(scheduleValues.sectionId),
      academicYearId: Number(scheduleValues.academicYearId),
      courseId: Number(scheduleValues.courseId),
      teacherUserId: Number(scheduleValues.teacherUserId),
      dayOfWeek: Number(scheduleValues.dayOfWeek),
    }),
    onSuccess: async () => { setScheduleValues({}); setStatusNotice('Timetable entry added.'); await invalidate(); },
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const deactivateTimetable = useMutation({
    mutationFn: (entryId: number) => educationService.deactivateTimetable(id, entryId),
    onSuccess: async () => { setStatusNotice('Timetable entry deactivated.'); await invalidate(); },
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const saveCalendar = useMutation({
    mutationFn: () => educationService.create(id, 'calendar', {
      branchId: Number(calForm.branchId || branches.data?.[0]?.id),
      eventType: calForm.eventType,
      title: calForm.title,
      startsAt: calForm.startsAt,
      endsAt: calForm.endsAt,
      status: 'PUBLISHED',
    }),
    onSuccess: async () => { setCalForm({ branchId: '', eventType: 'EVENT', title: '', startsAt: '', endsAt: '' }); setStatusNotice('Calendar event published.'); await invalidate(); },
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const changePlan = useMutation({
    mutationFn: (planCode: string) => educationService.updateSubscription(id, planCode, subBillingCycle),
    onSuccess: async () => { setStatusNotice('Institution subscription updated.'); await invalidate(); },
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const addStudent = useMutation({
    mutationFn: async () => {
      const created = await educationService.create(id, 'students', { ...student, branchId: Number(student.branchId), admissionDate: new Date().toISOString().slice(0, 10) });
      if (student.sectionId && student.academicYearId && student.branchId) {
        await educationService.admit(id, Number(created.id), { branchId: Number(student.branchId), sectionId: Number(student.sectionId), academicYearId: Number(student.academicYearId), admissionDate: new Date().toISOString().slice(0, 10) });
      }
      return created;
    },
    onSuccess: async () => {
      setShowStudentForm(false);
      setStudent({ givenName: '', familyName: '', admissionNumber: '', branchId: '', sectionId: '', academicYearId: '' });
      setStatusNotice('Student saved.');
      await invalidate();
    },
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const mark = useMutation({
    mutationFn: ({ studentId, enrollmentId, status }: { studentId: number; enrollmentId: number; status: 'PRESENT' | 'ABSENT' }) =>
      educationService.attendance(id, studentId, enrollmentId, status),
    onSuccess: invalidate,
    onError: (e: Error) => setStatusNotice(e.message),
  });
  const markRead = useMutation({ mutationFn: educationService.markNotificationRead, onSuccess: invalidate });
  const activeStudents = useMemo(() => (students.data ?? []).filter((s) => String(s.status ?? '').toUpperCase() === 'ADMITTED').length, [students.data]);
  const today = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  if (schools.isLoading) return <div className="grid min-h-[60vh] place-items-center"><LoaderCircle className="animate-spin text-blue-700" /></div>;
  if (schools.error && !institution) {
    return (
      <div className="mx-auto mt-12 max-w-xl rounded-2xl border bg-white p-8 text-center">
        <AlertCircle className="mx-auto text-red-600" />
        <h2 className="mt-3 text-lg font-bold">Education data could not load</h2>
        <p className="mt-2 text-sm text-slate-500">{errorText(schools.error)}</p>
        <button onClick={() => schools.refetch()} className="mt-4 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Try again</button>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold tracking-[.18em] text-blue-700">MANA EDUCATION</div>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">{t('title')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={locale} onChange={(e) => setLocale(e.target.value as EducationLocale)} className="rounded-xl border bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
            {EDUCATION_LOCALES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          {(branches.data?.length ?? 0) > 1 && (
            <select aria-label="Campus" value={campusId} onChange={(e) => setCampusId(e.target.value)} className="rounded-xl border bg-white px-3 py-2 text-sm">
              <option value="">All campuses</option>
              {branches.data?.map((b) => <option key={String(b.id)} value={String(b.id)}>{text(b, 'name')}</option>)}
            </select>
          )}
          {(schools.data?.length ?? 0) > 1 && (
            <select value={id} onChange={(e) => { setSelectedInstitutionId(Number(e.target.value)); setCampusId(''); }} className="rounded-xl border bg-white px-3 py-2 text-sm">
              {schools.data?.map((s) => <option key={s.id} value={s.id}>{text(s, 'name')}</option>)}
            </select>
          )}
          <button onClick={() => setShowSchoolForm((v) => !v)} className="inline-flex items-center gap-2 rounded-xl border bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
            <GraduationCap className="h-5 w-5 text-blue-700" /> {showSchoolForm ? 'Close form' : '+ New institution'}
          </button>
        </div>
      </div>

      {statusNotice && <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-900">{statusNotice}</div>}

      <EducationEcosystemPortalNav activeTab={tab} onSelectTab={setTab} />

      {institution && !showSchoolForm ? (
        <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-4">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-blue-100 text-blue-700"><School /></div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-slate-900">{text(institution, 'name')}</div>
            <div className="mt-1 text-xs text-slate-500">{text(institution, 'institution_type', 'institutionType')} · {text(institution, 'code')} · {text(institution, 'status')}</div>
          </div>
          <span className={`rounded-full px-3 py-1 text-[10px] font-bold ${String(institution.status).toUpperCase() === 'VERIFIED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
            {String(institution.status).toUpperCase() === 'VERIFIED' ? 'VERIFIED' : 'SETUP IN PROGRESS'}
          </span>
        </div>
      ) : (
        <section className="mb-6 rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Set up your institution</h2>
          <p className="mt-1 text-sm text-slate-500">Create a school or college workspace linked to this Mana community.</p>
          {!showSchoolForm && !institution ? (
            <button onClick={() => setShowSchoolForm(true)} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} />Create institution</button>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <select value={school.institutionType} onChange={(e) => setSchool((p) => ({ ...p, institutionType: e.target.value }))} className="rounded-xl border px-3 py-2.5 text-sm">
                <option value="SCHOOL">SCHOOL</option><option value="COLLEGE">COLLEGE</option><option value="UNIVERSITY">UNIVERSITY</option><option value="PRESCHOOL">PRESCHOOL</option><option value="COACHING">COACHING</option><option value="OTHER">OTHER</option>
              </select>
              {(['name', 'code', 'contactName', 'contactEmail', 'contactPhone', 'primaryBranchName'] as const).map((k) => (
                <input key={k} value={school[k]} onChange={(e) => setSchool((p) => ({ ...p, [k]: e.target.value }))} placeholder={{ name: 'Institution name', code: 'Institution code', contactName: 'Contact person', contactEmail: 'Contact email', contactPhone: 'Phone', primaryBranchName: 'Primary branch name' }[k]} className="rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-blue-500" />
              ))}
              <div className="flex gap-2 sm:col-span-2">
                <button disabled={onboard.isPending || !school.name || !school.code || !school.contactName || !school.contactEmail} onClick={() => onboard.mutate()} className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{onboard.isPending ? 'Creating…' : 'Create institution'}</button>
                <button onClick={() => setShowSchoolForm(false)} className="rounded-xl border px-4 py-2.5 text-sm">Cancel</button>
              </div>
              <p className="text-xs text-slate-500 sm:col-span-2">Institution onboarding is enabled for SCHOOL, COLLEGE, UNIVERSITY, COACHING, and PRESCHOOL community accounts.</p>
            </div>
          )}
        </section>
      )}

      <nav className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${tab === t.id ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
            <t.icon size={16} />{t.label}
          </button>
        ))}
      </nav>

      {tab === 'overview' && (
        <>
          {id > 0 && <EducationP3OperationsPanel institutionId={id} mode="dashboard" branchId={campusId} onNavigate={(t) => setTab(t as Tab)} />}
          <section className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Students" value={String(students.data?.length ?? 0)} icon={<Users />} />
            <Metric label="Admitted" value={String(activeStudents)} icon={<Check />} />
            <Metric label="Branches" value={String(branches.data?.length ?? 0)} icon={<School />} />
            <Metric label="Academic years" value={String(years.data?.length ?? 0)} icon={<CalendarDays />} />
          </section>
          <section className="mb-5 rounded-2xl border bg-white p-5">
            <h2 className="text-lg font-bold">Today · {today}</h2>
            <p className="mt-1 text-sm text-slate-500">Use the workspace tabs to manage enrollment, attendance, LMS/exams, fees, campus operations, and family communities.</p>
            {overviewReport.data && (
              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-4">
                <div className="rounded-lg bg-slate-50 p-3">Present today: <strong>{text(overviewReport.data.attendance, 'present_today')}</strong></div>
                <div className="rounded-lg bg-slate-50 p-3">Alumni: <strong>{text(overviewReport.data.career, 'alumni')}</strong></div>
                <div className="rounded-lg bg-slate-50 p-3">Active jobs: <strong>{text(overviewReport.data.career, 'active_jobs')}</strong></div>
                <div className="rounded-lg bg-slate-50 p-3">Fees due: <strong>{money(overviewReport.data.fees?.outstanding)}</strong></div>
              </div>
            )}
            {analyticsReport.data && (
              <div className="mt-4 grid gap-2 rounded-xl border bg-slate-50 p-4 text-xs sm:grid-cols-3 lg:grid-cols-6">
                <div><div className="text-slate-500">30d Attendance</div><strong>{text(analyticsReport.data.attendance, 'present_30d')}/{text(analyticsReport.data.attendance, 'records_30d')} present</strong></div>
                <div><div className="text-slate-500">Avg exam %</div><strong>{Number(analyticsReport.data.academics?.avg_exam_percent ?? 0).toFixed(1)}% ({text(analyticsReport.data.academics, 'quizzes')} quizzes)</strong></div>
                <div><div className="text-slate-500">Fee collected</div><strong>{money(analyticsReport.data.finance?.collected)} / {money(analyticsReport.data.finance?.invoiced)}</strong></div>
                <div><div className="text-slate-500">Library loans</div><strong>{text(analyticsReport.data.campus, 'active_loans')} active / {text(analyticsReport.data.campus, 'library_books')} books</strong></div>
                <div><div className="text-slate-500">Hostel beds</div><strong>{text(analyticsReport.data.campus, 'hostel_occupied')} / {text(analyticsReport.data.campus, 'hostel_capacity')}</strong></div>
                <div><div className="text-slate-500">Jobs & Internships</div><strong>{text(analyticsReport.data.career, 'active_jobs')} ({text(analyticsReport.data.career, 'internships')} intern)</strong></div>
              </div>
            )}
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tabs.filter((t) => t.id !== 'overview').map((t) => (
                <button key={t.id} onClick={() => setTab(t.id)} className="flex items-center gap-3 rounded-xl border p-4 text-left hover:border-blue-300 hover:bg-blue-50">
                  <t.icon className="text-blue-700" size={20} /><span className="font-semibold text-slate-800">{t.label}</span><ChevronRight className="ml-auto h-4 w-4 text-slate-400" />
                </button>
              ))}
            </div>
          </section>
          {id > 0 && (
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border bg-white p-5 space-y-3">
                <h3 className="font-bold">Branches</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input placeholder="Branch code" value={branchForm.code} onChange={(e) => setBranchForm((p) => ({ ...p, code: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
                  <input placeholder="Branch name" value={branchForm.name} onChange={(e) => setBranchForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
                  <input placeholder="City" value={branchForm.city} onChange={(e) => setBranchForm((p) => ({ ...p, city: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
                  <button disabled={!branchForm.code || !branchForm.name || addBranch.isPending} onClick={() => addBranch.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Add branch</button>
                </div>
              </div>
              <div className="rounded-2xl border bg-white p-5 space-y-3">
                <h3 className="font-bold">Institution Verification ({(verifications.data ?? []).length})</h3>
                <EducationS3UploadField
                  communityId={Number(institution?.community_id ?? 0)}
                  moduleId={String(id)}
                  label="Upload evidence to S3"
                  multiple
                  onUploaded={(mediaId) => setVerificationMediaIds((prev) => (prev ? `${prev}, ${mediaId}` : mediaId))}
                />
                <div className="flex gap-2">
                  <input placeholder="Evidence media UUIDs (comma-separated)" value={verificationMediaIds} onChange={(e) => setVerificationMediaIds(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
                  <button disabled={!verificationMediaIds.trim() || submitVerification.isPending} onClick={() => submitVerification.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Submit</button>
                </div>
                <div className="flex gap-2">
                  <input placeholder="Verification ID" value={reviewVerifId} onChange={(e) => setReviewVerifId(e.target.value)} className="w-32 rounded-lg border px-3 py-2 text-sm" />
                  <select value={reviewDecision} onChange={(e) => setReviewDecision(e.target.value as 'APPROVED' | 'REJECTED')} className="rounded-lg border px-3 py-2 text-sm"><option value="APPROVED">APPROVED</option><option value="REJECTED">REJECTED</option></select>
                  <button disabled={!reviewVerifId || reviewVerification.isPending} onClick={() => reviewVerification.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Review</button>
                </div>
              </div>
              <div className="rounded-2xl border bg-white p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">SaaS Plan & Quota</h3>
                  <select value={subBillingCycle} onChange={(e) => setSubBillingCycle(e.target.value as 'MONTHLY' | 'ANNUAL')} className="rounded-lg border px-2 py-1 text-xs">
                    <option value="MONTHLY">MONTHLY</option><option value="ANNUAL">ANNUAL</option>
                  </select>
                </div>
                {subscription.data && (
                  <div className="rounded-lg bg-slate-50 p-3 text-xs space-y-1">
                    <div><strong>Plan:</strong> {text(subscription.data, 'plan_code', 'planCode')} ({text(subscription.data, 'status')})</div>
                    <div><strong>Students:</strong> {text(subscription.data, 'activeStudents')} / {text(subscription.data, 'max_students', 'maxStudents')} · <strong>Branches:</strong> {text(subscription.data, 'activeBranches')} / {text(subscription.data, 'max_branches', 'maxBranches')}</div>
                    <div><strong>Invoices:</strong> {(subInvoices.data ?? []).length}</div>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {(subPlans.data ?? []).map((p) => (
                    <button key={p.code} disabled={changePlan.isPending} onClick={() => changePlan.mutate(String(p.code))} className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold hover:bg-blue-50">
                      {text(p, 'code')} ({money(subBillingCycle === 'ANNUAL' ? p.annual_price : p.monthly_price)})
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {id > 0 && <EducationP2ConsolidationPanel institutionId={id} communityId={Number(institution?.community_id ?? 0)} institutionCode={text(institution, 'code')} mode="overview" branches={branches.data ?? []} sections={sections.data ?? []} students={students.data ?? []} />}
          {id > 0 && <EducationP3EnhancementsPanel institutionId={id} mode="overview" students={students.data ?? []} sections={sections.data ?? []} />}
          {id > 0 && <EducationP0OperationsPanel institutionId={id} mode="reports" sections={sections.data ?? []} />}
          {id > 0 && <EducationP3OperationsPanel institutionId={id} mode="roles" branches={branches.data ?? []} sections={sections.data ?? []} />}
        </>
      )}

      {tab === 'students' && (
        <>
          <section className="rounded-2xl border bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-xl font-bold">Student register</h2><p className="text-sm text-slate-500">Student records and admissions for this institution.</p></div>
              <button onClick={() => setShowStudentForm((v) => !v)} disabled={!institution} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} />{showStudentForm ? 'Close' : 'Add student'}</button>
            </div>
            {showStudentForm && (
              <div className="mb-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
                {(['givenName', 'familyName', 'admissionNumber'] as const).map((k) => (
                  <input key={k} placeholder={{ givenName: 'First name', familyName: 'Last name', admissionNumber: 'Admission number' }[k]} value={student[k]} onChange={(e) => setStudent((p) => ({ ...p, [k]: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
                ))}
                <select value={student.branchId} onChange={(e) => setStudent((p) => ({ ...p, branchId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">Select branch</option>{(branches.data ?? []).map((b) => <option key={b.id} value={b.id}>{text(b, 'name')}</option>)}</select>
                <select value={student.sectionId} onChange={(e) => setStudent((p) => ({ ...p, sectionId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">Save profile without section</option>{(sections.data ?? []).map((s) => <option key={s.id} value={s.id}>{text(s, 'name')}</option>)}</select>
                <select value={student.academicYearId} onChange={(e) => setStudent((p) => ({ ...p, academicYearId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">Select academic year to admit</option>{(years.data ?? []).map((y) => <option key={y.id} value={y.id}>{text(y, 'name')}</option>)}</select>
                <button disabled={addStudent.isPending || !student.givenName || !student.admissionNumber || !student.branchId} onClick={() => addStudent.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{addStudent.isPending ? 'Saving…' : 'Save student'}</button>
                <p className="self-center text-xs text-slate-500 sm:col-span-2">Selecting a section and academic year also admits the student.</p>
              </div>
            )}
            {students.error ? <ErrorBox error={students.error} /> : students.isLoading ? <Loading /> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead><tr className="border-b text-xs uppercase tracking-wide text-slate-400"><th className="pb-3">Student</th><th className="pb-3">Admission ID</th><th className="pb-3">Branch</th><th className="pb-3">Status</th></tr></thead>
                  <tbody>
                    {(students.data ?? []).map((s) => (
                      <tr key={s.id} className="border-b last:border-0">
                        <td className="py-3 font-semibold text-slate-800">{text(s, 'given_name', 'givenName')} {text(s, 'family_name', 'familyName')}</td>
                        <td>{text(s, 'admission_number', 'admissionNumber', 'student_code', 'studentCode')}</td>
                        <td>{text(branches.data?.find((b) => String(b.id) === String(s.branch_id ?? s.branchId)), 'name')}</td>
                        <td><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{text(s, 'status')}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!students.data?.length && <Empty text="No student profiles yet. Add the first profile to start your register." />}
              </div>
            )}
          </section>
          {id > 0 && <EducationStudentPanel institutionId={id} communityId={Number(institution?.community_id ?? 0)} students={students.data ?? []} branches={branches.data ?? []} sections={sections.data ?? []} years={years.data ?? []} courses={courses.data ?? []} />}
          {id > 0 && <EducationExtendedPanel institutionId={id} mode="students" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} />}
          {id > 0 && <EducationEnhancementsPanel institutionId={id} mode="students" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} sections={sections.data ?? []} />}
          {id > 0 && <EducationP1ParityPanel institutionId={id} institutionCode={text(institution, 'code')} mode="students" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} sections={sections.data ?? []} />}
          {id > 0 && <EducationP0OperationsPanel institutionId={id} mode="discipline" students={students.data ?? []} />}
          {id > 0 && <EducationP1OperationsPanel institutionId={id} mode="health" students={students.data ?? []} />}
          {id > 0 && <EducationP1OperationsPanel institutionId={id} mode="admissions" />}
          {id > 0 && <EducationP2OperationsPanel institutionId={id} mode="documents" students={students.data ?? []} />}
        </>
      )}

      {tab === 'attendance' && (
        <section className="rounded-2xl border bg-white p-5">
          <h2 className="text-xl font-bold">Class attendance</h2>
          <p className="mb-4 text-sm text-slate-500">Mark today’s attendance for students with active enrollments.</p>
          {students.error || enrollments.error ? <ErrorBox error={students.error ?? enrollments.error} /> : (students.data ?? []).map((s) => {
            const enrollment = (enrollments.data ?? []).find((e) => String(e.student_id ?? e.studentId) === String(s.id) && String(e.status).toUpperCase() === 'ACTIVE');
            return (
              <div key={s.id} className="flex flex-wrap items-center gap-3 border-b py-3 last:border-0">
                <div className="min-w-0 flex-1"><div className="font-semibold">{text(s, 'given_name', 'givenName')} {text(s, 'family_name', 'familyName')}</div><div className="text-xs text-slate-500">{text(s, 'admission_number', 'admissionNumber')}</div></div>
                {enrollment ? (
                  <>
                    <button onClick={() => mark.mutate({ studentId: Number(s.id), enrollmentId: Number(enrollment.id), status: 'PRESENT' })} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">Present</button>
                    <button onClick={() => mark.mutate({ studentId: Number(s.id), enrollmentId: Number(enrollment.id), status: 'ABSENT' })} className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">Absent</button>
                  </>
                ) : <span className="text-xs text-amber-700">Needs active enrollment</span>}
              </div>
            );
          })}
          {!students.data?.length && <Empty text="Add and admit students before taking attendance." />}
          {id > 0 && <EducationExtendedPanel institutionId={id} mode="attendance" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} />}
          {id > 0 && <EducationEnhancementsPanel institutionId={id} mode="attendance" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} sections={sections.data ?? []} />}
          {id > 0 && <EducationP0OperationsPanel institutionId={id} mode="corrections" students={students.data ?? []} />}
        </section>
      )}

      {tab === 'academics' && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border bg-white p-5">
              <h2 className="mb-3 text-xl font-bold">Academic setup</h2>
              <div className="grid gap-2 text-sm text-slate-600">
                {([['Branches', branches.data], ['Academic years', years.data], ['Courses', courses.data], ['Classes', classes.data], ['Sections', sections.data]] as const).map(([label, rows]) => (
                  <div key={label} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2"><span>{label}</span><strong>{Array.isArray(rows) ? rows.length : 0}</strong></div>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <select value={activateYearId} onChange={(e) => setActivateYearId(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm"><option value="">Activate academic year...</option>{(years.data ?? []).map((y) => <option key={y.id} value={y.id}>{text(y, 'name')} ({text(y, 'status')})</option>)}</select>
                <button disabled={!activateYearId || activateYear.isPending} onClick={() => activateYear.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Activate</button>
              </div>
              <SetupComposer branches={branches.data ?? []} years={years.data ?? []} classes={classes.data ?? []} courses={courses.data ?? []} values={setupValues} setValues={setSetupValues} busy={saveSetup.isPending} onSave={(resource, payload) => saveSetup.mutate({ resource, payload })} />
              <div className="mt-4 border-t pt-4">
                <h3 className="font-bold">Institution staff &amp; teacher membership</h3>
                <p className="mb-2 text-xs text-slate-500">Enter a user ID from this Mana community and assign an operational role.</p>
                <div className="flex flex-wrap gap-2">
                  <input value={teacherUserId} onChange={(e) => setTeacherUserId(e.target.value)} inputMode="numeric" placeholder="User ID" className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm" />
                  <select value={memberRole} onChange={(e) => setMemberRole(e.target.value)} className="rounded-lg border px-3 py-2 text-sm">
                    <option value="TEACHER">TEACHER</option>
                    <option value="PRINCIPAL">PRINCIPAL</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="FINANCE_OFFICER">FINANCE_OFFICER</option>
                    <option value="TRANSPORT_MANAGER">TRANSPORT_MANAGER</option>
                    <option value="LIBRARIAN">LIBRARIAN</option>
                    <option value="WARDEN">WARDEN</option>
                    <option value="STAFF">STAFF</option>
                  </select>
                  <button disabled={!teacherUserId || addTeacher.isPending} onClick={() => addTeacher.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Add member</button>
                </div>
              </div>
              <div className="mt-4 border-t pt-4">
                <h3 className="font-bold">Schedule a class</h3>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {[['branchId', 'Branch ID'], ['sectionId', 'Section ID'], ['academicYearId', 'Academic year ID'], ['courseId', 'Course ID'], ['teacherUserId', 'Teacher user ID'], ['dayOfWeek', 'Day (1–7)'], ['startsAt', 'Start time (HH:mm:ss)'], ['endsAt', 'End time (HH:mm:ss)'], ['effectiveFrom', 'Effective from (YYYY-MM-DD)'], ['room', 'Room']].map(([key, label]) => (
                    <input key={key} value={scheduleValues[key] ?? ''} onChange={(e) => setScheduleValues((v) => ({ ...v, [key]: e.target.value }))} placeholder={label} className="rounded-lg border px-3 py-2 text-sm" />
                  ))}
                  <button disabled={saveTimetable.isPending || Object.values(scheduleValues).filter(Boolean).length < 10} onClick={() => saveTimetable.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{saveTimetable.isPending ? 'Saving…' : 'Add timetable entry'}</button>
                </div>
              </div>
            </section>
            <section className="rounded-2xl border bg-white p-5 space-y-4">
              <div>
                <h2 className="mb-3 text-xl font-bold">Section timetables</h2>
                {(sections.data ?? []).map((sec) => <TimetableSection key={sec.id} id={id} section={sec} onDeactivate={(entryId) => deactivateTimetable.mutate(entryId)} />)}
              </div>
              <div className="border-t pt-4">
                <h2 className="mb-2 text-lg font-bold">Teacher schedule &amp; workload</h2>
                <input placeholder="Teacher user ID" value={teacherScheduleUserId} onChange={(e) => setTeacherScheduleUserId(e.target.value)} className="mb-2 w-48 rounded-lg border px-3 py-1.5 text-sm" />
                {teacherSchedule.data && (
                  <div className="space-y-1 text-xs">
                    <div className="rounded bg-blue-50 px-3 py-2 font-semibold text-blue-900">
                      {text(teacherSchedule.data, 'totalPeriods')} periods · {text(teacherSchedule.data, 'weeklyHours')} hrs/week
                    </div>
                    {((teacherSchedule.data.entries as EducationRecord[] | undefined) ?? []).map((e) => (
                      <div key={e.id} className="rounded border px-3 py-1.5">Day {text(e, 'day_of_week')} · {text(e, 'starts_at')}–{text(e, 'ends_at')} · {text(e, 'section_name')} · {text(e, 'course_name')}</div>
                    ))}
                  </div>
                )}
              </div>
              <div className="border-t pt-4">
                <h2 className="mb-3 text-xl font-bold">School calendar</h2>
                <div className="mb-3 grid gap-2 sm:grid-cols-2">
                  <input placeholder="Event title" value={calForm.title} onChange={(e) => setCalForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
                  <select value={calForm.eventType} onChange={(e) => setCalForm((p) => ({ ...p, eventType: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="EVENT">EVENT</option><option value="HOLIDAY">HOLIDAY</option><option value="EXAM">EXAM</option><option value="TERM">TERM</option><option value="DEADLINE">DEADLINE</option></select>
                  <input placeholder="Starts (ISO offset)" value={calForm.startsAt} onChange={(e) => setCalForm((p) => ({ ...p, startsAt: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
                  <input placeholder="Ends (ISO offset)" value={calForm.endsAt} onChange={(e) => setCalForm((p) => ({ ...p, endsAt: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
                  <button disabled={!calForm.title || !calForm.startsAt || !calForm.endsAt || saveCalendar.isPending} onClick={() => saveCalendar.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-2">Publish calendar event</button>
                </div>
                {calendar.error ? <ErrorBox error={calendar.error} /> : (calendar.data ?? []).map((event, i) => (
                  <div key={event.id ?? i} className="border-b py-3 last:border-0"><div className="font-semibold">{text(event, 'title')}</div><div className="text-xs text-slate-500">{text(event, 'event_type', 'eventType')} · {text(event, 'starts_at', 'startsAt')}</div></div>
                ))}
                {!calendar.isLoading && !calendar.data?.length && <Empty text="No calendar events published yet." />}
              </div>
            </section>
          </div>
          {id > 0 && <EducationAcademicsPanel institutionId={id} communityId={Number(institution?.community_id ?? 0)} branches={branches.data ?? []} sections={sections.data ?? []} years={years.data ?? []} courses={courses.data ?? []} students={students.data ?? []} curricula={curricula.data ?? []} />}
          {id > 0 && <EducationExtendedPanel institutionId={id} mode="academics" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} />}
          {id > 0 && <EducationEnhancementsPanel institutionId={id} mode="academics" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} sections={sections.data ?? []} />}
          {id > 0 && <EducationP1ParityPanel institutionId={id} mode="academics" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} sections={sections.data ?? []} />}
          {id > 0 && <EducationP3EnhancementsPanel institutionId={id} mode="academics" students={students.data ?? []} sections={sections.data ?? []} />}
        </>
      )}

      {tab === 'fees' && (
        <>
          <div className="grid gap-4 lg:grid-cols-[1fr_1.35fr]">
            <section className="rounded-2xl border bg-white p-5">
              <h2 className="text-xl font-bold">Fee account</h2>
              {finance.error ? <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{errorText(finance.error)}<p className="mt-1 text-xs">Finance requires an institution administrator and verified institution status.</p></div> : (
                <><Metric label="Invoiced" value={money(finance.data?.fees?.invoiced)} icon={<CircleDollarSign />} /><Metric label="Collected" value={money(finance.data?.fees?.collected)} icon={<Check />} /><Metric label="Outstanding" value={money(finance.data?.fees?.outstanding)} icon={<Bell />} /></>
              )}
            </section>
            <section className="rounded-2xl border bg-white p-5">
              <h2 className="mb-3 text-xl font-bold">Outstanding dues</h2>
              {dues.error ? <ErrorBox error={dues.error} /> : (dues.data ?? []).map((d, i) => (
                <div key={d.id ?? i} className="flex justify-between gap-3 border-b py-3 last:border-0"><div><div className="font-semibold">{text(d, 'customer_name', 'customerName', 'invoice_code', 'invoiceCode')}</div><div className="text-xs text-slate-500">Fee Inv #{d.id} · Due {text(d, 'due_date', 'dueDate')}</div></div><strong>{money(d.net_amount ?? d.netAmount)}</strong></div>
              ))}
              {!dues.isLoading && !dues.data?.length && <Empty text="No outstanding invoices." />}
            </section>
          </div>
          {id > 0 && <EducationFinancePanel institutionId={id} years={years.data ?? []} students={students.data ?? []} />}
          {id > 0 && <EducationExtendedPanel institutionId={id} mode="fees" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} />}
          {id > 0 && <EducationEnhancementsPanel institutionId={id} mode="fees" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} sections={sections.data ?? []} />}
        </>
      )}

      {tab === 'campus' && id > 0 && (
        <>
          <EducationCampusPanel institutionId={id} branches={branches.data ?? []} students={students.data ?? []} />
          <EducationExtendedPanel institutionId={id} mode="campus" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} />
          <EducationP1ParityPanel institutionId={id} mode="campus" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} sections={sections.data ?? []} />
          <EducationP1OperationsPanel institutionId={id} mode="library" students={students.data ?? []} />
          <EducationP1OperationsPanel institutionId={id} mode="hostel" />
          <EducationP1OperationsPanel institutionId={id} mode="transport" />
          <EducationP1OperationsPanel institutionId={id} mode="procurement" />
          <EducationP2OperationsPanel institutionId={id} mode="hr" />
        </>
      )}

      {tab === 'student-portal' && (
        <div className="space-y-5">
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border bg-white p-5">
              <h2 className="mb-3 text-xl font-bold">Student Portal</h2>
              <p className="mb-3 text-xs text-slate-500">Academic profiles, class enrollments, attendance &amp; Mana Buddy.</p>
              {(studentDashboard.data?.students ?? []).map((c: EducationRecord) => (
                <div key={c.student_id} className="mb-2 rounded-xl bg-slate-50 p-3">
                  <div className="font-semibold">{text(c, 'given_name')} {text(c, 'family_name')}</div>
                  <div className="text-xs text-slate-500">{text(c, 'institution_name')} · {text(c, 'section_name')} · Status {text(c, 'status')}</div>
                </div>
              ))}
              {!studentDashboard.isLoading && !studentDashboard.data?.students?.length && (
                <Empty text="No linked student profile found for your account yet. Link a student account in Alumni & Jobs or check with school admin." />
              )}
            </section>
            <section className="rounded-2xl border bg-white p-5">
              <h2 className="mb-3 text-xl font-bold">Student Inbox &amp; Alerts</h2>
              {inbox.error ? <ErrorBox error={inbox.error} /> : (inbox.data ?? []).map((n) => (
                <button key={n.id} onClick={() => !n.read_at && markRead.mutate(Number(n.id))} className="mb-2 flex w-full items-start gap-3 rounded-xl border p-3 text-left hover:bg-slate-50">
                  <Bell className="mt-1 h-4 w-4 shrink-0 text-blue-700" />
                  <span className="min-w-0 flex-1"><strong className="block text-sm">{text(n, 'title')}</strong><span className="text-xs text-slate-500">{text(n, 'body')}</span></span>
                  {!n.read_at && <span className="mt-1 h-2 w-2 rounded-full bg-blue-700" />}
                </button>
              ))}
              {!inbox.isLoading && !inbox.data?.length && <Empty text="No student alerts right now." />}
            </section>
          </div>
          {id > 0 && <EducationStudentPanel institutionId={id} communityId={Number(institution?.community_id ?? 0)} students={students.data ?? []} branches={branches.data ?? []} sections={sections.data ?? []} years={years.data ?? []} courses={courses.data ?? []} />}
          {id > 0 && <EducationCommunityPanel institutionId={id} communityId={Number(institution?.community_id ?? 0)} mode="family" students={students.data ?? []} sections={sections.data ?? []} />}
          {id > 0 && <EducationP2OperationsPanel institutionId={id} mode="houses" readOnly />}
        </div>
      )}

      {tab === 'parent-portal' && (
        <div className="space-y-5">
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border bg-white p-5">
              <h2 className="mb-3 text-xl font-bold">Parent Portal — Children Overview</h2>
              <p className="mb-3 text-xs text-slate-500">Multi-child attendance, open learning tasks, fee dues &amp; pickup safety controls.</p>
              {(parentDashboard.data?.children ?? []).map((c: EducationRecord) => (
                <div key={c.student_id} className="mb-2 rounded-xl bg-slate-50 p-3">
                  <div className="font-semibold">{text(c, 'given_name')} {text(c, 'family_name')}</div>
                  <div className="text-xs text-slate-500">{text(c, 'institution_name')} · {text(c, 'section_name')}</div>
                  <div className="mt-1 text-xs text-slate-600">Open tasks: {text(c, 'open_learning_tasks')} · Fees due: {money(c.outstanding_fees)}</div>
                </div>
              ))}
              {!parentDashboard.isLoading && !parentDashboard.data?.children?.length && (
                <Empty text="No linked children returned for this guardian account." />
              )}
            </section>
            <section className="rounded-2xl border bg-white p-5">
              <h2 className="mb-3 text-xl font-bold">Parent Notifications ({parentDashboard.data?.unreadCount ?? 0} unread)</h2>
              {inbox.error ? <ErrorBox error={inbox.error} /> : (inbox.data ?? []).map((n) => (
                <button key={n.id} onClick={() => !n.read_at && markRead.mutate(Number(n.id))} className="mb-2 flex w-full items-start gap-3 rounded-xl border p-3 text-left hover:bg-slate-50">
                  <Bell className="mt-1 h-4 w-4 shrink-0 text-blue-700" />
                  <span className="min-w-0 flex-1"><strong className="block text-sm">{text(n, 'title')}</strong><span className="text-xs text-slate-500">{text(n, 'body')}</span></span>
                  {!n.read_at && <span className="mt-1 h-2 w-2 rounded-full bg-blue-700" />}
                </button>
              ))}
              {!inbox.isLoading && !inbox.data?.length && <Empty text="You're all caught up." />}
            </section>
          </div>
          {id > 0 && <EducationEnhancementsPanel institutionId={id} mode="family" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} sections={sections.data ?? []} />}
          {id > 0 && <EducationP2ConsolidationPanel institutionId={id} communityId={Number(institution?.community_id ?? 0)} institutionCode={text(institution, 'code')} mode="family" branches={branches.data ?? []} sections={sections.data ?? []} students={students.data ?? []} />}
          {id > 0 && <EducationP0OperationsPanel institutionId={id} mode="discipline" readOnly students={[]} />}
          {id > 0 && <EducationP1OperationsPanel institutionId={id} mode="parent" />}
          {id > 0 && <EducationP2OperationsPanel institutionId={id} mode="houses" readOnly />}
          {id > 0 && <EducationP2OperationsPanel institutionId={id} mode="documents" readOnly />}
          {id > 0 && <EducationP0OperationsPanel institutionId={id} mode="family" students={students.data ?? []} sections={sections.data ?? []} />}
        </div>
      )}

      {tab === 'teacher-portal' && (
        <div className="space-y-5">
          <section className="rounded-2xl border bg-white p-5">
            <h2 className="text-xl font-bold">Teacher Portal — Allocated Classes &amp; Assessments</h2>
            <p className="mt-1 mb-4 text-xs text-slate-500">Manage allocated classes, section timetables, homework, quizzes, grading &amp; lesson plans.</p>
            {(teacherAllocations.data ?? []).length === 0 ? (
              <Empty text="No teacher allocations configured for this institution yet." />
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {(teacherAllocations.data ?? []).map((alloc, i) => (
                  <div key={alloc.id ?? i} className="rounded-xl border bg-slate-50 p-3 text-xs">
                    <div className="font-bold text-slate-800">Teacher #{text(alloc, 'teacher_user_id', 'teacherUserId')}</div>
                    <div className="text-slate-500">Section #{text(alloc, 'section_id', 'sectionId')} · Course #{text(alloc, 'course_id', 'courseId')}</div>
                  </div>
                ))}
              </div>
            )}
          </section>
          {id > 0 && <EducationAcademicsPanel institutionId={id} communityId={Number(institution?.community_id ?? 0)} branches={branches.data ?? []} sections={sections.data ?? []} years={years.data ?? []} courses={courses.data ?? []} students={students.data ?? []} curricula={curricula.data ?? []} />}
          {id > 0 && <EducationP3EnhancementsPanel institutionId={id} mode="academics" students={students.data ?? []} sections={sections.data ?? []} />}
        </div>
      )}

      {tab === 'family' && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border bg-white p-5">
              <h2 className="mb-3 text-xl font-bold">Parent & student dashboard</h2>
              {parentDashboard.data?.children?.map((c: EducationRecord) => (
                <div key={c.student_id} className="mb-2 rounded-xl bg-slate-50 p-3"><div className="font-semibold">{text(c, 'given_name')} {text(c, 'family_name')}</div><div className="text-xs text-slate-500">{text(c, 'institution_name')} · {text(c, 'section_name')}</div><div className="mt-1 text-xs text-slate-600">Open work: {text(c, 'open_learning_tasks')} · Fees due: {money(c.outstanding_fees)}</div></div>
              ))}
              {studentDashboard.data?.students?.map((c: EducationRecord) => (
                <div key={c.student_id} className="mb-2 rounded-xl bg-slate-50 p-3"><div className="font-semibold">{text(c, 'given_name')} {text(c, 'family_name')}</div><div className="text-xs text-slate-500">{text(c, 'institution_name')} · {text(c, 'section_name')}</div></div>
              ))}
              {!parentDashboard.data?.children?.length && !studentDashboard.data?.students?.length && <Empty text="No linked student or guardian profile was returned for this account." />}
            </section>
            <section className="rounded-2xl border bg-white p-5">
              <h2 className="mb-3 text-xl font-bold">Education notifications</h2>
              {inbox.error ? <ErrorBox error={inbox.error} /> : (inbox.data ?? []).map((n) => (
                <button key={n.id} onClick={() => !n.read_at && markRead.mutate(Number(n.id))} className="mb-2 flex w-full items-start gap-3 rounded-xl border p-3 text-left hover:bg-slate-50">
                  <Bell className="mt-1 h-4 w-4 shrink-0 text-blue-700" />
                  <span className="min-w-0 flex-1"><strong className="block text-sm">{text(n, 'title')}</strong><span className="text-xs text-slate-500">{text(n, 'body')}</span></span>
                  {!n.read_at && <span className="mt-1 h-2 w-2 rounded-full bg-blue-700" />}
                </button>
              ))}
              {!inbox.isLoading && !inbox.data?.length && <Empty text="You're all caught up." />}
            </section>
          </div>
          <EducationCommunityPanel institutionId={id} communityId={Number(institution?.community_id ?? 0)} mode="family" students={students.data ?? []} sections={sections.data ?? []} />
          {id > 0 && <EducationExtendedPanel institutionId={id} mode="family" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} />}
          {id > 0 && <EducationEnhancementsPanel institutionId={id} mode="family" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} sections={sections.data ?? []} />}
          {id > 0 && <EducationP2ConsolidationPanel institutionId={id} communityId={Number(institution?.community_id ?? 0)} institutionCode={text(institution, 'code')} mode="family" branches={branches.data ?? []} sections={sections.data ?? []} students={students.data ?? []} />}
          {id > 0 && <EducationP0OperationsPanel institutionId={id} mode="family" students={students.data ?? []} sections={sections.data ?? []} />}
        </>
      )}

      {(tab === 'groups' || tab === 'career' || tab === 'ecosystem') && (
        <>
          <EducationCommunityPanel institutionId={id} communityId={Number(institution?.community_id ?? 0)} mode={tab} students={students.data ?? []} sections={sections.data ?? []} />
          {tab === 'ecosystem' && id > 0 && <EducationExtendedPanel institutionId={id} mode="ecosystem" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} />}
          {tab === 'ecosystem' && id > 0 && <EducationEnhancementsPanel institutionId={id} mode="ecosystem" branches={branches.data ?? []} students={students.data ?? []} courses={courses.data ?? []} years={years.data ?? []} sections={sections.data ?? []} />}
          {tab === 'ecosystem' && id > 0 && <EducationP2ConsolidationPanel institutionId={id} communityId={Number(institution?.community_id ?? 0)} institutionCode={text(institution, 'code')} mode="ecosystem" branches={branches.data ?? []} sections={sections.data ?? []} students={students.data ?? []} />}
          {tab === 'ecosystem' && id > 0 && <EducationP3EnhancementsPanel institutionId={id} mode="ecosystem" students={students.data ?? []} sections={sections.data ?? []} />}
          {tab === 'ecosystem' && id > 0 && <EducationP2OperationsPanel institutionId={id} mode="houses" students={students.data ?? []} />}
        </>
      )}
    </main>
  );
}

function Metric({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return <div className="mb-3 rounded-2xl border bg-white p-4"><div className="flex items-center justify-between text-sm text-slate-500"><span>{label}</span><span className="text-blue-700">{icon}</span></div><div className="mt-2 text-2xl font-black text-slate-900">{value}</div></div>;
}
function Empty({ text: message }: { text: string }) { return <div className="rounded-xl border border-dashed p-5 text-center text-sm text-slate-500">{message}</div>; }
function ErrorBox({ error }: { error: unknown }) { return <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{errorText(error)}</div>; }
function Loading() { return <div className="flex justify-center p-8"><LoaderCircle className="animate-spin text-blue-700" /></div>; }
function TimetableSection({ id, section, onDeactivate }: { id: number; section: EducationRecord; onDeactivate: (entryId: number) => void }) {
  const [open, setOpen] = useState(false);
  const query = useQuery({ queryKey: ['education', id, 'timetable', section.id], queryFn: () => educationService.timetable(id, Number(section.id)), enabled: open });
  return (
    <div className="mb-2 rounded-xl border">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between p-3 text-left">
        <span><strong>{text(section, 'name')}</strong><span className="ml-2 text-xs text-slate-500">Class {text(section, 'class_id', 'classId')}</span></span><ChevronDown size={16} />
      </button>
      {open && <div className="px-3 pb-3">{query.error ? <ErrorBox error={query.error} /> : (query.data ?? []).map((t, i) => <div key={t.id ?? i} className="flex flex-wrap items-center justify-between gap-2 border-t py-2 text-sm"><strong>{text(t, 'course_name', 'courseName')}</strong><span>{day(Number(t.day_of_week ?? t.dayOfWeek))}</span><span>{text(t, 'starts_at', 'startsAt')} - {text(t, 'ends_at', 'endsAt')}</span><span className="text-slate-500">{text(t, 'teacher_name', 'teacherName')}</span>{t.id && <button onClick={() => onDeactivate(Number(t.id))} className="text-xs font-semibold text-rose-700">Deactivate</button>}</div>)}</div>}
    </div>
  );
}
function SetupComposer({ branches, years, classes, courses, values, setValues, busy, onSave }: { branches: EducationRecord[]; years: EducationRecord[]; classes: EducationRecord[]; courses: EducationRecord[]; values: Record<string, string>; setValues: React.Dispatch<React.SetStateAction<Record<string, string>>>; busy: boolean; onSave: (resource: string, payload: EducationRecord) => void }) {
  const [resource, setResource] = useState('academic-years');
  const fields: Record<string, string[]> = {
    'academic-years': ['name', 'startsOn', 'endsOn'],
    departments: ['code', 'name', 'description'],
    courses: ['code', 'name', 'gradeLevel'],
    classes: ['branchId', 'gradeLevel', 'name', 'code'],
    sections: ['branchId', 'classId', 'academicYearId', 'name', 'capacity'],
    curricula: ['branchId', 'classId', 'courseId', 'academicYearId', 'title'],
    'teacher-allocations': ['teacherUserId', 'branchId', 'academicYearId', 'sectionId', 'courseId'],
  };
  const numeric = new Set(['branchId', 'classId', 'academicYearId', 'capacity', 'teacherUserId', 'sectionId', 'courseId']);
  const labels: Record<string, string> = { name: 'Name', title: 'Title', description: 'Description', startsOn: 'Start date', endsOn: 'End date', code: 'Code', gradeLevel: 'Grade level', branchId: 'Branch ID', classId: 'Class ID', academicYearId: 'Academic year ID', capacity: 'Capacity', teacherUserId: 'Teacher user ID', sectionId: 'Section ID', courseId: 'Course ID' };
  const options: Record<string, EducationRecord[]> = { branchId: branches, classId: classes, academicYearId: years, courseId: courses };
  return (
    <div className="mt-4 rounded-xl bg-slate-50 p-3">
      <div className="mb-2 flex flex-wrap gap-2">
        <select value={resource} onChange={(e) => { setResource(e.target.value); setValues({}); }} className="rounded-lg border bg-white px-3 py-2 text-sm">
          <option value="academic-years">Academic year</option><option value="departments">Department</option><option value="courses">Course</option><option value="classes">Class</option><option value="sections">Section</option><option value="curricula">Curriculum</option><option value="teacher-allocations">Teacher allocation</option>
        </select>
        <span className="self-center text-xs text-slate-500">Create a school record</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {fields[resource].map((key) => {
          const isSelect = !!options[key];
          return isSelect ? (
            <select key={key} value={values[key] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} className="rounded-lg border bg-white px-3 py-2 text-sm">
              <option value="">{labels[key]}</option>{options[key].map((o) => <option key={o.id} value={o.id}>{text(o, 'name')} · {o.id}</option>)}
            </select>
          ) : (
            <input key={key} type={key.endsWith('On') ? 'date' : 'text'} inputMode={numeric.has(key) ? 'numeric' : undefined} value={values[key] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} placeholder={labels[key]} className="rounded-lg border px-3 py-2 text-sm" />
          );
        })}
        <button disabled={busy || fields[resource].some((k) => k !== 'description' && !values[k])} onClick={() => onSave(resource, Object.fromEntries(Object.entries(values).map(([k, v]) => [k, numeric.has(k) ? Number(v) : v])))} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Create record'}</button>
      </div>
    </div>
  );
}
function day(d: number) { return ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][d] ?? 'Day'; }
