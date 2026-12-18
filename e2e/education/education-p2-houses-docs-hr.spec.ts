import { test, expect } from '@playwright/test';
import { EducationMock, PDF_BYTES, baseHub, dateFromToday, openEducationHub, openTab, panel, pick } from '../fixtures/education-gaps';

/**
 * P2: school houses and house points, document templates / signatures / expiry, the HRM bridge for staff, and the public page that
 * verifies a printed document.
 */

test.describe.configure({ timeout: 120_000 });

// ------------------------------------------------------------------ houses

interface HouseState {
  houses: { house_id: number; name: string; color: string; members: number; total_points: number }[];
  ledger: Record<string, any>[];
}

function registerHouses(mock: EducationMock, state: HouseState) {
  const board = () => {
    const sorted = [...state.houses].sort((a, b) => b.total_points - a.total_points);
    return sorted.map((h) => ({ ...h, rank: sorted.findIndex((x) => x.total_points === h.total_points) + 1 }));
  };
  mock
    .on('GET', /^\/institutions\/1\/houses\/leaderboard$/, () => board())
    .on('GET', /^\/institutions\/1\/houses\/categories$/, () => [{ id: 2, name: 'Sports day', default_points: 10 }, { id: 3, name: 'Late to assembly', default_points: -2 }])
    .on('GET', /^\/institutions\/1\/houses\/points$/, () => state.ledger)
    .on('POST', /^\/institutions\/1\/houses$/, ({ call }) => {
      state.houses.push({ house_id: state.houses.length + 1, name: call.body.name, color: call.body.color, members: 0, total_points: 0 });
      return { status: 201, json: state.houses.at(-1) };
    })
    .on('POST', /^\/institutions\/1\/houses\/auto-assign$/, () => ({ placed: 3 }))
    .on('POST', /^\/institutions\/1\/houses\/points$/, ({ call }) => {
      const house = state.houses[0];
      const points = call.body.points ?? 10;
      house.total_points += points;
      state.ledger.unshift({ id: state.ledger.length + 1, house_name: house.name, points, reason: call.body.reason, given_name: 'Aarav', source_type: 'MANUAL' });
      return { status: 201, json: state.ledger[0] };
    })
    .on('POST', /^\/institutions\/1\/houses\/points\/(\d+)\/reverse$/, ({ call, m }) => {
      const entry = state.ledger.find((e) => e.id === Number(m[1]))!;
      state.houses[0].total_points -= entry.points;
      state.ledger.unshift({ id: state.ledger.length + 1, house_name: entry.house_name, points: -entry.points, reason: `Reversal: ${call.body.reason}`, source_type: 'REVERSAL' });
      return state.ledger[0];
    });
}

