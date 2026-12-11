import { test, expect, type Page, type Route } from '@playwright/test';
import { MOCK_USER_WITH_PROFILE, injectAuth, mockAuthRoutes } from '../fixtures/auth';

const EDUCATION_USER = {
  ...MOCK_USER_WITH_PROFILE,
  enabledModules: ['EDUCATION', 'SPORTS', 'EVENTS', 'COMMUNITY_FEED', 'ADMIN_HUB'],
};

async function mockEducationApis(page: Page) {
  let moderationStatus = 'OPEN';
  let explainCount = 0;

  await page.route('**/api/education/**', async (route: Route) => {
    const req = route.request();
    const url = req.url();
    const method = req.method();

    if (url.endsWith('/api/education/institutions') && method === 'GET') {
      await route.fulfill({
        status: 200,
        json: [
          {
            id: 1,
            community_id: 1,
            name: 'Mana High School',
            code: 'MHS',
            institution_type: 'SCHOOL',
            status: 'VERIFIED',
          },
        ],
      });
      return;
    }

    if (url.includes('/reports/overview')) {
      await route.fulfill({
        status: 200,
        json: { attendance: { present_today: 42 }, career: { alumni: 18, active_jobs: 4 }, fees: { outstanding: 15000 } },
      });
      return;
    }

    if (url.includes('/reports/analytics')) {
      await route.fulfill({
        status: 200,
        json: {
          attendance: { present_30d: 890, records_30d: 950 },
          academics: { avg_exam_percent: 82.4, quizzes: 6 },
          finance: { collected: 185000, invoiced: 200000 },
          campus: { active_loans: 12, library_books: 600, hostel_occupied: 40, hostel_capacity: 60 },
          career: { active_jobs: 4, internships: 2 },
        },
      });
      return;
    }

    if (url.includes('/reports/trends')) {
      await route.fulfill({
        status: 200,
        json: {
          days: 30,
          attendanceDaily: [{ day: '2026-12-01', total: 50, present: 47, absent: 3 }],
          financeMonthly: [{ month: '2026-12', invoiced: 200000, collected: 185000 }],
          cohortExams: [{ section_id: 10, class_name: 'Grade 10', section_name: 'Section A', avg_percent: 86 }],
        },
      });
      return;
    }

    if (url.endsWith('/modules')) {
      await route.fulfill({
        status: 200,
        json: { planCode: 'CAMPUS_PRO', enabledModules: ['ADMIN', 'STUDENTS', 'EXAMS', 'DIARY', 'MICROSITE'], moduleOverrides: {} },
      });
      return;
    }

    if (url.endsWith('/sections/10/examinations') || url.includes('/examinations?')) {
      await route.fulfill({ status: 200, json: [{ id: 50, title: 'Midterm Math', course_name: 'Mathematics', exam_date: '2026-10-01', status: 'COMPLETED' }] });
      return;
    }

    if (url.endsWith('/examinations/50/seating') && method === 'GET') {
      await route.fulfill({
        status: 200,
        json: [{ id: 1, room_number: 'Hall-A', seat_number: 'S01', roll_label: 'ADM-007', given_name: 'Aarav', family_name: 'Rao' }],
      });
      return;
    }

    if (url.endsWith('/examinations/50/seating/auto-assign') && method === 'POST') {
      await route.fulfill({ status: 201, json: { examinationId: 50, assignedCount: 1 } });
      return;
    }

    if (url.endsWith('/examinations/50/omr-evaluate') && method === 'POST') {
      await route.fulfill({ status: 200, json: { examinationId: 50, evaluatedCount: 1 } });
      return;
    }

    if (url.endsWith('/students') && method === 'GET') {
      await route.fulfill({
        status: 200,
        json: [{ id: 7, given_name: 'Aarav', family_name: 'Rao', admission_number: 'ADM-007', branch_id: 1, status: 'ADMITTED' }],
      });
      return;
    }

    if (url.endsWith('/branches') && method === 'GET') {
      await route.fulfill({ status: 200, json: [{ id: 1, name: 'Main Campus', code: 'MAIN', city: 'Hyderabad' }] });
      return;
    }

    if (url.endsWith('/academic-years') && method === 'GET') {
      await route.fulfill({ status: 200, json: [{ id: 1, name: '2026-27', status: 'ACTIVE' }] });
      return;
    }

    if (url.endsWith('/sections') && method === 'GET') {
      await route.fulfill({ status: 200, json: [{ id: 10, name: 'Section A', class_id: 1 }] });
      return;
    }

    if (url.endsWith('/courses') && method === 'GET') {
      await route.fulfill({ status: 200, json: [{ id: 8, name: 'Mathematics', code: 'MATH-10' }] });
      return;
    }

    if (url.includes('/report-cards/11/explain') && method === 'POST') {
      explainCount++;
      await route.fulfill({
        status: 200,
        json: {
          reportId: 11,
          generationMode: 'TEMPLATE_SUMMARY',
          attendancePercent: 94.0,
          averageExamPercent: 88.5,
          narrative: 'Aarav Rao maintained 94.0% attendance with strong performance in Mathematics.',
        },
      });
      return;
    }

    if (url.endsWith('/moderation/reports') && method === 'GET') {
      await route.fulfill({
        status: 200,
        json: [{ id: 901, target_type: 'NETWORK_POST', target_id: 19, reason: 'Off-topic promo', status: moderationStatus }],
      });
      return;
    }

    if (url.endsWith('/moderation/reports/901/review') && method === 'POST') {
      moderationStatus = 'RESOLVED';
      await route.fulfill({ status: 200, json: { id: 901, status: 'RESOLVED' } });
      return;
    }

    if (url.includes('/public/institutions/MHS/microsite')) {
      await route.fulfill({
        status: 200,
        json: {
          institution: {
            id: 1,
            name: 'Mana High School',
            code: 'MHS',
            institution_type: 'SCHOOL',
            contact_email: 'office@manahigh.edu',
            contact_phone: '9999999999',
            branches: [{ id: 1, name: 'Main Campus', city: 'Hyderabad' }],
          },
          stats: { branches_count: 1, courses_count: 8, events_count: 2, sports_count: 1, alumni_count: 18 },
          courses: [{ course_id: 8, code: 'MATH-10', name: 'Mathematics', grade_level: '10', description: 'Core algebra & geometry' }],
          events: [],
          gallery: [],
          sports: [],
        },
      });
      return;
    }

    if (url.endsWith('/public/institutions/MHS') && method === 'GET') {
      await route.fulfill({
        status: 200,
        json: { id: 1, name: 'Mana High School', code: 'MHS', institution_type: 'SCHOOL', contact_email: 'office@manahigh.edu', branches: [{ branch_id: 1, id: 1, name: 'Main Campus', city: 'Hyderabad' }] },
      });
      return;
    }

    if (url.endsWith('/public/institutions/MHS/enquiries') && method === 'POST') {
      await route.fulfill({ status: 201, json: { enquiry_code: 'ENQ-2026-009', institution_name: 'Mana High School' } });
      return;
    }

    await route.fulfill({ status: 200, json: [] });
  });

  return { getExplainCount: () => explainCount };
}

