import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";

const mockNavigate = vi.fn();
let mockSearchParams = new URLSearchParams();
let mockRateLimitState: { secondsRemaining: number; type: string } | null = null;
let mockIsLimited = false;

vi.mock("react-router", () => ({
  Link: ({ to, children, className }: { to: string; children: React.ReactNode; className?: string }) =>
    React.createElement("a", { href: to, className }, children),
  useNavigate: () => mockNavigate,
  useSearchParams: () => [mockSearchParams],
}));

vi.mock("../../../../contexts/AuthContext", () => ({
  useAuth: () => ({
    login: vi.fn(),
  }),
}));

vi.mock("../../../../hooks/useRateLimitHandler", () => ({
  useRateLimitHandler: () => ({
    rateLimitState: mockRateLimitState,
    handleError: vi.fn(() => false),
    isLimited: mockIsLimited,
  }),
}));

vi.mock("../privacy/PrivacyPolicyModal", () => ({
  PrivacyPolicyModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? React.createElement("div", { "data-testid": "privacy-modal" }, "Privacy Notice") : null,
}));

import { Login } from "./Login";
import { LoginWelcomeToast } from "./LoginWelcomeToast";
import {
  validateIdentifier,
  normalizeLoginIdentifier,
  isNetworkOrServerError,
  shouldShowLoginWelcome,
  subscribeLoginWelcome,
  emitLoginWelcome,
} from "./loginHelpers";

describe("Login helpers", () => {
  it("validates registered email addresses and 10-digit mobile numbers", () => {
    expect(validateIdentifier("rohan.sharma@mana.in")).toBe(true);
    expect(validateIdentifier("  9876543210 ")).toBe(true);

    expect(validateIdentifier("")).toBe("Email or mobile number is required");
    expect(validateIdentifier("   ")).toBe("Email or mobile number is required");
    expect(validateIdentifier("rohan.sharma@")).toBe(
      "Enter a valid email address or 10-digit mobile number"
    );
    expect(validateIdentifier("98765")).toBe(
      "Enter a valid email address or 10-digit mobile number"
    );
  });

  it("normalizes email to lowercase and keeps 10-digit mobile trimmed", () => {
    expect(normalizeLoginIdentifier("  Rohan.Sharma@MANA.IN  ")).toBe("rohan.sharma@mana.in");
    expect(normalizeLoginIdentifier(" 9876543210 ")).toBe("9876543210");
  });

  it("detects network/server outages while leaving credential errors as false", () => {
    expect(isNetworkOrServerError(new Error("Failed to fetch"))).toBe(true);
    expect(isNetworkOrServerError(new Error("503 Service Unavailable"))).toBe(true);
    expect(isNetworkOrServerError(new Error("502 Bad Gateway"))).toBe(true);
    expect(isNetworkOrServerError(new Error("Invalid email or password"))).toBe(false);
    expect(isNetworkOrServerError(null)).toBe(false);
  });
});

describe("Login component rendering", () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams();
    mockRateLimitState = null;
    mockIsLimited = false;
  });

  it("renders redesigned desktop & mobile layout with accessible landmarks and E2E selectors", () => {
    const html = renderToString(React.createElement(Login));

    expect(html).toContain("<aside");
    expect(html).toContain("<main");
    expect(html).toContain("<footer");
    expect(html).toContain("Sign In to Your Account</h1>");
    expect(html).toContain("Community Resident Portal");
    expect(html).toContain("Secure Resident Login");
    expect(html).toContain("2,400+ residents");
    expect(html).toContain('id="identifier"');
    expect(html).toContain('placeholder="name@example.com or 9876543210"');
    expect(html).toContain('id="password"');
    expect(html).toContain('id="login-submit-btn"');
    expect(html).toContain("Remember this device");
    expect(html).toContain('href="/forgot-password"');
    expect(html).toContain('href="/signup"');
    expect(html).toContain("Society Notices");
  });

  it("renders Event Registration banner when event query parameter is present", () => {
    mockSearchParams = new URLSearchParams("event=ganesh-utsav");
    const html = renderToString(React.createElement(Login));

    expect(html).toContain("Event Registration");
    expect(html).toContain("Sign in to continue with your event registration.");
  });

  it("renders RateLimitBanner and disables submit button when rate-limited", () => {
    mockRateLimitState = { secondsRemaining: 48, type: "LOGIN" };
    mockIsLimited = true;
    const html = renderToString(React.createElement(Login));

    expect(html).toContain("Too many login attempts");
    expect(html).toMatch(/48(?:<!-- -->)?s/);
    expect(html).toContain("disabled");
  });
});

describe("LoginWelcomeToast middle-of-page & mobile-ignore behavior", () => {
  it("ignores mobile viewports (<768px) and enables tablet/desktop (>=768px)", () => {
    expect(shouldShowLoginWelcome(390)).toBe(false);
    expect(shouldShowLoginWelcome(640)).toBe(false);
    expect(shouldShowLoginWelcome(767)).toBe(false);
    expect(shouldShowLoginWelcome(768)).toBe(true);
    expect(shouldShowLoginWelcome(1024)).toBe(true);
    expect(shouldShowLoginWelcome(1440)).toBe(true);
  });

  it("notifies active listeners when login welcome event is emitted", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeLoginWelcome(listener);
    emitLoginWelcome();
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    emitLoginWelcome();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("renders centered in the middle of the page when visible and hides on mobile", () => {
    const hiddenHtml = renderToString(React.createElement(LoginWelcomeToast));
    expect(hiddenHtml).toBe("");

    const visibleHtml = renderToString(
      React.createElement(LoginWelcomeToast, { initialVisible: true })
    );
    expect(visibleHtml).toContain("Welcome back!");
    expect(visibleHtml).toContain("Signed in to Mana Community Hub");
    expect(visibleHtml).toContain("fixed inset-0");
    expect(visibleHtml).toContain("hidden md:flex items-center justify-center");
  });
});
