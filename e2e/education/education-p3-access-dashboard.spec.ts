import { test, expect } from '@playwright/test';
import { EducationMock, baseHub, openEducationHub, openTab, panel, pick } from '../fixtures/education-gaps';

/**
 * P3: the management dashboard (all campuses or one) and Roles & Access (several roles per person, campus scope, class teachers,
 * and the role-by-permission matrix). Everything runs through the real UI against an in-memory stand-in for the API.
 */

const DASHBOARD_ALL = {
  scope: { allCampuses: true, scoped: false, branches: [{ id: 1, name: 'Main Campus' }, { id: 2, name: 'North Campus' }], selectedBranchId: null },
  totals: {
    students: { admitted: 812, applicants: 41 },
    attendance: { percentPresent: 94.2, absent: 31, late: 12, periodsPending: 3 },
    staffAttendance: { present: 58, absent: 2 },
    examsNext7Days: 4,
    fees: { billed: 9200000, collected: 6900000, outstanding: 2300000, openInvoices: 188, collectionPercent: 75 },
  },
  campuses: [
    { branchId: 1, name: 'Main Campus', students: { admitted: 520 }, attendance: { percentPresent: 95.1, periodsPending: 0 }, fees: { collected: 4500000, collectionPercent: 78.2, outstanding: 1200000 } },
    { branchId: 2, name: 'North Campus', students: { admitted: 292 }, attendance: { percentPresent: 92.6, periodsPending: 3 }, fees: { collected: 2400000, collectionPercent: 69.1, outstanding: 1100000 } },
  ],
  attention: [
    { key: 'attendanceCorrections', label: 'Attendance corrections awaiting approval', tab: 'attendance', count: 4 },
    { key: 'purchaseApprovals', label: 'Purchase requests awaiting approval', tab: 'campus', count: 2 },
    { key: 'libraryOverdue', label: 'Library books overdue', tab: 'campus', count: 0 },
  ],
};

const DASHBOARD_NORTH = {
  scope: { allCampuses: false, scoped: false, branches: DASHBOARD_ALL.scope.branches, selectedBranchId: 2 },
  totals: { students: { admitted: 292, applicants: 9 }, attendance: { percentPresent: 92.6, absent: 12, late: 4, periodsPending: 3 }, staffAttendance: { present: 20, absent: 1 }, examsNext7Days: 1 },
  campuses: [DASHBOARD_ALL.campuses[1]],
  attention: [{ key: 'attendanceCorrections', label: 'Attendance corrections awaiting approval', tab: 'attendance', count: 1 }],
};

test.describe('P3: campus dashboard', () => {
  test.describe.configure({ timeout: 120_000 });

  test('shows every campus, switches to one campus and jumps to whatever is waiting on someone', async ({ page }) => {
    const mock = baseHub(new EducationMock());
    mock.on('GET', /^\/institutions\/1\/dashboard$/, ({ call }) => (call.query.get('branchId') === '2' ? DASHBOARD_NORTH : DASHBOARD_ALL));
    await openEducationHub(page, mock);

    const dash = panel(page, /Management dashboard/);
    await expect(dash).toBeVisible();
    await expect(dash).toContainText('all campuses');
    await expect(dash.getByText('812')).toBeVisible();
    await expect(dash.getByText('41 applicants')).toBeVisible();
    await expect(dash.getByText('94.2%')).toBeVisible();
    await expect(dash.getByText('Periods not yet marked')).toBeVisible();
    await expect(dash.getByText('75.0%')).toBeVisible();

    // one row per campus when more than one is shown
    await expect(dash.getByRole('row', { name: /Main Campus/ })).toBeVisible();
    await expect(dash.getByRole('row', { name: /North Campus/ })).toContainText('92.6%');

    // only items with something to do are listed
    await expect(dash.getByRole('button', { name: /Attendance corrections awaiting approval/ })).toContainText('4');
    await expect(dash.getByRole('button', { name: /Purchase requests awaiting approval/ })).toContainText('2');
    await expect(dash.getByText('Library books overdue')).toHaveCount(0);

    // switch to the north campus: the request carries the campus and the dashboard narrows to it
    await page.getByLabel('Campus').selectOption({ label: 'North Campus' });
    const narrowed = await mock.waitFor('GET', /\/dashboard$/);
    await expect.poll(() => mock.find('GET', /\/dashboard$/).some((c) => c.query.get('branchId') === '2')).toBe(true);
    expect(narrowed).toBeTruthy();
    await expect(dash).toContainText('North Campus');
    await expect(dash.getByText('292')).toBeVisible();
    await expect(dash.getByRole('row', { name: /Main Campus/ })).toHaveCount(0);

    // back to all campuses
    await page.getByLabel('Campus').selectOption({ label: 'All campuses' });
    await expect(dash.getByText('812')).toBeVisible();

    // a waiting item opens the tab where it is handled
    await dash.getByRole('button', { name: /Attendance corrections awaiting approval/ }).click();
    await expect(panel(page, 'Attendance Corrections & Approvals')).toBeVisible();
  });

  test('hides the dashboard for someone the API refuses, without breaking the rest of the overview', async ({ page }) => {
    const mock = baseHub(new EducationMock());
    mock.on('GET', /^\/institutions\/1\/dashboard$/, () => ({ status: 403, json: { message: 'Permission required: Open the management dashboard' } }));
    await openEducationHub(page, mock);

    await expect.poll(() => mock.find('GET', /\/dashboard$/).length).toBeGreaterThan(0);
    await expect(page.getByRole('heading', { name: /Management dashboard/ })).toHaveCount(0);
    await expect(page.getByText('Admitted', { exact: true }).first()).toBeVisible();
  });
});

