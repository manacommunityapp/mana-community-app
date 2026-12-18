import { expect, type Locator, type Page, type Route } from '@playwright/test';
import { MOCK_USER_WITH_PROFILE, injectAuth, mockAuthRoutes } from './auth';

/**
 * Shared harness for the Education ERP gap-closing specs (discipline, corrections, reports, PTM/complaints, library, hostel, transport,
 * health, admissions, procurement, houses, documents, HR bridge, roles and the campus dashboard).
 *
 * The browser talks to a stateful in-memory stand-in for /api/education/**, so every flow runs end to end through the real React app
 * (clicks, forms, queries, notices) without a backend. Every request is recorded so tests can assert the exact payload the UI sent.
 */

export const EDUCATION_USER = {
  ...MOCK_USER_WITH_PROFILE,
  enabledModules: ['EDUCATION', 'SPORTS', 'EVENTS', 'COMMUNITY_FEED', 'ADMIN_HUB'],
};

export interface ApiCall {
  method: string;
  /** Path below /api/education, e.g. /institutions/1/discipline/incidents */
  path: string;
  query: URLSearchParams;
  body: any;
}

export interface Reply {
  status?: number;
  json?: unknown;
  body?: Buffer | string;
  headers?: Record<string, string>;
}

type Handler = (ctx: { call: ApiCall; m: RegExpMatchArray }) => Reply | unknown;

export const INSTITUTION = { id: 1, community_id: 1, name: 'Mana High School', code: 'MHS', institution_type: 'SCHOOL', status: 'VERIFIED' };
export const STUDENTS = [
  { id: 7, given_name: 'Aarav', family_name: 'Rao', admission_number: 'ADM-007', branch_id: 1, status: 'ADMITTED' },
  { id: 8, given_name: 'Bala', family_name: 'Krishnan', admission_number: 'ADM-008', branch_id: 2, status: 'ADMITTED' },
];
export const BRANCHES = [
  { id: 1, name: 'Main Campus', code: 'MAIN', city: 'Hyderabad' },
  { id: 2, name: 'North Campus', code: 'NORTH', city: 'Hyderabad' },
];

/** A handler returns either a Reply ({status?, json | body, headers?}) or plain data. Domain rows often carry a `status` field, so a Reply is recognised strictly. */
function isReply(value: unknown): value is Reply {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.every((k) => ['status', 'json', 'body', 'headers'].includes(k)) && (keys.includes('json') || keys.includes('body'));
}

export class EducationMock {
  readonly calls: ApiCall[] = [];
  private readonly routes: { method: string; re: RegExp; handler: Handler }[] = [];

  /** Registers a handler. Later registrations win, so a test can override anything the base hub registers. */
  on(method: string, re: RegExp, handler: Handler): this {
    this.routes.unshift({ method: method.toUpperCase(), re, handler });
    return this;
  }

  /** All recorded calls whose method matches and whose path matches the pattern. */
  find(method: string, re: RegExp): ApiCall[] {
    return this.calls.filter((c) => c.method === method.toUpperCase() && re.test(c.path));
  }

  last(method: string, re: RegExp): ApiCall | undefined {
    return this.find(method, re).at(-1);
  }

  /** Waits until a matching call has been made and returns the latest one. */
  async waitFor(method: string, re: RegExp, timeout = 10_000): Promise<ApiCall> {
    await expect.poll(() => this.find(method, re).length, { timeout, message: `waiting for ${method} ${re}` }).toBeGreaterThan(0);
    return this.last(method, re)!;
  }

  async install(page: Page): Promise<void> {
    await page.route('**/api/education/**', async (route: Route) => {
      const req = route.request();
      const url = new URL(req.url());
      const path = url.pathname.replace(/^.*\/api\/education/, '');
      let body: any = undefined;
      try {
        body = req.postDataJSON();
      } catch {
        body = undefined;
      }
      const call: ApiCall = { method: req.method(), path, query: url.searchParams, body };
      this.calls.push(call);

      for (const r of this.routes) {
        if (r.method !== call.method) continue;
        const m = path.match(r.re);
        if (!m) continue;
        const out = r.handler({ call, m });
        if (out === undefined) continue;
        const reply: Reply = isReply(out) ? out : { json: out };
        await route.fulfill({
          status: reply.status ?? 200,
          ...(reply.body !== undefined ? { body: reply.body, headers: reply.headers } : { json: reply.json ?? {} }),
        });
        return;
      }
      await route.fulfill({ status: 200, json: call.method === 'GET' ? [] : {} });
    });
  }
}