test.describe('P2: houses', () => {
  test('shows the leaderboard with ties, adds a house, auto-assigns students, awards and reverses points', async ({ page }) => {
    const state: HouseState = {
      houses: [
        { house_id: 1, name: 'Red House', color: '#C0392B', members: 12, total_points: 40 },
        { house_id: 2, name: 'Blue House', color: '#2471A3', members: 11, total_points: 40 },
        { house_id: 3, name: 'Green House', color: '#27AE60', members: 10, total_points: 25 },
      ],
      ledger: [],
    };
    const mock = baseHub(new EducationMock());
    registerHouses(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Sports & market');

    const houses = panel(page, 'House Points & Leaderboard');
    await expect(houses).toBeVisible();
    // equal points share a rank; the next house is third, not second
    await expect(houses.getByText('Red House')).toBeVisible();
    await expect(houses.locator('strong', { hasText: '#1' })).toHaveCount(2);
    await expect(houses.locator('strong', { hasText: '#3' })).toHaveCount(1);
    await expect(houses.getByText('(12 members)')).toBeVisible();

    // add a house
    await expect(houses.getByRole('button', { name: 'Add house' })).toBeDisabled();
    await houses.getByLabel('House name').fill('Yellow House');
    await houses.getByLabel('House motto').fill('Together we rise');
    await houses.getByRole('button', { name: 'Add house' }).click();
    expect((await mock.waitFor('POST', /\/houses$/)).body).toEqual({ name: 'Yellow House', color: '#2471A3', motto: 'Together we rise' });
    await expect(houses.getByText('House created.')).toBeVisible();
    await expect(houses.getByText('Yellow House')).toBeVisible();

    await houses.getByRole('button', { name: 'Auto-assign students' }).click();
    await mock.waitFor('POST', /\/houses\/auto-assign$/);
    await expect(houses.getByText('3 student(s) placed into houses.')).toBeVisible();

    // an award needs a student, a category and a reason; points default from the category
    const record = houses.getByRole('button', { name: 'Record', exact: true });
    await expect(record).toBeDisabled();
    await pick(houses.getByLabel('Student', { exact: true }), 'ADM-007 - Aarav Rao');
    await pick(houses.getByLabel('Category'), 'Sports day (10)');
    await expect(record).toBeDisabled();
    await houses.getByLabel('Reason', { exact: true }).fill('Won the relay');
    await expect(record).toBeEnabled();
    await record.click();
    expect((await mock.waitFor('POST', /\/houses\/points$/)).body).toEqual({ studentId: 7, categoryId: 2, reason: 'Won the relay' });
    await expect(houses.getByText('Points recorded.')).toBeVisible();
    await expect(houses.getByText(/Red House \+10 - Won the relay \(Aarav\)/)).toBeVisible();

    // reversing needs a reason, and the reversal itself cannot be reversed
    const entry = houses.locator('div.border-t').filter({ hasText: 'Won the relay' });
    await expect(entry.getByRole('button', { name: 'Reverse' })).toBeDisabled();
    await houses.getByLabel('Reversal reason').fill('Awarded to the wrong house');
    await entry.getByRole('button', { name: 'Reverse' }).click();
    expect((await mock.waitFor('POST', /\/houses\/points\/1\/reverse$/)).body).toEqual({ reason: 'Awarded to the wrong house' });
    await expect(houses.getByText('Entry reversed.')).toBeVisible();
    const reversal = houses.locator('div.border-t').filter({ hasText: 'Reversal: Awarded to the wrong house' });
    await expect(reversal).toBeVisible();
    await expect(reversal.getByRole('button', { name: 'Reverse' })).toHaveCount(0);
  });

  test('a custom point value is sent as given, including a deduction', async ({ page }) => {
    const state: HouseState = { houses: [{ house_id: 1, name: 'Red House', color: '#C0392B', members: 12, total_points: 5 }], ledger: [] };
    const mock = baseHub(new EducationMock());
    registerHouses(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Sports & market');

    const houses = panel(page, 'House Points & Leaderboard');
    await pick(houses.getByLabel('Student', { exact: true }), 'ADM-008 - Bala Krishnan');
    await pick(houses.getByLabel('Category'), 'Late to assembly (-2)');
    await houses.getByLabel('Points').fill('-5');
    await houses.getByLabel('Reason', { exact: true }).fill('Disrupted assembly');
    await houses.getByRole('button', { name: 'Record', exact: true }).click();
    expect((await mock.waitFor('POST', /\/houses\/points$/)).body).toEqual({ studentId: 8, categoryId: 3, points: -5, reason: 'Disrupted assembly' });
    await expect(houses.getByText(/Red House -5 - Disrupted assembly/)).toBeVisible();
  });

  test('a parent sees the leaderboard and their child\'s house, with no controls', async ({ page }) => {
    const state: HouseState = { houses: [{ house_id: 1, name: 'Red House', color: '#C0392B', members: 12, total_points: 40 }], ledger: [] };
    const mock = baseHub(new EducationMock());
    registerHouses(mock, state);
    mock.on('GET', /^\/institutions\/1\/houses\/students\/7$/, () => ({ house: { name: 'Red House' }, points: 12 }));
    await openEducationHub(page, mock);
    await openTab(page, 'Parent Portal');

    const houses = panel(page, 'House Points & Leaderboard');
    await expect(houses.getByText('Red House').first()).toBeVisible();
    await expect(houses.getByText(/personal contribution/)).toContainText('12');
    await expect(houses.getByRole('button', { name: 'Add house' })).toHaveCount(0);
    await expect(houses.getByRole('button', { name: 'Record', exact: true })).toHaveCount(0);
    // the management ledger is never requested for a guardian
    expect(mock.find('GET', /\/houses\/points$/)).toHaveLength(0);
  });
});

// ------------------------------------------------------------------ documents

const TEMPLATES = [
  { id: 1, code: 'BONAFIDE', title: 'Bonafide certificate', doc_type: 'BONAFIDE', subject_type: 'STUDENT', body: 'Certified: {{student.name}}', requires_signature: true, validity_days: 90, version: 2, active: true },
  { id: 2, code: 'TC', title: 'Transfer certificate', doc_type: 'TRANSFER_CERTIFICATE', subject_type: 'STUDENT', body: 'Transferred: {{student.name}}', requires_signature: true, version: 1, active: true },
  { id: 3, code: 'OFFER', title: 'Staff letter', doc_type: 'STAFF_LETTER', subject_type: 'STAFF', body: 'Welcome {{staff.name}}', requires_signature: false, version: 1, active: true },
];

interface DocState { templates: Record<string, any>[]; docs: Record<string, any>[]; tampered: boolean }

function registerDocuments(mock: EducationMock, state: DocState) {
  mock
    .on('GET', /^\/institutions\/1\/documents\/templates$/, () => state.templates)
    .on('PUT', /^\/institutions\/1\/documents\/templates$/, ({ call }) => {
      const existing = state.templates.findIndex((t) => t.code === String(call.body.code).toUpperCase());
      const row = { id: existing >= 0 ? state.templates[existing].id : state.templates.length + 1, code: String(call.body.code).toUpperCase(), title: call.body.title, doc_type: call.body.docType, subject_type: call.body.subjectType, body: call.body.body, requires_signature: call.body.requiresSignature, validity_days: call.body.validityDays, version: existing >= 0 ? state.templates[existing].version + 1 : 1, active: true };
      if (existing >= 0) state.templates[existing] = row;
      else state.templates.push(row);
      return row;
    })
    .on('POST', /^\/institutions\/1\/documents\/preview$/, ({ call }) => {
      if (call.body.templateId === 2 && !call.body.overrideClearance) return { status: 409, json: { message: 'Clearance pending: Rs 4,500 in unpaid fees. A reason is required to issue a transfer certificate anyway' } };
      const purpose = call.body.extra?.purpose ? ` for ${call.body.extra.purpose}` : '';
      return { text: `Certified: Aarav Rao${purpose}` };
    })
    .on('GET', /^\/institutions\/1\/documents$/, () => state.docs)
    .on('POST', /^\/institutions\/1\/documents$/, ({ call }) => {
      if (call.body.templateId === 2 && !call.body.overrideClearance) return { status: 409, json: { message: 'Clearance pending: Rs 4,500 in unpaid fees. A reason is required to issue a transfer certificate anyway' } };
      const template = state.templates.find((t) => t.id === call.body.templateId)!;
      state.docs.push({
        id: state.docs.length + 1, doc_number: `MHS/${template.code}/2026/0001`, title: template.title, admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao',
        status: template.requires_signature ? 'PENDING_SIGNATURE' : 'ISSUED', signatures: 0, expires_on: null,
      });
      return { status: 201, json: state.docs.at(-1) };
    })
    .on('POST', /^\/institutions\/1\/documents\/(\d+)\/sign$/, ({ m }) => {
      const doc = state.docs.find((d) => d.id === Number(m[1]))!;
      doc.status = 'ISSUED';
      doc.signatures += 1;
      return doc;
    })
    .on('POST', /^\/institutions\/1\/documents\/(\d+)\/revoke$/, ({ call, m }) => {
      const doc = state.docs.find((d) => d.id === Number(m[1]))!;
      doc.status = 'REVOKED';
      doc.revoked_reason = call.body.reason;
      return doc;
    })
    .on('GET', /^\/institutions\/1\/documents\/(\d+)\/integrity$/, () => ({ allValid: !state.tampered }))
    .on('GET', /^\/institutions\/1\/documents\/(\d+)\/pdf$/, () => ({ body: PDF_BYTES, headers: { 'content-type': 'application/pdf' } }))
    .on('GET', /^\/institutions\/1\/documents\/expiring$/, () => [{ title: 'Birth certificate', source: 'UPLOAD', admission_number: 'ADM-008', given_name: 'Bala', family_name: 'Krishnan', expires_on: '2026-12-10' }])
    .on('PUT', /^\/institutions\/1\/student-documents\/(\d+)\/expiry$/, ({ call }) => ({ expires_on: call.body.expiresOn }));
}

test.describe('P2: documents', () => {
  test('saves a template, previews and generates a certificate, signs it, downloads the PDF and checks its integrity', async ({ page }) => {
    const state: DocState = { templates: TEMPLATES.map((t) => ({ ...t })), docs: [], tampered: false };
    const mock = baseHub(new EducationMock());
    registerDocuments(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Students');

    const docs = panel(page, 'Documents: Templates, Signatures & Expiry');
    await expect(docs).toBeVisible();
    await expect(docs.getByText('No documents yet.')).toBeVisible();

    // template editor
    await expect(docs.getByRole('button', { name: 'Save template' })).toBeDisabled();
    await docs.getByLabel('Template code').fill('character');
    await docs.getByLabel('Template title').fill('Character certificate');
    await docs.getByLabel('Document type').selectOption('CHARACTER');
    await docs.getByLabel('Validity days').fill('30');
    await docs.getByLabel('Template body').fill('{{student.name}} has good character.');
    await docs.getByRole('button', { name: 'Save template' }).click();
    expect((await mock.waitFor('PUT', /\/documents\/templates$/)).body).toEqual({
      code: 'character', title: 'Character certificate', docType: 'CHARACTER', subjectType: 'STUDENT', body: '{{student.name}} has good character.', validityDays: 30, requiresSignature: true,
    });
    await expect(docs.getByText('Template saved.')).toBeVisible();
    await expect(docs.getByRole('button', { name: /CHARACTER - Character certificate/ })).toContainText('v1');

    // clicking an existing template loads it for editing
    await docs.getByRole('button', { name: /BONAFIDE - Bonafide certificate/ }).click();
    await expect(docs.getByLabel('Template code')).toHaveValue('BONAFIDE');
    await expect(docs.getByLabel('Validity days')).toHaveValue('90');

    // generation needs a template; a preview fills in the placeholders, extra values included
    await expect(docs.getByRole('button', { name: 'Generate' })).toBeDisabled();
    await pick(docs.getByLabel('Template', { exact: true }), 'Bonafide certificate');
    await pick(docs.getByLabel('Student', { exact: true }), 'ADM-007 - Aarav Rao');
    await docs.getByLabel('Extra values').fill('purpose=bank account\nignored line');
    await docs.getByRole('button', { name: 'Preview' }).click();
    expect((await mock.waitFor('POST', /\/documents\/preview$/)).body).toEqual({ templateId: 1, studentId: 7, extra: { purpose: 'bank account' } });
    await expect(docs.locator('pre')).toHaveText('Certified: Aarav Rao for bank account');

    await docs.getByRole('button', { name: 'Generate' }).click();
    expect((await mock.waitFor('POST', /\/institutions\/1\/documents$/)).body).toEqual({ templateId: 1, studentId: 7, extra: { purpose: 'bank account' } });
    await expect(docs.getByText('Document generated.')).toBeVisible();
    await expect(docs.locator('pre')).toHaveCount(0);

    const row = docs.getByRole('row', { name: /MHS\/BONAFIDE\/2026\/0001/ });
    await expect(row).toContainText('PENDING_SIGNATURE (0 sig.)');
    await row.getByRole('button', { name: 'Sign' }).click();
    await mock.waitFor('POST', /\/documents\/1\/sign$/);
    await expect(docs.getByText('Signed.')).toBeVisible();
    await expect(row).toContainText('ISSUED (1 sig.)');
    await expect(row.getByRole('button', { name: 'Sign' })).toHaveCount(0);

    const pdf = page.waitForEvent('download');
    await row.getByRole('button', { name: 'PDF' }).click();
    expect((await pdf).suggestedFilename()).toBe('MHS_BONAFIDE_2026_0001.pdf');

    // integrity: intact, then tampered
    await row.getByRole('button', { name: 'Verify' }).click();
    await expect(docs.getByText('Integrity check passed: content and all signatures are intact.')).toBeVisible();
    state.tampered = true;
    await row.getByRole('button', { name: 'Verify' }).click();
    await expect(docs.getByText(/Integrity check FAILED/)).toBeVisible();
  });

  test('a transfer certificate is held back by pending dues until a reason is given', async ({ page }) => {
    const state: DocState = { templates: TEMPLATES.map((t) => ({ ...t })), docs: [], tampered: false };
    const mock = baseHub(new EducationMock());
    registerDocuments(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Students');

    const docs = panel(page, 'Documents: Templates, Signatures & Expiry');
    await pick(docs.getByLabel('Template', { exact: true }), 'Transfer certificate');
    await pick(docs.getByLabel('Student', { exact: true }), 'ADM-007 - Aarav Rao');
    await docs.getByRole('button', { name: 'Generate' }).click();
    await expect(docs.getByText(/Clearance pending: Rs 4,500/)).toBeVisible();
    await expect(docs.getByText('No documents yet.')).toBeVisible();

    await docs.getByLabel('Clearance override reason').fill('Dues cleared by cheque, pending credit');
    await docs.getByRole('button', { name: 'Generate' }).click();
    await expect.poll(() => mock.find('POST', /\/institutions\/1\/documents$/).at(-1)?.body).toEqual({
      templateId: 2, studentId: 7, extra: {}, overrideClearance: true, overrideReason: 'Dues cleared by cheque, pending credit',
    });
    await expect(docs.getByText('Document generated.')).toBeVisible();
    await expect(docs.getByRole('row', { name: /MHS\/TC\/2026\/0001/ })).toBeVisible();
  });

  test('a staff letter asks for a staff user instead of a student', async ({ page }) => {
    const state: DocState = { templates: TEMPLATES.map((t) => ({ ...t })), docs: [], tampered: false };
    const mock = baseHub(new EducationMock());
    registerDocuments(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Students');

    const docs = panel(page, 'Documents: Templates, Signatures & Expiry');
    await expect(docs.getByLabel('Student', { exact: true })).toBeVisible();
    await pick(docs.getByLabel('Template', { exact: true }), 'Staff letter');
    await expect(docs.getByLabel('Student', { exact: true })).toHaveCount(0);
    await docs.getByLabel('Staff user id').fill('12');
    await docs.getByRole('button', { name: 'Generate' }).click();
    expect((await mock.waitFor('POST', /\/institutions\/1\/documents$/)).body).toEqual({ templateId: 3, staffUserId: 12, extra: {} });
    await expect(docs.getByRole('row', { name: /OFFER/ })).toContainText('ISSUED (0 sig.)');
  });

  test('revoking needs a reason, and an expiry can be set on an uploaded document', async ({ page }) => {
    const state: DocState = {
      templates: TEMPLATES.map((t) => ({ ...t })),
      docs: [{ id: 1, doc_number: 'MHS/NOC/2026/0007', title: 'No objection certificate', admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao', status: 'ISSUED', signatures: 1, expires_on: '2027-03-01' }],
      tampered: false,
    };
    const mock = baseHub(new EducationMock());
    registerDocuments(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Students');

    const docs = panel(page, 'Documents: Templates, Signatures & Expiry');
    const row = docs.getByRole('row', { name: /MHS\/NOC\/2026\/0007/ });
    await expect(row).toContainText('2027');
    await expect(row.getByRole('button', { name: 'Revoke' })).toBeDisabled();
    await docs.getByLabel('Revoke reason').fill('Issued to the wrong student');
    await row.getByRole('button', { name: 'Revoke' }).click();
    expect((await mock.waitFor('POST', /\/documents\/1\/revoke$/)).body).toEqual({ reason: 'Issued to the wrong student' });
    await expect(docs.getByText('Document revoked.')).toBeVisible();
    await expect(row).toContainText('REVOKED');
    await expect(row.getByRole('button', { name: 'Revoke' })).toHaveCount(0);

    // documents that are about to lapse, with the overdue one flagged
    const expiring = docs.locator('div.border-t').filter({ hasText: 'Birth certificate' });
    await expect(expiring).toContainText('ADM-008');
    await expect(expiring.locator('span.text-red-700')).toBeVisible();

    const setExpiry = docs.getByRole('button', { name: 'Set expiry on an uploaded document' });
    await expect(setExpiry).toBeDisabled();
    await docs.getByLabel('Student document id').fill('15');
    await docs.getByLabel('Expiry date').fill(dateFromToday(200));
    await setExpiry.click();
    const saved = await mock.waitFor('PUT', /\/student-documents\/15\/expiry$/);
    expect(saved.body).toEqual({ expiresOn: dateFromToday(200) });
    await expect(docs.getByText('Expiry saved.')).toBeVisible();
  });

  test('a parent sees documents issued to their child and acknowledges one', async ({ page }) => {
    const state: DocState = {
      templates: [],
      docs: [{ id: 4, doc_number: 'MHS/BONAFIDE/2026/0003', title: 'Bonafide certificate', admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao', status: 'ISSUED', signatures: 1, expires_on: null }],
      tampered: false,
    };
    const mock = baseHub(new EducationMock());
    registerDocuments(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Parent Portal');

    const docs = panel(page, 'Documents for my child');
    const row = docs.getByRole('row', { name: /MHS\/BONAFIDE\/2026\/0003/ });
    await expect(row).toContainText('ISSUED (1 sig.)');
    // a guardian gets no template, generation, revoke or integrity controls
    await expect(docs.getByRole('button', { name: 'Save template' })).toHaveCount(0);
    await expect(row.getByRole('button', { name: 'Revoke' })).toHaveCount(0);
    await expect(row.getByRole('button', { name: 'Verify' })).toHaveCount(0);
    expect(mock.find('GET', /\/documents\/templates$/)).toHaveLength(0);

    await row.getByRole('button', { name: 'Acknowledge' }).click();
    await mock.waitFor('POST', /\/documents\/4\/sign$/);
    await expect(docs.getByText('Signed.')).toBeVisible();
    await expect(row).toContainText('ISSUED (2 sig.)');
  });
});

// ------------------------------------------------------------------ HR bridge

interface HrState {
  linked: boolean;
  provisioned: number;
  directory: Record<string, any>[];
}

function registerHr(mock: EducationMock, state: HrState) {
  mock
    .on('GET', /^\/institutions\/1\/hr$/, () => state.linked
      ? { linked: true, link: { organization_name: 'Mana Group' }, provisioned: state.provisioned, activeMembers: 3 }
      : { linked: false, availableOrganisations: [{ id: 3, organization_name: 'Mana Group' }, { id: 4, organization_name: 'Other Trust' }] })
    .on('PUT', /^\/institutions\/1\/hr\/link$/, () => {
      state.linked = true;
      return { linked: true };
    })
    .on('DELETE', /^\/institutions\/1\/hr\/link$/, () => {
      state.linked = false;
      return { linked: false };
    })
    .on('POST', /^\/institutions\/1\/hr\/provision$/, () => {
      state.provisioned = 3;
      state.directory.forEach((d) => { d.linked = true; d.employee_code = d.employee_code ?? `EMP-${d.user_id}`; d.employment_status = 'ACTIVE'; });
      return { created: [{ user_id: 12 }, { user_id: 13 }] };
    })
    .on('GET', /^\/institutions\/1\/hr\/directory$/, () => state.directory)
    .on('POST', /^\/institutions\/1\/hr\/offboard$/, ({ call }) => {
      const person = state.directory.find((d) => d.user_id === call.body.userId)!;
      person.employment_status = call.body.status;
      return person;
    })
    .on('GET', /^\/institutions\/1\/hr\/vacancies$/, () => [{ id: 1, title: 'Maths teacher', status: 'OPEN', applicants: 7, new_applicants: 2 }])
    .on('GET', /^\/institutions\/1\/hr\/appraisals$/, () => [{ cycle_id: 1, name: '2026 annual', cycle_status: 'ACTIVE', forms: 20, completed: 14, pending_self: 3 }])
    .on('GET', /^\/institutions\/1\/hr\/offboarding$/, () => [{ id: 1, first_name: 'Meera', task_title: 'Return laptop', due_date: '2026-12-30' }]);
}

test.describe('P2: staff and HR bridge', () => {
  test('links the institution to an HR organisation, adds staff to HR and offboards someone', async ({ page }) => {
    const state: HrState = {
      linked: false,
      provisioned: 1,
      directory: [
        { user_id: 11, full_name: 'Anita Rao', role: 'PRINCIPAL', employee_code: 'EMP-11', employment_status: 'ACTIVE', linked: true },
        { user_id: 12, full_name: 'Ravi Kumar', role: 'TEACHER', employee_code: null, employment_status: null, linked: false },
        { user_id: 13, full_name: 'Meera Das', role: 'ACCOUNTANT', employee_code: null, employment_status: null, linked: false },
      ],
    };
    const mock = baseHub(new EducationMock());
    registerHr(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Campus & payroll');

    const hr = panel(page, 'Staff & HR (HRM bridge)');
    await expect(hr.getByText(/Link this institution to an HR organisation/)).toBeVisible();
    await expect(hr.getByRole('button', { name: 'Link', exact: true })).toBeDisabled();
    await pick(hr.getByLabel('HR organisation'), 'Mana Group');
    await hr.getByRole('button', { name: 'Link', exact: true }).click();
    expect((await mock.waitFor('PUT', /\/hr\/link$/)).body).toEqual({ hrOrganizationId: 3 });
    await expect(hr.getByText('Institution linked to the HR organisation.')).toBeVisible();
    await expect(hr.getByText(/Linked to Mana Group\. 1 of 3 staff are in HR\./)).toBeVisible();

    // vacancies, appraisals and pending offboarding come from HR
    await expect(hr.getByText('Maths teacher')).toBeVisible();
    await expect(hr.getByText('7 applicant(s), 2 new')).toBeVisible();
    await expect(hr.getByText('14/20 done, 3 awaiting self-review')).toBeVisible();
    await expect(hr.getByText('Meera - Return laptop')).toBeVisible();

    // only people already in HR can be offboarded
    await expect(hr.getByRole('row', { name: /Anita Rao/ }).getByRole('button', { name: 'Offboard' })).toBeVisible();
    await expect(hr.getByRole('row', { name: /Ravi Kumar/ }).getByRole('button', { name: 'Offboard' })).toHaveCount(0);

    await hr.getByRole('button', { name: 'Add all unlinked staff to HR' }).click();
    expect((await mock.waitFor('POST', /\/hr\/provision$/)).body).toEqual({ allUnlinked: true, employmentType: 'FULL_TIME' });
    await expect(hr.getByText('2 staff added to HR (onboarding tasks started).')).toBeVisible();
    await expect(hr.getByText(/3 of 3 staff are in HR\./)).toBeVisible();
    await expect(hr.getByRole('row', { name: /Ravi Kumar/ })).toContainText('EMP-12');

    await hr.getByRole('row', { name: /Ravi Kumar/ }).getByRole('button', { name: 'Offboard' }).click();
    await expect(hr.getByText('Offboard user #12')).toBeVisible();
    await hr.getByLabel('Exit type').selectOption('RETIRED');
    await hr.getByLabel('Last working day').fill(dateFromToday(30));
    await hr.getByRole('button', { name: 'Start offboarding' }).click();
    expect((await mock.waitFor('POST', /\/hr\/offboard$/)).body).toEqual({ userId: 12, status: 'RETIRED', exitDate: dateFromToday(30) });
    await expect(hr.getByText('Offboarding started.')).toBeVisible();
    await expect(hr.getByRole('row', { name: /Ravi Kumar/ })).toContainText('RETIRED');
    await expect(hr.getByText('Offboard user #12')).toHaveCount(0);
  });

  test('offboarding can be cancelled, and unlinking returns to the link screen', async ({ page }) => {
    const state: HrState = {
      linked: true,
      provisioned: 3,
      directory: [{ user_id: 11, full_name: 'Anita Rao', role: 'PRINCIPAL', employee_code: 'EMP-11', employment_status: 'ACTIVE', linked: true }],
    };
    const mock = baseHub(new EducationMock());
    registerHr(mock, state);
    await openEducationHub(page, mock);
    await openTab(page, 'Campus & payroll');

    const hr = panel(page, 'Staff & HR (HRM bridge)');
    await hr.getByRole('row', { name: /Anita Rao/ }).getByRole('button', { name: 'Offboard' }).click();
    await expect(hr.getByText('Offboard user #11')).toBeVisible();
    await hr.getByRole('button', { name: 'Cancel' }).click();
    await expect(hr.getByText('Offboard user #11')).toHaveCount(0);
    expect(mock.find('POST', /\/hr\/offboard$/)).toHaveLength(0);

    await hr.getByRole('button', { name: 'Unlink', exact: true }).click();
    await mock.waitFor('DELETE', /\/hr\/link$/);
    await expect(hr.getByText('Link removed.')).toBeVisible();
    await expect(hr.getByText(/Link this institution to an HR organisation/)).toBeVisible();
  });

  test('explains when the HR module is not available to the signed-in role', async ({ page }) => {
    const mock = baseHub(new EducationMock());
    mock.on('GET', /^\/institutions\/1\/hr$/, () => ({ status: 403, json: { message: 'Permission required: Manage staff records' } }));
    await openEducationHub(page, mock);
    await openTab(page, 'Campus & payroll');

    await expect(panel(page, 'Staff & HR (HRM bridge)').getByText(/Permission required: Manage staff records/)).toBeVisible();
  });
});

// ------------------------------------------------------------------ public verification page

test.describe('P2: public document verification', () => {
  async function openVerify(page: import('@playwright/test').Page, mock: EducationMock, token: string) {
    await mock.install(page);
    await page.addLocatorHandler(page.getByRole('dialog', { name: 'Cookie and tracking consent' }), async () => {
      await page.getByRole('button', { name: 'Accept All' }).click();
    });
    await page.goto(`/education/verify/${token}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Document verification' })).toBeVisible({ timeout: 25_000 });
  }

  const DOC = { valid: true, status: 'ISSUED', title: 'Bonafide certificate', docNumber: 'MHS/BONAFIDE/2026/0001', holder: 'Aarav R.', institution: 'Mana High School', issuedOn: '2026-12-01', expiresOn: null, signatures: 2 };

  test('a genuine document shows what was issued and to whom, with no sign-in', async ({ page }) => {
    const mock = new EducationMock().on('GET', /^\/public\/documents\/verify\/TOKEN-ABC$/, () => DOC);
    await openVerify(page, mock, 'TOKEN-ABC');

    await expect(page.getByRole('status')).toContainText('Genuine and in force');
    await expect(page.getByText('MHS/BONAFIDE/2026/0001')).toBeVisible();
    await expect(page.getByText('Aarav R.')).toBeVisible();
    await expect(page.getByText('Mana High School')).toBeVisible();
    await expect(page.getByText('No expiry')).toBeVisible();
    // nothing beyond the verification itself was requested
    expect(mock.calls.map((c) => c.path)).toEqual(['/public/documents/verify/TOKEN-ABC']);
  });

  test('a revoked document is flagged as not to be relied on', async ({ page }) => {
    const mock = new EducationMock().on('GET', /^\/public\/documents\/verify\/REV-1$/, () => ({ ...DOC, valid: false, status: 'REVOKED' }));
    await openVerify(page, mock, 'REV-1');

    await expect(page.getByRole('status')).toContainText('This document has been revoked');
    await expect(page.getByRole('status')).toContainText('Do not accept it as valid proof.');
  });

  test('an expired document and an unsigned one are told apart from a revoked one', async ({ page }) => {
    const mock = new EducationMock()
      .on('GET', /^\/public\/documents\/verify\/OLD$/, () => ({ ...DOC, valid: false, status: 'ISSUED', expiresOn: '2026-01-01' }))
      .on('GET', /^\/public\/documents\/verify\/NEW$/, () => ({ ...DOC, valid: false, status: 'PENDING_SIGNATURE', signatures: 0 }));
    await openVerify(page, mock, 'OLD');
    await expect(page.getByRole('status')).toContainText('Genuine but no longer valid');
    await expect(page.getByText('2026-01-01')).toBeVisible();

    await page.goto('/education/verify/NEW', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('status')).toContainText('Not yet issued');
  });

  test('a code that matches nothing is not trusted', async ({ page }) => {
    const mock = new EducationMock().on('GET', /^\/public\/documents\/verify\/NOPE$/, () => ({ status: 404, json: { message: 'Not found' } }));
    await openVerify(page, mock, 'NOPE');

    await expect(page.getByRole('alert')).toContainText('No matching document.');
    await expect(page.getByRole('alert')).toContainText('Do not rely on it until the school confirms it.');
    await expect(page.getByRole('status')).toHaveCount(0);
  });
});
