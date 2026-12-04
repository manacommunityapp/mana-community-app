import { useState, useEffect } from "react";
import {
  Calendar,
  PlusCircle,
  Sparkles,
  UserCheck,
  Award,
  Loader2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  AcademyProgram,
  AcademyRosterItem,
  AcademyCategory,
  AcademyInstructor,
} from "../../../types/academy";
import { academyApi } from "../../../services/academy/academyApi";
import { CreateProgramModal } from "./CreateProgramModal";

export function InstructorHubView() {
  const [myPrograms, setMyPrograms] = useState<AcademyProgram[]>([]);
  const [categories, setCategories] = useState<AcademyCategory[]>([]);
  const [instructorProfile, setInstructorProfile] = useState<AcademyInstructor | null>(null);
  const [totalLearners, setTotalLearners] = useState(0);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Roster / Attendance State
  const [selectedProgramForRoster, setSelectedProgramForRoster] = useState<AcademyProgram | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [rosterEnrollments, setRosterEnrollments] = useState<AcademyRosterItem[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [issuingCerts, setIssuingCerts] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cats, dash, profile] = await Promise.all([
        academyApi.getCategories(),
        academyApi.getTeachingDashboard(),
        academyApi.getMyInstructorProfile(),
      ]);
      setCategories(cats);
      setMyPrograms(dash.hostedPrograms || []);
      setTotalLearners(dash.totalStudents ?? 0);
      setInstructorProfile(profile);
    } catch (err: any) {
      toast.error("Failed to load instructor programs: " + (err?.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenRoster = async (prog: AcademyProgram, sessionIdOverride?: string) => {
    setSelectedProgramForRoster(prog);
    const targetSessionId = sessionIdOverride ?? prog.sessions?.[0]?.id ?? "";
    setSelectedSessionId(targetSessionId);
    setLoadingRoster(true);
    try {
      const roster = await academyApi.getProgramRoster(prog.id, targetSessionId || undefined);
      setRosterEnrollments(roster);
    } catch (err: any) {
      setRosterEnrollments([]);
      toast.error(err?.message || "Could not load program roster");
    } finally {
      setLoadingRoster(false);
    }
  };

  const handleToggleAttendance = async (enrollmentId: string) => {
    setTogglingId(enrollmentId);
    try {
      const updated = await academyApi.toggleAttendeeAttendance(enrollmentId, selectedSessionId || undefined);
      setRosterEnrollments((prev) =>
        prev.map((row) => (row.enrollmentId === enrollmentId ? updated : row))
      );
      toast.success(updated.checkedInToday ? "Attendance marked: PRESENT" : "Attendance updated: ABSENT");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update attendance");
    } finally {
      setTogglingId(null);
    }
  };

  const handleIssueCertificates = async (prog: AcademyProgram) => {
    setIssuingCerts(true);
    try {
      const certs = await academyApi.issueProgramCertificates(prog.id);
      toast.success(`Issued ${certs.length} verified certificate(s) for attended learners.`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to issue certificates");
    } finally {
      setIssuingCerts(false);
    }
  };

  const avgRating = instructorProfile?.averageRating ?? 5.0;

  return (
    <div className="space-y-5">
      {/* ── INSTRUCTOR HERO BANNER ── */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-black uppercase mb-2 border border-indigo-500/30">
            <Sparkles className="w-3.5 h-3.5" />
            Instructor Dashboard
          </div>
          <h2 className="text-xl sm:text-2xl font-black">
            Teaching &amp; Knowledge Hub
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Manage your community courses, verify attendance, and issue completion certificates.
          </p>
        </div>

        <button
          onClick={() => setCreateModalOpen(true)}
          className="px-5 py-2.5 rounded-2xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          Create New Program
        </button>
      </div>

      {/* ── STATS BAR ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-center">
          <span className="text-[10px] font-black uppercase text-slate-400 block">Total Programs</span>
          <span className="text-2xl font-black text-slate-900 dark:text-white">{myPrograms.length}</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-center">
          <span className="text-[10px] font-black uppercase text-slate-400 block">Total Learners</span>
          <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{totalLearners}</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-center">
          <span className="text-[10px] font-black uppercase text-slate-400 block">Average Rating</span>
          <span className="text-2xl font-black text-amber-500">★ {Number(avgRating).toFixed(1)}</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-center">
          <span className="text-[10px] font-black uppercase text-slate-400 block">Instructor Status</span>
          <span className="text-xs font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full inline-block mt-1">
            {instructorProfile?.status || "ACTIVE"}
          </span>
        </div>
      </div>

      {/* ── MY PROGRAMS LIST ── */}
      <div className="space-y-3">
        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
          My Active &amp; Upcoming Programs
        </h3>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
            <p className="text-xs font-semibold">Loading your programs...</p>
          </div>
        ) : myPrograms.length === 0 ? (
          <div className="p-8 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
            You haven't created any programs yet. Click "Create New Program" to host your first workshop.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myPrograms.map((p) => (
              <div
                key={p.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase border border-indigo-200 dark:border-indigo-800">
                      {p.learningType.replace("_", " ")}
                    </span>
                    <span className="text-xs font-black text-emerald-600">
                      {p.enrolledCount} / {p.capacity} Enrolled
                    </span>
                  </div>

                  <h4 className="text-base font-black text-slate-900 dark:text-white line-clamp-1">
                    {p.title}
                  </h4>

                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {p.startDate} • {p.startTime}
                    </span>
                    <span>•</span>
                    <span>{p.location || "Clubhouse Hall"}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleOpenRoster(p)}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Roster &amp; Attendance
                  </button>

                  <span className="text-xs font-mono font-bold text-slate-400">
                    {p.sessions?.length || 1} Session(s)
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── ATTENDANCE & ROSTER MODAL ── */}
      {selectedProgramForRoster && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 max-w-lg w-full shadow-2xl space-y-4 text-slate-900 dark:text-white animate-in zoom-in-95 duration-150 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between shrink-0">
              <div>
                <h4 className="font-extrabold text-base">Class Attendance Roster</h4>
                <p className="text-xs text-slate-500">{selectedProgramForRoster.title}</p>
              </div>
              <button
                onClick={() => setSelectedProgramForRoster(null)}
                className="text-slate-400 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/50 flex items-center justify-between text-xs gap-2 flex-wrap">
              <div className="flex flex-col gap-1">
                <span className="font-bold text-indigo-900 dark:text-indigo-300">
                  {selectedProgramForRoster.startDate} • {rosterEnrollments.length} Confirmed Learners
                </span>
                {(selectedProgramForRoster.sessions?.length || 0) > 0 && (
                  <select
                    value={selectedSessionId}
                    onChange={(e) => handleOpenRoster(selectedProgramForRoster, e.target.value)}
                    className="rounded-lg border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] font-semibold"
                  >
                    {(selectedProgramForRoster.sessions || []).map((s) => (
                      <option key={s.id} value={s.id}>
                        Session {s.sessionOrder}: {s.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <button
                onClick={() => handleIssueCertificates(selectedProgramForRoster)}
                disabled={issuingCerts || rosterEnrollments.length === 0}
                className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                {issuingCerts ? <Loader2 className="w-3 h-3 animate-spin" /> : <Award className="w-3 h-3" />}
                Issue Certificates
              </button>
            </div>

            {/* Real Roster List */}
            <div className="overflow-y-auto space-y-2 flex-1">
              {loadingRoster ? (
                <div className="flex items-center justify-center py-8 text-xs text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading enrolled learners...
                </div>
              ) : rosterEnrollments.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No enrolled learners in this program yet.
                </div>
              ) : (
                rosterEnrollments.map((student) => (
                  <div
                    key={student.enrollmentId}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg bg-indigo-600/10 text-indigo-600 font-bold flex items-center justify-center text-xs">
                        #{student.seatNumber}
                      </span>
                      <div>
                        <span className="font-extrabold text-slate-900 dark:text-white block">
                          {student.studentName}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {student.flatNumber && student.flatNumber !== "—" ? `Flat ${student.flatNumber} • ` : ""}
                          Attended {student.attendedCount}/{student.totalSessions}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleAttendance(student.enrollmentId)}
                      disabled={togglingId === student.enrollmentId}
                      className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer disabled:opacity-50 ${
                        student.checkedInToday
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-emerald-500 hover:text-white"
                      }`}
                    >
                      {togglingId === student.enrollmentId
                        ? "Saving..."
                        : student.checkedInToday
                        ? "✓ Present"
                        : "Mark Present"}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── CREATE PROGRAM MODAL ── */}
      {createModalOpen && (
        <CreateProgramModal
          isOpen={createModalOpen}
          categories={categories}
          onClose={() => setCreateModalOpen(false)}
          onSuccess={() => {
            loadData();
          }}
        />
      )}
    </div>
  );
}
