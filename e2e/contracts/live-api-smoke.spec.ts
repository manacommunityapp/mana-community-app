import { test, expect } from "@playwright/test";

const LIVE_API_URL = process.env.LIVE_API_URL;

/**
 * Unmocked Frontend <-> Backend Live API Contract Smoke Suite.
 *
 * Skips automatically during mocked local/PR UI runs where LIVE_API_URL is unset.
 * In staging/CI with a live Spring Boot backend:
 *   LIVE_API_URL=http://127.0.0.1:8081 npx playwright test e2e/contracts/live-api-smoke.spec.ts
 */
test.describe("Live Backend API Contract Smoke (Unmocked)", () => {
  test.skip(!LIVE_API_URL, "Requires LIVE_API_URL pointing to a running backend instance");

  test("GET /actuator/health returns UP", async ({ request }) => {
    const res = await request.get(`${LIVE_API_URL}/actuator/health`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("UP");
  });

  test("GET /api/auth/public-key returns RSA public key contract", async ({ request }) => {
    const res = await request.get(`${LIVE_API_URL}/api/auth/public-key`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("publicKey");
  });

  test("GET /api/communities returns array contract", async ({ request }) => {
    const res = await request.get(`${LIVE_API_URL}/api/communities`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body) || Array.isArray(body.content)).toBe(true);
  });
});