/** Registers what every hub screen needs on load: the institution, campuses, students, sections and an administrator's access. */
export function baseHub(mock: EducationMock, opts: { administrator?: boolean } = {}): EducationMock {
  const administrator = opts.administrator ?? true;
  mock
    .on('GET', /^\/institutions$/, () => [INSTITUTION])
    .on('GET', /^\/institutions\/1\/students$/, () => STUDENTS)
    .on('GET', /^\/institutions\/1\/branches$/, () => BRANCHES)
    .on('GET', /^\/institutions\/1\/academic-years$/, () => [{ id: 1, name: '2026-27', status: 'ACTIVE' }])
    .on('GET', /^\/institutions\/1\/sections$/, () => [{ id: 10, name: 'Section A', class_id: 1 }])
    .on('GET', /^\/institutions\/1\/courses$/, () => [{ id: 8, name: 'Mathematics', code: 'MATH-10' }])
    .on('GET', /^\/institutions\/1\/modules$/, () => ({ planCode: 'CAMPUS_PRO', enabledModules: [], moduleOverrides: {} }))
    .on('GET', /\/reports\/overview$/, () => ({ attendance: { present_today: 42 }, career: { alumni: 18, active_jobs: 4 }, fees: { outstanding: 15000 } }))
    .on('GET', /\/reports\/analytics$/, () => ({ attendance: {}, academics: {}, finance: {}, campus: {}, career: {} }))
    .on('GET', /\/reports\/trends$/, () => ({ days: 30, attendanceDaily: [], financeMonthly: [], cohortExams: [] }))
    .on('GET', /^\/institutions\/1\/access\/me$/, () => ({ administrator, roles: [administrator ? 'ADMIN' : 'TEACHER'], permissions: [], branchIds: [] }))
    .on('GET', /^\/parents\/me\/dashboard$/, () => ({
      children: [{ student_id: 7, institution_id: 1, admission_number: 'ADM-007', given_name: 'Aarav', family_name: 'Rao' }],
      unreadNotifications: [],
      unreadCount: 0,
    }));
  return mock;
}

/** Signs a test user in, installs the mock and opens the Education hub on the Overview tab. */
export async function openEducationHub(page: Page, mock: EducationMock, user: Record<string, unknown> = EDUCATION_USER): Promise<void> {
  await injectAuth(page);
  await mockAuthRoutes(page);
  await page.addInitScript(({ u }) => localStorage.setItem('mana_user', JSON.stringify(u)), { u: user });
  await page.route('**/api/users/me', (route: Route) => route.fulfill({ status: 200, json: user }));
  await page.route('**/api/users/profile', (route: Route) => route.fulfill({ status: 200, json: user }));
  await page.route('**/api/community/modules**', (route: Route) => route.fulfill({ status: 200, json: ['SPORTS', 'EVENTS', 'COMMUNITY_FEED', 'ADMIN_HUB', 'EDUCATION'] }));
  await mock.install(page);
  await page.addLocatorHandler(page.getByRole('dialog', { name: 'Cookie and tracking consent' }), async () => {
    await page.getByRole('button', { name: 'Accept All' }).click();
  });
  await page.goto('/education', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Mana High School').first()).toBeVisible({ timeout: 25_000 });
}

/** Clicks a workspace tab by its exact label (the portal banner repeats some labels, hence first()). */
export async function openTab(page: Page, label: string): Promise<void> {
  await page.getByRole('button', { name: label, exact: true }).first().click();
}

/** The innermost section that contains the given heading, so panels nested inside a tab section resolve to one element. */
export function panel(page: Page, heading: string | RegExp): Locator {
  return page.locator('section:not(:has(section))').filter({ has: page.getByRole('heading', { name: heading }) });
}

/** Selects an option by its visible label inside a native select. */
export async function pick(select: Locator, label: string | RegExp): Promise<void> {
  await select.selectOption(typeof label === 'string' ? { label } : { label: await optionLabel(select, label) });
}

async function optionLabel(select: Locator, re: RegExp): Promise<string> {
  const labels = await select.locator('option').allTextContents();
  const hit = labels.find((l) => re.test(l));
  if (!hit) throw new Error(`No option matches ${re} in [${labels.join(' | ')}]`);
  return hit;
}

/** An ISO date n days from today, for date inputs that must be in the future (or past with a negative n). */
export function dateFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const PDF_BYTES = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF', 'utf8');
export const XLSX_BYTES = Buffer.from('PK\u0003\u0004 mock workbook', 'utf8');
