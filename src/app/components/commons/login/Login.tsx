import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useRateLimitHandler } from "../../../../hooks/useRateLimitHandler";
import { RateLimitBanner } from "../../../../components/security/RateLimitBanner";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  RefreshCw,
  ServerCrash,
  CalendarDays,
  Mail,
  Lock,
  Sparkles,
  CalendarCheck,
  Bell,
  QrCode,
  Heart,
  Star,
  Check,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { useAuth } from "../../../../contexts/AuthContext";
import { safeStorage, STORAGE_KEYS } from "../../../../utils/storage";
import { PrivacyPolicyModal } from "../privacy/PrivacyPolicyModal";
import {
  emitLoginWelcome,
  isNetworkOrServerError,
  normalizeLoginIdentifier,
  shouldShowLoginWelcome,
  validateIdentifier,
} from "./loginHelpers";

type LoginFormValues = {
  identifier: string;
  password: string;
  rememberMe: boolean;
};

const HIGHLIGHTS = [
  {
    icon: CalendarCheck,
    title: "Event & Seva Bookings",
    shortTitle: "Event & Seva Bookings",
    desc: "Instant slot reservations & RSVP",
  },
  {
    icon: Bell,
    title: "Society Notices & Alerts",
    shortTitle: "Society Notices",
    desc: "Real-time maintenance & announcements",
  },
  {
    icon: QrCode,
    title: "Digital Resident Pass",
    shortTitle: "Digital Resident Pass",
    desc: "QR-verified gate & facility access",
  },
  {
    icon: Heart,
    title: "Community Bonding",
    shortTitle: "Community Bonding",
    desc: "Connect with neighbors & sports leagues",
  },
];