// ------------------------------------------------------------------ roles & access

const CATALOGUE_PERMISSIONS = [
  { code: 'ATTENDANCE_MARK', group: 'Academics', label: 'Mark class attendance', adminOnly: false },
  { code: 'PTM_HOST', group: 'Academics', label: 'Publish parent-teacher meeting slots', adminOnly: false },
  { code: 'FEES_VIEW', group: 'Finance', label: 'View fee invoices and dues', adminOnly: false },
  { code: 'ROLES_MANAGE', group: 'Administration', label: 'Edit roles, the permission matrix and campus scope', adminOnly: true },
];
const TEACHER_DEFAULTS = ['ATTENDANCE_MARK', 'PTM_HOST'];

function accessState() {
  return {
    members: [
      { user_id: 5, full_name: 'Meera Nair', roles: ['TEACHER'], branch_ids: [] as number[] },
      { user_id: 6, full_name: 'Ravi Kumar', roles: ['ACCOUNTANT'], branch_ids: [] as number[] },
    ],
    teacherPermissions: [...TEACHER_DEFAULTS],
    audit: [] as Record<string, unknown>[],
  };
}

function registerAccess(mock: EducationMock, state: ReturnType<typeof accessState>) {
  const catalogue = () => ({
    permissions: CATALOGUE_PERMISSIONS,
    roles: [
      { code: 'OWNER', title: 'Owner', description: 'Full control.', administrator: true, editable: false, permissions: CATALOGUE_PERMISSIONS.map((p) => p.code), matchesDefault: true },
      { code: 'ADMIN', title: 'Administrator', description: 'Runs the institution day to day.', administrator: true, editable: false, permissions: CATALOGUE_PERMISSIONS.map((p) => p.code), matchesDefault: true },
      {
        code: 'TEACHER', title: 'Subject teacher', description: 'Teaches allocated sections.', administrator: false, editable: true,
        permissions: state.teacherPermissions, matchesDefault: [...state.teacherPermissions].sort().join() === [...TEACHER_DEFAULTS].sort().join(),
      },
      { code: 'NURSE', title: 'Nurse', description: 'Health room.', administrator: false, editable: true, permissions: [], matchesDefault: true },
      { code: 'ACCOUNTANT', title: 'Accountant', description: 'Fees and finance.', administrator: false, editable: true, permissions: ['FEES_VIEW'], matchesDefault: true },
    ],
  });
  mock
    .on('GET', /^\/institutions\/1\/access\/catalogue$/, catalogue)
    .on('GET', /^\/institutions\/1\/access\/members$/, () => state.members)
    .on('GET', /^\/institutions\/1\/access\/audit$/, () => state.audit)
    .on('PUT', /^\/institutions\/1\/access\/members\/(\d+)\/roles$/, ({ call, m }) => {
      if ((call.body.roles as string[]).includes('OWNER')) return { status: 403, json: { message: 'Only an owner can assign the Owner role' } };
      const member = state.members.find((x) => x.user_id === Number(m[1]))!;
      member.roles = call.body.roles;
      state.audit.unshift({ id: state.audit.length + 1, created_at: '2026-12-18T10:00:00Z', actor_name: 'Arjun Sharma', action: 'ROLES_CHANGED', target_name: member.full_name, detail: JSON.stringify({ to: member.roles }) });
      return { userId: member.user_id, roles: member.roles, primaryRole: 'STAFF' };
    })
    .on('PUT', /^\/institutions\/1\/access\/members\/(\d+)\/campuses$/, ({ call, m }) => {
      const member = state.members.find((x) => x.user_id === Number(m[1]))!;
      member.branch_ids = call.body.branchIds;
      return { userId: member.user_id, branchIds: member.branch_ids, allCampuses: member.branch_ids.length === 0 };
    })
    .on('PUT', /^\/institutions\/1\/access\/roles\/TEACHER\/permissions$/, ({ call }) => {
      state.teacherPermissions = call.body.permissions;
      return { role: 'TEACHER', added: [], removed: TEACHER_DEFAULTS.filter((p) => !state.teacherPermissions.includes(p)) };
    })
    .on('POST', /^\/institutions\/1\/access\/roles\/TEACHER\/reset$/, () => {
      state.teacherPermissions = [...TEACHER_DEFAULTS];
      return { role: 'TEACHER', added: ['PTM_HOST'], removed: [] };
    })
    .on('PUT', /^\/institutions\/1\/access\/sections\/(\d+)\/class-teacher$/, ({ m, call }) => ({ sectionId: Number(m[1]), classTeacherUserId: call.body.userId ?? 'none' }));
}

