import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';
import { EducationS3UploadField } from './EducationS3UploadField';

interface Props {
  institutionId: number;
  communityId?: number;
  branches: EducationRecord[];
  sections: EducationRecord[];
  years: EducationRecord[];
  courses: EducationRecord[];
  students: EducationRecord[];
  curricula: EducationRecord[];
}

const val = (r: EducationRecord | undefined, ...keys: string[]) => {
  for (const k of keys) if (r?.[k] !== undefined && r?.[k] !== null && r?.[k] !== '') return String(r[k]);
  return 'â€”';
};

export function EducationAcademicsPanel({ institutionId, communityId = 0, branches, sections, years, courses, students, curricula }: Props) {
  const qc = useQueryClient();
  const [sectionId, setSectionId] = useState<number>(0);
  const [courseId, setCourseId] = useState<number>(0);
  const [studentId, setStudentId] = useState<number>(0);
  const [curriculumId, setCurriculumId] = useState<number>(0);
  const [msg, setMsg] = useState('');

  const sec = sectionId || Number(sections[0]?.id ?? 0);
  const crs = courseId || Number(courses[0]?.id ?? 0);
  const stu = studentId || Number(students[0]?.id ?? 0);
  const cur = curriculumId || Number(curricula[0]?.id ?? 0);

  const [taskForm, setTaskForm] = useState({ kind: 'HOMEWORK', branchId: '', academicYearId: '', courseId: '', title: '', instructions: '', dueAt: '', maximumScore: '100' });
  const [submissionForm, setSubmissionForm] = useState({ taskId: '', answerText: '' });
  const [gradeForm, setGradeForm] = useState({ submissionId: '', score: '', feedback: '' });
  const [examForm, setExamForm] = useState({ branchId: '', academicYearId: '', courseId: '', title: '', examDate: '', maximumScore: '100', passingScore: '35' });
  const [markForm, setMarkForm] = useState({ examId: '', score: '', remarks: '' });
  const [scaleForm, setScaleForm] = useState({ name: 'DEFAULT', grade: 'A', minimumPercent: '80', maximumPercent: '100' });
  const [reportYearId, setReportYearId] = useState('');
  const [reportTerm, setReportTerm] = useState('TERM_1');
  const [certForm, setCertForm] = useState({ certificateType: 'BONAFIDE', title: '' });
  const [certVerifyToken, setCertVerifyToken] = useState('');
  const [verifiedCert, setVerifiedCert] = useState<EducationRecord | null>(null);
  const [vcForm, setVcForm] = useState({ branchId: '', academicYearId: '', courseId: '', teacherUserId: '', title: '', provider: 'GOOGLE_MEET', joinUrl: '', startsAt: '', endsAt: '' });
  const [qForm, setQForm] = useState({ questionType: 'MULTIPLE_CHOICE', prompt: '', answerKey: '', difficulty: 'MEDIUM', marks: '1' });
  const [lpForm, setLpForm] = useState({ branchId: '', academicYearId: '', courseId: '', lessonDate: '', title: '', objectives: '' });
  const [syllabusForm, setSyllabusForm] = useState({ sequenceNumber: '1', title: '', topics: '' });
  const [matForm, setMatForm] = useState({ materialType: 'NOTE', title: '', summary: '', resourceUrl: '', mediaId: '' });
  const [quizForm, setQuizForm] = useState({ title: '', passingPercent: '50' });
  const [selectedQuizId, setSelectedQuizId] = useState<number>(0);
  const [quizQuestionId, setQuizQuestionId] = useState('');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});

  const invalidate = () => qc.invalidateQueries({ queryKey: ['education'] });
  const useEducationMutation = (fn: () => Promise<any>, ok: string) =>
    useMutation({ mutationFn: fn, onSuccess: async () => { setMsg(ok); await invalidate(); }, onError: (e: Error) => setMsg(e.message) });

  const hwQ = useQuery({ queryKey: ['education', institutionId, 'hw', sec], queryFn: () => educationService.homework(institutionId, sec), enabled: sec > 0, retry: false });
  const asgQ = useQuery({ queryKey: ['education', institutionId, 'asg', sec], queryFn: () => educationService.assignments(institutionId, sec), enabled: sec > 0, retry: false });
  const examQ = useQuery({ queryKey: ['education', institutionId, 'exams', sec], queryFn: () => educationService.examinations(institutionId, sec), enabled: sec > 0, retry: false });
  const rcQ = useQuery({ queryKey: ['education', institutionId, 'rc', stu], queryFn: () => educationService.reportCards(institutionId, stu), enabled: stu > 0, retry: false });
  const certQ = useQuery({ queryKey: ['education', institutionId, 'certs', stu], queryFn: () => educationService.certificates(institutionId, stu), enabled: stu > 0, retry: false });
  const vcQ = useQuery({ queryKey: ['education', institutionId, 'vc', sec], queryFn: () => educationService.virtualClasses(institutionId, sec), enabled: sec > 0, retry: false });
  const qbQ = useQuery({ queryKey: ['education', institutionId, 'qb', crs], queryFn: () => educationService.questionBank(institutionId, crs), enabled: crs > 0, retry: false });
  const lpQ = useQuery({ queryKey: ['education', institutionId, 'lp', sec], queryFn: () => educationService.lessonPlans(institutionId, sec), enabled: sec > 0, retry: false });
  const sylQ = useQuery({ queryKey: ['education', institutionId, 'syl', cur], queryFn: () => educationService.syllabus(institutionId, cur), enabled: cur > 0, retry: false });
  const matQ = useQuery({ queryKey: ['education', institutionId, 'mats', sec], queryFn: () => educationService.learningMaterials(institutionId, sec), enabled: sec > 0, retry: false });
  const quizQ = useQuery({ queryKey: ['education', institutionId, 'quizzes', sec], queryFn: () => educationService.quizzes(institutionId, sec), enabled: sec > 0, retry: false });
  const qid = selectedQuizId || Number(quizQ.data?.[0]?.id ?? 0);
  const quizQuestionsQ = useQuery({ queryKey: ['education', institutionId, 'quiz-q', qid], queryFn: () => educationService.quizQuestions(institutionId, qid), enabled: qid > 0, retry: false });
  const quizAttemptsQ = useQuery({ queryKey: ['education', institutionId, 'quiz-att', qid], queryFn: () => educationService.quizAttempts(institutionId, qid), enabled: qid > 0, retry: false });

  const createTask = useEducationMutation(() => {
    const payload = {
      branchId: Number(taskForm.branchId || branches[0]?.id),
      academicYearId: Number(taskForm.academicYearId || years[0]?.id),
      courseId: Number(taskForm.courseId || crs),
      title: taskForm.title,
      instructions: taskForm.instructions,
      ...(taskForm.dueAt ? { dueAt: `${taskForm.dueAt}T17:00:00Z` } : {}),
      ...(taskForm.maximumScore ? { maximumScore: Number(taskForm.maximumScore) } : {}),
    };
    return taskForm.kind === 'HOMEWORK' ? educationService.createHomework(institutionId, sec, payload) : educationService.createAssignment(institutionId, sec, payload);
  }, 'Learning task published.');
  const submitWork = useEducationMutation(() => educationService.submitLearningTask(institutionId, Number(submissionForm.taskId), stu, { answerText: submissionForm.answerText }), 'Submission recorded.');
  const gradeSub = useEducationMutation(() => educationService.gradeSubmission(institutionId, Number(gradeForm.submissionId), { score: Number(gradeForm.score), feedback: gradeForm.feedback }), 'Submission graded.');
  const createExam = useEducationMutation(() => educationService.createExamination(institutionId, {
    branchId: Number(examForm.branchId || branches[0]?.id),
    sectionId: sec,
    academicYearId: Number(examForm.academicYearId || years[0]?.id),
    courseId: Number(examForm.courseId || crs),
    title: examForm.title,
    examDate: examForm.examDate,
    maximumScore: Number(examForm.maximumScore),
    passingScore: Number(examForm.passingScore),
  }), 'Examination scheduled.');
  const completeExam = useEducationMutation(() => educationService.examinationStatus(institutionId, Number(markForm.examId), 'COMPLETED'), 'Exam marked COMPLETED.');
  const saveMark = useEducationMutation(() => educationService.recordExamMark(institutionId, Number(markForm.examId), stu, { score: Number(markForm.score), remarks: markForm.remarks }), 'Exam mark saved.');
  const addScale = useEducationMutation(() => educationService.createGradingScale(institutionId, { name: scaleForm.name, grade: scaleForm.grade, minimumPercent: Number(scaleForm.minimumPercent), maximumPercent: Number(scaleForm.maximumPercent) }), 'Grading scale saved.');
  const genReport = useEducationMutation(() => educationService.generateReportCard(institutionId, stu, { academicYearId: Number(reportYearId || years[0]?.id), term: reportTerm }), 'Report card generated.');
  const pubReport = useMutation({ mutationFn: (reportId: number) => educationService.publishReportCard(institutionId, reportId), onSuccess: async () => { setMsg('Report card published.'); await invalidate(); }, onError: (e: Error) => setMsg(e.message) });
  const issueCert = useEducationMutation(() => educationService.issueCertificate(institutionId, stu, certForm), 'Certificate issued.');
  const verifyCert = useMutation({ mutationFn: () => educationService.verifyCertificate(certVerifyToken), onSuccess: (r) => { setVerifiedCert(r); setMsg('Certificate verified.'); }, onError: (e: Error) => { setVerifiedCert(null); setMsg(e.message); } });
  const createVc = useEducationMutation(() => educationService.createVirtualClass(institutionId, {
    branchId: Number(vcForm.branchId || branches[0]?.id),
    sectionId: sec,
    academicYearId: Number(vcForm.academicYearId || years[0]?.id),
    courseId: Number(vcForm.courseId || crs),
    teacherUserId: Number(vcForm.teacherUserId),
    title: vcForm.title,
    provider: vcForm.provider,
    joinUrl: vcForm.joinUrl,
    startsAt: vcForm.startsAt,
    endsAt: vcForm.endsAt,
  }), 'Virtual classroom scheduled.');
  const addQuestion = useEducationMutation(() => educationService.createQuestion(institutionId, {
    courseId: crs, questionType: qForm.questionType, prompt: qForm.prompt, answerKey: qForm.answerKey, difficulty: qForm.difficulty, marks: Number(qForm.marks),
  }), 'Question added to bank.');
  const addLesson = useEducationMutation(() => educationService.createLessonPlan(institutionId, {
    branchId: Number(lpForm.branchId || branches[0]?.id),
    sectionId: sec,
    academicYearId: Number(lpForm.academicYearId || years[0]?.id),
    courseId: Number(lpForm.courseId || crs),
    lessonDate: lpForm.lessonDate,
    title: lpForm.title,
    objectives: lpForm.objectives,
  }), 'Lesson plan created.');
  const addSyllabus = useEducationMutation(() => educationService.addSyllabusUnit(institutionId, cur, { sequenceNumber: Number(syllabusForm.sequenceNumber), title: syllabusForm.title, topics: syllabusForm.topics }), 'Syllabus unit added.');
  const addMaterial = useEducationMutation(() => educationService.createLearningMaterial(institutionId, {
    branchId: Number(branches[0]?.id), sectionId: sec, academicYearId: Number(years[0]?.id), courseId: crs,
    materialType: matForm.materialType, title: matForm.title, summary: matForm.summary, ...(matForm.resourceUrl ? { resourceUrl: matForm.resourceUrl } : {}), ...(matForm.mediaId ? { mediaId: matForm.mediaId } : {}),
  }), 'Study material published.');
  const addQuiz = useEducationMutation(() => educationService.createQuiz(institutionId, {
    branchId: Number(branches[0]?.id), sectionId: sec, academicYearId: Number(years[0]?.id), courseId: crs,
    title: quizForm.title, passingPercent: Number(quizForm.passingPercent || 50),
  }), 'Interactive quiz created.');
  const attachQuizQ = useEducationMutation(() => educationService.addQuizQuestion(institutionId, qid, { questionId: Number(quizQuestionId), sequenceNumber: (quizQuestionsQ.data?.length ?? 0) + 1, marks: 1 }), 'Question linked to quiz.');
  const submitQuiz = useEducationMutation(() => educationService.submitQuizAttempt(institutionId, qid, stu, quizAnswers), 'Quiz submitted & graded.');

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap gap-3 rounded-xl border bg-slate-50 p-4">
        <select value={sec} onChange={(e) => setSectionId(Number(e.target.value))} className="rounded-lg border bg-white px-3 py-2 text-sm"><option value="">Section</option>{sections.map((s) => <option key={s.id} value={s.id}>{val(s, 'name')} (#{s.id})</option>)}</select>
        <select value={crs} onChange={(e) => setCourseId(Number(e.target.value))} className="rounded-lg border bg-white px-3 py-2 text-sm"><option value="">Course</option>{courses.map((c) => <option key={c.id} value={c.id}>{val(c, 'name')}</option>)}</select>
        <select value={stu} onChange={(e) => setStudentId(Number(e.target.value))} className="rounded-lg border bg-white px-3 py-2 text-sm"><option value="">Student</option>{students.map((s) => <option key={s.id} value={s.id}>{val(s, 'given_name', 'givenName')} {val(s, 'family_name', 'familyName')}</option>)}</select>
        <select value={cur} onChange={(e) => setCurriculumId(Number(e.target.value))} className="rounded-lg border bg-white px-3 py-2 text-sm"><option value="">Curriculum</option>{curricula.map((c) => <option key={c.id} value={c.id}>{val(c, 'title')}</option>)}</select>
      </div>
      {msg && <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-900">{msg}</div>}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Homework, Assignments & Submissions</h4>
          <div className="text-xs text-slate-600">Homework: {(hwQ.data ?? []).length} Â· Assignments: {(asgQ.data ?? []).length}</div>
          <div className="grid gap-2 sm:grid-cols-2">
            <select value={taskForm.kind} onChange={(e) => setTaskForm((p) => ({ ...p, kind: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="HOMEWORK">HOMEWORK</option><option value="ASSIGNMENT">ASSIGNMENT</option></select>
            <input type="date" value={taskForm.dueAt} onChange={(e) => setTaskForm((p) => ({ ...p, dueAt: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Title" value={taskForm.title} onChange={(e) => setTaskForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm sm:col-span-2" />
            <input placeholder="Instructions" value={taskForm.instructions} onChange={(e) => setTaskForm((p) => ({ ...p, instructions: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm sm:col-span-2" />
            <button disabled={!sec || !taskForm.title || !taskForm.instructions || createTask.isPending} onClick={() => createTask.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-2">Publish task</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 border-t pt-2">
            <input placeholder="Task ID" value={submissionForm.taskId} onChange={(e) => setSubmissionForm((p) => ({ ...p, taskId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Answer text" value={submissionForm.answerText} onChange={(e) => setSubmissionForm((p) => ({ ...p, answerText: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!stu || !submissionForm.taskId || submitWork.isPending} onClick={() => submitWork.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Submit</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <input placeholder="Submission ID" value={gradeForm.submissionId} onChange={(e) => setGradeForm((p) => ({ ...p, submissionId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Score" value={gradeForm.score} onChange={(e) => setGradeForm((p) => ({ ...p, score: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!gradeForm.submissionId || !gradeForm.score || gradeSub.isPending} onClick={() => gradeSub.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Grade</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Examinations, Marks & Grading Scales</h4>
          <div className="max-h-24 overflow-y-auto space-y-1 text-xs">
            {(examQ.data ?? []).map((e) => <div key={e.id} className="flex justify-between rounded bg-slate-50 px-2 py-1"><span>#{e.id} {val(e, 'title')} ({val(e, 'exam_date')})</span><span>{val(e, 'status')}</span></div>)}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input placeholder="Exam title" value={examForm.title} onChange={(e) => setExamForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input type="date" value={examForm.examDate} onChange={(e) => setExamForm((p) => ({ ...p, examDate: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!sec || !examForm.title || !examForm.examDate || createExam.isPending} onClick={() => createExam.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-2">Schedule exam</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-4 border-t pt-2">
            <input placeholder="Exam ID" value={markForm.examId} onChange={(e) => setMarkForm((p) => ({ ...p, examId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Score" value={markForm.score} onChange={(e) => setMarkForm((p) => ({ ...p, score: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!markForm.examId || completeExam.isPending} onClick={() => completeExam.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Mark complete</button>
            <button disabled={!markForm.examId || !stu || !markForm.score || saveMark.isPending} onClick={() => saveMark.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Save mark</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-4 border-t pt-2">
            <input placeholder="Scale" value={scaleForm.name} onChange={(e) => setScaleForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Grade" value={scaleForm.grade} onChange={(e) => setScaleForm((p) => ({ ...p, grade: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Min %" value={scaleForm.minimumPercent} onChange={(e) => setScaleForm((p) => ({ ...p, minimumPercent: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button onClick={() => addScale.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Add grade</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Report Cards & Certificates</h4>
          <div className="flex flex-wrap gap-2">
            <select value={reportYearId} onChange={(e) => setReportYearId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">Year</option>{years.map((y) => <option key={y.id} value={y.id}>{val(y, 'name')}</option>)}</select>
            <input placeholder="Term" value={reportTerm} onChange={(e) => setReportTerm(e.target.value)} className="w-28 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!stu || genReport.isPending} onClick={() => genReport.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Generate report</button>
          </div>
          <div className="space-y-1 text-xs">
            {(rcQ.data ?? []).map((r) => <div key={r.id} className="flex items-center justify-between rounded bg-slate-50 px-2 py-1"><span>{val(r, 'term')} Â· {val(r, 'status')}</span>{val(r, 'status') === 'DRAFT' && <button onClick={() => pubReport.mutate(Number(r.id))} className="text-blue-700 font-semibold">Publish</button>}</div>)}
          </div>
          <div className="flex flex-wrap gap-2 border-t pt-2">
            <input placeholder="Type (BONAFIDE)" value={certForm.certificateType} onChange={(e) => setCertForm((p) => ({ ...p, certificateType: e.target.value }))} className="w-36 rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Title" value={certForm.title} onChange={(e) => setCertForm((p) => ({ ...p, title: e.target.value }))} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!stu || !certForm.title || issueCert.isPending} onClick={() => issueCert.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Issue</button>
          </div>
          <div className="flex gap-2">
            <input placeholder="Verify certificate token" value={certVerifyToken} onChange={(e) => setCertVerifyToken(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!certVerifyToken} onClick={() => verifyCert.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Verify</button>
          </div>
          {verifiedCert && <div className="rounded bg-emerald-50 p-2 text-xs">{val(verifiedCert, 'title')} Â· {val(verifiedCert, 'given_name')} ({val(verifiedCert, 'institution_name')})</div>}
          <div className="text-xs text-slate-500">Issued certificates: {(certQ.data ?? []).length}</div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Virtual Classrooms, Question Bank, Lesson Plans & Syllabus</h4>
          <div className="text-xs text-slate-600">Live rooms: {(vcQ.data ?? []).length} Â· Questions: {(qbQ.data ?? []).length} Â· Lesson plans: {(lpQ.data ?? []).length} Â· Syllabus units: {(sylQ.data ?? []).length}</div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input placeholder="Class title" value={vcForm.title} onChange={(e) => setVcForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Teacher user ID" value={vcForm.teacherUserId} onChange={(e) => setVcForm((p) => ({ ...p, teacherUserId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="HTTPS join URL" value={vcForm.joinUrl} onChange={(e) => setVcForm((p) => ({ ...p, joinUrl: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm sm:col-span-2" />
            <input placeholder="Starts (ISO offset)" value={vcForm.startsAt} onChange={(e) => setVcForm((p) => ({ ...p, startsAt: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Ends (ISO offset)" value={vcForm.endsAt} onChange={(e) => setVcForm((p) => ({ ...p, endsAt: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!sec || !vcForm.title || !vcForm.joinUrl || !vcForm.teacherUserId} onClick={() => createVc.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-2">Schedule online class</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 border-t pt-2">
            <input placeholder="Question prompt" value={qForm.prompt} onChange={(e) => setQForm((p) => ({ ...p, prompt: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm sm:col-span-2" />
            <button disabled={!crs || !qForm.prompt} onClick={() => addQuestion.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Add question</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <input placeholder="Lesson title" value={lpForm.title} onChange={(e) => setLpForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input type="date" value={lpForm.lessonDate} onChange={(e) => setLpForm((p) => ({ ...p, lessonDate: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!sec || !lpForm.title || !lpForm.lessonDate} onClick={() => addLesson.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Add lesson</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <input placeholder="Unit #" value={syllabusForm.sequenceNumber} onChange={(e) => setSyllabusForm((p) => ({ ...p, sequenceNumber: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Syllabus unit title" value={syllabusForm.title} onChange={(e) => setSyllabusForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!cur || !syllabusForm.title} onClick={() => addSyllabus.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Add syllabus</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3 lg:col-span-2">
          <h4 className="font-bold">LMS Study Materials ({(matQ.data ?? []).length}) & Interactive Quizzes ({(quizQ.data ?? []).length})</h4>
          <div className="grid gap-2 sm:grid-cols-4">
            <select value={matForm.materialType} onChange={(e) => setMatForm((p) => ({ ...p, materialType: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="NOTE">NOTE</option><option value="LINK">LINK</option><option value="VIDEO_LINK">VIDEO_LINK</option><option value="SLIDES">SLIDES</option><option value="DOCUMENT">DOCUMENT</option></select>
            <input placeholder="Material title" value={matForm.title} onChange={(e) => setMatForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="HTTPS URL (optional)" value={matForm.resourceUrl} onChange={(e) => setMatForm((p) => ({ ...p, resourceUrl: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!sec || !crs || !matForm.title} onClick={() => addMaterial.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Add material</button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <EducationS3UploadField
              communityId={communityId}
              moduleId={String(institutionId)}
              label="Attach file from S3"
              onUploaded={(mediaId, fileName) => setMatForm((p) => ({ ...p, mediaId, title: p.title || fileName }))}
            />
            {matForm.mediaId && <span className="text-xs text-emerald-700">Media UUID: {matForm.mediaId}</span>}
          </div>
          <div className="grid gap-2 sm:grid-cols-4 border-t pt-2">
            <input placeholder="Quiz title" value={quizForm.title} onChange={(e) => setQuizForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm sm:col-span-2" />
            <input placeholder="Pass %" value={quizForm.passingPercent} onChange={(e) => setQuizForm((p) => ({ ...p, passingPercent: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!sec || !crs || !quizForm.title} onClick={() => addQuiz.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Create quiz</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(quizQ.data ?? []).map((qz) => (
              <button key={qz.id} onClick={() => setSelectedQuizId(Number(qz.id))} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${qid === Number(qz.id) ? 'border-blue-700 bg-blue-50 text-blue-800' : ''}`}>
                {val(qz, 'title')} ({val(qz, 'question_count')} Qs)
              </button>
            ))}
          </div>
          {qid > 0 && (
            <div className="space-y-2 border-t pt-2">
              <div className="flex gap-2">
                <input placeholder="Question bank ID to attach" value={quizQuestionId} onChange={(e) => setQuizQuestionId(e.target.value)} className="flex-1 rounded-lg border px-3 py-1.5 text-xs" />
                <button disabled={!quizQuestionId} onClick={() => attachQuizQ.mutate()} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Attach question</button>
              </div>
              {(quizQuestionsQ.data ?? []).map((qq) => (
                <div key={qq.id} className="flex items-center justify-between gap-2 rounded bg-slate-50 px-3 py-2 text-xs">
                  <span>{val(qq, 'sequence_number')}. {val(qq, 'prompt')} ({val(qq, 'marks')}m)</span>
                  <input placeholder="Your answer" value={quizAnswers[String(qq.question_id)] ?? ''} onChange={(e) => setQuizAnswers((p) => ({ ...p, [String(qq.question_id)]: e.target.value }))} className="w-36 rounded border bg-white px-2 py-1 text-xs" />
                </div>
              ))}
              {(quizQuestionsQ.data?.length ?? 0) > 0 && (
                <button disabled={!stu || submitQuiz.isPending} onClick={() => submitQuiz.mutate()} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white">Submit & auto-grade attempt</button>
              )}
              <div className="text-xs text-slate-600">
                Attempts ({(quizAttemptsQ.data ?? []).length}): {(quizAttemptsQ.data ?? []).slice(0, 4).map((a) => `${val(a, 'given_name')} ${val(a, 'score')}/${val(a, 'max_score')} (${a.passed ? 'PASS' : 'FAIL'})`).join(' Â· ')}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
