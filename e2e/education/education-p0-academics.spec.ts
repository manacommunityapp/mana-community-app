import { test, expect } from '@playwright/test';
import { EducationMock, PDF_BYTES, XLSX_BYTES, baseHub, dateFromToday, openEducationHub, openTab, panel, pick } from '../fixtures/education-gaps';

/**
 * P0: discipline register, attendance correction approvals, the report centre, parent-teacher meetings and the complaint workflow.
 */

test.describe.configure({ timeout: 120_000 });

// ------------------------------------------------------------------ discipline

function registerDiscipline(mock: EducationMock, state: { incidents: Record<string, any>[]; followups: Record<string, any>[] }) {
  mock
    .on('GET', /^\/institutions\/1\/discipline\/incidents$/, ({ call }) => {
      const status = call.query.get('status');
      return status ? state.incidents.filter((i) => i.status === status) : state.incidents;
    })
    .on('POST', /^\/institutions\/1\/discipline\/incidents$/, ({ call }) => {
      const student = call.body.studentId === 7 ? { admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao' } : { admission_number: 'ADM-008', given_name: 'Bala', family_name: 'Krishnan' };
      const row = { id: state.incidents.length + 1, incident_date: dateFromToday(0), status: 'OPEN', parent_visible: false, action_taken: null, ...student, ...call.body };
      state.incidents.push(row);
      return { status: 201, json: row };
    })
    .on('PATCH', /^\/institutions\/1\/discipline\/incidents\/(\d+)$/, ({ call, m }) => {
      const row = state.incidents.find((i) => i.id === Number(m[1]))!;
      if (['ACTION_TAKEN', 'CLOSED'].includes(call.body.status) && !String(call.body.actionTaken ?? '').trim()) {
        return { status: 400, json: { message: 'actionTaken is required before an incident is marked ACTION_TAKEN or CLOSED' } };
      }
      row.status = call.body.status;
      row.action_taken = call.body.actionTaken;
      row.parent_visible = call.body.parentVisible;
      return row;
    })
    .on('GET', /^\/institutions\/1\/discipline\/incidents\/(\d+)\/followups$/, ({ m }) => state.followups.filter((f) => f.incident_id === Number(m[1])))
    .on('POST', /^\/institutions\/1\/discipline\/incidents\/(\d+)\/followups$/, ({ call, m }) => {
      const row = { id: state.followups.length + 1, incident_id: Number(m[1]), completed_at: null, ...call.body, followup_type: call.body.followupType, due_date: call.body.dueDate, notes: call.body.notes };
      state.followups.push(row);
      return { status: 201, json: row };
    })
    .on('POST', /^\/institutions\/1\/discipline\/followups\/(\d+)\/complete$/, ({ m }) => {
      const row = state.followups.find((f) => f.id === Number(m[1]))!;
      row.completed_at = new Date().toISOString();
      return row;
    });
}

test.describe('P0: discipline register', () => {
  test('reports an incident, is told what a review still needs, then shares it with parents and adds a follow-up', async ({ page }) => {
    const state = { incidents: [] as Record<string, any>[], followups: [] as Record<string, any>[] };
    const mock = baseHub(new EducationMock());
    registerDiscipline(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Students');

    const discipline = panel(page, 'Discipline & Behaviour Register');
    await expect(discipline).toBeVisible();
    await expect(discipline.getByText('No incidents recorded.')).toBeVisible();

    // nothing can be recorded until the form is complete
    await expect(discipline.getByRole('button', { name: 'Record incident' })).toBeDisabled();
    await pick(discipline.getByLabel('Student', { exact: true }), 'ADM-007 - Aarav Rao');
    await discipline.getByLabel('Title').fill('Late to class');
    await discipline.getByLabel('Description').fill('Third time this week');
    await expect(discipline.getByRole('button', { name: 'Record incident' })).toBeEnabled();
    await discipline.getByRole('button', { name: 'Record incident' }).click();

    const created = await mock.waitFor('POST', /\/discipline\/incidents$/);
    expect(created.body).toMatchObject({ studentId: 7, severity: 'MINOR', category: 'GENERAL', title: 'Late to class', description: 'Third time this week' });
    await expect(discipline.getByText('Incident recorded.')).toBeVisible();
    const row = discipline.getByRole('row', { name: /Late to class/ });
    await expect(row).toContainText('ADM-007 - Aarav Rao');
    await expect(row).toContainText('MINOR');
    await expect(row).toContainText('Private');

    // a review cannot be closed without saying what was done; the server's reason is shown
    await row.getByRole('button', { name: 'Manage' }).click();
    await discipline.getByLabel('Incident status').selectOption('ACTION_TAKEN');
    await discipline.getByRole('button', { name: 'Save review' }).click();
    await expect(discipline.getByText(/actionTaken is required/)).toBeVisible();
    await expect(row).toContainText('OPEN');

    await discipline.getByLabel('Action taken').fill('Spoke to the student and parents');
    await discipline.getByLabel('Share with parents (they are notified)').check();
    await discipline.getByRole('button', { name: 'Save review' }).click();
    const patched = await mock.waitFor('PATCH', /\/discipline\/incidents\/1$/);
    expect(patched.body).toEqual({ status: 'ACTION_TAKEN', actionTaken: 'Spoke to the student and parents', parentVisible: true });
    await expect(discipline.getByText('Incident updated.')).toBeVisible();
    await expect(row).toContainText('ACTION_TAKEN');
    await expect(row).toContainText('Shared');

    // follow-ups
    await discipline.getByLabel('Follow-up type').selectOption('COUNSELLING');
    await discipline.getByLabel('Follow-up due date').fill(dateFromToday(5));
    await discipline.getByLabel('Follow-up notes').fill('Meet the school counsellor');
    await discipline.getByRole('button', { name: 'Add follow-up' }).click();
    expect((await mock.waitFor('POST', /\/incidents\/1\/followups$/)).body).toEqual({ followupType: 'COUNSELLING', dueDate: dateFromToday(5), notes: 'Meet the school counsellor' });
    await expect(discipline.getByText('Follow-up added.')).toBeVisible();
    await expect(discipline.getByText(/COUNSELLING/).first()).toBeVisible();
    await discipline.getByRole('button', { name: 'Mark done' }).click();
    await expect(discipline.getByText('Follow-up completed.')).toBeVisible();
    await expect(discipline.getByText('Done')).toBeVisible();
  });

  test('filters incidents by status', async ({ page }) => {
    const state = {
      incidents: [
        { id: 1, incident_date: '2026-12-10', admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao', title: 'Open one', severity: 'MINOR', status: 'OPEN', parent_visible: false },
        { id: 2, incident_date: '2026-12-11', admission_number: 'ADM-008', given_name: 'Bala', family_name: 'Krishnan', title: 'Closed one', severity: 'MAJOR', status: 'CLOSED', parent_visible: true },
      ] as Record<string, any>[],
      followups: [] as Record<string, any>[],
    };
    const mock = baseHub(new EducationMock());
    registerDiscipline(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Students');

    const discipline = panel(page, 'Discipline & Behaviour Register');
    await expect(discipline.getByRole('row', { name: /Open one/ })).toBeVisible();
    await expect(discipline.getByRole('row', { name: /Closed one/ })).toBeVisible();
    await discipline.getByLabel('Status filter').selectOption('CLOSED');
    await expect.poll(() => mock.find('GET', /\/discipline\/incidents$/).some((c) => c.query.get('status') === 'CLOSED')).toBe(true);
    await expect(discipline.getByRole('row', { name: /Open one/ })).toHaveCount(0);
    await expect(discipline.getByRole('row', { name: /Closed one/ })).toBeVisible();
  });

  test('explains a refusal instead of failing silently', async ({ page }) => {
    const mock = baseHub(new EducationMock());
    mock.on('GET', /^\/institutions\/1\/discipline\/incidents$/, () => ({ status: 403, json: { message: 'Permission required: Review incidents, share with parents, issue suspensions' } }));
    await openEducationHub(page, mock);
    await openTab(page, 'Students');

    await expect(panel(page, 'Discipline & Behaviour Register').getByText(/Permission required/)).toBeVisible();
  });

  test('a parent sees only the incidents shared with them and gets no controls', async ({ page }) => {
    const mock = baseHub(new EducationMock());
    mock.on('GET', /^\/institutions\/1\/discipline\/incidents$/, () => [
      { id: 2, incident_date: '2026-12-11', admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao', title: 'Fight in corridor', severity: 'MAJOR', status: 'ACTION_TAKEN', parent_visible: true, action_taken: 'Parents called in' },
    ]);
    await openEducationHub(page, mock);
    await openTab(page, 'Parent Portal');

    const notices = panel(page, 'Behaviour Notices');
    await expect(notices).toBeVisible();
    await expect(notices.getByRole('row', { name: /Fight in corridor/ })).toContainText('Parents called in');
    await expect(notices.getByRole('button', { name: 'Record incident' })).toHaveCount(0);
    await expect(notices.getByRole('button', { name: 'Manage' })).toHaveCount(0);
  });
});

// ------------------------------------------------------------------ attendance corrections

test.describe('P0: attendance corrections', () => {
  test('a teacher asks for a correction and an approver rejects it without a note, then approves it', async ({ page }) => {
    const requests: Record<string, any>[] = [];
    const mock = baseHub(new EducationMock());
    mock
      .on('GET', /^\/institutions\/1\/attendance-corrections$/, ({ call }) => {
        const status = call.query.get('status');
        return status ? requests.filter((r) => r.status === status) : requests;
      })
      .on('POST', /^\/institutions\/1\/timetable-entries\/(\d+)\/attendance-corrections$/, ({ call }) => {
        const row = {
          id: requests.length + 1, status: 'PENDING', current_status: 'PRESENT', requested_status: call.body.requestedStatus, reason: call.body.reason, attendance_date: call.body.attendanceDate,
          admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao',
        };
        requests.push(row);
        return { status: 201, json: row };
      })
      .on('POST', /^\/institutions\/1\/attendance-corrections\/(\d+)\/decision$/, ({ call, m }) => {
        if (call.body.decision === 'REJECTED' && !call.body.note) return { status: 400, json: { message: 'A note is required when rejecting a correction request' } };
        const row = requests.find((r) => r.id === Number(m[1]))!;
        row.status = call.body.decision;
        row.decision_note = call.body.note;
        return row;
      });
    await openEducationHub(page, mock);
    await openTab(page, 'Attendance');

    const corrections = panel(page, 'Attendance Corrections & Approvals');
    await expect(corrections.getByText('No correction requests.')).toBeVisible();

    // the reason must be meaningful before the request can be sent
    await corrections.getByLabel('Timetable entry id').fill('55');
    await pick(corrections.getByLabel('Student', { exact: true }), 'ADM-007 - Aarav Rao');
    await corrections.getByLabel('Attendance date').fill(dateFromToday(-3));
    await corrections.getByLabel('Reason').fill('abc');
    await expect(corrections.getByRole('button', { name: 'Send for approval' })).toBeDisabled();
    await corrections.getByLabel('Reason').fill('Marked present by mistake');
    await corrections.getByRole('button', { name: 'Send for approval' }).click();

    const sent = await mock.waitFor('POST', /\/timetable-entries\/55\/attendance-corrections$/);
    expect(sent.body).toEqual({ studentId: 7, attendanceDate: dateFromToday(-3), requestedStatus: 'ABSENT', reason: 'Marked present by mistake' });
    await expect(corrections.getByText('Correction request sent for approval.')).toBeVisible();
    const row = corrections.getByRole('row', { name: /ADM-007/ });
    await expect(row).toContainText('PRESENT to ABSENT');
    await expect(row).toContainText('Marked present by mistake');

    // rejecting needs a note
    await row.getByRole('button', { name: 'Reject' }).click();
    await expect(corrections.getByText(/A note is required when rejecting/)).toBeVisible();
    await expect(row).toContainText('PENDING');

    // approving needs none, and the request leaves the pending list
    await row.getByRole('button', { name: 'Approve' }).click();
    expect((await mock.waitFor('POST', /\/attendance-corrections\/1\/decision$/)).body).toEqual({ decision: 'APPROVED' });
    await expect(corrections.getByText('Decision recorded.')).toBeVisible();
    await expect(corrections.getByText('No correction requests.')).toBeVisible();

    await corrections.getByLabel('Request status').selectOption('APPROVED');
    await expect(corrections.getByRole('row', { name: /ADM-007/ })).toContainText('APPROVED');
  });

  test('a rejection with a note is recorded', async ({ page }) => {
    const requests = [{ id: 9, status: 'PENDING', current_status: 'PRESENT', requested_status: 'LATE', reason: 'Arrived after the bell', attendance_date: '2026-12-15', admission_number: 'ADM-008', given_name: 'Bala', family_name: 'Krishnan' }];
    const mock = baseHub(new EducationMock());
    mock
      .on('GET', /^\/institutions\/1\/attendance-corrections$/, ({ call }) => (call.query.get('status') === 'PENDING' ? requests.filter((r) => r.status === 'PENDING') : requests))
      .on('POST', /^\/institutions\/1\/attendance-corrections\/9\/decision$/, ({ call }) => {
        requests[0].status = call.body.decision;
        return requests[0];
      });
    await openEducationHub(page, mock);
    await openTab(page, 'Attendance');

    const corrections = panel(page, 'Attendance Corrections & Approvals');
    await corrections.getByLabel('Decision note').fill('Register shows on time');
    await corrections.getByRole('row', { name: /ADM-008/ }).getByRole('button', { name: 'Reject' }).click();
    expect((await mock.waitFor('POST', /\/attendance-corrections\/9\/decision$/)).body).toEqual({ decision: 'REJECTED', note: 'Register shows on time' });
    await expect(corrections.getByText('Decision recorded.')).toBeVisible();
  });
});

// ------------------------------------------------------------------ report centre

const REPORT_CATALOG = [
  { code: 'STUDENT_STRENGTH', title: 'Student strength by class and section', description: 'Active enrolment against capacity.', params: [{ key: 'academicYearId', label: 'Academic year (defaults to active)', type: 'number', required: false }] },
  {
    code: 'ATTENDANCE_MONTHLY', title: 'Monthly attendance by student', description: 'Period-wise attendance for one section.',
    params: [{ key: 'sectionId', label: 'Section', type: 'number', required: true }, { key: 'month', label: 'Month (YYYY-MM)', type: 'month', required: true }],
  },
];
const ATTENDANCE_RESULT = {
  code: 'ATTENDANCE_MONTHLY', title: 'Monthly attendance by student', truncated: false, limit: 500,
  columns: [{ key: 'admission_number', label: 'Admission no.', numeric: false }, { key: 'student', label: 'Student', numeric: false }, { key: 'present', label: 'Present', numeric: true }, { key: 'attendance_percent', label: 'Attendance %', numeric: true }],
  rows: [{ admission_number: 'ADM-007', student: 'Aarav Rao', present: 18, attendance_percent: 90 }, { admission_number: 'ADM-008', student: 'Bala Krishnan', present: 12, attendance_percent: 60 }],
};

function registerReports(mock: EducationMock) {
  mock
    .on('GET', /^\/institutions\/1\/report-center\/catalog$/, () => REPORT_CATALOG)
    .on('GET', /^\/institutions\/1\/report-center\/ATTENDANCE_MONTHLY$/, ({ call }) => {
      if (!call.query.get('month')) return { status: 400, json: { message: 'Month (YYYY-MM) is required' } };
      return ATTENDANCE_RESULT;
    })
    .on('GET', /^\/institutions\/1\/report-center\/ATTENDANCE_MONTHLY\/export$/, ({ call }) =>
      call.query.get('format') === 'pdf'
        ? { body: PDF_BYTES, headers: { 'content-type': 'application/pdf', 'content-disposition': 'attachment; filename="attendance-monthly.pdf"' } }
        : { body: XLSX_BYTES, headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'content-disposition': 'attachment; filename="attendance-monthly.xlsx"' } },
    );
}

test.describe('P0: report centre', () => {
  test('asks for the required filters, previews the report and exports it as Excel and PDF', async ({ page }) => {
    const mock = baseHub(new EducationMock());
    registerReports(mock);
    await openEducationHub(page, mock);

    const reports = panel(page, 'Report Centre');
    await expect(reports).toBeVisible();
    await expect(reports.getByRole('button', { name: 'Preview' })).toBeDisabled();
    await expect(reports.getByRole('button', { name: 'Excel' })).toBeDisabled();

    await pick(reports.getByLabel('Report', { exact: true }), 'Monthly attendance by student');
    await expect(reports.getByText('Period-wise attendance for one section.')).toBeVisible();
    // required filters first: still not previewable until both are given
    await pick(reports.getByLabel(/^Section/), 'Section A (#10)');
    await expect(reports.getByRole('button', { name: 'Preview' })).toBeDisabled();
    await reports.getByLabel(/^Month/).fill('2026-12');
    await expect(reports.getByRole('button', { name: 'Preview' })).toBeEnabled();
    await reports.getByRole('button', { name: 'Preview' }).click();

    const preview = await mock.waitFor('GET', /\/report-center\/ATTENDANCE_MONTHLY$/);
    expect(Object.fromEntries(preview.query)).toEqual({ sectionId: '10', month: '2026-12' });
    await expect(reports.getByRole('row', { name: /ADM-007/ })).toContainText('90');
    await expect(reports.getByRole('row', { name: /ADM-008/ })).toContainText('60');
    await expect(reports.getByRole('columnheader', { name: 'Attendance %' })).toBeVisible();

    const excel = page.waitForEvent('download');
    await reports.getByRole('button', { name: 'Excel' }).click();
    expect((await excel).suggestedFilename()).toBe('attendance-monthly.xlsx');
    const xlsxCall = await mock.waitFor('GET', /\/ATTENDANCE_MONTHLY\/export$/);
    expect(Object.fromEntries(xlsxCall.query)).toEqual({ sectionId: '10', month: '2026-12', format: 'xlsx' });
    await expect(reports.getByText('Export downloaded.')).toBeVisible();

    const pdf = page.waitForEvent('download');
    await reports.getByRole('button', { name: 'PDF' }).click();
    expect((await pdf).suggestedFilename()).toBe('attendance-monthly.pdf');
  });

  test('prints the previewed rows in a new window', async ({ page }) => {
    const mock = baseHub(new EducationMock());
    registerReports(mock);
    await openEducationHub(page, mock);

    const reports = panel(page, 'Report Centre');
    await pick(reports.getByLabel('Report', { exact: true }), 'Monthly attendance by student');
    await pick(reports.getByLabel(/^Section/), 'Section A (#10)');
    await reports.getByLabel(/^Month/).fill('2026-12');
    await reports.getByRole('button', { name: 'Preview' }).click();
    await expect(reports.getByRole('row', { name: /ADM-007/ })).toBeVisible();

    await page.evaluate(() => { window.print = () => undefined; });
    const popup = page.waitForEvent('popup');
    await reports.getByRole('button', { name: 'Print' }).click();
    const printed = await popup;
    await expect(printed.locator('h2')).toHaveText('Monthly attendance by student');
    await expect(printed.locator('tbody tr')).toHaveCount(2);
    await expect(printed.locator('tbody')).toContainText('Aarav Rao');
  });

  test('changing the report clears the previous preview', async ({ page }) => {
    const mock = baseHub(new EducationMock());
    registerReports(mock);
    await openEducationHub(page, mock);

    const reports = panel(page, 'Report Centre');
    await pick(reports.getByLabel('Report', { exact: true }), 'Monthly attendance by student');
    await pick(reports.getByLabel(/^Section/), 'Section A (#10)');
    await reports.getByLabel(/^Month/).fill('2026-12');
    await reports.getByRole('button', { name: 'Preview' }).click();
    await expect(reports.getByRole('row', { name: /ADM-007/ })).toBeVisible();

    await pick(reports.getByLabel('Report', { exact: true }), 'Student strength by class and section');
    await expect(reports.getByRole('row', { name: /ADM-007/ })).toHaveCount(0);
    await expect(reports.getByRole('button', { name: 'Excel' })).toBeDisabled();
    await expect(reports.getByRole('button', { name: 'Preview' })).toBeEnabled();
  });
});

// ------------------------------------------------------------------ PTM + complaints

test.describe('P0: parent-teacher meetings and complaints', () => {
  test('publishes a run of meeting slots and a parent books one', async ({ page }) => {
    const slots: Record<string, any>[] = [];
    const bookings: Record<string, any>[] = [];
    const mock = baseHub(new EducationMock());
    mock
      .on('GET', /^\/institutions\/1\/ptm\/slots$/, () => slots)
      .on('GET', /^\/institutions\/1\/ptm\/bookings$/, () => bookings)
      .on('POST', /^\/institutions\/1\/ptm\/slots$/, ({ call }) => {
        for (const s of call.body.slots) slots.push({ id: slots.length + 1, slot_date: call.body.slotDate, starts_at: `${s.startsAt}:00`, ends_at: `${s.endsAt}:00`, teacher_email: 'teacher@school.test', mode: call.body.mode, status: 'OPEN' });
        return { status: 201, json: slots };
      })
      .on('POST', /^\/institutions\/1\/ptm\/slots\/(\d+)\/book$/, ({ call, m }) => {
        const slot = slots.find((s) => s.id === Number(m[1]))!;
        slot.status = 'BOOKED';
        bookings.push({ id: 1, slot_date: slot.slot_date, starts_at: slot.starts_at, admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao', status: 'BOOKED', agenda: call.body.agenda });
        return { status: 201, json: bookings[0] };
      });
    await openEducationHub(page, mock);
    await openTab(page, 'Family & Buddy');

    const ptm = panel(page, 'Parent-Teacher Meetings & Complaints');
    await expect(ptm.getByText('No upcoming slots.')).toBeVisible();
    await expect(ptm.getByRole('button', { name: 'Publish slots (teachers)' })).toBeDisabled();

    // four 15-minute slots starting at 10:00
    await ptm.getByLabel('Slot date').fill(dateFromToday(4));
    await ptm.getByLabel('First slot starts').fill('10:00');
    await ptm.getByLabel('Minutes per slot').fill('15');
    await ptm.getByLabel('Number of slots').fill('4');
    await ptm.getByRole('button', { name: 'Publish slots (teachers)' }).click();
    const published = await mock.waitFor('POST', /\/ptm\/slots$/);
    expect(published.body.slotDate).toBe(dateFromToday(4));
    expect(published.body.slots).toEqual([
      { startsAt: '10:00', endsAt: '10:15' }, { startsAt: '10:15', endsAt: '10:30' }, { startsAt: '10:30', endsAt: '10:45' }, { startsAt: '10:45', endsAt: '11:00' },
    ]);
    await expect(ptm.getByText('Meeting slots published.')).toBeVisible();
    await expect(ptm.getByText(/10:15-10:30/)).toBeVisible();

    // booking needs a child chosen first
    await expect(ptm.getByRole('button', { name: 'Book' }).first()).toBeDisabled();
    await pick(ptm.getByLabel('Child', { exact: true }), 'ADM-007 - Aarav Rao');
    await ptm.getByLabel('Agenda').fill('Progress in maths');
    await ptm.getByRole('button', { name: 'Book' }).first().click();
    expect((await mock.waitFor('POST', /\/ptm\/slots\/1\/book$/)).body).toEqual({ studentId: 7, agenda: 'Progress in maths' });
    await expect(ptm.getByText('Meeting booked.')).toBeVisible();
    await expect(ptm.getByText(/BOOKED/).first()).toBeVisible();
    await expect(ptm.getByText(/Progress in maths/)).toBeVisible();
  });

  test('raises a complaint, replies with an internal note and assigns it', async ({ page }) => {
    const tickets: Record<string, any>[] = [];
    const comments: Record<string, any>[] = [];
    const mock = baseHub(new EducationMock());
    mock
      .on('GET', /^\/institutions\/1\/complaints$/, () => tickets)
      .on('POST', /^\/institutions\/1\/complaints$/, ({ call }) => {
        const row = { id: 21, status: 'OPEN', overdue: false, assignee_email: null, ...call.body };
        tickets.push(row);
        return { status: 201, json: row };
      })
      .on('GET', /^\/institutions\/1\/complaints\/21\/comments$/, () => comments)
      .on('POST', /^\/institutions\/1\/complaints\/21\/comments$/, ({ call }) => {
        comments.push({ id: comments.length + 1, author_email: 'admin@school.test', body: call.body.body, internal_note: call.body.internalNote });
        return { status: 201, json: comments.at(-1) };
      })
      .on('POST', /^\/institutions\/1\/complaints\/21\/assign$/, ({ call }) => {
        tickets[0].status = 'IN_PROGRESS';
        tickets[0].assignee_email = `user${call.body.assigneeUserId}@school.test`;
        return tickets[0];
      })
      .on('PATCH', /^\/institutions\/1\/tickets\/21\/status$/, ({ call }) => {
        tickets[0].status = call.body.status;
        return tickets[0];
      });
    await openEducationHub(page, mock);
    await openTab(page, 'Family & Buddy');

    const ptm = panel(page, 'Parent-Teacher Meetings & Complaints');
    await expect(ptm.getByRole('button', { name: 'Submit complaint' })).toBeDisabled();
    await pick(ptm.getByLabel('Complaint student'), 'ADM-007 - Aarav Rao');
    await ptm.getByLabel('Priority').selectOption('HIGH');
    await ptm.getByLabel('Subject').fill('Bus is late');
    await ptm.getByLabel('Complaint details').fill('Every morning this week');
    await ptm.getByRole('button', { name: 'Submit complaint' }).click();
    const raised = await mock.waitFor('POST', /\/complaints$/);
    expect(raised.body).toEqual({ studentId: 7, priority: 'HIGH', category: 'GENERAL', subject: 'Bus is late', description: 'Every morning this week' });
    await expect(ptm.getByText('Complaint submitted.')).toBeVisible();
    await expect(ptm.getByText('Complaints (1)')).toBeVisible();

    await ptm.getByRole('button', { name: /#21 Bus is late/ }).click();
    await ptm.getByLabel('Reply').fill('Check route 4 timings');
    await ptm.getByLabel('Internal').check();
    await ptm.getByRole('button', { name: 'Send' }).click();
    expect((await mock.waitFor('POST', /\/complaints\/21\/comments$/)).body).toEqual({ body: 'Check route 4 timings', internalNote: true });
    await expect(ptm.getByText('(internal)')).toBeVisible();
    await expect(ptm.getByText('Check route 4 timings')).toBeVisible();

    await ptm.getByLabel('Assignee user id').fill('5');
    await ptm.getByRole('button', { name: 'Assign' }).click();
    expect((await mock.waitFor('POST', /\/complaints\/21\/assign$/)).body).toEqual({ assigneeUserId: 5 });
    await expect(ptm.getByText('Complaint assigned.')).toBeVisible();
    await expect(ptm.getByRole('button', { name: /#21 Bus is late/ })).toContainText('IN_PROGRESS');

    await ptm.getByRole('button', { name: 'Resolve' }).click();
    expect((await mock.waitFor('PATCH', /\/tickets\/21\/status$/)).body).toEqual({ status: 'RESOLVED' });
    await expect(ptm.getByRole('button', { name: /#21 Bus is late/ })).toContainText('RESOLVED');
  });

  test('flags an overdue complaint', async ({ page }) => {
    const mock = baseHub(new EducationMock());
    mock.on('GET', /^\/institutions\/1\/complaints$/, () => [{ id: 30, subject: 'Fee receipt missing', priority: 'MEDIUM', status: 'OPEN', overdue: true, assignee_email: null }]);
    await openEducationHub(page, mock);
    await openTab(page, 'Family & Buddy');

    await expect(panel(page, 'Parent-Teacher Meetings & Complaints').getByRole('button', { name: /Fee receipt missing/ })).toContainText('OVERDUE');
  });

  test('a meeting booking can be cancelled by the parent who made it', async ({ page }) => {
    const bookings = [{ id: 3, slot_date: dateFromToday(2), starts_at: '11:00:00', admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao', status: 'BOOKED', agenda: 'Maths' }];
    const mock = baseHub(new EducationMock());
    mock
      .on('GET', /^\/institutions\/1\/ptm\/bookings$/, () => bookings)
      .on('POST', /^\/institutions\/1\/ptm\/bookings\/3\/cancel$/, () => {
        bookings[0].status = 'CANCELLED';
        return bookings[0];
      });
    await openEducationHub(page, mock);
    await openTab(page, 'Family & Buddy');

    const ptm = panel(page, 'Parent-Teacher Meetings & Complaints');
    await ptm.getByRole('button', { name: 'Cancel', exact: true }).click();
    await mock.waitFor('POST', /\/ptm\/bookings\/3\/cancel$/);
    await expect(ptm.getByText('Booking cancelled.')).toBeVisible();
    await expect(ptm.getByText(/CANCELLED/)).toBeVisible();
  });
});
