import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

interface ContractEndpoint {
  domain: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  backendPath: string;
  frontendFile: string;
  backendController: string;
}

const APP_ROOT = path.resolve(import.meta.dirname, "../../..");
const BACKEND_ROOT = path.resolve(APP_ROOT, "../mana-community-service");
const MANIFEST_PATH = path.join(APP_ROOT, "contracts/api-contract-manifest.json");

function normalizeTemplateVars(route: string): string {
  return route
    .replace(/\$\{[^}]+\}/g, "{}")
    .replace(/\{[^}]+\}/g, "{}")
    .replace(/\/+/g, "/");
}

function extractSpringRoutes(controllerSource: string): Array<{ method: string; fullPath: string }> {
  const classReqMatch = controllerSource.match(/@RequestMapping\(([^)]*)\)/);
  let basePaths = [""];
  if (classReqMatch) {
    const literals = [...classReqMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    if (literals.length > 0) basePaths = literals;
  }

  const routes: Array<{ method: string; fullPath: string }> = [];
  const mappingRegex = /@(Get|Post|Put|Patch|Delete)Mapping\(([^)]*)\)/g;
  for (const match of controllerSource.matchAll(mappingRegex)) {
    const httpMethod = match[1].toUpperCase();
    const args = match[2];
    const subPaths = [...args.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
    const targets = subPaths.length > 0 ? subPaths : [""];
    for (const base of basePaths) {
      for (const sub of targets) {
        routes.push({
          method: httpMethod,
          fullPath: normalizeTemplateVars(`${base}/${sub}`),
        });
      }
    }
  }
  return routes;
}

describe("Frontend <-> Backend API Contract Synchronization", () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf-8")) as {
    endpoints: ContractEndpoint[];
  };

  it("verifies every critical contract endpoint is referenced by the frontend service layer", () => {
    expect(manifest.endpoints.length).toBeGreaterThanOrEqual(15);

    for (const ep of manifest.endpoints) {
      const fePath = path.join(APP_ROOT, ep.frontendFile);
      expect(fs.existsSync(fePath), `Missing frontend file: ${ep.frontendFile}`).toBe(true);
      const feSrc = fs.readFileSync(fePath, "utf-8");

      // apiClient paths omit the leading '/api' prefix while axiosInstance services include it
      const expectedWithoutApi = normalizeTemplateVars(ep.backendPath.replace(/^\/api/, ""));
      const normalizedFe = feSrc.replace(/\$\{[^}]+\}/g, "{}").replace(/\$\{BASE\}/g, "/api/amenity-booking");

      const matched =
        normalizedFe.includes(expectedWithoutApi) ||
        normalizedFe.includes(normalizeTemplateVars(ep.backendPath)) ||
        // amenityBookingService uses `${BASE}/book/${slotId}`
        (ep.backendPath.startsWith("/api/amenity-booking") &&
          normalizedFe.includes(expectedWithoutApi.replace(/^\/amenity-booking/, "")));

      expect(
        matched,
        `Frontend ${ep.frontendFile} does not call ${ep.method} ${ep.backendPath}`,
      ).toBe(true);
    }
  });

  it("verifies zero route or HTTP-method drift against Spring Boot controllers when backend repo is present", () => {
    if (!fs.existsSync(BACKEND_ROOT)) {
      // Standalone frontend-only checkout: manifest + frontend check above still passes
      return;
    }

    for (const ep of manifest.endpoints) {
      const controllerPath = path.join(BACKEND_ROOT, ep.backendController);
      expect(fs.existsSync(controllerPath), `Missing controller: ${ep.backendController}`).toBe(true);

      const controllerSrc = fs.readFileSync(controllerPath, "utf-8");
      const routes = extractSpringRoutes(controllerSrc);
      const expectedNormalized = normalizeTemplateVars(ep.backendPath);

      const found = routes.some(
        (r) => r.method === ep.method && r.fullPath === expectedNormalized,
      );
      expect(
        found,
        `Backend controller ${ep.backendController} is missing ${ep.method} ${ep.backendPath} (found: ${JSON.stringify(routes)})`,
      ).toBe(true);
    }
  });
});
