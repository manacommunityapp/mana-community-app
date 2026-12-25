import { apiClient, authenticatedFetch } from '../common/apiClient';

export type EducationRecord = Record<string, any>;
const root = '/education';

const downloadPdf = (path: string, filename: string) => downloadFile(path, filename);

function queryString(params: Record<string, string | number | undefined | null>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && String(v) !== '') q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : '';
}

async function downloadFile(path: string, filename: string): Promise<void> {
  const res = await authenticatedFetch(`/api${path}`);
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const educationService = {
  // Institution & Academic Administration
  institutions: () => apiClient.get<EducationRecord[]>(`${root}/institutions`),
  onboard: (payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions`, payload),
  institution: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}`),
  list: (id: number, resource: string) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/${resource}`),
  create: (id: number, resource: string, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/${resource}`, payload),
  addBranch: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/branches`, payload),
  addMember: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/members`, payload),
  submitVerification: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/verification`, payload),
  reviewVerification: (id: number, verificationId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/verification/${verificationId}/review`, payload),
  verificationEvidence: (id: number, verificationId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/verification/${verificationId}/evidence`),
  activateYear: (id: number, yearId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/academic-years/${yearId}/activate`, {}),
  changeStatus: (id: number, resource: string, recordId: number, status: string) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/${resource}/${recordId}/status`, { status }),
  admit: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/admit`, payload),
  transfer: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/transfer`, payload),
  addSyllabusUnit: (id: number, curriculumId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/curricula/${curriculumId}/syllabus-units`, payload),
  syllabus: (id: number, curriculumId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/curricula/${curriculumId}/syllabus-units`),

  // Student, Guardian, ID Card, Document, Attendance, History & Parent Messaging
  studentProfile: (id: number, studentId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/students/${studentId}`),
  updateStudentProfile: (id: number, studentId: number, payload: EducationRecord) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/students/${studentId}`, payload),
  addGuardian: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/guardians`, payload),
  guardians: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/guardians`),
  guardianConsent: (id: number, studentId: number, guardianId: number, decision: 'ACCEPT' | 'DECLINE' | 'REVOKE') => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/guardians/${guardianId}/consent`, { decision }),
  children: () => apiClient.get<EducationRecord[]>(`${root}/parents/me/children`),
  issueIdCard: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/id-cards`, payload),
  idCard: (id: number, studentId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/id-cards`),
  downloadStudentIdCardPdf: (id: number, studentId: number) => downloadPdf(`${root}/institutions/${id}/students/${studentId}/id-cards/pdf`, `student-id-card-${studentId}.pdf`),
  revokeIdCard: (id: number, studentId: number) => apiClient.delete<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/id-cards`),
  verifyIdCard: (token: string) => apiClient.get<EducationRecord>(`${root}/id-cards/verify/${encodeURIComponent(token)}`),
  attachDocument: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/documents`, payload),
  documents: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/documents`),
  reviewDocument: (id: number, documentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/documents/${documentId}/review`, payload),
  attendance: (id: number, studentId: number, enrollmentId?: number, status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED' = 'PRESENT', correctionReason?: string) => {
    const payload: EducationRecord = { attendanceDate: new Date().toISOString().slice(0, 10), status, source: 'STAFF_APP' };
    if (enrollmentId !== undefined) payload.enrollmentId = enrollmentId;
    if (correctionReason?.trim()) payload.correctionReason = correctionReason.trim();
    return apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/attendance`, payload);
  },
  studentAttendanceHistory: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/attendance`),
  studentAttendanceAudit: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/attendance/audit`),
  addAcademicRecord: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/academic-records`, payload),
  academicHistory: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/academic-records`),
  sendParentMessage: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/parent-messages`, payload),
  parentInbox: () => apiClient.get<EducationRecord[]>(`${root}/parents/me/inbox`),
  sendParentReply: (payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/parents/me/messages`, payload),
  staffInbox: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/parent-messages/inbox`),
  markMessageRead: (messageId: number) => apiClient.post<EducationRecord>(`${root}/parent-messages/${messageId}/read`, {}),
  transferHistory: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/transfer-history`),

  // Academic Operations, LMS & Mana Buddy
  createTimetable: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/timetable-entries`, payload),
  timetable: (id: number, sectionId: number, academicYearId?: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/sections/${sectionId}/timetable`, academicYearId ? { params: { academicYearId } } : undefined),
  teacherTimetable: (id: number, teacherUserId: number, academicYearId?: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/teachers/${teacherUserId}/timetable`, academicYearId ? { params: { academicYearId } } : undefined),
  deactivateTimetable: (id: number, entryId: number) => apiClient.delete<EducationRecord>(`${root}/institutions/${id}/timetable-entries/${entryId}`),
  recordClassAttendance: (id: number, entryId: number, payload: EducationRecord) => apiClient.post<EducationRecord[]>(`${root}/institutions/${id}/timetable-entries/${entryId}/attendance`, payload),
  classAttendance: (id: number, entryId: number, date: string) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/timetable-entries/${entryId}/attendance`, { params: { date } }),
  createHomework: (id: number, sectionId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/sections/${sectionId}/homework`, payload),
  homework: (id: number, sectionId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/sections/${sectionId}/homework`),
  createAssignment: (id: number, sectionId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/sections/${sectionId}/assignments`, payload),
  assignments: (id: number, sectionId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/sections/${sectionId}/assignments`),
  submitLearningTask: (id: number, taskId: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/learning-tasks/${taskId}/students/${studentId}/submissions`, payload),
  submissions: (id: number, taskId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/learning-tasks/${taskId}/submissions`),
  gradeSubmission: (id: number, submissionId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/submissions/${submissionId}/grade`, payload),
  createExamination: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/examinations`, payload),
  examinations: (id: number, sectionId: number, academicYearId?: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/sections/${sectionId}/examinations`, academicYearId ? { params: { academicYearId } } : undefined),
  examinationStatus: (id: number, examId: number, status: string) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/examinations/${examId}/status`, { status }),
  recordExamMark: (id: number, examId: number, studentId: number, payload: EducationRecord) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/examinations/${examId}/students/${studentId}/marks`, payload),
  examMarks: (id: number, examId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/examinations/${examId}/marks`),
  createGradingScale: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/grading-scales`, payload),
  generateReportCard: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/report-cards/generate`, payload),
  reportCards: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/report-cards`),
  publishReportCard: (id: number, reportId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/report-cards/${reportId}/publish`, {}),
  issueCertificate: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/certificates`, payload),
  certificates: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/certificates`),
  revokeCertificate: (id: number, certificateId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/certificates/${certificateId}/revoke`, {}),
  verifyCertificate: (token: string) => apiClient.get<EducationRecord>(`${root}/certificates/verify/${encodeURIComponent(token)}`),
  createVirtualClass: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/virtual-classrooms`, payload),
  virtualClasses: (id: number, sectionId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/sections/${sectionId}/virtual-classrooms`),
  createQuestion: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/question-bank`, payload),
  questionBank: (id: number, courseId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/courses/${courseId}/question-bank`),
  createLessonPlan: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/lesson-plans`, payload),
  lessonPlans: (id: number, sectionId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/sections/${sectionId}/lesson-plans`),
  lessonPlanStatus: (id: number, planId: number, status: string) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/lesson-plans/${planId}/status`, { status }),
  askBuddy: (id: number, studentId: number, question: string) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/buddy`, { question }),

  // Finance & Accounting
  createFeeStructure: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/fee-structures`, payload),
  addFeeLine: (id: number, structureId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/fee-structures/${structureId}/lines`, payload),
  setInstallments: (id: number, structureId: number, items: EducationRecord[]) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/finance/fee-structures/${structureId}/installments`, items),
  activateFeeStructure: (id: number, structureId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/fee-structures/${structureId}/activate`, {}),
  requestFeeAward: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/students/${studentId}/fee-awards`, payload),
  reviewFeeAward: (id: number, awardId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/fee-awards/${awardId}/review`, payload),
  issueInvoice: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/students/${studentId}/invoices`, payload),
  recordFeePayment: (id: number, feeInvoiceId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/invoices/${feeInvoiceId}/payments`, payload),
  verifyFeePayment: (id: number, paymentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/payments/${paymentId}/review`, payload),
  requestRefund: (id: number, feeInvoiceId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/invoices/${feeInvoiceId}/refunds`, payload),
  reviewRefund: (id: number, refundId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/refunds/${refundId}/review`, payload),
  refreshGatewayRefund: (id: number, refundId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/refunds/${refundId}/refresh-gateway-status`, {}),
  recordExpense: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/expenses`, payload),
  dues: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/dues`),
  financeSummary: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/finance/reports/summary`),
  ledgerEntries: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/ledger`),
  expenses: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/expenses`),

  // Campus Operations
  addBook: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/library/books`, payload),
  books: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/library/books`),
  issueBook: (id: number, bookId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/library/books/${bookId}/loans`, payload),
  returnBook: (id: number, loanId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/library/loans/${loanId}/return`, {}),
  createRoom: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/hostel/rooms`, payload),
  allocateBed: (id: number, roomId: number, studentId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/hostel/rooms/${roomId}/allocations`, { studentId }),
  releaseBed: (id: number, allocationId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/hostel/allocations/${allocationId}/release`, {}),
  hostelRooms: (id: number, branchId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/hostel/branches/${branchId}/rooms`),
  hostelAllocations: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/hostel/allocations`),
  createHostelLeave: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/hostel/leaves`, payload),
  hostelLeaves: (id: number, params?: { studentId?: number; status?: string }) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/hostel/leaves`, params ? { params } : undefined),
  hostelLeaveAction: (id: number, leaveId: number, action: 'review' | 'checkout' | 'checkin', payload?: EducationRecord) =>
    apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/hostel/leaves/${leaveId}/${action}`, payload ?? {}),
  createRoute: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/transport/routes`, payload),
  createVehicle: (id: number, routeId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/transport/routes/${routeId}/vehicles`, payload),
  assignTransport: (id: number, routeId: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/transport/routes/${routeId}/students/${studentId}`, payload),
  routes: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/transport/routes`),
  studentTransport: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/students/${studentId}/transport`),
  updateVehicleLocation: (id: number, vehicleId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/transport/vehicles/${vehicleId}/locations`, payload),
  latestVehicleLocation: (id: number, vehicleId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/campus/transport/vehicles/${vehicleId}/location`),
  issueVisitor: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/visitors`, payload),
  checkInVisitor: (id: number, visitorId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/visitors/${visitorId}/check-in`, {}),
  checkOutVisitor: (id: number, visitorId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/visitors/${visitorId}/check-out`, {}),
  createInventoryItem: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/inventory/items`, payload),
  recordInventoryMovement: (id: number, itemId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/inventory/items/${itemId}/movements`, payload),
  inventoryItems: (id: number, branchId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/inventory/branches/${branchId}/items`),
  createCanteenItem: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/canteen/items`, payload),
  canteenItems: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/canteen/items`),
  placeCanteenOrder: (id: number, studentId: number, items: EducationRecord[]) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/students/${studentId}/canteen-orders`, items),
  updateCanteenOrderStatus: (id: number, orderId: number, status: string) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/campus/canteen-orders/${orderId}`, { status }),
  canteenOrders: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/canteen-orders`),
  registerDevice: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/devices`, payload),
  registerDeviceCredential: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/students/${studentId}/device-credentials`, payload),
  setStaffCompensation: (id: number, userId: number, payload: EducationRecord) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/campus/staff/${userId}/compensation`, payload),
  createPayrollRun: (id: number, periodMonth: string) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/payroll-runs`, { periodMonth }),
  payrollAction: (id: number, runId: number, action: 'APPROVE' | 'PAY', payload?: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/payroll-runs/${runId}/${action}`, payload ?? {}),
  payrollRuns: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/payroll-runs`),
  payrollLines: (id: number, runId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/payroll-runs/${runId}/lines`),
  downloadPayslipPdf: (id: number, runId: number, lineId: number) => downloadPdf(`${root}/institutions/${id}/campus/payroll-runs/${runId}/lines/${lineId}/pdf`, `payslip-${runId}-${lineId}.pdf`),

  // Dashboards, Notifications & Parent Groups
  dashboard: (kind: 'parents' | 'students') => apiClient.get<EducationRecord>(`${root}/${kind}/me/dashboard`),
  notifications: () => apiClient.get<EducationRecord[]>(`${root}/notifications/me`, { params: { limit: 50 } }),
  markNotificationRead: (id: number) => apiClient.post<EducationRecord>(`${root}/notifications/${id}/read`, {}),
  createParentGroup: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/parent-groups`, payload),
  parentGroups: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/parent-groups`),
  joinParentGroup: (groupId: number) => apiClient.post<EducationRecord>(`${root}/parent-groups/${groupId}/join`, {}),
  postParentGroup: (groupId: number, body: string) => apiClient.post<EducationRecord>(`${root}/parent-groups/${groupId}/posts`, { body }),
  parentGroupPosts: (groupId: number) => apiClient.get<EducationRecord[]>(`${root}/parent-groups/${groupId}/posts`),

  // Sports Leagues & Marketplace
  createSportsLeague: (payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/sports/leagues`, payload),
  sportsLeagues: (division?: string) => apiClient.get<EducationRecord[]>(`${root}/sports/leagues`, division ? { params: { division } } : undefined),
  inviteSportsInstitution: (leagueId: number, institutionId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/sports/leagues/${leagueId}/institutions/${institutionId}`, payload),
  respondSportsLeague: (participantId: number, status: 'ACCEPTED' | 'WITHDRAWN') => apiClient.post<EducationRecord>(`${root}/sports/participants/${participantId}/status`, { status }),
  sportsParticipants: (leagueId: number) => apiClient.get<EducationRecord[]>(`${root}/sports/leagues/${leagueId}/participants`),
  createSportsMatch: (leagueId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/sports/leagues/${leagueId}/matches`, payload),
  sportsMatches: (leagueId: number) => apiClient.get<EducationRecord[]>(`${root}/sports/leagues/${leagueId}/matches`),
  sportsStandings: (leagueId: number) => apiClient.get<EducationRecord[]>(`${root}/sports/leagues/${leagueId}/standings`),
  scoreSportsMatch: (matchId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/sports/matches/${matchId}/score`, payload),
  createMarketplaceListing: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/marketplace/listings`, payload),
  marketplaceListings: (category?: string) => apiClient.get<EducationRecord[]>(`${root}/marketplace/listings`, category ? { params: { category } } : undefined),
  orderMarketplaceListing: (listingId: number, quantity = 1) => apiClient.post<EducationRecord>(`${root}/marketplace/listings/${listingId}/orders`, { quantity }),
  updateMarketplaceOrder: (orderId: number, status: string, paymentReference?: string) => apiClient.patch<EducationRecord>(`${root}/marketplace/orders/${orderId}`, { status, ...(paymentReference ? { paymentReference } : {}) }),

  // Career, Alumni & Institution Reporting
  linkStudentAccount: (id: number, studentId: number, userId: number) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/account`, { userId }),
  addAlumnus: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/alumni`, payload),
  alumni: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/alumni`),
  updateAlumniProfile: (profileId: number, payload: EducationRecord) => apiClient.patch<EducationRecord>(`${root}/alumni/${profileId}`, payload),
  alumniNetwork: () => apiClient.get<EducationRecord[]>(`${root}/alumni/network`),
  connectAlumni: (profileId: number, message?: string) => apiClient.post<EducationRecord>(`${root}/alumni/${profileId}/connections`, { message }),
  reviewAlumniConnection: (connectionId: number, status: 'ACCEPTED' | 'DECLINED') => apiClient.post<EducationRecord>(`${root}/alumni/connections/${connectionId}/review`, { status }),
  createEmployer: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/placement/employers`, payload),
  createJob: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/placement/jobs`, payload),
  updateJobStatus: (id: number, jobId: number, status: string) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/placement/jobs/${jobId}/status`, { status }),
  jobs: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/placement/jobs`),
  applyJob: (id: number, jobId: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/placement/jobs/${jobId}/students/${studentId}/applications`, payload),
  myPlacementApplications: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/placement-applications`),
  jobApplications: (id: number, jobId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/placement/jobs/${jobId}/applications`),
  updatePlacementApplicationStatus: (id: number, applicationId: number, status: string, note?: string) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/placement/applications/${applicationId}/status`, { status, ...(note ? { note } : {}) }),
  reportsOverview: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/reports/overview`),
  reportsAnalytics: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/reports/analytics`),

  // LMS Materials & Interactive Quizzes
  createLearningMaterial: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/learning-materials`, payload),
  learningMaterials: (id: number, sectionId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/sections/${sectionId}/learning-materials`),
  createQuiz: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/quizzes`, payload),
  quizzes: (id: number, sectionId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/sections/${sectionId}/quizzes`),
  addQuizQuestion: (id: number, quizId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/quizzes/${quizId}/questions`, payload),
  quizQuestions: (id: number, quizId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/quizzes/${quizId}/questions`),
  submitQuizAttempt: (id: number, quizId: number, studentId: number, answers: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/quizzes/${quizId}/students/${studentId}/attempts`, { answers }),
  quizAttempts: (id: number, quizId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/quizzes/${quizId}/attempts`),

  // Finance Listings & Scholarship Programs
  feeStructures: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/fee-structures`),
  feeLines: (id: number, structureId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/fee-structures/${structureId}/lines`),
  feeInstallments: (id: number, structureId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/fee-structures/${structureId}/installments`),
  feeAwards: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/fee-awards`),
  invoicePayments: (id: number, feeInvoiceId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/invoices/${feeInvoiceId}/payments`),
  createScholarshipProgram: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/scholarships/programs`, payload),
  institutionScholarshipPrograms: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/scholarships/programs`),
  scholarshipApplications: (id: number, programId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/scholarships/programs/${programId}/applications`),
  reviewScholarshipApplication: (id: number, applicationId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/scholarships/applications/${applicationId}/review`, payload),
  studentScholarshipApplications: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/students/${studentId}/scholarship-applications`),
  networkScholarshipPrograms: () => apiClient.get<EducationRecord[]>(`${root}/scholarships/programs`),
  applyScholarship: (programId: number, studentId: number, statement?: string) => apiClient.post<EducationRecord>(`${root}/scholarships/programs/${programId}/students/${studentId}/apply`, { statement }),

  // Inter-Community Education Network & SaaS Subscriptions
  createNetworkPost: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/network/posts`, payload),
  networkPosts: (postType?: string) => apiClient.get<EducationRecord[]>(`${root}/network/posts`, postType ? { params: { postType } } : undefined),
  addNetworkComment: (postId: number, body: string) => apiClient.post<EducationRecord>(`${root}/network/posts/${postId}/comments`, { body }),
  networkComments: (postId: number) => apiClient.get<EducationRecord[]>(`${root}/network/posts/${postId}/comments`),
  subscriptionPlans: () => apiClient.get<EducationRecord[]>(`${root}/subscription-plans`),
  subscription: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/subscription`),
  updateSubscription: (id: number, planCode: string, billingCycle: 'MONTHLY' | 'ANNUAL' = 'MONTHLY') => apiClient.put<EducationRecord>(`${root}/institutions/${id}/subscription`, { planCode, billingCycle }),
  subscriptionInvoices: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/subscription/invoices`),
  checkSubscriptionRenewals: (id: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/subscription/check-renewals`, {}),

  // EduSys Gap Extensions: Enquiries, Merit Lists, Leaves, Staff Attendance, Tickets, Bulk Import, Medical, Preschool, Pickup OTP, OBE, Hall Tickets, Re-evaluations, Exports, Tutors, Reviews
  createEnquiry: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/enquiries`, payload),
  enquiries: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/enquiries`),
  updateEnquiryStatus: (id: number, enquiryId: number, status: string) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/enquiries/${enquiryId}/status`, { status }),
  createMeritList: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/merit-lists`, payload),
  meritLists: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/merit-lists`),
  addMeritEntry: (id: number, listId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/merit-lists/${listId}/entries`, payload),
  meritEntries: (id: number, listId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/merit-lists/${listId}/entries`),
  createLeave: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/leaves`, payload),
  leaves: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/leaves`),
  reviewLeave: (id: number, leaveId: number, status: 'APPROVED' | 'REJECTED') => apiClient.post<EducationRecord>(`${root}/institutions/${id}/leaves/${leaveId}/review`, { status }),
  recordStaffAttendance: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/staff-attendance`, payload),
  staffAttendance: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/staff-attendance`),
  createTicket: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/tickets`, payload),
  tickets: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/tickets`),
  updateTicketStatus: (id: number, ticketId: number, status: string, resolutionNote?: string) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/tickets/${ticketId}/status`, { status, ...(resolutionNote ? { resolutionNote } : {}) }),
  bulkImportStudents: (id: number, rows: EducationRecord[]) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/bulk-import`, rows),

  upsertMedical: (id: number, studentId: number, payload: EducationRecord) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/medical`, payload),
  medical: (id: number, studentId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/medical`),
  logPreschool: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/preschool-logs`, payload),
  preschoolLogs: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/preschool-logs`),
  issuePickupOtp: (id: number, studentId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/pickup-otp`, {}),
  verifyPickupOtp: (id: number, studentId: number, otp: string) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/pickup-otp/verify`, { otp }),

  createCourseOutcome: (id: number, courseId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/courses/${courseId}/outcomes`, payload),
  courseOutcomes: (id: number, courseId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/courses/${courseId}/outcomes`),
  createProgramOutcome: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/program-outcomes`, payload),
  programOutcomes: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/program-outcomes`),
  mapCoPo: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/co-po-mappings`, payload),
  coPoMappings: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/co-po-mappings`),
  issueHallTicket: (id: number, examId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/examinations/${examId}/hall-tickets`, payload),
  hallTickets: (id: number, examId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/examinations/${examId}/hall-tickets`),
  requestReevaluation: (id: number, examId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/examinations/${examId}/reevaluations`, payload),
  reevaluations: (id: number, examId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/examinations/${examId}/reevaluations`),
  reviewReevaluation: (id: number, revId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/reevaluations/${revId}/review`, payload),
  exportReportCard: (id: number, studentId: number, reportId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/report-cards/${reportId}/export`),
  exportCertificate: (id: number, certificateId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/certificates/${certificateId}/export`),

  generateCampusDues: (id: number, dailyFine = 10) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/generate-campus-dues`, { dailyFine }),
  invoiceReceipt: (id: number, feeInvoiceId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/finance/invoices/${feeInvoiceId}/receipt`),
  addTransportStop: (id: number, routeId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/transport/routes/${routeId}/stops`, payload),
  transportStops: (id: number, routeId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/transport/routes/${routeId}/stops`),

  createTutor: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/tutors`, payload),
  tutors: (subject?: string) => apiClient.get<EducationRecord[]>(`${root}/tutors`, subject ? { params: { subject } } : undefined),
  reviewMarketplaceListing: (listingId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/marketplace/listings/${listingId}/reviews`, payload),
  marketplaceListingReviews: (listingId: number) => apiClient.get<EducationRecord[]>(`${root}/marketplace/listings/${listingId}/reviews`),

  // V626 Future Enhancements: PDF Exports, Offline Attendance Batch Sync, Minor Safety, Substitutions, AI/Template Drafting, Recurring Billing, Dunning, Mentorships & Endowments
  downloadReportCardPdf: (id: number, studentId: number, reportId: number) => downloadPdf(`${root}/institutions/${id}/students/${studentId}/report-cards/${reportId}/pdf`, `report-card-${reportId}.pdf`),
  downloadCertificatePdf: (id: number, studentId: number, certificateId: number) => downloadPdf(`${root}/institutions/${id}/students/${studentId}/certificates/${certificateId}/pdf`, `certificate-${certificateId}.pdf`),
  downloadHallTicketPdf: (id: number, hallTicketId: number) => downloadPdf(`${root}/institutions/${id}/hall-tickets/${hallTicketId}/pdf`, `hall-ticket-${hallTicketId}.pdf`),
  downloadInvoicePdf: (id: number, feeInvoiceId: number) => downloadPdf(`${root}/institutions/${id}/finance/invoices/${feeInvoiceId}/pdf`, `fee-receipt-${feeInvoiceId}.pdf`),

  syncAttendanceBatch: (id: number, records: EducationRecord[]) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/attendance/sync-batch`, { records }),
  upsertSafetyControls: (id: number, studentId: number, payload: EducationRecord) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/safety-controls`, payload),
  safetyControls: (id: number, studentId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/safety-controls`),
  addPickupDelegate: (id: number, studentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/pickup-delegates`, payload),
  pickupDelegates: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/pickup-delegates`),
  revokePickupDelegate: (id: number, studentId: number, delegateId: number) => apiClient.delete<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/pickup-delegates/${delegateId}`),

  substitutionCandidates: (id: number, params: { dayOfWeek: number; startsAt: string; endsAt: string; substitutionDate: string; excludeTeacherUserId?: number }) =>
    apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/substitutions/candidates`, { params }),
  assignSubstitution: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/substitutions`, payload),
  substitutions: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/substitutions`),

  draftMcqs: (id: number, courseId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/courses/${courseId}/draft-mcqs`, payload),
  draftLessonPlan: (id: number, courseId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/courses/${courseId}/draft-lesson-plan`, payload),

  createRecurringPlan: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/recurring-plans`, payload),
  recurringPlans: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/recurring-plans`),
  generateRecurringBilling: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/recurring-billing/generate`, payload),
  createDunningRule: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/dunning-rules`, payload),
  dunningRules: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/finance/dunning-rules`),
  runDunning: (id: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/finance/dunning/run`, {}),

  requestMentorship: (id: number, alumniProfileId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/alumni/${alumniProfileId}/mentorships`, payload),
  mentorships: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/mentorships`),
  updateMentorshipStatus: (id: number, mentorshipId: number, payload: EducationRecord) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/mentorships/${mentorshipId}/status`, payload),
  createEndowment: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/endowments`, payload),
  endowments: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/endowments`),
  publicEndowments: () => apiClient.get<EducationRecord[]>(`${root}/endowments`),
  pledgeEndowment: (campaignId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/endowments/${campaignId}/pledge`, payload),
  endowmentPledges: (id: number, campaignId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/endowments/${campaignId}/pledges`),

  // V628 Bridge to existing Mana Sports & Mana Events platforms
  linkOrCreateSportsTournament: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/sports/tournaments`, payload),
  bridgedSportsTournaments: (id: number, division?: string) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/sports/tournaments`, division ? { params: { division } } : undefined),
  unlinkSportsTournament: (id: number, linkId: number) => apiClient.delete<EducationRecord>(`${root}/institutions/${id}/sports/tournaments/${linkId}`),
  linkOrCreateCommunityEvent: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/events`, payload),
  bridgedCommunityEvents: (id: number, category?: string) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/events`, category ? { params: { category } } : undefined),
  unlinkCommunityEvent: (id: number, linkId: number) => apiClient.delete<EducationRecord>(`${root}/institutions/${id}/events/${linkId}`),

  // V630 P1 High-Value EduSys Parity: Promotions, Excel/CSV Import, Public Admissions, QR Bus Boarding, OBE Attainment, Invigilators, Question Paper & Marks PDFs, Payment Checkout Options
  promoteStudents: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/promotions`, payload),
  promotions: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/promotions`),
  bulkImportStudentsFile: (id: number, branchId: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.postForm<EducationRecord>(`${root}/institutions/${id}/students/bulk-import-file?branchId=${branchId}`, formData);
  },
  publicInstitution: (code: string) => apiClient.get<EducationRecord>(`${root}/public/institutions/${encodeURIComponent(code)}`),
  submitPublicEnquiry: (code: string, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/public/institutions/${encodeURIComponent(code)}/enquiries`, payload),
  convertEnquiryToStudent: (id: number, enquiryId: number, payload?: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/enquiries/${enquiryId}/convert`, payload ?? {}),

  studentTransportQr: (id: number, studentId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/campus/students/${studentId}/transport-qr`),
  recordBoardingEvent: (id: number, vehicleId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/campus/transport/vehicles/${vehicleId}/boarding`, payload),
  boardingLogs: (id: number, params?: { vehicleId?: number; studentId?: number }) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/campus/transport/boarding-logs`, params ? { params } : undefined),

  courseObeAttainment: (id: number, courseId: number, params?: { academicYearId?: number; targetPercent?: number }) =>
    apiClient.get<EducationRecord>(`${root}/institutions/${id}/courses/${courseId}/obe-attainment`, params ? { params } : undefined),
  assignInvigilator: (id: number, examId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/examinations/${examId}/invigilators`, payload),
  invigilators: (id: number, examId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/examinations/${examId}/invigilators`),
  removeInvigilator: (id: number, examId: number, invigilatorId: number) => apiClient.delete<EducationRecord>(`${root}/institutions/${id}/examinations/${examId}/invigilators/${invigilatorId}`),
  downloadQuestionPaperPdf: (id: number, examId: number, limit = 20) => downloadPdf(`${root}/institutions/${id}/examinations/${examId}/question-paper/pdf?limit=${limit}`, `question-paper-${examId}.pdf`),
  downloadConsolidatedMarksPdf: (id: number, sectionId: number, academicYearId?: number) =>
    downloadPdf(`${root}/institutions/${id}/sections/${sectionId}/consolidated-marks/pdf${academicYearId ? `?academicYearId=${academicYearId}` : ''}`, `consolidated-marks-section-${sectionId}.pdf`),

  checkoutOptions: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/finance/checkout-options`),

  // V631 P2 Ecosystem Consolidation: Public Microsite, SaaS Module Gating, Digital Diary, Horizontal Ticketing & Gallery
  publicInstitutionMicrosite: (code: string) => apiClient.get<EducationRecord>(`${root}/public/institutions/${encodeURIComponent(code)}/microsite`),
  institutionModules: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/modules`),
  updateModuleOverrides: (id: number, overrides: Record<string, boolean>) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/modules/overrides`, { overrides }),
  createDiaryEntry: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/diary`, payload),
  diaryEntries: (id: number, params?: { sectionId?: number; studentId?: number }) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/diary`, params ? { params } : undefined),
  acknowledgeDiaryEntry: (id: number, entryId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/diary/${entryId}/acknowledge`, payload),
  addEventTicketCategory: (id: number, eventId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/events/${eventId}/ticket-categories`, payload),
  eventTicketCategories: (id: number, eventId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/events/${eventId}/ticket-categories`),
  addEventGalleryItem: (id: number, eventId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/events/${eventId}/gallery`, payload),
  eventGallery: (id: number, eventId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/events/${eventId}/gallery`),

  // V632 Post-P2 Enhancements: Exam Seating + PDF, OMR Batch Evaluation, AI Report Card Explainer, Time-Series Trends, Moderation & Horizontal Bridges
  autoAssignSeating: (id: number, examId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/examinations/${examId}/seating/auto-assign`, payload),
  seatingAllocations: (id: number, examId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/examinations/${examId}/seating`),
  downloadSeatingChartPdf: (id: number, examId: number) => downloadPdf(`${root}/institutions/${id}/examinations/${examId}/seating/pdf`, `exam-seating-${examId}.pdf`),
  evaluateOmrBatch: (id: number, examId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/examinations/${examId}/omr-evaluate`, payload),
  explainReportCard: (id: number, studentId: number, reportId: number, payload?: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/report-cards/${reportId}/explain`, payload ?? {}),
  reportsTrends: (id: number, days = 30) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/reports/trends`, { params: { days } }),
  exportInstitutionBundle: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/export-bundle`),
  linkTransportToSchoolBus: (id: number, routeId: number, schoolbusRouteId: number) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/campus/transport/routes/${routeId}/schoolbus-link`, { schoolbusRouteId }),
  linkListingToCommerce: (id: number, listingId: number, commerceProductId: number) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/marketplace/listings/${listingId}/commerce-link`, { commerceProductId }),
  createModerationReport: (payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/moderation/reports`, payload),
  moderationReports: (id: number, status?: string) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/moderation/reports`, status ? { params: { status } } : undefined),
  reviewModerationReport: (id: number, reportId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/moderation/reports/${reportId}/review`, payload),

  // V636 EDU-015: External EduSys Integration Proof of Concept
  edusysConnector: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/edusys/connector`),
  saveEdusysConnector: (id: number, payload: EducationRecord) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/edusys/connector`, payload),
  testEdusysConnection: (id: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/edusys/test-connection`, {}),
  runEdusysSync: (id: number, payload?: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/edusys/sync`, payload ?? {}),
  edusysSyncRuns: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/edusys/runs`),
  edusysDeadLetters: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/edusys/dead-letters`),
  resolveEdusysDeadLetter: (id: number, deadLetterId: number, payload?: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/edusys/dead-letters/${deadLetterId}/resolve`, payload ?? {}),
  retryEdusysSyncRun: (id: number, runId: number, payload?: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/edusys/runs/${runId}/retry`, payload ?? {}),
  pauseEdusysConnector: (id: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/edusys/pause`, {}),
  resumeEdusysConnector: (id: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/edusys/resume`, {}),
  documentVersions: (id: number, studentId: number, documentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/documents/${documentId}/versions`),
  documentAudit: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/documents/audit`),
  recordDocumentDownload: (id: number, documentId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/documents/${documentId}/download`, {}),
  studentLifecycle: (id: number, studentId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/lifecycle`),
  simulateEdusysWebhook: (id: number, payload?: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/edusys/webhooks/simulate`, payload ?? {}),
  edusysWebhookEndpoint: (id: number) => `${root}/edusys/webhooks/${id}`,

  // P0 gaps: discipline & behaviour register
  disciplineIncidents: (id: number, filters: { studentId?: number; status?: string; severity?: string } = {}) =>
    apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/discipline/incidents`, { params: filters }),
  createDisciplineIncident: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/discipline/incidents`, payload),
  updateDisciplineIncident: (id: number, incidentId: number, payload: EducationRecord) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/discipline/incidents/${incidentId}`, payload),
  disciplineFollowups: (id: number, incidentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/discipline/incidents/${incidentId}/followups`),
  addDisciplineFollowup: (id: number, incidentId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/discipline/incidents/${incidentId}/followups`, payload),
  completeDisciplineFollowup: (id: number, followupId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/discipline/followups/${followupId}/complete`, {}),
  disciplineSummary: (id: number, studentId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/students/${studentId}/discipline/summary`),

  // P0 gaps: parent-teacher meetings
  ptmSlots: (id: number, filters: { from?: string; teacherUserId?: number } = {}) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/ptm/slots`, { params: filters }),
  createPtmSlots: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord[]>(`${root}/institutions/${id}/ptm/slots`, payload),
  cancelPtmSlot: (id: number, slotId: number) => apiClient.delete<EducationRecord>(`${root}/institutions/${id}/ptm/slots/${slotId}`),
  bookPtmSlot: (id: number, slotId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/ptm/slots/${slotId}/book`, payload),
  ptmBookings: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/ptm/bookings`),
  cancelPtmBooking: (id: number, bookingId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/ptm/bookings/${bookingId}/cancel`, {}),
  completePtmBooking: (id: number, bookingId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/ptm/bookings/${bookingId}/complete`, payload),

  // P0 gaps: complaint workflow
  complaints: (id: number, filters: { status?: string; mine?: boolean } = {}) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/complaints`, { params: filters }),
  createComplaint: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/complaints`, payload),
  assignComplaint: (id: number, ticketId: number, assigneeUserId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/complaints/${ticketId}/assign`, { assigneeUserId }),
  complaintComments: (id: number, ticketId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/complaints/${ticketId}/comments`),
  addComplaintComment: (id: number, ticketId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/complaints/${ticketId}/comments`, payload),

  // P0 gaps: report centre
  reportCatalog: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/report-center/catalog`),
  reportPreview: (id: number, code: string, filters: Record<string, string>) =>
    apiClient.get<EducationRecord>(`${root}/institutions/${id}/report-center/${code}`, { params: filters, bypassCache: true }),
  downloadReport: (id: number, code: string, format: 'xlsx' | 'pdf', filters: Record<string, string>) =>
    downloadFile(`${root}/institutions/${id}/report-center/${code}/export${queryString({ ...filters, format })}`, `${code.toLowerCase().replace(/_/g, '-')}.${format}`),

  // P0 gaps: attendance correction approvals
  requestAttendanceCorrection: (id: number, entryId: number, payload: EducationRecord) =>
    apiClient.post<EducationRecord>(`${root}/institutions/${id}/timetable-entries/${entryId}/attendance-corrections`, payload),
  attendanceCorrections: (id: number, status?: string) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/attendance-corrections`, { params: { status } }),
  decideAttendanceCorrection: (id: number, requestId: number, decision: 'APPROVED' | 'REJECTED', note?: string) =>
    apiClient.post<EducationRecord>(`${root}/institutions/${id}/attendance-corrections/${requestId}/decision`, { decision, ...(note ? { note } : {}) }),
  cancelAttendanceCorrection: (id: number, requestId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/attendance-corrections/${requestId}/cancel`, {}),

  // P1 gaps: library reservations and fines
  librarySettings: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/library/settings`),
  updateLibrarySettings: (id: number, payload: EducationRecord) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/library/settings`, payload),
  reserveBook: (id: number, bookId: number, studentId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/library/books/${bookId}/reservations`, { studentId }),
  libraryReservations: (id: number, filters: { studentId?: number; status?: string } = {}) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/library/reservations`, { params: filters }),
  cancelReservation: (id: number, reservationId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/library/reservations/${reservationId}/cancel`, {}),
  libraryFines: (id: number, filters: { studentId?: number; status?: string } = {}) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/library/fines`, { params: filters }),
  settleLibraryFine: (id: number, fineId: number, status: 'PAID' | 'WAIVED', note?: string) =>
    apiClient.post<EducationRecord>(`${root}/institutions/${id}/library/fines/${fineId}/settle`, { status, ...(note ? { note } : {}) }),
  libraryOverdue: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/library/overdue`),

  // P1 gaps: hostel roll call and mess menu
  rollCallSheet: (id: number, date: string, session: string) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/hostel/roll-call`, { params: { date, session }, bypassCache: true }),
  markRollCall: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/hostel/roll-call`, payload),
  rollCallHistory: (id: number, studentId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/students/${studentId}/hostel/roll-calls`),
  setMessMenu: (id: number, payload: EducationRecord) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/hostel/mess-menu`, payload),
  messMenu: (id: number, from?: string, to?: string) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/hostel/mess-menu`, { params: { from, to } }),

  // P1 gaps: transport maintenance, fuel and route overview
  transportVehicles: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/transport/vehicles`),
  addVehicleMaintenance: (id: number, vehicleId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/transport/vehicles/${vehicleId}/maintenance`, payload),
  vehicleMaintenance: (id: number, vehicleId?: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/transport/maintenance`, { params: { vehicleId } }),
  vehicleMaintenanceDue: (id: number, withinDays = 30) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/transport/maintenance/due`, { params: { withinDays } }),
  addFuelLog: (id: number, vehicleId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/transport/vehicles/${vehicleId}/fuel`, payload),
  fuelLogs: (id: number, vehicleId?: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/transport/fuel`, { params: { vehicleId } }),
  fuelSummary: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/transport/fuel/summary`),
  routeOverview: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/transport/route-overview`),

  // P1 gaps: health room
  recordNurseVisit: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/health/nurse-visits`, payload),
  nurseVisits: (id: number, filters: { studentId?: number; injuriesOnly?: boolean } = {}) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/health/nurse-visits`, { params: filters }),
  recordCheckup: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/health/checkups`, payload),
  healthCheckups: (id: number, studentId?: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/health/checkups`, { params: { studentId } }),
  healthCheckupsDue: (id: number, withinDays = 30) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/health/checkups/due`, { params: { withinDays } }),

  // P1 gaps: admissions pipeline
  admissionsPipeline: (id: number, onlyFlagged = false) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/admissions/pipeline`, { params: { onlyFlagged }, bypassCache: true }),
  scheduleAdmissionTest: (id: number, enquiryId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/enquiries/${enquiryId}/tests`, payload),
  admissionTests: (id: number, filters: { enquiryId?: number; status?: string } = {}) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/admission-tests`, { params: filters }),
  admissionTestOutcome: (id: number, testId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/admission-tests/${testId}/outcome`, payload),
  setAdmissionDocument: (id: number, enquiryId: number, payload: EducationRecord) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/enquiries/${enquiryId}/documents`, payload),
  admissionDocuments: (id: number, enquiryId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/enquiries/${enquiryId}/documents`),
  addAdmissionFollowup: (id: number, enquiryId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/enquiries/${enquiryId}/followups`, payload),
  admissionFollowups: (id: number, enquiryId: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/enquiries/${enquiryId}/followups`),
  completeAdmissionFollowup: (id: number, followupId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/admission-followups/${followupId}/complete`, {}),

  // P1 gaps: vendors, purchase requests, assets
  vendors: (id: number, activeOnly = false) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/vendors`, { params: { activeOnly } }),
  createVendor: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/vendors`, payload),
  setVendorActive: (id: number, vendorId: number, active: boolean) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/vendors/${vendorId}/active`, { active }),
  purchaseRequests: (id: number, status?: string) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/purchase-requests`, { params: { status } }),
  purchaseRequest: (id: number, requestId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/purchase-requests/${requestId}`),
  createPurchaseRequest: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/purchase-requests`, payload),
  purchaseRequestAction: (id: number, requestId: number, action: 'submit' | 'decision' | 'order' | 'receive' | 'cancel', payload: EducationRecord = {}) =>
    apiClient.post<EducationRecord>(`${root}/institutions/${id}/purchase-requests/${requestId}/${action}`, payload),
  submitPurchaseRequest: (id: number, requestId: number, payload: EducationRecord = {}) =>
    apiClient.post<EducationRecord>(`${root}/institutions/${id}/purchase-requests/${requestId}/submit`, payload),
  decidePurchaseRequest: (id: number, requestId: number, payload: EducationRecord = {}) =>
    apiClient.post<EducationRecord>(`${root}/institutions/${id}/purchase-requests/${requestId}/decision`, payload),
  orderPurchaseRequest: (id: number, requestId: number, payload: EducationRecord = {}) =>
    apiClient.post<EducationRecord>(`${root}/institutions/${id}/purchase-requests/${requestId}/order`, payload),
  receivePurchaseRequest: (id: number, requestId: number, payload: EducationRecord = {}) =>
    apiClient.post<EducationRecord>(`${root}/institutions/${id}/purchase-requests/${requestId}/receive`, payload),
  cancelPurchaseRequest: (id: number, requestId: number, payload: EducationRecord = {}) =>
    apiClient.post<EducationRecord>(`${root}/institutions/${id}/purchase-requests/${requestId}/cancel`, payload),
  assets: (id: number, status?: string) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/assets`, { params: { status } }),
  createAsset: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/assets`, payload),
  updateAsset: (id: number, assetId: number, payload: EducationRecord) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/assets/${assetId}`, payload),
  scheduleAssetMaintenance: (id: number, assetId: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/assets/${assetId}/maintenance`, payload),
  completeAssetMaintenance: (id: number, maintenanceId: number, payload: EducationRecord = {}) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/asset-maintenance/${maintenanceId}/complete`, payload),
  assetMaintenance: (id: number, filters: { assetId?: number; dueOnly?: boolean } = {}) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/asset-maintenance`, { params: filters }),

  // P2 gaps: houses and points
  houses: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/houses`),
  houseMembers: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/houses/members`),
  createHouse: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/houses`, payload),
  updateHouse: (id: number, houseId: number, payload: EducationRecord) => apiClient.patch<EducationRecord>(`${root}/institutions/${id}/houses/${houseId}`, payload),
  assignHouseMembers: (id: number, houseId: number, studentIds: number[]) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/houses/${houseId}/members`, { studentIds }),
  autoAssignHouses: (id: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/houses/auto-assign`, {}),
  houseCategories: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/houses/categories`),
  createHouseCategory: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/houses/categories`, payload),
  awardHousePoints: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/houses/points`, payload),
  reverseHousePoints: (id: number, pointId: number, reason: string) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/houses/points/${pointId}/reverse`, { reason }),
  housePointsLedger: (id: number, filters: { houseId?: number; studentId?: number } = {}) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/houses/points`, { params: filters, bypassCache: true }),
  houseLeaderboard: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/houses/leaderboard`, { bypassCache: true }),
  houseStudent: (id: number, studentId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/houses/students/${studentId}`),

  // P2 gaps: document templates, generated documents, signatures and expiry
  documentTemplates: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/documents/templates`),
  saveDocumentTemplate: (id: number, payload: EducationRecord) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/documents/templates`, payload),
  previewDocument: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/documents/preview`, payload),
  generateDocument: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/documents`, payload),
  generatedDocuments: (id: number, filters: { studentId?: number; status?: string } = {}) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/documents`, { params: filters, bypassCache: true }),
  signDocument: (id: number, documentId: number) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/documents/${documentId}/sign`, {}),
  revokeDocument: (id: number, documentId: number, reason: string) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/documents/${documentId}/revoke`, { reason }),
  documentIntegrity: (id: number, documentId: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/documents/${documentId}/integrity`, { bypassCache: true }),
  downloadGeneratedDocument: (id: number, documentId: number, number: string) => downloadFile(`${root}/institutions/${id}/documents/${documentId}/pdf`, `${number || `document-${documentId}`}.pdf`),
  expiringDocuments: (id: number, withinDays = 30) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/documents/expiring`, { params: { withinDays } }),
  setStudentDocumentExpiry: (id: number, documentId: number, expiresOn: string | null) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/student-documents/${documentId}/expiry`, { expiresOn }),

  // P2 gaps: HR bridge
  hrStatus: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/hr`, { bypassCache: true }),
  hrLink: (id: number, hrOrganizationId: number) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/hr/link`, { hrOrganizationId }),
  hrUnlink: (id: number) => apiClient.delete<EducationRecord>(`${root}/institutions/${id}/hr/link`),
  hrProvision: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/hr/provision`, payload),
  hrOffboard: (id: number, payload: EducationRecord) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/hr/offboard`, payload),
  hrDirectory: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/hr/directory`, { bypassCache: true }),
  hrVacancies: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/hr/vacancies`),
  hrAppraisals: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/hr/appraisals`),
  hrOffboarding: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/hr/offboarding`),
  verifyDocument: (token: string) => apiClient.get<EducationRecord>(`${root}/public/documents/verify/${encodeURIComponent(token)}`, { bypassCache: true }),
  publicVacancies: (code: string) => apiClient.get<EducationRecord[]>(`${root}/public/institutions/${encodeURIComponent(code)}/vacancies`),

  // P3 gaps: roles, permission matrix, campus scope and the campus dashboard
  myAccess: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/access/me`, { bypassCache: true }),
  accessCatalogue: (id: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/access/catalogue`, { bypassCache: true }),
  setRolePermissions: (id: number, roleCode: string, permissions: string[]) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/access/roles/${roleCode}/permissions`, { permissions }),
  resetRolePermissions: (id: number, roleCode: string) => apiClient.post<EducationRecord>(`${root}/institutions/${id}/access/roles/${roleCode}/reset`, {}),
  accessMembers: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/access/members`, { bypassCache: true }),
  assignMemberRoles: (id: number, userId: number, roles: string[]) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/access/members/${userId}/roles`, { roles }),
  setMemberCampuses: (id: number, userId: number, branchIds: number[]) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/access/members/${userId}/campuses`, { branchIds }),
  setClassTeacher: (id: number, sectionId: number, userId: number | null) => apiClient.put<EducationRecord>(`${root}/institutions/${id}/access/sections/${sectionId}/class-teacher`, { userId }),
  accessAudit: (id: number) => apiClient.get<EducationRecord[]>(`${root}/institutions/${id}/access/audit`, { bypassCache: true }),
  campusDashboard: (id: number, branchId?: number) => apiClient.get<EducationRecord>(`${root}/institutions/${id}/dashboard`, { params: { branchId }, bypassCache: true }),
};
