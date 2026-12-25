import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const APP_ROOT = path.resolve(import.meta.dirname, '../../..');
const WEB_SERVICE = path.join(APP_ROOT, 'src/services/education/educationService.ts');
const MOBILE_SERVICE = path.resolve(APP_ROOT, '../mana-community-mobile/services/educationService.ts');
const BACKEND_CTRL_DIR = path.resolve(
  APP_ROOT,
  '../mana-community-service/src/main/java/com/manacommunity/api/education/controller',
);

function normalize(route: string): string {
  return route
    .replace(/\$\{root\}/g, '/education')
    .replace(/\$\{[^}]+\}/g, '{}')
    .replace(/\{[^}\n]+\}/g, '{}')
    .replace(/\/+/g, '/');
}

function resolveConstantStrings(src: string): Record<string, string> {
  const constants: Record<string, string> = {};
  for (const m of src.matchAll(/(?:private|public|protected)?\s*(?:static\s+final|final\s+static)\s+String\s+(\w+)\s*=\s*"([^"]+)"\s*;/g)) {
    constants[m[1]] = m[2];
  }
  return constants;
}

function expandRouteExpression(expr: string, constants: Record<string, string>): string {
  const cleaned = expr
    .split(',')[0]
    .replace(/^(?:value|path)\s*=\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned.includes('+')) {
    const quoted = cleaned.match(/"([^"]*)"/);
    return quoted ? quoted[1] : '';
  }
  return cleaned
    .split('+')
    .map((part) => {
      const token = part.trim();
      const quoted = token.match(/^"([^"]*)"$/);
      if (quoted) return quoted[1];
      return constants[token] ?? '';
    })
    .join('');
}

function extractBackendEducationRoutes(): string[] {
  const routes: string[] = [];
  for (const file of fs.readdirSync(BACKEND_CTRL_DIR).filter((f) => f.endsWith('.java'))) {
    const src = fs.readFileSync(path.join(BACKEND_CTRL_DIR, file), 'utf-8');
    const constants = resolveConstantStrings(src);
    const classMatch = src.match(/@RequestMapping\("([^"]+)"\)/);
    const base = classMatch ? classMatch[1] : '';
    const regex = /@(Get|Post|Put|Patch|Delete)Mapping\(([^)]*)\)/g;
    for (const m of src.matchAll(regex)) {
      const sub = expandRouteExpression(m[2], constants);
      const full = normalize(`${base}/${sub}`).replace(/^\/api/, '');
      // Regex-constrained admin routes like /{resource:...} and hardware device-events are verified separately
      if (full.includes('/device-events')) continue;
      if (full.includes('/{}/{}') && base === '/api/education' && src.includes('{resource:')) continue;
      routes.push(full);
    }
  }
  return Array.from(new Set(routes));
}

describe('Education web and mobile service parity with backend controllers', () => {
  const hasMobile = fs.existsSync(MOBILE_SERVICE);
  const hasBackend = fs.existsSync(BACKEND_CTRL_DIR);
  const webSrc = normalize(fs.readFileSync(WEB_SERVICE, 'utf-8'));

  it('covers all non-hardware backend education routes in web educationService.ts', () => {
    expect(webSrc).toContain('/education');
    if (!hasBackend) {
      // Standalone frontend CI checkout: backend sibling repo is not checked out
      return;
    }
    const backendRoutes = extractBackendEducationRoutes();
    expect(backendRoutes.length).toBeGreaterThan(60);
    for (const route of backendRoutes) {
      const hasRoute =
        webSrc.includes(route) ||
        (route === '/education/parents/me/dashboard' || route === '/education/students/me/dashboard'
          ? webSrc.includes('/education/{}/me/dashboard')
          : false);
      expect(hasRoute, `Web service missing route ${route}`).toBe(true);
    }
  });

  it.skipIf(!hasBackend || !hasMobile)(
    'covers all non-hardware backend education routes in mobile educationService.ts',
    () => {
      const mobileSrc = normalize(fs.readFileSync(MOBILE_SERVICE, 'utf-8'));
      const backendRoutes = extractBackendEducationRoutes();
      for (const route of backendRoutes) {
        const hasRoute =
          mobileSrc.includes(route) ||
          (route === '/education/parents/me/dashboard' || route === '/education/students/me/dashboard'
            ? mobileSrc.includes('/education/{}/me/dashboard')
            : false);
        expect(hasRoute, `Mobile service missing route ${route}`).toBe(true);
      }
    },
  );

  it('gates external EduSys UI queries behind VITE_ENABLE_EDUSYS_POC and requires endpoint verification for LIVE mode', () => {
    const panelPath = path.join(APP_ROOT, 'src/app/components/education/EducationP1ParityPanel.tsx');
    const panelSrc = fs.readFileSync(panelPath, 'utf-8');
    expect(panelSrc).toContain("import.meta.env.VITE_ENABLE_EDUSYS_POC === 'true'");
    expect(panelSrc).toContain('enabled: edusysPocEnabled && institutionId > 0');
    expect(panelSrc).toContain('healthPath');
    expect(panelSrc).toContain('syncPath');
    expect(panelSrc).toContain('endpointsVerified');
  });
});
