import { test, expect } from '@playwright/test';
import { EducationMock, baseHub, dateFromToday, openEducationHub, openTab, panel, pick } from '../fixtures/education-gaps';

/**
 * P1: library fines and reservations, hostel roll call and mess menu, transport maintenance / fuel / route allocation, the health room,
 * the admissions pipeline, and procurement with the asset register.
 */

test.describe.configure({ timeout: 120_000 });

// ------------------------------------------------------------------ library

test.describe('P1: library', () => {
  test('saves the fine rules, reserves a book that is out, and settles a fine', async ({ page }) => {
    const settings = { fine_per_day: 2, grace_days: 1, reservation_hold_days: 3 };
    const reservations: Record<string, any>[] = [];
    const fines = [
      { id: 3, title: 'Malgudi Days', admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao', amount: 8, days_overdue: 4, status: 'PENDING' },
      { id: 4, title: 'Wings of Fire', admission_number: 'ADM-008', given_name: 'Bala', family_name: 'Krishnan', amount: 20, days_overdue: 10, status: 'PENDING' },
    ];
    const mock = baseHub(new EducationMock());
    mock
      .on('GET', /^\/institutions\/1\/campus\/library\/books$/, () => [{ id: 1, title: 'Malgudi Days', copies_available: 0 }, { id: 2, title: 'Gitanjali', copies_available: 3 }])
      .on('GET', /^\/institutions\/1\/library\/settings$/, () => settings)
      .on('PUT', /^\/institutions\/1\/library\/settings$/, ({ call }) => {
        if (call.body.finePerDay !== undefined) settings.fine_per_day = call.body.finePerDay;
        if (call.body.graceDays !== undefined) settings.grace_days = call.body.graceDays;
        return settings;
      })
      .on('GET', /^\/institutions\/1\/library\/overdue$/, () => [
        { loan_id: 5, title: 'Malgudi Days', admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao', due_on: '2026-12-10', days_late: 8, projected_fine: 14 },
      ])
      .on('GET', /^\/institutions\/1\/library\/reservations$/, () => reservations)
      .on('POST', /^\/institutions\/1\/library\/books\/(\d+)\/reservations$/, ({ call, m }) => {
        if (Number(m[1]) === 2) return { status: 400, json: { message: 'A copy is available now; ask the librarian to issue it instead of reserving' } };
        const row = { id: 2, title: 'Malgudi Days', admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao', status: 'QUEUED', studentId: call.body.studentId };
        reservations.push(row);
        return { status: 201, json: row };
      })
      .on('POST', /^\/institutions\/1\/library\/reservations\/2\/cancel$/, () => {
        reservations[0].status = 'CANCELLED';
        return reservations[0];
      })
      .on('GET', /^\/institutions\/1\/library\/fines$/, () => fines)
      .on('POST', /^\/institutions\/1\/library\/fines\/(\d+)\/settle$/, ({ call, m }) => {
        const fine = fines.find((f) => f.id === Number(m[1]))!;
        fine.status = call.body.status;
        return fine;
      });
    await openEducationHub(page, mock);
    await openTab(page, 'Campus & payroll');

    const library = panel(page, 'Library: Fines, Reservations & Overdue');
    await expect(library).toBeVisible();
    await expect(library.getByText(/Now: 2 per day, 1 grace day\(s\), holds kept 3 day\(s\)\./)).toBeVisible();
    // what would be charged if the book came back today
    await expect(library.getByRole('row', { name: /Malgudi Days/ }).first()).toContainText('14');

    await library.getByLabel('Fine per day').fill('3');
    await library.getByLabel('Grace days').fill('2');
    await library.getByRole('button', { name: 'Save rules' }).click();
    expect((await mock.waitFor('PUT', /\/library\/settings$/)).body).toEqual({ finePerDay: 3, graceDays: 2 });
    await expect(library.getByText('Library settings saved.')).toBeVisible();
    await expect(library.getByText(/Now: 3 per day, 2 grace day\(s\)/)).toBeVisible();

    // a copy that is on the shelf cannot be reserved; the reason is shown
    await expect(library.getByRole('button', { name: 'Reserve' })).toBeDisabled();
    await pick(library.getByLabel('Book', { exact: true }), 'Gitanjali (3 in)');
    await pick(library.getByLabel('Student', { exact: true }), 'ADM-007 - Aarav Rao');
    await library.getByRole('button', { name: 'Reserve' }).click();
    await expect(library.getByText(/A copy is available now/)).toBeVisible();

    await pick(library.getByLabel('Book', { exact: true }), 'Malgudi Days (0 in)');
    await library.getByRole('button', { name: 'Reserve' }).click();
    await expect.poll(() => mock.find('POST', /\/books\/1\/reservations$/).at(-1)?.body).toEqual({ studentId: 7 });
    await expect(library.getByText('Book reserved.')).toBeVisible();
    await expect(library.getByText(/QUEUED/)).toBeVisible();
    await library.getByRole('button', { name: 'Cancel' }).click();
    await mock.waitFor('POST', /\/reservations\/2\/cancel$/);
    await expect(library.getByText('Reservation cancelled.')).toBeVisible();

    // fines: pay one, waive the other
    await library.locator('div.border-t').filter({ hasText: '(10 days)' }).getByRole('button', { name: 'Paid' }).click();
    expect((await mock.waitFor('POST', /\/library\/fines\/4\/settle$/)).body).toEqual({ status: 'PAID' });
    await expect(library.getByText('Fine updated.')).toBeVisible();
    await library.locator('div.border-t').filter({ hasText: '(4 days)' }).getByRole('button', { name: 'Waive' }).click();
    expect((await mock.waitFor('POST', /\/library\/fines\/3\/settle$/)).body).toEqual({ status: 'WAIVED' });
  });
});

// ------------------------------------------------------------------ hostel

test.describe('P1: hostel', () => {
  test('marks the night roll call, sees who is on an out-pass, and publishes a mess menu', async ({ page }) => {
    const menu: Record<string, any>[] = [];
    const mock = baseHub(new EducationMock());
    mock
      .on('GET', /^\/institutions\/1\/hostel\/roll-call$/, ({ call }) => [
        { allocation_id: 9, building: 'Block A', room_number: '101', admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao', on_leave: true, marked_status: null, session: call.query.get('session') },
        { allocation_id: 10, building: 'Block A', room_number: '102', admission_number: 'ADM-008', given_name: 'Bala', family_name: 'Krishnan', on_leave: false, marked_status: null },
      ])
      .on('POST', /^\/institutions\/1\/hostel\/roll-call$/, () => ({ saved: 2, absentNotified: 1 }))
      .on('GET', /^\/institutions\/1\/hostel\/mess-menu$/, () => menu)
      .on('PUT', /^\/institutions\/1\/hostel\/mess-menu$/, ({ call }) => {
        menu.push({ menu_date: call.body.menuDate, meal: call.body.meal, items: call.body.items });
        return call.body;
      });
    await openEducationHub(page, mock);
    await openTab(page, 'Campus & payroll');

    const hostel = panel(page, 'Hostel: Roll Call & Mess Menu');
    await expect(hostel.getByRole('row', { name: /ADM-007/ })).toContainText('out-pass');
    await expect(hostel.getByRole('button', { name: 'Save roll call' })).toBeEnabled();

    // the sheet is requested for the chosen day and session
    await hostel.getByLabel('Session').selectOption('MORNING');
    await expect.poll(() => mock.find('GET', /\/hostel\/roll-call$/).some((c) => c.query.get('session') === 'MORNING')).toBe(true);
    await hostel.getByLabel('Session').selectOption('NIGHT');

    await hostel.getByRole('button', { name: 'All present' }).click();
    await expect(hostel.getByRole('row', { name: /ADM-008/ }).getByRole('button', { name: 'PRESENT' })).toHaveAttribute('aria-pressed', 'true');
    await hostel.getByRole('row', { name: /ADM-008/ }).getByRole('button', { name: 'ABSENT' }).click();
    await expect(hostel.getByRole('row', { name: /ADM-008/ }).getByRole('button', { name: 'ABSENT' })).toHaveAttribute('aria-pressed', 'true');
    await expect(hostel.getByRole('row', { name: /ADM-008/ }).getByRole('button', { name: 'PRESENT' })).toHaveAttribute('aria-pressed', 'false');

    await hostel.getByRole('button', { name: 'Save roll call' }).click();
    expect((await mock.waitFor('POST', /\/hostel\/roll-call$/)).body).toEqual({
      callDate: dateFromToday(0),
      session: 'NIGHT',
      entries: [{ allocationId: 9, status: 'PRESENT' }, { allocationId: 10, status: 'ABSENT' }],
    });
    await expect(hostel.getByText('Roll call saved (2 residents, 1 parent(s) notified).')).toBeVisible();

    // mess menu
    await expect(hostel.getByRole('button', { name: 'Save meal' })).toBeDisabled();
    await hostel.getByLabel('Meal').selectOption('LUNCH');
    await hostel.getByLabel('Menu items').fill('Rice, sambar, curd');
    await hostel.getByRole('button', { name: 'Save meal' }).click();
    expect((await mock.waitFor('PUT', /\/hostel\/mess-menu$/)).body).toEqual({ menuDate: dateFromToday(0), meal: 'LUNCH', items: 'Rice, sambar, curd' });
    await expect(hostel.getByText('Mess menu saved.')).toBeVisible();
    await expect(hostel.getByText('Rice, sambar, curd')).toBeVisible();
  });

  test('a day with no residents says so and cannot be saved', async ({ page }) => {
    const mock = baseHub(new EducationMock());
    mock.on('GET', /^\/institutions\/1\/hostel\/roll-call$/, () => []);
    await openEducationHub(page, mock);
    await openTab(page, 'Campus & payroll');

    const hostel = panel(page, 'Hostel: Roll Call & Mess Menu');
    await expect(hostel.getByText('No active hostel residents.')).toBeVisible();
    await expect(hostel.getByRole('button', { name: 'Save roll call' })).toBeDisabled();
  });
});

// ------------------------------------------------------------------ transport

test.describe('P1: transport', () => {
  test('shows route load and what is due, and records maintenance and fuel for a vehicle', async ({ page }) => {
    const mock = baseHub(new EducationMock());
    mock
      .on('GET', /^\/institutions\/1\/transport\/vehicles$/, () => [{ id: 4, registration_number: 'KA01AB1234', route_name: 'North loop' }])
      .on('GET', /^\/institutions\/1\/transport\/maintenance\/due$/, () => [{ registration_number: 'KA01AB1234', kind: 'INSURANCE', next_due_date: '2026-12-10', days_left: -8 }])
      .on('GET', /^\/institutions\/1\/transport\/fuel\/summary$/, () => [{ vehicle_id: 4, registration_number: 'KA01AB1234', fills: 2, liters: 75, amount: 7500, km_per_litre: 10 }])
      .on('GET', /^\/institutions\/1\/transport\/route-overview$/, () => [
        { id: 1, name: 'North loop', vehicles: 1, capacity: 40, allocated: 44, utilisation_percent: 110, over_capacity: true, stops: [{ stop: 'Market', students: 30 }, { stop: 'Temple', students: 14 }] },
        { id: 2, name: 'South loop', vehicles: 1, capacity: 40, allocated: 20, utilisation_percent: 50, over_capacity: false, stops: [] },
      ])
      .on('POST', /^\/institutions\/1\/transport\/vehicles\/4\/maintenance$/, ({ call }) => ({ status: 201, json: { id: 1, ...call.body } }))
      .on('POST', /^\/institutions\/1\/transport\/vehicles\/4\/fuel$/, ({ call }) => ({ status: 201, json: { id: 1, ...call.body } }));
    await openEducationHub(page, mock);
    await openTab(page, 'Campus & payroll');

    const transport = panel(page, 'Transport: Maintenance, Fuel & Route Allocation');
    const north = transport.getByRole('row', { name: /North loop/ });
    await expect(north).toContainText('110%');
    await expect(north).toContainText('Market (30), Temple (14)');
    await expect(transport.getByRole('row', { name: /South loop/ })).toContainText('50%');
    await expect(transport.getByText('8d overdue')).toBeVisible();
    await expect(transport.getByRole('row', { name: /KA01AB1234/ }).first()).toContainText('75');

    // nothing can be recorded until a vehicle is chosen
    await expect(transport.getByRole('button', { name: 'Record maintenance' })).toBeDisabled();
    await pick(transport.getByLabel('Vehicle', { exact: true }), 'KA01AB1234 - North loop');
    await transport.getByLabel('Kind', { exact: true }).selectOption('INSURANCE');
    await transport.getByLabel('Cost').fill('12000');
    await transport.getByLabel('Odometer', { exact: true }).fill('50000');
    await transport.getByLabel('Next due date').fill(dateFromToday(365));
    await transport.getByRole('button', { name: 'Record maintenance' }).click();
    expect((await mock.waitFor('POST', /\/vehicles\/4\/maintenance$/)).body).toEqual({
      kind: 'INSURANCE', serviceDate: dateFromToday(0), cost: '12000', odometerKm: 50000, nextDueDate: dateFromToday(365),
    });
    await expect(transport.getByText('Maintenance recorded.')).toBeVisible();

    await expect(transport.getByRole('button', { name: 'Record fuel' })).toBeDisabled();
    await transport.getByLabel('Litres').fill('40.5');
    await transport.getByLabel('Amount').fill('4000');
    await transport.getByLabel('Fuel odometer').fill('50350');
    await transport.getByRole('button', { name: 'Record fuel' }).click();
    expect((await mock.waitFor('POST', /\/vehicles\/4\/fuel$/)).body).toEqual({ fillDate: dateFromToday(0), liters: '40.5', amount: '4000', odometerKm: 50350 });
    await expect(transport.getByText('Fuel fill recorded.')).toBeVisible();
  });
});

// ------------------------------------------------------------------ health

test.describe('P1: health room', () => {
  test('records an injury visit and a check-up and lists what is due', async ({ page }) => {
    const visits: Record<string, any>[] = [];
    const mock = baseHub(new EducationMock());
    mock
      .on('GET', /^\/institutions\/1\/health\/nurse-visits$/, () => visits)
      .on('POST', /^\/institutions\/1\/health\/nurse-visits$/, ({ call }) => {
        const row = { id: visits.length + 1, visit_at: new Date().toISOString(), admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao', is_injury: call.body.isInjury, reason: call.body.reason, outcome: call.body.outcome };
        visits.push(row);
        return { status: 201, json: row };
      })
      .on('POST', /^\/institutions\/1\/health\/checkups$/, ({ call }) => ({ status: 201, json: { id: 1, ...call.body } }))
      .on('GET', /^\/institutions\/1\/health\/checkups\/due$/, () => [{ admission_number: 'ADM-008', given_name: 'Bala', checkup_type: 'VISION', next_due_date: '2026-12-25', days_left: 7 }]);
    await openEducationHub(page, mock);
    await openTab(page, 'Students');

    const health = panel(page, 'Health Room: Nurse Visits & Check-ups');
    await expect(health.getByText('No visits recorded.')).toBeVisible();
    const dueRow = health.locator('div.border-t').filter({ hasText: 'VISION' });
    await expect(dueRow).toContainText('ADM-008');

    await expect(health.getByRole('button', { name: 'Record visit' })).toBeDisabled();
    await pick(health.getByLabel('Student', { exact: true }).first(), 'ADM-007 - Aarav Rao');
    await health.getByLabel('Reason').fill('Fell in the playground');
    await health.getByLabel('Treatment').fill('First aid');
    await health.getByLabel('Outcome').selectOption('SENT_HOME');
    await health.getByLabel('Injury (parents are notified)').check();
    await health.getByRole('button', { name: 'Record visit' }).click();
    expect((await mock.waitFor('POST', /\/health\/nurse-visits$/)).body).toEqual({
      studentId: 7, reason: 'Fell in the playground', treatment: 'First aid', outcome: 'SENT_HOME', isInjury: true,
    });
    await expect(health.getByText('Visit recorded.')).toBeVisible();
    await expect(health.getByRole('row', { name: /ADM-007/ })).toContainText('Injury:');
    await expect(health.getByRole('row', { name: /ADM-007/ })).toContainText('SENT_HOME');

    // the check-up form is separate and has its own student
    await pick(health.getByLabel('Student', { exact: true }).nth(1), 'ADM-008 - Bala Krishnan');
    await health.getByLabel('Check-up type').selectOption('VISION');
    await health.getByLabel('Height cm').fill('140.5');
    await health.getByLabel('Weight kg').fill('35');
    await health.getByLabel('Findings').fill('Needs glasses');
    await health.getByLabel('Next check-up due').fill(dateFromToday(180));
    await health.getByRole('button', { name: 'Record check-up' }).click();
    expect((await mock.waitFor('POST', /\/health\/checkups$/)).body).toMatchObject({ studentId: 8, checkupType: 'VISION', heightCm: '140.5', weightKg: '35', findings: 'Needs glasses', nextDueDate: dateFromToday(180) });
    await expect(health.getByText('Check-up recorded.')).toBeVisible();
  });
});

// ------------------------------------------------------------------ admissions

test.describe('P1: admissions pipeline', () => {
  test('filters to what needs attention, schedules a test, records its outcome, tracks documents and follow-ups', async ({ page }) => {
    const tests: Record<string, any>[] = [];
    const docs: Record<string, any>[] = [];
    const followups: Record<string, any>[] = [];
    const pipeline = [
      { id: 7, enquiry_code: 'ENQ-1', applicant_name: 'Chitra Devi', target_class_name: 'Class 5', status: 'APPLIED', pending_documents: 2, tracked_documents: 3, next_test_at: null, latest_result: null, follow_up_on: '2026-12-15', follow_up_overdue: true },
      { id: 8, enquiry_code: 'ENQ-2', applicant_name: 'Dev Patel', target_class_name: 'Class 6', status: 'NEW', pending_documents: 0, tracked_documents: 0, next_test_at: null, latest_result: null, follow_up_on: null, follow_up_overdue: false },
    ];
    const mock = baseHub(new EducationMock());
    mock
      .on('GET', /^\/institutions\/1\/admissions\/pipeline$/, ({ call }) => (call.query.get('onlyFlagged') === 'true' ? pipeline.filter((p) => p.pending_documents > 0 || p.follow_up_overdue) : pipeline))
      .on('GET', /^\/institutions\/1\/admission-tests$/, () => tests)
      .on('POST', /^\/institutions\/1\/enquiries\/7\/tests$/, ({ call }) => {
        const row = { id: tests.length + 1, kind: call.body.kind, scheduled_at: call.body.scheduledAt, status: 'SCHEDULED', max_score: call.body.maxScore };
        tests.push(row);
        return { status: 201, json: row };
      })
      .on('POST', /^\/institutions\/1\/admission-tests\/1\/outcome$/, ({ call }) => {
        if (call.body.status === 'COMPLETED' && !call.body.score && !call.body.result) return { status: 400, json: { message: 'Record a score or a result for a completed test' } };
        Object.assign(tests[0], { status: call.body.status, score: call.body.score, result: call.body.result });
        return tests[0];
      })
      .on('GET', /^\/institutions\/1\/enquiries\/7\/documents$/, () => docs)
      .on('PUT', /^\/institutions\/1\/enquiries\/7\/documents$/, ({ call }) => {
        if (call.body.status === 'REJECTED' && !call.body.note) return { status: 400, json: { message: 'A note is required when rejecting a document' } };
        docs.push({ id: docs.length + 1, doc_type: String(call.body.docType).toUpperCase(), status: call.body.status });
        return docs.at(-1);
      })
      .on('GET', /^\/institutions\/1\/enquiries\/7\/followups$/, () => followups)
      .on('POST', /^\/institutions\/1\/enquiries\/7\/followups$/, ({ call }) => {
        followups.push({ id: followups.length + 1, due_on: call.body.dueOn, note: call.body.note, completed_at: null });
        return { status: 201, json: followups.at(-1) };
      })
      .on('POST', /^\/institutions\/1\/admission-followups\/1\/complete$/, () => {
        followups[0].completed_at = new Date().toISOString();
        return followups[0];
      });
    await openEducationHub(page, mock);
    await openTab(page, 'Students');

    const adm = panel(page, 'Admissions Pipeline: Tests, Documents & Follow-ups');
    await expect(adm.getByRole('row', { name: /Chitra Devi/ })).toContainText('2 pending');
    await expect(adm.getByRole('row', { name: /Chitra Devi/ })).toContainText('overdue');
    await expect(adm.getByRole('row', { name: /Dev Patel/ })).toBeVisible();

    await adm.getByLabel('Only show flagged (documents pending or follow-up overdue)').check();
    await expect.poll(() => mock.find('GET', /\/admissions\/pipeline$/).some((c) => c.query.get('onlyFlagged') === 'true')).toBe(true);
    await expect(adm.getByRole('row', { name: /Dev Patel/ })).toHaveCount(0);

    await adm.getByRole('row', { name: /Chitra Devi/ }).getByRole('button', { name: 'Open' }).click();
    await expect(adm.getByText(/Tests & interviews: Chitra Devi/)).toBeVisible();

    // schedule an entrance test
    await expect(adm.getByRole('button', { name: 'Schedule' })).toBeDisabled();
    await adm.getByLabel('Scheduled at').fill('2027-01-10T10:00');
    await adm.getByLabel('Venue').fill('Hall 1');
    await adm.getByLabel('Max score').fill('50');
    await adm.getByRole('button', { name: 'Schedule' }).click();
    const scheduled = await mock.waitFor('POST', /\/enquiries\/7\/tests$/);
    expect(scheduled.body).toEqual({ kind: 'ENTRANCE_TEST', scheduledAt: new Date('2027-01-10T10:00').toISOString(), venue: 'Hall 1', maxScore: '50' });
    await expect(adm.getByText('Scheduled.')).toBeVisible();

    // a completed test needs a score or a result
    await adm.getByRole('button', { name: 'Save outcome' }).click();
    await expect(adm.getByText(/Record a score or a result/)).toBeVisible();
    await adm.getByLabel('Score', { exact: true }).fill('42');
    await adm.getByLabel('Result', { exact: true }).selectOption('PASS');
    await adm.getByRole('button', { name: 'Save outcome' }).click();
    expect((await mock.waitFor('POST', /\/admission-tests\/1\/outcome$/)).body).toEqual({ status: 'COMPLETED', score: '42', result: 'PASS' });
    await expect(adm.getByText('Outcome recorded.')).toBeVisible();

    // documents: a rejection needs a reason
    await adm.getByLabel('Document type').fill('Birth certificate');
    await adm.getByLabel('Document status').selectOption('REJECTED');
    await adm.getByRole('button', { name: 'Save document' }).click();
    await expect(adm.getByText(/A note is required when rejecting a document/)).toBeVisible();
    await adm.getByLabel('Document status').selectOption('RECEIVED');
    await adm.getByRole('button', { name: 'Save document' }).click();
    expect((await mock.waitFor('PUT', /\/enquiries\/7\/documents$/)).body).toEqual({ docType: 'Birth certificate', status: 'RECEIVED' });
    await expect(adm.getByText('Document updated.')).toBeVisible();
    await expect(adm.getByText('BIRTH CERTIFICATE')).toBeVisible();

    // follow-ups
    await adm.getByLabel('Follow-up due').fill(dateFromToday(2));
    await adm.getByLabel('Follow-up note').fill('Call the guardian');
    await adm.getByRole('button', { name: 'Add follow-up' }).click();
    expect((await mock.waitFor('POST', /\/enquiries\/7\/followups$/)).body).toEqual({ dueOn: dateFromToday(2), note: 'Call the guardian' });
    await expect(adm.getByText('Follow-up added.')).toBeVisible();
    await adm.getByRole('button', { name: 'Mark done' }).click();
    await expect(adm.getByText('Follow-up completed.')).toBeVisible();
  });
});

// ------------------------------------------------------------------ procurement & assets

interface PurchaseRequest {
  id: number; request_no: string; title: string; status: string; vendor_id: number | null; vendor_name: string | null; total_estimate: number; decision_note?: string;
  lines: { id: number; description: string; quantity: number; unit_price: number; received_quantity: number }[];
}

function registerProcurement(mock: EducationMock, state: { request: PurchaseRequest | null; vendors: Record<string, any>[]; assets: Record<string, any>[]; maintenance: Record<string, any>[] }) {
  const summary = (r: PurchaseRequest) => ({ id: r.id, request_no: r.request_no, title: r.title, total_estimate: r.total_estimate, status: r.status });
  mock
    .on('GET', /^\/institutions\/1\/vendors$/, () => state.vendors)
    .on('POST', /^\/institutions\/1\/vendors$/, ({ call }) => {
      const row = { id: state.vendors.length + 1, active: true, ...call.body };
      state.vendors.push(row);
      return { status: 201, json: row };
    })
    .on('GET', /^\/institutions\/1\/purchase-requests$/, () => (state.request ? [summary(state.request)] : []))
    .on('GET', /^\/institutions\/1\/purchase-requests\/1$/, () => state.request)
    .on('POST', /^\/institutions\/1\/purchase-requests$/, ({ call }) => {
      const vendor = state.vendors.find((v) => v.id === call.body.vendorId);
      state.request = {
        id: 1, request_no: 'PR-2026-00001', title: call.body.title, status: 'DRAFT', vendor_id: call.body.vendorId ?? null, vendor_name: vendor?.name ?? null,
        total_estimate: call.body.lines.reduce((n: number, l: any) => n + Number(l.quantity) * Number(l.unitPrice ?? 0), 0),
        lines: call.body.lines.map((l: any, i: number) => ({ id: 5 + i, description: l.description, quantity: Number(l.quantity), unit_price: Number(l.unitPrice ?? 0), received_quantity: 0 })),
      };
      return { status: 201, json: state.request };
    })
    .on('POST', /^\/institutions\/1\/purchase-requests\/1\/(submit|decision|order|receive|cancel)$/, ({ call, m }) => {
      const r = state.request!;
      switch (m[1]) {
        case 'submit': r.status = 'SUBMITTED'; break;
        case 'decision':
          if (call.body.decision === 'REJECTED' && !call.body.note) return { status: 400, json: { message: 'A note is required when rejecting a request' } };
          r.status = call.body.decision; r.decision_note = call.body.note; break;
        case 'order':
          if (!call.body.vendorId && !r.vendor_id) return { status: 400, json: { message: 'A vendor is required to place the order' } };
          r.status = 'ORDERED'; break;
        case 'receive':
          for (const l of call.body.lines) r.lines.find((x) => x.id === l.lineId)!.received_quantity += l.quantity;
          if (r.lines.every((l) => l.received_quantity >= l.quantity)) r.status = 'RECEIVED';
          break;
        default: r.status = 'CANCELLED';
      }
      return r;
    })
    .on('GET', /^\/institutions\/1\/assets$/, () => state.assets)
    .on('POST', /^\/institutions\/1\/assets$/, ({ call }) => {
      const row = { id: state.assets.length + 1, asset_tag: String(call.body.assetTag).toUpperCase(), name: call.body.name, status: 'IN_USE', location: call.body.location ?? null, next_maintenance_on: null };
      state.assets.push(row);
      return { status: 201, json: row };
    })
    .on('PATCH', /^\/institutions\/1\/assets\/(\d+)$/, ({ call, m }) => {
      const row = state.assets.find((a) => a.id === Number(m[1]))!;
      row.status = call.body.status;
      return row;
    })
    .on('POST', /^\/institutions\/1\/assets\/(\d+)\/maintenance$/, ({ call }) => {
      const row = { id: state.maintenance.length + 1, asset_tag: state.assets[0].asset_tag, kind: call.body.kind, scheduled_on: call.body.scheduledOn };
      state.maintenance.push(row);
      return { status: 201, json: row };
    })
    .on('GET', /^\/institutions\/1\/asset-maintenance$/, () => state.maintenance)
    .on('POST', /^\/institutions\/1\/asset-maintenance\/(\d+)\/complete$/, ({ m }) => {
      const i = state.maintenance.findIndex((x) => x.id === Number(m[1]));
      return state.maintenance.splice(i, 1)[0];
    });
}

test.describe('P1: procurement and assets', () => {
  test('takes a purchase request from draft through approval and ordering to goods received', async ({ page }) => {
    const state = { request: null as PurchaseRequest | null, vendors: [] as Record<string, any>[], assets: [] as Record<string, any>[], maintenance: [] as Record<string, any>[] };
    const mock = baseHub(new EducationMock());
    registerProcurement(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Campus & payroll');

    const proc = panel(page, 'Procurement: Vendors & Purchase Requests');
    await expect(proc.getByText('No purchase requests.')).toBeVisible();

    // a vendor first
    await proc.getByLabel('Vendor name').fill('Acme Stationers');
    await proc.getByLabel('Vendor GST').fill('29ABCDE1234F1Z5');
    await proc.getByRole('button', { name: 'Add vendor' }).click();
    expect((await mock.waitFor('POST', /\/vendors$/)).body).toEqual({ name: 'Acme Stationers', gstNumber: '29ABCDE1234F1Z5' });
    await expect(proc.getByText('Vendor added.')).toBeVisible();

    // the draft cannot be saved without a title and a line with a quantity
    await expect(proc.getByRole('button', { name: 'Save draft' })).toBeDisabled();
    await proc.getByLabel('Request title').fill('Chalk for term 2');
    await pick(proc.getByLabel('Vendor', { exact: true }), 'Acme Stationers');
    await proc.getByLabel('Line 1 description').fill('Chalk boxes');
    await proc.getByLabel('Line 1 quantity').fill('10');
    await proc.getByLabel('Line 1 price').fill('5');
    await proc.getByRole('button', { name: 'Add line' }).click();
    await expect(proc.getByLabel('Line 2 description')).toBeVisible();
    await proc.getByRole('button', { name: 'Save draft' }).click();
    const created = await mock.waitFor('POST', /\/purchase-requests$/);
    expect(created.body).toEqual({ title: 'Chalk for term 2', vendorId: 1, lines: [{ description: 'Chalk boxes', quantity: '10', unitPrice: '5' }] });
    await expect(proc.getByText('Request saved as draft.')).toBeVisible();
    await expect(proc.getByText(/PR-2026-00001 - DRAFT/)).toBeVisible();

    await proc.getByRole('button', { name: 'Submit', exact: true }).click();
    await mock.waitFor('POST', /\/purchase-requests\/1\/submit$/);
    await expect(proc.getByText(/PR-2026-00001 - SUBMITTED/)).toBeVisible();

    // rejecting needs a note
    await proc.getByRole('button', { name: 'Reject' }).click();
    await expect(proc.getByText(/A note is required when rejecting a request/)).toBeVisible();
    await proc.getByRole('button', { name: 'Approve' }).click();
    expect((await mock.waitFor('POST', /\/purchase-requests\/1\/decision$/)).body).toEqual({ decision: 'APPROVED' });
    await expect(proc.getByText(/PR-2026-00001 - APPROVED/)).toBeVisible();

    await proc.getByRole('button', { name: 'Mark ordered' }).click();
    await expect(proc.getByText(/PR-2026-00001 - ORDERED/)).toBeVisible();

    // goods arrive in two deliveries; the request closes when everything is in
    await expect(proc.getByRole('button', { name: 'Record receipt' })).toBeDisabled();
    await proc.getByLabel('Receive line 5').fill('4');
    await proc.getByRole('button', { name: 'Record receipt' }).click();
    expect((await mock.waitFor('POST', /\/purchase-requests\/1\/receive$/)).body).toEqual({ lines: [{ lineId: 5, quantity: 4 }] });
    await expect(proc.getByText(/received 4/)).toBeVisible();
    await expect(proc.getByText(/PR-2026-00001 - ORDERED/)).toBeVisible();
    await proc.getByLabel('Receive line 5').fill('6');
    await proc.getByRole('button', { name: 'Record receipt' }).click();
    await expect(proc.getByText(/PR-2026-00001 - RECEIVED/)).toBeVisible();
    await expect(proc.getByRole('button', { name: 'Record receipt' })).toHaveCount(0);
    await expect(proc.getByRole('button', { name: 'Cancel request' })).toHaveCount(0);
  });

  test('registers an asset, changes its status and schedules and completes maintenance', async ({ page }) => {
    const state = { request: null as PurchaseRequest | null, vendors: [] as Record<string, any>[], assets: [] as Record<string, any>[], maintenance: [] as Record<string, any>[] };
    const mock = baseHub(new EducationMock());
    registerProcurement(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Campus & payroll');

    const assets = panel(page, 'Asset Register & Maintenance');
    await expect(assets.getByText('No assets registered.')).toBeVisible();
    await expect(assets.getByRole('button', { name: 'Register' })).toBeDisabled();
    await assets.getByLabel('Asset tag').fill('prj-001');
    await assets.getByLabel('Asset name').fill('Projector');
    await assets.getByLabel('Asset location').fill('Seminar hall');
    await assets.getByRole('button', { name: 'Register' }).click();
    expect((await mock.waitFor('POST', /\/assets$/)).body).toEqual({ assetTag: 'prj-001', name: 'Projector', location: 'Seminar hall' });
    await expect(assets.getByText('Asset registered.')).toBeVisible();
    await expect(assets.getByRole('row', { name: /PRJ-001/ })).toContainText('Seminar hall');

    await assets.getByLabel('Status of PRJ-001').selectOption('UNDER_MAINTENANCE');
    expect((await mock.waitFor('PATCH', /\/assets\/1$/)).body).toEqual({ status: 'UNDER_MAINTENANCE' });
    await expect(assets.getByText('Asset updated.')).toBeVisible();

    await expect(assets.getByRole('button', { name: 'Schedule', exact: true })).toBeDisabled();
    await pick(assets.getByLabel('Asset', { exact: true }), 'PRJ-001');
    await assets.getByLabel('Scheduled on').fill(dateFromToday(3));
    await assets.getByRole('button', { name: 'Schedule', exact: true }).click();
    expect((await mock.waitFor('POST', /\/assets\/1\/maintenance$/)).body).toEqual({ kind: 'PREVENTIVE', scheduledOn: dateFromToday(3) });
    await expect(assets.getByText('Maintenance scheduled.')).toBeVisible();
    await expect(assets.getByText(/PRJ-001 - PREVENTIVE/)).toBeVisible();

    await assets.getByRole('button', { name: 'Mark done' }).click();
    await mock.waitFor('POST', /\/asset-maintenance\/1\/complete$/);
    await expect(assets.getByText('Maintenance completed.')).toBeVisible();
    await expect(assets.getByText(/PRJ-001 - PREVENTIVE/)).toHaveCount(0);
  });
});
