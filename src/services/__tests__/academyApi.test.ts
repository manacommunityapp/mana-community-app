import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const APP_ROOT = path.resolve(import.meta.dirname, '../../..');
const WEB_ACADEMY_API = path.join(APP_ROOT, 'src/services/academy/academyApi.ts');
const WEB_TRAINER_API = path.join(APP_ROOT, 'src/services/sports/sportsTrainerService.ts');
const ACADEMY_CTRL = path.resolve(
  APP_ROOT,
  '../mana-community-service/src/main/java/com/manacommunity/api/academy/controller/AcademyController.java',
);
const SPORTS_TRAINER_CTRL = path.resolve(
  APP_ROOT,
  '../mana-community-service/src/main/java/com/manacommunity/api/sports/controller/SportsTrainerController.java',
);

function normalize(src: string): string {
  return src
    .replace(/\$\{[^}]+\}/g, '{}')
    .replace(/\{[^}\n]+\}/g, '{}')
    .replace(/\/+/g, '/');
}

describe('Mana Academy & Sports Trainers API contract parity', () => {
  const academySrc = normalize(fs.readFileSync(WEB_ACADEMY_API, 'utf-8'));
  const trainerSrc = normalize(fs.readFileSync(WEB_TRAINER_API, 'utf-8'));

  it('academyApi has zero localStorage mock fallbacks and zero trainer routes', () => {
    expect(academySrc).not.toContain('localStorage');
    expect(academySrc).not.toContain('DEFAULT_PROGRAMS');
    expect(academySrc).not.toContain('/academy/trainer-slots');
    expect(academySrc).not.toContain('/academy/instructors/sports');
  });

  it.skipIf(!fs.existsSync(ACADEMY_CTRL))(
    'all academyApi routes exist on backend AcademyController and no 501 unavailable stubs remain',
    () => {
      const ctrlSrc = fs.readFileSync(ACADEMY_CTRL, 'utf-8');
      expect(ctrlSrc).not.toContain('NOT_IMPLEMENTED');

      const expectedRoutes = [
        '/academy/categories',
        '/academy/programs',
        '/academy/programs/search',
        '/academy/programs/{}/enroll',
        '/academy/checkout-options',
        '/academy/programs/{}/payment-order',
        '/academy/my-enrollments',
        '/academy/programs/{}/roster',
        '/academy/certificates',
        '/academy/certificates/verify/{}',
        '/academy/programs/{}/certificates/issue',
        '/academy/attendance/check-in',
        '/academy/enrollments/{}/qr-token',
        '/academy/sessions/{}/attendance',
        '/academy/teaching/attendees/{}/toggle-attendance',
        '/academy/programs/{}/reviews',
        '/academy/instructors',
        '/academy/instructors/me',
        '/academy/instructors/apply',
        '/academy/teaching/dashboard',
        '/academy/teaching/workshops',
        '/academy/admin/stats',
        '/academy/admin/instructors/pending',
        '/academy/admin/instructors/{}/{}',
        '/academy/admin/programs/pending',
        '/academy/admin/programs/{}/{}',
      ];
      for (const route of expectedRoutes) {
        expect(academySrc, `academyApi missing ${route}`).toContain(route);
      }
    },
  );

  it.skipIf(!fs.existsSync(SPORTS_TRAINER_CTRL))(
    'sportsTrainerApi aligns with SportsTrainerController endpoints',
    () => {
      const ctrlSrc = normalize(fs.readFileSync(SPORTS_TRAINER_CTRL, 'utf-8'));
      for (const route of [
        '/sports/trainers',
        '/sports/trainers/admin',
        '/sports/trainers/apply',
        '/sports/trainers/{}/status',
        '/sports/trainer-slots',
        '/sports/trainers/{}/slots',
        '/sports/trainer-slots/{}/book',
        '/sports/trainer-bookings/my',
      ]) {
        expect(trainerSrc, `sportsTrainerApi missing ${route}`).toContain(route);
        const sub = route.replace('/sports', '');
        expect(ctrlSrc, `SportsTrainerController missing ${sub}`).toContain(sub);
      }
    },
  );
});