export function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [serviceError, setServiceError] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const { rateLimitState, handleError: handleRateLimit, isLimited } = useRateLimitHandler();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/";
  const eventContext = searchParams.get("event");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>();

  // react-hook-form's `isSubmitting` lands on the *next* render, so it can't stop a
  // near-simultaneous Enter-key submit (native form submission, bypasses the button's
  // `disabled`) racing a mouse click on "Sign In" — both could call onSubmit before the
  // first re-render disables the button, double-submitting the login request. Guard with
  // a ref, checked and set synchronously, so a second call in the same tick is a no-op.
  const isLoggingInRef = useRef(false);

  const onSubmit = async (data: LoginFormValues) => {
    if (isLoggingInRef.current) return;
    isLoggingInRef.current = true;
    setServiceError(false);
    try {
      const normalizedIdentifier = normalizeLoginIdentifier(data.identifier);
      await login({ identifier: normalizedIdentifier, password: data.password });
      if (window.innerWidth >= 1024) {
        safeStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, "true");
      }
      if (shouldShowLoginWelcome(window.innerWidth)) {
        emitLoginWelcome();
      }
      navigate(redirectTo);
    } catch (err: any) {
      if (handleRateLimit(err)) return;
      if (isNetworkOrServerError(err)) {
        setServiceError(true);
        toast.error("Unable to connect to server. Please try again shortly.", { id: "login-toast" });
      } else {
        const message = err instanceof Error ? err.message : "Invalid credentials. Please verify and try again.";
        toast.error(message, { id: "login-toast" });
      }
    } finally {
      isLoggingInRef.current = false;
    }
  };

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const res = await fetch("/api/auth/login", { method: "OPTIONS" }).catch(() => null);
      if (res && res.ok) {
        setServiceError(false);
        toast.success("Connection restored!", { id: "retry-toast" });
      } else {
        toast.error("Service is still unavailable. Please try again later.", { id: "retry-toast" });
      }
    } catch {
      toast.error("Service is still unavailable. Please try again later.", { id: "retry-toast" });
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="h-[100dvh] w-screen flex bg-[#f0f4ff] dark:bg-background text-[#0d0d2b] dark:text-foreground font-sans text-left selection:bg-primary/20 overflow-hidden">
      {/* ── Left Brand Showcase Panel (Desktop Browser) ────────────────── */}
      <aside
        aria-label="Mana Community Hub overview"
        className="hidden lg:flex flex-col justify-between relative overflow-hidden lg:w-[360px] shrink-0 text-white p-7 select-none border-r border-white/10 text-left"
        style={{
          background: "linear-gradient(150deg, #4f46e5 0%, #4338ca 42%, #3730a3 74%, #1e1b4b 100%)",
        }}
      >
        {/* Ambient background glowing orbs */}
        <div
          className="absolute -top-12 -right-12 w-64 h-64 rounded-full opacity-30 pointer-events-none blur-3xl"
          style={{ background: "radial-gradient(circle, #818cf8, transparent)" }}
        />
        <div
          className="absolute -bottom-16 -left-16 w-72 h-72 rounded-full opacity-25 pointer-events-none blur-3xl"
          style={{ background: "radial-gradient(circle, #c084fc, transparent)" }}
        />
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle, #ffffff 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Top Header & Brand Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-white/15 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/25 shadow-md shadow-black/10 shrink-0">
              <Sparkles className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <div>
              <p className="text-white font-extrabold text-base tracking-tight leading-none">Mana Community</p>
              <p className="text-indigo-200 text-[11px] font-medium mt-1 leading-none">Your neighborhood, connected</p>
            </div>
          </div>

          {/* Hero copy */}
          <div className="mb-5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/12 backdrop-blur-sm border border-white/20 mb-3 shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              <span className="text-[11px] font-bold text-indigo-100 tracking-wide">
                Community Resident Portal
              </span>
            </div>
            <h2 className="text-white leading-[32px] mb-2 text-[26px] font-extrabold tracking-[-0.015em]">
              Welcome back to
              <br />
              Mana Community Hub
            </h2>
            <p className="text-[#c7d2fe] text-[12.5px] font-medium leading-[18px]">
              Sign in to connect with your community, manage bookings, stay updated on events, and enjoy seamless neighborhood living.
            </p>
          </div>

          {/* Key Feature Highlights — glass cards */}
          <div className="space-y-2.5">
            {HIGHLIGHTS.map(({ icon: Icon, title, desc }, i) => (
              <div
                key={i}
                className="flex items-center gap-3 bg-white/10 hover:bg-white/15 transition-colors backdrop-blur-md border border-white/18 rounded-xl p-[10px] shadow-xs group"
              >
                <div className="w-8 h-8 rounded-lg bg-white/14 group-hover:bg-white/20 transition-colors flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-[#fcd34d]" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-white text-[12px] font-bold leading-[16px] truncate">{title}</p>
                  <p className="text-[#c7d2fe] text-[10.5px] font-medium leading-[14px] mt-0.5 truncate">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Resident Testimonial / Social Proof */}
        <div className="relative z-10 space-y-4">
          <div className="bg-white/10 backdrop-blur-md rounded-[14px] border border-white/16 p-4 shadow-md shadow-black/5 space-y-3">
            <p className="text-[#e0e7ff] text-[11.5px] font-medium leading-[17px]">
              &ldquo;Mana Community Hub brought our whole society together — everything from Pooja bookings to maintenance notices is just one tap away!&rdquo;
            </p>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex -space-x-1.5 shrink-0">
                  {["#4f46e5", "#6366f1", "#10b981", "#ec4899"].map((c, i) => (
                    <div
                      key={i}
                      className="w-[22px] h-[22px] rounded-full border border-white/60 flex items-center justify-center text-[9px] font-bold text-white shadow-xs"
                      style={{ background: c }}
                    >
                      {["R", "S", "M", "P"][i]}
                    </div>
                  ))}
                </div>
                <span className="text-[10.5px] font-semibold text-indigo-200 truncate">
                  2,400+ residents
                </span>
              </div>
              <div className="flex items-center gap-0.5 shrink-0" aria-label="5 out of 5 stars">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} className="w-3 h-3 fill-amber-300 text-amber-300" aria-hidden="true" />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-indigo-200 text-[11px] font-semibold px-0.5">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              Verified &amp; Secure Portal
            </span>
            <span className="text-indigo-300 text-[10.5px]">v2.4.0</span>
          </div>
        </div>
      </aside>

      {/* ── Right Login Form Area ───────────────────────────────────────── */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative bg-background">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[140px] pointer-events-none -z-0" />

        {/* ── Mobile Hero Banner ── shrink-0 rounded bottom sheet matching Figma M1 ── */}
        <div
          className="lg:hidden relative overflow-hidden shrink-0 px-5 pt-5 pb-4 rounded-b-3xl shadow-lg shadow-indigo-950/15 select-none"
          style={{ background: "linear-gradient(145deg, #4f46e5 0%, #4338ca 48%, #3730a3 80%, #1e1b4b 100%)" }}
        >
          {/* Ambient glows */}
          <div
            className="absolute -top-10 -right-10 w-48 h-48 rounded-full opacity-30 pointer-events-none blur-3xl"
            style={{ background: "radial-gradient(circle, #818cf8, transparent)" }}
          />
          <div
            className="absolute -bottom-8 -left-8 w-44 h-44 rounded-full opacity-20 pointer-events-none blur-3xl"
            style={{ background: "radial-gradient(circle, #c084fc, transparent)" }}
          />
          <div
            className="absolute inset-0 opacity-[0.07] pointer-events-none"
            style={{ backgroundImage: "radial-gradient(circle, #ffffff 1px, transparent 1px)", backgroundSize: "20px 20px" }}
          />

          <div className="relative z-10">
            {/* Brand row */}
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/15 border border-white/25 backdrop-blur-sm shadow-md shrink-0">
                  <Sparkles className="w-5 h-5 text-white" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-white font-extrabold text-base tracking-tight leading-none truncate">Mana Community</p>
                  <p className="text-indigo-200 text-[11px] font-medium mt-1 leading-none truncate">Your neighborhood, connected</p>
                </div>
              </div>
              <Link
                to="/signup"
                className="shrink-0 text-[11.5px] font-bold text-white bg-white/15 hover:bg-white/25 border border-white/25 px-3 py-1.5 rounded-full transition-colors backdrop-blur-sm"
              >
                Sign Up
              </Link>
            </div>

            {/* Headline */}
            <h2 className="text-white text-[20px] font-extrabold tracking-[-0.01em] leading-[25px] mb-3.5">
              Welcome back to
              <br />
              Mana Community Hub
            </h2>

            {/* Feature Pills — crisp single-line 2x2 grid */}
            <div className="grid grid-cols-2 gap-2">
              {HIGHLIGHTS.map(({ icon: Icon, shortTitle }, i) => (
                <div
                  key={i}
                  className="flex items-center gap-1.5 h-8 bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/20 rounded-xl px-2.5 shadow-xs transition-all min-w-0"
                >
                  <Icon className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  <span className="text-white text-[10.5px] font-semibold truncate leading-tight">
                    {shortTitle}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Form area — flex-1 so it fills remaining height, centred vertically on desktop */}
        <div className="flex-1 flex flex-col justify-center overflow-y-auto">
          <div className="w-full max-w-[460px] mx-auto px-4 sm:px-7 py-4 sm:py-7 lg:my-auto relative z-10">
            {/* Desktop-only header */}
            <div className="text-left mb-3.5 hidden lg:block">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#eef2ff] dark:bg-indigo-950/40 text-[#4f46e5] dark:text-indigo-400 text-[11px] leading-[14px] font-bold border border-[#e0e7ff] dark:border-indigo-800/40 mb-2 shadow-2xs">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Secure Resident Login</span>
              </div>
              <h1 className="text-[24px] leading-[30px] font-extrabold text-[#0d0d2b] dark:text-foreground tracking-[-0.015em]">
                Sign In to Your Account
              </h1>
              <p className="text-[12.5px] leading-[18px] font-medium text-[#6b7094] dark:text-muted-foreground mt-1">
                Enter your registered email or 10-digit mobile number
              </p>
            </div>

            {/* Event Context Notification */}
            {eventContext && (
              <div className="mb-3 rounded-xl border border-indigo-200 bg-indigo-50 dark:border-indigo-800/50 dark:bg-indigo-950/30 p-3 flex items-start gap-2.5">
                <div className="flex-shrink-0 p-1.5 bg-indigo-100 dark:bg-indigo-900/40 rounded-lg">
                  <CalendarDays className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-bold text-indigo-800 dark:text-indigo-300">Event Registration</p>
                  <p className="text-[11px] text-indigo-600/80 dark:text-indigo-400/80 mt-0.5">
                    Sign in to continue with your event registration.
                  </p>
                </div>
              </div>
            )}

            {/* Rate Limit Banner */}
            {rateLimitState && (
              <div className="mb-3">
                <RateLimitBanner
                  secondsRemaining={rateLimitState.secondsRemaining}
                  type={rateLimitState.type}
                  initialSeconds={60}
                />
              </div>
            )}

            {/* Server Error Alert */}
            {serviceError && (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-red-200 dark:border-red-800/50 bg-red-50 dark:bg-red-950/30 p-3 animate-in fade-in slide-in-from-top-2 duration-300"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 p-1.5 bg-red-100 dark:bg-red-900/40 rounded-lg">
                    <ServerCrash className="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xs font-bold text-red-800 dark:text-red-300 mb-0.5">Service Unavailable</h3>
                    <p className="text-[11px] text-red-600/80 dark:text-red-400/80 leading-relaxed mb-2">
                      We're unable to connect to the server right now.
                    </p>
                    <button
                      type="button"
                      onClick={handleRetry}
                      disabled={retrying}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-all disabled:opacity-60 cursor-pointer border-none shadow-xs"
                    >
                      <RefreshCw className={`w-3 h-3 ${retrying ? "animate-spin" : ""}`} aria-hidden="true" />
                      {retrying ? "Checking…" : "Retry Connection"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Form Card */}
            <div className="bg-white dark:bg-card/95 backdrop-blur-sm rounded-2xl shadow-[0_20px_30px_-6px_rgba(30,27,75,0.08),0_4px_10px_-2px_rgba(30,27,75,0.04)] border border-[#e2e8f0] dark:border-border/80 p-5 sm:p-7">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 sm:space-y-[18px]" noValidate>
                {/* Identifier */}
                <div>
                  <label
                    htmlFor="identifier"
                    className="block text-[12px] leading-[16px] font-bold text-[#334155] dark:text-foreground/80 mb-2 uppercase tracking-[0.04em]"
                  >
                    Email or Mobile Number
                  </label>
                  <div className="relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6b7094] dark:text-muted-foreground pointer-events-none">
                      <Mail className="w-[18px] h-[18px]" aria-hidden="true" />
                    </div>
                    <input
                      id="identifier"
                      type="text"
                      inputMode="email"
                      autoComplete="username"
                      aria-invalid={Boolean(errors.identifier)}
                      aria-describedby={errors.identifier ? "identifier-error" : undefined}
                      {...register("identifier", { validate: validateIdentifier })}
                      className={`h-[56px] w-full pl-12 pr-4 bg-[#f8fafc] dark:bg-[var(--mana-bg-input)] border rounded-xl placeholder:text-[#94a3b8] placeholder:font-normal focus:ring-4 outline-none transition-all text-[13.5px] sm:text-[15px] font-medium text-[#0d0d2b] dark:text-foreground shadow-[0_1px_2px_0_rgba(15,23,42,0.05)] ${
                        errors.identifier
                          ? "border-[#dc2626] focus:border-[#dc2626] focus:ring-[#dc2626]/15"
                          : "border-[#e2e8f0] dark:border-border focus:border-[#4f46e5] focus:ring-[#4f46e5]/14"
                      }`}
                      placeholder="name@example.com or 9876543210"
                    />
                  </div>
                  {errors.identifier && (
                    <p id="identifier-error" role="alert" className="text-[#dc2626] dark:text-destructive text-xs mt-1.5 font-medium">
                      {errors.identifier.message}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="password"
                      className="block text-[12px] leading-[16px] font-bold text-[#334155] dark:text-foreground/80 uppercase tracking-[0.04em]"
                    >
                      Password
                    </label>
                    <Link
                      to="/forgot-password"
                      className="text-[12px] leading-[16px] text-[#4f46e5] dark:text-primary hover:opacity-80 font-bold transition-colors"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6b7094] dark:text-muted-foreground pointer-events-none">
                      <Lock className="w-[18px] h-[18px]" aria-hidden="true" />
                    </div>
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? "password-error" : undefined}
                      {...register("password", { required: "Password is required" })}
                      className={`h-[56px] w-full pl-12 pr-14 bg-[#f8fafc] dark:bg-[var(--mana-bg-input)] border rounded-xl placeholder:text-[#94a3b8] placeholder:font-normal focus:ring-4 outline-none transition-all text-[13.5px] sm:text-[15px] font-medium text-[#0d0d2b] dark:text-foreground shadow-[0_1px_2px_0_rgba(15,23,42,0.05)] ${
                        errors.password
                          ? "border-[#dc2626] focus:border-[#dc2626] focus:ring-[#dc2626]/15"
                          : "border-[#e2e8f0] dark:border-border focus:border-[#4f46e5] focus:ring-[#4f46e5]/14"
                      }`}
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#6b7094] hover:bg-slate-200/60 dark:hover:bg-muted transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-[18px] h-[18px]" aria-hidden="true" /> : <Eye className="w-[18px] h-[18px]" aria-hidden="true" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p id="password-error" role="alert" className="text-[#dc2626] dark:text-destructive text-xs mt-1.5 font-medium">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                {/* Remember Me */}
                <div className="flex items-center">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      {...register("rememberMe")}
                      className="peer sr-only"
                    />
                    <span className="flex h-4 w-4 items-center justify-center rounded-[4px] border border-[#e2e8f0] dark:border-border bg-[#f8fafc] dark:bg-[var(--mana-bg-input)] transition-colors peer-checked:border-[#4f46e5] peer-checked:bg-[#4f46e5] peer-focus-visible:ring-4 peer-focus-visible:ring-[#4f46e5]/20 peer-checked:[&_svg]:opacity-100">
                      <Check className="h-3 w-3 text-white stroke-[3] opacity-0 transition-opacity" aria-hidden="true" />
                    </span>
                    <span className="text-[14px] leading-[20px] text-[#6b7094] dark:text-muted-foreground font-medium">Remember this device</span>
                  </label>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  id="login-submit-btn"
                  disabled={isSubmitting || isLimited}
                  className="w-full h-[56px] flex items-center justify-center py-3 px-4 bg-gradient-to-r from-[#4f46e5] to-[#4338ca] hover:opacity-95 active:scale-[0.99] text-white font-bold text-[16px] leading-[22px] rounded-xl shadow-[0_8px_18px_-3px_rgba(79,70,229,0.32)] transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              {/* Switch to Signup */}
              <div className="mt-4 pt-3.5 border-t border-[#e2e8f0] dark:border-border text-center">
                <p className="text-[12px] leading-[16px] font-medium text-[#6b7094] dark:text-muted-foreground">
                  Don't have an account?{" "}
                  <Link to="/signup" className="text-[#4f46e5] dark:text-primary hover:opacity-80 font-bold transition-colors">
                    Create an account
                  </Link>
                </p>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="mt-3 text-center">
              <p className="text-[10.5px] leading-[15px] font-medium text-[#6b7094] dark:text-muted-foreground/75">
                Protected by 256-bit encryption • Terms •{" "}
                <button
                  type="button"
                  onClick={() => setShowPrivacyModal(true)}
                  className="text-[#4f46e5] dark:text-primary hover:underline font-bold cursor-pointer inline-flex items-center gap-0.5"
                >
                  <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                  <span>Privacy Notice</span>
                </button>
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="border-t border-[#e2e8f0] dark:border-border px-4 sm:px-6 h-[42px] flex items-center justify-between text-[#6b7094] dark:text-muted-foreground text-[11px] bg-[#f4f7ff] dark:bg-background/50 shrink-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span className="hidden sm:inline font-medium">Official Mana Community Resident Network</span>
            <span className="sm:hidden font-semibold">Mana Community</span>
          </div>
          <button
            type="button"
            onClick={() => setShowPrivacyModal(true)}
            className="flex items-center gap-1 text-primary hover:text-primary/80 font-bold transition-colors cursor-pointer"
          >
            <Lock className="w-3 h-3" aria-hidden="true" />
            <span>Privacy Note</span>
          </button>
        </footer>
      </main>

      <PrivacyPolicyModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />
    </div>
  );
}
