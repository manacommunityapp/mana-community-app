import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card, CardContent } from "./Card";
import { EmptyState } from "./EmptyState";
import { Input, Select, Textarea } from "./Input";
import { Modal } from "./Modal";
import { NotificationBanner } from "./NotificationBanner";
import { PageHeader } from "./PageHeader";
import { Spinner } from "./Spinner";
import { StatCard } from "./StatCard";

export type AcademyWorkspaceTab = "catalog" | "my-learning" | "teaching";

export interface AcademyCategoryView {
  id: string;
  name: string;
  code: string;
}

export interface AcademySessionView {
  id?: string;
  sessionOrder: number;
  title: string;
  sessionDate?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
}

export interface AcademyProgramView {
  id: string;
  instructorName: string;
  categoryId: string;
  categoryName?: string;
  title: string;
  summary?: string;
  description?: string;
  learningType: string;
  level: string;
  mode: string;
  location?: string;
  startDate?: string;
  startTime?: string;
  durationMinutes?: number;
  capacity: number;
  enrolledCount: number;
  availableSeats: number;
  isFull: boolean;
  pricingType: string;
  price: number;
  prerequisites?: string;
  targetAudience?: string;
  status: string;
  averageRating: number;
  reviewCount: number;
  sessions: AcademySessionView[];
}

export interface AcademyEnrollmentView {
  id: string;
  programId: string;
  programTitle?: string;
  status: string;
  amountPaid: number;
  seatNumber?: number;
  qrPassCode?: string;
  enrolledAt?: string;
}

export interface AcademyCertificateView {
  id: string;
  certificateNumber: string;
  programId: string;
  programTitle: string;
  instructorName: string;
  issueDate: string;
  verificationHash?: string;
  valid?: boolean;
}

export interface AcademyInstructorView {
  id: string;
  fullName: string;
  profession?: string;
  bio?: string;
  skills?: string;
  experienceYears?: number;
  tower?: string;
  flatNumber?: string;
  status: string;
  totalSessions?: number;
  totalLearners?: number;
  averageRating?: number;
}

export interface AcademyRosterItemView {
  id: string;
  enrollmentId: string;
  programId: string;
  studentName: string;
  userName: string;
  tower?: string;
  flatNumber?: string;
  seatNumber: number;
  status: string;
  paymentStatus: string;
  amount: number;
  attendedCount?: number;
  totalSessions?: number;
  checkedInToday: boolean;
}

export interface AcademyTeachingDashboardView {
  activeWorkshops: number;
  totalStudents: number;
  hostedPrograms: AcademyProgramView[];
  attendees: AcademyRosterItemView[];
  stats: {
    totalGrossRevenue: number;
    platformFeeAmount: number;
    netPayoutAmount: number;
    pendingPayout: number;
    totalLearnersTaught: number;
    activeWorkshopsCount: number;
    completedWorkshopsCount: number;
  };
}

export interface AcademyReviewView {
  id: string;
  userName: string;
  overallRating: number;
  reviewComment?: string;
  createdAt?: string;
}

export interface AcademyViewClient {
  getCategories(): Promise<AcademyCategoryView[]>;
  getPrograms(filter?: { category?: string; q?: string }): Promise<AcademyProgramView[]>;
  getProgramReviews(programId: string): Promise<AcademyReviewView[]>;
  submitReview(programId: string, payload: { overallRating: number; reviewComment?: string }): Promise<unknown>;
  getMyEnrollments(): Promise<AcademyEnrollmentView[]>;
  enrollInProgram(
    programId: string,
    payload?: { tower?: string; flatNumber?: string; paymentRef?: string; gatewayProvider?: string },
  ): Promise<unknown>;
  cancelEnrollment(programId: string): Promise<unknown>;
  getMyCertificates(): Promise<AcademyCertificateView[]>;
  verifyCertificate(hashOrNumber: string): Promise<AcademyCertificateView & { valid: boolean }>;
  getEnrollmentQrToken(enrollmentId: string): Promise<{ token: string; expiresAt: string; ttlSeconds: number }>;
  checkInWithToken(payload: { enrollmentId?: string; token: string }): Promise<{ success?: boolean; message?: string }>;
  getMyInstructorProfile(): Promise<AcademyInstructorView | null>;
  applyAsInstructor(payload: {
    fullName: string;
    profession?: string;
    skills?: string;
    experienceYears?: number;
    bio?: string;
    tower?: string;
    flatNumber?: string;
  }): Promise<AcademyInstructorView>;
  getTeachingDashboard(): Promise<AcademyTeachingDashboardView>;
  createWorkshop(payload: {
    title: string;
    categoryId?: string;
    summary?: string;
    description?: string;
    learningType?: "WORKSHOP";
    level?: "ALL_LEVELS";
    mode?: "IN_PERSON";
    location?: string;
    startDate?: string;
    startTime?: string;
    capacity: number;
    pricingType: "FREE" | "PAID";
    price: number;
  }): Promise<AcademyProgramView>;
  getProgramRoster(programId: string): Promise<AcademyRosterItemView[]>;
  toggleAttendeeAttendance(enrollmentId: string): Promise<unknown>;
  issueProgramCertificates(programId: string): Promise<unknown>;
}