test.describe('P3: roles and access', () => {
  test.describe.configure({ timeout: 120_000 });

  test('assigns several roles and a campus, edits the matrix and restores the defaults', async ({ page }) => {
    const state = accessState();
    const mock = baseHub(new EducationMock());
    registerAccess(mock, state);
    await openEducationHub(page, mock);

    const roles = panel(page, 'Roles & Access');
    await expect(roles).toBeVisible();
    await expect(roles.getByRole('row', { name: /Meera Nair/ })).toContainText('TEACHER');
    await expect(roles.getByRole('row', { name: /Ravi Kumar/ })).toContainText('ACCOUNTANT');

    // a person can hold several roles
    await roles.getByRole('row', { name: /Meera Nair/ }).getByRole('button', { name: 'Edit' }).click();
    await roles.getByLabel('Nurse').check();
    await expect(roles.getByLabel('Subject teacher').first()).toBeChecked();
    await roles.getByRole('button', { name: 'Save roles' }).click();
    const rolesCall = await mock.waitFor('PUT', /\/access\/members\/5\/roles$/);
    expect(rolesCall.body.roles.sort()).toEqual(['NURSE', 'TEACHER']);
    await expect(roles.getByText('Roles saved.')).toBeVisible();
    await expect(roles.getByRole('row', { name: /Meera Nair/ })).toContainText('NURSE');

    // campus scope: none ticked means every campus
    await roles.getByRole('row', { name: /Meera Nair/ }).getByRole('button', { name: 'Edit' }).click();
    await roles.getByLabel('North Campus').check();
    await roles.getByRole('button', { name: 'Save campus access' }).click();
    expect((await mock.waitFor('PUT', /\/access\/members\/5\/campuses$/)).body).toEqual({ branchIds: [2] });
    await expect(roles.getByRole('row', { name: /Meera Nair/ })).toContainText('North Campus');
    await expect(roles.getByRole('row', { name: /Ravi Kumar/ })).toContainText('All');

    // the matrix: take one permission away from teachers
    const roleSelect = roles.getByLabel('Role', { exact: true });
    await pick(roleSelect, 'Subject teacher');
    await expect(roles.getByLabel('Publish parent-teacher meeting slots')).toBeChecked();
    await roles.getByLabel('Publish parent-teacher meeting slots').uncheck();
    await roles.getByRole('button', { name: 'Save permissions' }).click();
    expect((await mock.waitFor('PUT', /\/roles\/TEACHER\/permissions$/)).body).toEqual({ permissions: ['ATTENDANCE_MARK'] });
    await expect(roles.getByText('Permissions saved.')).toBeVisible();
    await expect(roles.locator('option', { hasText: 'Subject teacher (changed)' })).toHaveCount(1);

    // access-controlling permissions can never be handed to an ordinary role
    await expect(roles.getByLabel('Edit roles, the permission matrix and campus scope')).toBeDisabled();

    await roles.getByRole('button', { name: 'Restore defaults' }).click();
    await mock.waitFor('POST', /\/roles\/TEACHER\/reset$/);
    await expect(roles.getByText('Restored the default permissions.')).toBeVisible();
    await expect(roles.getByLabel('Publish parent-teacher meeting slots')).toBeChecked();
    await expect(roles.locator('option', { hasText: '(changed)' })).toHaveCount(0);

    // the change log shows what was done
    await expect(roles.getByText(/ROLES_CHANGED/)).toBeVisible();
  });

  test('administrator roles are locked and a refused role change is explained', async ({ page }) => {
    const state = accessState();
    const mock = baseHub(new EducationMock());
    registerAccess(mock, state);
    await openEducationHub(page, mock);

    const roles = panel(page, 'Roles & Access');
    await pick(roles.getByLabel('Role', { exact: true }), 'Administrator');
    await expect(roles.getByText('This role always has every permission and cannot be edited.')).toBeVisible();
    await expect(roles.getByRole('button', { name: 'Save permissions' })).toHaveCount(0);
    await expect(roles.getByLabel('Mark class attendance')).toBeDisabled();

    // asking for the Owner role without being an owner is refused and the server's reason is shown
    await roles.getByRole('row', { name: /Ravi Kumar/ }).getByRole('button', { name: 'Edit' }).click();
    await roles.getByLabel('Owner').check();
    await roles.getByRole('button', { name: 'Save roles' }).click();
    await expect(roles.getByText(/Only an owner can assign the Owner role/)).toBeVisible();
    await expect(roles.getByRole('row', { name: /Ravi Kumar/ })).not.toContainText('OWNER');

    // saving is impossible with no role ticked
    for (const label of ['Owner', 'Accountant']) {
      const box = roles.getByLabel(label).first();
      if (await box.isChecked()) await box.uncheck();
    }
    await expect(roles.getByRole('button', { name: 'Save roles' })).toBeDisabled();
  });

  test('sets and clears a class teacher', async ({ page }) => {
    const state = accessState();
    const mock = baseHub(new EducationMock());
    registerAccess(mock, state);
    await openEducationHub(page, mock);

    const roles = panel(page, 'Roles & Access');
    await pick(roles.getByLabel('Section', { exact: true }), 'Section A (#10)');
    await pick(roles.getByLabel('Teacher', { exact: true }), 'Meera Nair');
    await roles.getByRole('button', { name: 'Save', exact: true }).click();
    expect((await mock.waitFor('PUT', /\/access\/sections\/10\/class-teacher$/)).body).toEqual({ userId: 5 });
    await expect(roles.getByText('Class teacher saved.')).toBeVisible();

    await pick(roles.getByLabel('Teacher', { exact: true }), 'No class teacher');
    await roles.getByRole('button', { name: 'Save', exact: true }).click();
    await expect.poll(() => mock.find('PUT', /\/class-teacher$/).at(-1)?.body).toEqual({ userId: null });
  });

  test('a person who is not an administrator never sees Roles & Access', async ({ page }) => {
    const mock = baseHub(new EducationMock(), { administrator: false });
    registerAccess(mock, accessState());
    await openEducationHub(page, mock);

    await expect.poll(() => mock.find('GET', /\/access\/me$/).length).toBeGreaterThan(0);
    await expect(page.getByRole('heading', { name: 'Roles & Access' })).toHaveCount(0);
    expect(mock.find('GET', /\/access\/catalogue$/)).toHaveLength(0);
    expect(mock.find('GET', /\/access\/members$/)).toHaveLength(0);
    // the rest of the hub is unaffected
    await openTab(page, 'Students');
    await expect(page.getByText('Mana High School').first()).toBeVisible();
  });
});