test.describe('Mana Education ERP End-to-End Flows', () => {
  test.describe.configure({ timeout: 120_000 });

  test('navigates hub tabs, renders 30d trend analytics, seating/OMR/explainer & moderation', async ({ page }) => {
    await injectAuth(page);
    await mockAuthRoutes(page);
    await page.addInitScript(
      ({ user }) => {
        localStorage.setItem('mana_user', JSON.stringify(user));
      },
      { user: EDUCATION_USER },
    );
    await page.route('**/api/users/me', async (route: Route) => {
      await route.fulfill({ status: 200, json: EDUCATION_USER });
    });
    await page.route('**/api/users/profile', async (route: Route) => {
      await route.fulfill({ status: 200, json: EDUCATION_USER });
    });
    await page.route('**/api/community/modules**', async (route: Route) => {
      await route.fulfill({
        status: 200,
        json: ['SPORTS', 'EVENTS', 'COMMUNITY_FEED', 'ADMIN_HUB', 'EDUCATION'],
      });
    });
    const tracker = await mockEducationApis(page);

    await page.addLocatorHandler(
      page.getByRole('dialog', { name: 'Cookie and tracking consent' }),
      async () => {
        await page.getByRole('button', { name: 'Accept All' }).click();
      },
    );

    await page.goto('/education', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Mana High School').first()).toBeVisible({ timeout: 25_000 });
    await expect(page.getByText('Time-Series & Cohort Analytics (Last 30 Days)')).toBeVisible();
    await expect(page.getByText('Grade 10 · Section A')).toBeVisible();

    await page.getByRole('button', { name: 'Academics & LMS' }).first().click();
    await expect(page.getByText('Exam Seating Allocation & PDF (1 seated)')).toBeVisible();
    await page.getByPlaceholder('Report card ID').fill('11');
    await page.getByRole('button', { name: 'Explain report card' }).click();
    await expect(page.getByText(/Aarav Rao maintained 94\.0% attendance/)).toBeVisible();
    expect(tracker.getExplainCount()).toBe(1);

    await page.getByRole('button', { name: 'Sports & market' }).first().click();
    await expect(page.getByText(/Cross-Community Moderation & Bridge Links/)).toBeVisible();
    await expect(page.getByText('Off-topic promo')).toBeVisible();
    await page.getByRole('button', { name: 'Resolve & hide' }).click();
    await expect(page.getByText(/RESOLVED/)).toBeVisible();
  });

  test('renders public guest micro-site and submits public admission enquiry', async ({ page }) => {
    await mockEducationApis(page);

    await page.goto('/education/school/MHS', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Mana High School' })).toBeVisible();
    await expect(page.getByText('Verified Mana Education Campus')).toBeVisible();

    await page.goto('/education/apply/MHS', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Mana High School' })).toBeVisible();
    await page.getByPlaceholder('Student / Applicant full name *').fill('Diya Sharma');
    await page.getByPlaceholder('Parent / Guardian name').fill('Kiran Sharma');
    await page.getByPlaceholder('Phone number').fill('9876543210');
    await page.getByRole('button', { name: /Submit/i }).click();
    await expect(page.getByText('Application Submitted!')).toBeVisible();
  });
});