export interface AcademyWorkspaceViewProps {
  api: AcademyViewClient;
  title?: string;
  description?: string;
  activeTab?: AcademyWorkspaceTab;
  onTabChange?: (tab: AcademyWorkspaceTab) => void;
  userSummary?: { fullName?: string; flatNumber?: string; block?: string };
  canTeach?: boolean;
  onOpenAdmin?: () => void;
}

function errorMessage(cause: unknown, fallback = "Something went wrong. Please try again."): string {
  return cause instanceof Error ? cause.message : fallback;
}

export function AcademyWorkspaceView({
  api,
  title = "Community Academy",
  description = "Courses, skill workshops, enrollments, certificates and resident instruction.",
  activeTab: controlledTab,
  onTabChange,
  userSummary,
  canTeach = true,
  onOpenAdmin,
}: AcademyWorkspaceViewProps) {
  const [internalTab, setInternalTab] = useState<AcademyWorkspaceTab>("catalog");
  const tab = controlledTab ?? internalTab;
  const switchTab = (next: AcademyWorkspaceTab) => {
    if (!controlledTab) setInternalTab(next);
    onTabChange?.(next);
  };

  const [categories, setCategories] = useState<AcademyCategoryView[]>([]);
  const [programs, setPrograms] = useState<AcademyProgramView[]>([]);
  const [enrollments, setEnrollments] = useState<AcademyEnrollmentView[]>([]);
  const [certificates, setCertificates] = useState<AcademyCertificateView[]>([]);
  const [instructor, setInstructor] = useState<AcademyInstructorView | null>(null);
  const [teaching, setTeaching] = useState<AcademyTeachingDashboardView | null>(null);

  const [category, setCategory] = useState("ALL");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Program detail modal
  const [selectedProgram, setSelectedProgram] = useState<AcademyProgramView | null>(null);
  const [reviews, setReviews] = useState<AcademyReviewView[]>([]);
  const [enrollTower, setEnrollTower] = useState(userSummary?.block ?? "");
  const [enrollFlat, setEnrollFlat] = useState(userSummary?.flatNumber ?? "");
  const [paymentRef, setPaymentRef] = useState("");
  const [reviewRating, setReviewRating] = useState("5");
  const [reviewComment, setReviewComment] = useState("");

  // QR check-in / verification
  const [qrPass, setQrPass] = useState<{ title: string; token: string; expiresAt: string } | null>(null);
  const [checkInEnrollmentId, setCheckInEnrollmentId] = useState("");
  const [checkInToken, setCheckInToken] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [verifiedCert, setVerifiedCert] = useState<(AcademyCertificateView & { valid: boolean }) | null>(null);

  // Instructor apply / workshop forms
  const [applyOpen, setApplyOpen] = useState(false);
  const [appName, setAppName] = useState(userSummary?.fullName ?? "");
  const [appProfession, setAppProfession] = useState("");
  const [appSkills, setAppSkills] = useState("");
  const [appExp, setAppExp] = useState("3");
  const [appBio, setAppBio] = useState("");

  const [hostOpen, setHostOpen] = useState(false);
  const [wTitle, setWTitle] = useState("");
  const [wCategoryId, setWCategoryId] = useState("");
  const [wSummary, setWSummary] = useState("");
  const [wLocation, setWLocation] = useState("Clubhouse Activity Room");
  const [wStartDate, setWStartDate] = useState("");
  const [wStartTime, setWStartTime] = useState("10:00");
  const [wCapacity, setWCapacity] = useState("20");
  const [wPrice, setWPrice] = useState("0");

  // Roster modal
  const [rosterProgram, setRosterProgram] = useState<AcademyProgramView | null>(null);
  const [roster, setRoster] = useState<AcademyRosterItemView[]>([]);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [cats, progs, myEnr, myCerts, myInstr] = await Promise.all([
        api.getCategories(),
        api.getPrograms({ category, q: query.trim() || undefined }),
        api.getMyEnrollments().catch(() => [] as AcademyEnrollmentView[]),
        api.getMyCertificates().catch(() => [] as AcademyCertificateView[]),
        canTeach ? api.getMyInstructorProfile() : Promise.resolve(null),
      ]);
      setCategories(cats);
      setPrograms(progs);
      setEnrollments(myEnr);
      setCertificates(myCerts);
      setInstructor(myInstr);
      if (cats.length && !wCategoryId) setWCategoryId(cats[0].id);
      if (myInstr && myInstr.status === "APPROVED") {
        const dash = await api.getTeachingDashboard().catch(() => null);
        setTeaching(dash);
      } else {
        setTeaching(null);
      }
    } catch (cause) {
      setError(errorMessage(cause, "Could not load Community Academy."));
    } finally {
      setLoading(false);
    }
  }, [api, canTeach, category, query, wCategoryId]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const enrolledIds = new Set(enrollments.filter((e) => e.status !== "CANCELLED").map((e) => String(e.programId)));

  async function openProgram(program: AcademyProgramView) {
    setSelectedProgram(program);
    setReviews([]);
    try {
      setReviews(await api.getProgramReviews(program.id));
    } catch {
      setReviews([]);
    }
  }

  async function handleEnroll(event: FormEvent) {
    event.preventDefault();
    if (!selectedProgram) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.enrollInProgram(selectedProgram.id, {
        tower: enrollTower.trim() || undefined,
        flatNumber: enrollFlat.trim() || undefined,
        paymentRef:
          selectedProgram.pricingType === "PAID" && selectedProgram.price > 0
            ? paymentRef.trim() || undefined
            : "FREE",
      });
      setNotice(`Enrolled in ${selectedProgram.title}.`);
      setSelectedProgram(null);
      setPaymentRef("");
      await loadWorkspace();
    } catch (cause) {
      setError(errorMessage(cause, "Enrollment could not be completed."));
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitReview(event: FormEvent) {
    event.preventDefault();
    if (!selectedProgram) return;
    setBusy(true);
    setError("");
    try {
      await api.submitReview(selectedProgram.id, {
        overallRating: Number(reviewRating),
        reviewComment: reviewComment.trim() || undefined,
      });
      setReviewComment("");
      setReviews(await api.getProgramReviews(selectedProgram.id));
      setNotice("Review submitted.");
    } catch (cause) {
      setError(errorMessage(cause, "Could not submit review."));
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelEnrollment(programId: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.cancelEnrollment(programId);
      setNotice("Enrollment cancelled.");
      await loadWorkspace();
    } catch (cause) {
      setError(errorMessage(cause, "Could not cancel enrollment."));
    } finally {
      setBusy(false);
    }
  }

  async function handleShowQr(enrollment: AcademyEnrollmentView) {
    setBusy(true);
    setError("");
    try {
      const tok = await api.getEnrollmentQrToken(enrollment.id);
      setQrPass({
        title: enrollment.programTitle || `Enrollment #${enrollment.id}`,
        token: tok.token,
        expiresAt: tok.expiresAt,
      });
    } catch (cause) {
      setError(errorMessage(cause, "Could not generate check-in pass."));
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckIn(event: FormEvent) {
    event.preventDefault();
    if (!checkInToken.trim()) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await api.checkInWithToken({
        enrollmentId: checkInEnrollmentId.trim() || undefined,
        token: checkInToken.trim(),
      });
      setNotice(res.message || "Attendance checked in.");
      setCheckInToken("");
      await loadWorkspace();
    } catch (cause) {
      setError(errorMessage(cause, "Check-in failed."));
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyCert(event: FormEvent) {
    event.preventDefault();
    if (!verifyCode.trim()) return;
    setBusy(true);
    setError("");
    try {
      setVerifiedCert(await api.verifyCertificate(verifyCode.trim()));
    } catch (cause) {
      setVerifiedCert(null);
      setError(errorMessage(cause, "Certificate could not be verified."));
    } finally {
      setBusy(false);
    }
  }

  async function handleApplyInstructor(event: FormEvent) {
    event.preventDefault();
    if (!appName.trim()) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.applyAsInstructor({
        fullName: appName.trim(),
        profession: appProfession.trim() || undefined,
        skills: appSkills.trim() || undefined,
        experienceYears: Number(appExp) || 0,
        bio: appBio.trim() || undefined,
        tower: enrollTower.trim() || undefined,
        flatNumber: enrollFlat.trim() || undefined,
      });
      setApplyOpen(false);
      setNotice("Instructor application submitted for community review.");
      await loadWorkspace();
    } catch (cause) {
      setError(errorMessage(cause, "Could not submit instructor application."));
    } finally {
      setBusy(false);
    }
  }

  async function handleHostWorkshop(event: FormEvent) {
    event.preventDefault();
    if (!wTitle.trim()) return;
    const numericPrice = Math.max(0, Number(wPrice) || 0);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.createWorkshop({
        title: wTitle.trim(),
        categoryId: wCategoryId || undefined,
        summary: wSummary.trim() || undefined,
        learningType: "WORKSHOP",
        level: "ALL_LEVELS",
        mode: "IN_PERSON",
        location: wLocation.trim() || undefined,
        startDate: wStartDate || undefined,
        startTime: wStartTime || undefined,
        capacity: Math.max(1, Number(wCapacity) || 20),
        pricingType: numericPrice > 0 ? "PAID" : "FREE",
        price: numericPrice,
      });
      setHostOpen(false);
      setWTitle("");
      setWSummary("");
      setNotice("Workshop submitted.");
      await loadWorkspace();
    } catch (cause) {
      setError(errorMessage(cause, "Could not create workshop."));
    } finally {
      setBusy(false);
    }
  }

  async function openRoster(program: AcademyProgramView) {
    setRosterProgram(program);
    setBusy(true);
    setError("");
    try {
      setRoster(await api.getProgramRoster(program.id));
    } catch (cause) {
      setRoster([]);
      setError(errorMessage(cause, "Could not load program roster."));
    } finally {
      setBusy(false);
    }
  }

  async function toggleAttendance(enrollmentId: string) {
    if (!rosterProgram) return;
    setBusy(true);
    setError("");
    try {
      await api.toggleAttendeeAttendance(enrollmentId);
      setRoster(await api.getProgramRoster(rosterProgram.id));
    } catch (cause) {
      setError(errorMessage(cause, "Could not update attendance."));
    } finally {
      setBusy(false);
    }
  }

  async function issueCertificates(programId: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const issued = await api.issueProgramCertificates(programId);
      setNotice(`Issued ${Array.isArray(issued) ? issued.length : 0} certificate(s).`);
      await loadWorkspace();
    } catch (cause) {
      setError(errorMessage(cause, "Could not issue certificates."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={description}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={tab === "catalog" ? "primary" : "outline"} onClick={() => switchTab("catalog")}>
              Catalog
            </Button>
            <Button size="sm" variant={tab === "my-learning" ? "primary" : "outline"} onClick={() => switchTab("my-learning")}>
              My Learning ({enrollments.filter((e) => e.status !== "CANCELLED").length})
            </Button>
            {canTeach ? (
              <Button size="sm" variant={tab === "teaching" ? "primary" : "outline"} onClick={() => switchTab("teaching")}>
                Teaching
              </Button>
            ) : null}
            {onOpenAdmin ? (
              <Button size="sm" variant="outline" onClick={onOpenAdmin}>
                Admin Governance
              </Button>
            ) : null}
            <Button size="sm" variant="outline" disabled={loading} onClick={() => void loadWorkspace()}>
              Refresh
            </Button>
          </div>
        }
      />

      {error ? <NotificationBanner variant="error" onDismiss={() => setError("")}>{error}</NotificationBanner> : null}
      {notice ? <NotificationBanner variant="success" onDismiss={() => setNotice("")}>{notice}</NotificationBanner> : null}

      {loading ? <Spinner label="Loading Community Academy" /> : null}

      {!loading && tab === "catalog" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Input
              aria-label="Search programs"
              placeholder="Search workshops, skills, instructors…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="max-w-xs"
            />
            <Select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className="max-w-xs">
              <option value="ALL">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.code || cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
          </div>

          {programs.length === 0 ? (
            <EmptyState
              title="No academy programs found"
              description="Try another category or check back when instructors publish new workshops."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {programs.map((program) => {
                const enrolled = enrolledIds.has(String(program.id));
                return (
                  <Card key={program.id}>
                    <CardContent className="flex h-full flex-col justify-between gap-3 p-5">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant={program.pricingType === "PAID" && program.price > 0 ? "warning" : "success"}>
                            {program.pricingType === "PAID" && program.price > 0 ? `₹${program.price}` : "Free"}
                          </Badge>
                          <Badge variant="default">{program.mode}</Badge>
                        </div>
                        <h3 className="font-semibold text-base">{program.title}</h3>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          By {program.instructorName} · {program.learningType} · {program.level}
                        </p>
                        {program.summary ? <p className="text-sm text-[var(--muted-foreground)]">{program.summary}</p> : null}
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {program.availableSeats} / {program.capacity} seats left · ★ {program.averageRating?.toFixed?.(1) ?? "0.0"} ({program.reviewCount})
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2">
                        <Badge variant={enrolled ? "success" : "default"}>{enrolled ? "Enrolled" : program.status}</Badge>
                        <Button size="sm" variant={enrolled ? "outline" : "primary"} onClick={() => void openProgram(program)}>
                          {enrolled ? "Details & Reviews" : "View & Enroll"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {!loading && tab === "my-learning" ? (
        <div className="space-y-5">
          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="font-semibold">Active Enrollments</h2>
              {enrollments.length === 0 ? (
                <p className="text-sm text-[var(--muted-foreground)]">You have not enrolled in any academy programs yet.</p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {enrollments.map((enr) => (
                    <div key={enr.id} className="rounded-lg border border-[var(--border)] p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">{enr.programTitle || `Program #${enr.programId}`}</span>
                        <Badge variant={enr.status === "CANCELLED" ? "danger" : "success"}>{enr.status}</Badge>
                      </div>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        Seat #{enr.seatNumber ?? "—"} · Paid ₹{enr.amountPaid ?? 0}
                      </p>
                      {enr.status !== "CANCELLED" ? (
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button size="sm" variant="outline" disabled={busy} onClick={() => void handleShowQr(enr)}>
                            Check-in Pass
                          </Button>
                          <Button size="sm" variant="danger" disabled={busy} onClick={() => void handleCancelEnrollment(enr.programId)}>
                            Cancel
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="font-semibold">Quick Attendance Check-in</h2>
              <form onSubmit={handleCheckIn} className="flex flex-wrap gap-2">
                <Input
                  placeholder="Enrollment ID (optional)"
                  value={checkInEnrollmentId}
                  onChange={(e) => setCheckInEnrollmentId(e.target.value)}
                  className="max-w-xs"
                />
                <Input
                  placeholder="Session QR / Check-in Token"
                  value={checkInToken}
                  onChange={(e) => setCheckInToken(e.target.value)}
                  className="max-w-xs"
                />
                <Button type="submit" size="sm" disabled={busy || !checkInToken.trim()}>
                  Check In
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="font-semibold">My Certificates ({certificates.length})</h2>
              {certificates.length === 0 ? (
                <p className="text-sm text-[var(--muted-foreground)]">Certificates appear here once issued by instructors.</p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {certificates.map((cert) => (
                    <div key={cert.id} className="rounded-lg border border-[var(--border)] p-4 space-y-1">
                      <div className="font-medium">{cert.programTitle}</div>
                      <div className="text-xs text-[var(--muted-foreground)]">
                        #{cert.certificateNumber} · Instructor {cert.instructorName} · Issued {cert.issueDate}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <form onSubmit={handleVerifyCert} className="flex flex-wrap gap-2 pt-2">
                <Input
                  placeholder="Verify certificate number or hash"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  className="max-w-sm"
                />
                <Button type="submit" size="sm" variant="outline" disabled={busy || !verifyCode.trim()}>
                  Verify Certificate
                </Button>
              </form>
              {verifiedCert ? (
                <NotificationBanner variant={verifiedCert.valid ? "success" : "warning"}>
                  {verifiedCert.valid
                    ? `Valid certificate #${verifiedCert.certificateNumber} for ${verifiedCert.programTitle} (${verifiedCert.instructorName}).`
                    : "Certificate record is invalid or revoked."}
                </NotificationBanner>
              ) : null}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {!loading && tab === "teaching" && canTeach ? (
        <div className="space-y-5">
          {!instructor ? (
            <EmptyState
              title="Become a Community Academy Instructor"
              description="Share your skills, coach neighbors, or host community workshops."
              action={<Button onClick={() => setApplyOpen(true)}>Apply as Instructor</Button>}
            />
          ) : instructor.status !== "APPROVED" ? (
            <Card>
              <CardContent className="space-y-2 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">Instructor Application</h2>
                  <Badge variant={instructor.status === "REJECTED" ? "danger" : "warning"}>{instructor.status}</Badge>
                </div>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Applicant: {instructor.fullName} {instructor.profession ? `(${instructor.profession})` : ""}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="grid flex-1 gap-3 sm:grid-cols-3">
                  <StatCard label="Active Workshops" value={String(teaching?.activeWorkshops ?? 0)} />
                  <StatCard label="Total Students" value={String(teaching?.totalStudents ?? 0)} />
                  <StatCard label="Net Payout" value={`₹${teaching?.stats?.netPayoutAmount ?? 0}`} />
                </div>
                <Button onClick={() => setHostOpen(true)}>Host Workshop</Button>
              </div>

              <Card>
                <CardContent className="space-y-3 p-5">
                  <h2 className="font-semibold">Hosted Programs</h2>
                  {!teaching?.hostedPrograms?.length ? (
                    <p className="text-sm text-[var(--muted-foreground)]">No workshops hosted yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {teaching.hostedPrograms.map((prog) => (
                        <div key={prog.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] p-4">
                          <div>
                            <div className="font-medium">{prog.title}</div>
                            <div className="text-xs text-[var(--muted-foreground)]">
                              {prog.status} · {prog.enrolledCount}/{prog.capacity} enrolled · {prog.startDate || "Date TBD"}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => void openRoster(prog)}>
                              Roster
                            </Button>
                            <Button size="sm" variant="outline" disabled={busy} onClick={() => void issueCertificates(prog.id)}>
                              Issue Certificates
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      ) : null}

      <Modal
        open={Boolean(selectedProgram)}
        onClose={() => setSelectedProgram(null)}
        title={selectedProgram?.title || "Program details"}
        description={selectedProgram ? `By ${selectedProgram.instructorName} · ${selectedProgram.mode}` : undefined}
        size="lg"
      >
        {selectedProgram ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--muted-foreground)]">{selectedProgram.description || selectedProgram.summary || "No additional description provided."}</p>
            {selectedProgram.prerequisites ? (
              <p className="text-xs text-[var(--muted-foreground)]">Prerequisites: {selectedProgram.prerequisites}</p>
            ) : null}
            {!enrolledIds.has(String(selectedProgram.id)) ? (
              <form onSubmit={handleEnroll} className="space-y-3 rounded-lg border border-[var(--border)] p-4">
                <h3 className="font-semibold text-sm">Enroll in this program</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input placeholder="Tower / Block (optional)" value={enrollTower} onChange={(e) => setEnrollTower(e.target.value)} />
                  <Input placeholder="Flat / Unit (optional)" value={enrollFlat} onChange={(e) => setEnrollFlat(e.target.value)} />
                </div>
                {selectedProgram.pricingType === "PAID" && selectedProgram.price > 0 ? (
                  <Input
                    placeholder={`Payment reference for ₹${selectedProgram.price}`}
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                  />
                ) : null}
                <Button type="submit" disabled={busy || selectedProgram.isFull}>
                  {selectedProgram.isFull ? "Program Full" : busy ? "Enrolling…" : "Confirm Enrollment"}
                </Button>
              </form>
            ) : null}

            <div className="space-y-2">
              <h3 className="font-semibold text-sm">Reviews ({reviews.length})</h3>
              {reviews.map((rev) => (
                <div key={rev.id} className="rounded border border-[var(--border)] p-2.5 text-sm">
                  <span className="font-medium">{rev.userName}</span> · ★ {rev.overallRating}
                  {rev.reviewComment ? <p className="text-xs text-[var(--muted-foreground)] mt-1">{rev.reviewComment}</p> : null}
                </div>
              ))}
              <form onSubmit={handleSubmitReview} className="flex flex-wrap gap-2 pt-2">
                <Select value={reviewRating} onChange={(e) => setReviewRating(e.target.value)} className="w-24">
                  <option value="5">★ 5</option>
                  <option value="4">★ 4</option>
                  <option value="3">★ 3</option>
                  <option value="2">★ 2</option>
                  <option value="1">★ 1</option>
                </Select>
                <Input placeholder="Write a review comment" value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} className="flex-1" />
                <Button type="submit" size="sm" variant="outline" disabled={busy}>
                  Post Review
                </Button>
              </form>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal open={Boolean(qrPass)} onClose={() => setQrPass(null)} title={qrPass?.title || "Check-in Pass"} size="sm">
        {qrPass ? (
          <div className="space-y-3 text-center">
            <p className="text-xs text-[var(--muted-foreground)]">Show or enter this temporary check-in token:</p>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)] p-4 font-mono text-base font-bold break-all">
              {qrPass.token}
            </div>
            <p className="text-xs text-[var(--muted-foreground)]">Expires at {qrPass.expiresAt}</p>
          </div>
        ) : null}
      </Modal>

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title="Apply as Academy Instructor" size="md">
        <form onSubmit={handleApplyInstructor} className="space-y-3">
          <Input required placeholder="Full name" value={appName} onChange={(e) => setAppName(e.target.value)} />
          <Input placeholder="Profession or role" value={appProfession} onChange={(e) => setAppProfession(e.target.value)} />
          <Input placeholder="Skills / topics (comma separated)" value={appSkills} onChange={(e) => setAppSkills(e.target.value)} />
          <Input type="number" min="0" placeholder="Years of experience" value={appExp} onChange={(e) => setAppExp(e.target.value)} />
          <Textarea placeholder="Short bio and teaching background" value={appBio} onChange={(e) => setAppBio(e.target.value)} />
          <Button type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit Application"}</Button>
        </form>
      </Modal>

      <Modal open={hostOpen} onClose={() => setHostOpen(false)} title="Host a Workshop" size="md">
        <form onSubmit={handleHostWorkshop} className="space-y-3">
          <Input required placeholder="Workshop title" value={wTitle} onChange={(e) => setWTitle(e.target.value)} />
          <Textarea placeholder="Summary / what learners will build" value={wSummary} onChange={(e) => setWSummary(e.target.value)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input type="date" value={wStartDate} onChange={(e) => setWStartDate(e.target.value)} />
            <Input type="time" value={wStartTime} onChange={(e) => setWStartTime(e.target.value)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input placeholder="Location" value={wLocation} onChange={(e) => setWLocation(e.target.value)} />
            <Input type="number" min="1" placeholder="Capacity" value={wCapacity} onChange={(e) => setWCapacity(e.target.value)} />
            <Input type="number" min="0" placeholder="Price (0 for free)" value={wPrice} onChange={(e) => setWPrice(e.target.value)} />
          </div>
          <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create Workshop"}</Button>
        </form>
      </Modal>

      <Modal
        open={Boolean(rosterProgram)}
        onClose={() => setRosterProgram(null)}
        title={rosterProgram ? `Roster: ${rosterProgram.title}` : "Roster"}
        size="lg"
      >
        <div className="space-y-2">
          {roster.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">No enrolled learners yet.</p>
          ) : (
            roster.map((item) => (
              <div key={item.enrollmentId} className="flex items-center justify-between gap-3 rounded border border-[var(--border)] p-3 text-sm">
                <div>
                  <div className="font-medium">{item.studentName || item.userName}</div>
                  <div className="text-xs text-[var(--muted-foreground)]">
                    Seat #{item.seatNumber} · {item.tower || ""} {item.flatNumber || ""} · Attended {item.attendedCount ?? 0}/{item.totalSessions ?? 0}
                  </div>
                </div>
                <Button size="sm" variant={item.checkedInToday ? "primary" : "outline"} disabled={busy} onClick={() => void toggleAttendance(item.enrollmentId)}>
                  {item.checkedInToday ? "Present" : "Mark Present"}
                </Button>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}

export interface AcademyGovernanceClient {
  getAdminStats(): Promise<{
    totalPrograms: number;
    activePrograms: number;
    totalResidentFaculty: number;
    totalEnrollments: number;
    totalCertificatesIssued: number;
    pendingInstructorApplications: number;
    pendingProgramApprovals: number;
  }>;
  getPendingInstructors(): Promise<AcademyInstructorView[]>;
  updateInstructorStatus(id: string, status: "APPROVED" | "REJECTED", reason?: string): Promise<unknown>;
  getInstructorHistory(id: string): Promise<Array<{ id: number; previous_status?: string; new_status: string; reason?: string; changed_at: string }>>;
  getPendingPrograms(): Promise<AcademyProgramView[]>;
  updateProgramApproval(id: string, approved: boolean): Promise<unknown>;
}

export function AcademyGovernanceView({
  api,
  title = "Community Academy Governance",
  description = "Review instructor applications and approve community academy programs.",
}: {
  api: AcademyGovernanceClient;
  title?: string;
  description?: string;
}) {
  const [stats, setStats] = useState<Awaited<ReturnType<AcademyGovernanceClient["getAdminStats"]>> | null>(null);
  const [instructors, setInstructors] = useState<AcademyInstructorView[]>([]);
  const [programs, setPrograms] = useState<AcademyProgramView[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [historyTitle, setHistoryTitle] = useState("");
  const [historyRows, setHistoryRows] = useState<Array<{ id: number; previous_status?: string; new_status: string; reason?: string; changed_at: string }>>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [s, inst, prog] = await Promise.all([
        api.getAdminStats(),
        api.getPendingInstructors(),
        api.getPendingPrograms(),
      ]);
      setStats(s);
      setInstructors(inst);
      setPrograms(prog);
    } catch (cause) {
      setError(errorMessage(cause, "Could not load Academy governance data."));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleInstructorDecision(id: string, status: "APPROVED" | "REJECTED") {
    const reason = reasons[id]?.trim();
    if (status === "REJECTED" && !reason) {
      setError("Enter a rejection reason before rejecting an instructor application.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.updateInstructorStatus(id, status, reason);
      setNotice(`Instructor ${status.toLowerCase()}.`);
      await load();
    } catch (cause) {
      setError(errorMessage(cause, "Could not update instructor status."));
    } finally {
      setBusy(false);
    }
  }

  async function handleViewHistory(inst: AcademyInstructorView) {
    setHistoryTitle(`History: ${inst.fullName}`);
    setHistoryOpen(true);
    try {
      setHistoryRows(await api.getInstructorHistory(inst.id));
    } catch (cause) {
      setHistoryRows([]);
      setError(errorMessage(cause, "Could not load instructor history."));
    }
  }

  async function handleProgramDecision(id: string, approved: boolean) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.updateProgramApproval(id, approved);
      setNotice(approved ? "Program approved." : "Program rejected.");
      await load();
    } catch (cause) {
      setError(errorMessage(cause, "Could not update program approval."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={description}
        actions={<Button size="sm" variant="outline" disabled={loading} onClick={() => void load()}>Refresh</Button>}
      />
      {error ? <NotificationBanner variant="error" onDismiss={() => setError("")}>{error}</NotificationBanner> : null}
      {notice ? <NotificationBanner variant="success" onDismiss={() => setNotice("")}>{notice}</NotificationBanner> : null}
      {loading ? <Spinner label="Loading Academy governance" /> : null}

      {!loading && stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total Programs" value={String(stats.totalPrograms)} />
          <StatCard label="Resident Faculty" value={String(stats.totalResidentFaculty)} />
          <StatCard label="Enrollments" value={String(stats.totalEnrollments)} />
          <StatCard label="Pending Reviews" value={String(stats.pendingInstructorApplications + stats.pendingProgramApprovals)} />
        </div>
      ) : null}

      {!loading ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="font-semibold">Pending Instructor Applications ({instructors.length})</h2>
              {instructors.length === 0 ? (
                <p className="text-sm text-[var(--muted-foreground)]">No pending instructor applications.</p>
              ) : (
                instructors.map((inst) => (
                  <div key={inst.id} className="space-y-2 rounded-lg border border-[var(--border)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-medium">{inst.fullName}</div>
                        <div className="text-xs text-[var(--muted-foreground)]">{inst.profession || "Resident Instructor"} · {inst.skills || "General"}</div>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => void handleViewHistory(inst)}>History</Button>
                    </div>
                    <Input
                      placeholder="Rejection reason (required if rejecting)"
                      value={reasons[inst.id] ?? ""}
                      onChange={(e) => setReasons((prev) => ({ ...prev, [inst.id]: e.target.value }))}
                    />
                    <div className="flex gap-2">
                      <Button size="sm" disabled={busy} onClick={() => void handleInstructorDecision(inst.id, "APPROVED")}>Approve</Button>
                      <Button size="sm" variant="danger" disabled={busy} onClick={() => void handleInstructorDecision(inst.id, "REJECTED")}>Reject</Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="font-semibold">Pending Program Approvals ({programs.length})</h2>
              {programs.length === 0 ? (
                <p className="text-sm text-[var(--muted-foreground)]">No pending program approvals.</p>
              ) : (
                programs.map((prog) => (
                  <div key={prog.id} className="space-y-2 rounded-lg border border-[var(--border)] p-4">
                    <div className="font-medium">{prog.title}</div>
                    <div className="text-xs text-[var(--muted-foreground)]">
                      By {prog.instructorName} · {prog.learningType} · Capacity {prog.capacity} · {prog.pricingType === "PAID" ? `₹${prog.price}` : "Free"}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" disabled={busy} onClick={() => void handleProgramDecision(prog.id, true)}>Approve</Button>
                      <Button size="sm" variant="danger" disabled={busy} onClick={() => void handleProgramDecision(prog.id, false)}>Reject</Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title={historyTitle} size="md">
        <div className="space-y-2">
          {historyRows.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">No status transitions recorded.</p>
          ) : (
            historyRows.map((row) => (
              <div key={row.id} className="rounded border border-[var(--border)] p-3 text-sm">
                <div className="font-medium">{row.previous_status ? `${row.previous_status} → ${row.new_status}` : row.new_status}</div>
                {row.reason ? <div className="text-xs text-[var(--muted-foreground)]">Reason: {row.reason}</div> : null}
                <div className="text-xs text-[var(--muted-foreground)]">{row.changed_at}</div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
