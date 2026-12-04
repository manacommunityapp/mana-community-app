import { useState, useEffect } from "react";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Loader2,
  BookOpen,
} from "lucide-react";
import { toast } from "sonner";
import type { AcademyInstructor, AcademyProgram, AcademyAdminStats } from "../../../types/academy";
import { academyApi } from "../../../services/academy/academyApi";
import { resolveImageUrl } from "../../../utils/imageUrlUtils";
import { AuthenticatedImage } from "../commons/AuthenticatedImage";

export function AcademyAdminHub() {
  const [instructors, setInstructors] = useState<AcademyInstructor[]>([]);
  const [pendingInstructors, setPendingInstructors] = useState<AcademyInstructor[]>([]);
  const [pendingPrograms, setPendingPrograms] = useState<AcademyProgram[]>([]);
  const [stats, setStats] = useState<AcademyAdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [historyModal, setHistoryModal] = useState<{ name: string; rows: Array<{ id: number; previous_status?: string; new_status: string; reason?: string; changed_at: string }> } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [instrs, pendingInstr, pendingProgs, adminStats] = await Promise.all([
        academyApi.getInstructors("APPROVED"),
        academyApi.getPendingInstructors(),
        academyApi.getPendingPrograms(),
        academyApi.getAdminStats(),
      ]);
      setInstructors(instrs);
      setPendingInstructors(pendingInstr);
      setPendingPrograms(pendingProgs);
      setStats(adminStats);
    } catch (err: any) {
      toast.error("Failed to load admin data: " + (err?.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleInstructorDecision = async (id: string, status: "APPROVED" | "REJECTED") => {
    setBusyId(`instr-${id}`);
    try {
      await academyApi.updateInstructorStatus(id, status, status === "REJECTED" ? rejectReasons[id] : undefined);
      toast.success(
        status === "APPROVED"
          ? "Instructor application APPROVED and verified badge granted."
          : "Instructor application declined."
      );
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Could not update instructor status");
    } finally {
      setBusyId(null);
    }
  };

  const handleViewHistory = async (instr: AcademyInstructor) => {
    try {
      const rows = await academyApi.getInstructorHistory(instr.id);
      setHistoryModal({ name: instr.fullName, rows });
    } catch (err: any) {
      toast.error(err?.message || "Could not load approval history");
    }
  };

  const handleProgramDecision = async (id: string, approved: boolean) => {
    setBusyId(`prog-${id}`);
    try {
      await academyApi.updateProgramApproval(id, approved);
      toast.success(approved ? "Program published for registration." : "Program closed.");
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Could not update program approval");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* ── ADMIN HERO BANNER ── */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 rounded-3xl p-6 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black uppercase mb-2 border border-emerald-500/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            Academy Governance
          </div>
          <h2 className="text-xl sm:text-2xl font-black">
            Community Academy Administration
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Moderate course offerings, verify resident instructors, and maintain learning quality.
          </p>
        </div>
      </div>

      {/* ── METRICS OVERVIEW ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-center">
          <span className="text-[10px] font-black uppercase text-slate-400 block">Total Programs</span>
          <span className="text-2xl font-black text-slate-900 dark:text-white">{stats?.totalPrograms ?? 0}</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-center">
          <span className="text-[10px] font-black uppercase text-slate-400 block">Active Learners</span>
          <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{stats?.totalEnrollments ?? 0}</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-center">
          <span className="text-[10px] font-black uppercase text-slate-400 block">Verified Instructors</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{stats?.totalResidentFaculty ?? instructors.length}</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-center">
          <span className="text-[10px] font-black uppercase text-slate-400 block">Certificates Issued</span>
          <span className="text-2xl font-black text-amber-500">{stats?.totalCertificatesIssued ?? 0}</span>
        </div>
      </div>

      {/* ── PENDING INSTRUCTOR APPLICATIONS ── */}
      {pendingInstructors.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
            Pending Instructor Applications ({pendingInstructors.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingInstructors.map((instr) => (
              <div
                key={instr.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-amber-200 dark:border-amber-900/50 p-5 shadow-xs space-y-3"
              >
                <div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">{instr.fullName}</h4>
                  <p className="text-xs text-slate-500">
                    {instr.profession} {instr.flatNumber ? `• Flat ${instr.flatNumber}` : ""}
                  </p>
                  {instr.skills && <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1">{instr.skills}</p>}
                  {instr.bio && <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{instr.bio}</p>}
                </div>
                <input
                  placeholder="Optional rejection reason / note..."
                  value={rejectReasons[instr.id] ?? ""}
                  onChange={(e) => setRejectReasons((p) => ({ ...p, [instr.id]: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleInstructorDecision(instr.id, "APPROVED")}
                    disabled={busyId === `instr-${instr.id}`}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    onClick={() => handleInstructorDecision(instr.id, "REJECTED")}
                    disabled={busyId === `instr-${instr.id}`}
                    className="flex-1 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-black flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button
                    onClick={() => handleViewHistory(instr)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
                  >
                    History
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── PENDING PROGRAMS ── */}
      {pendingPrograms.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            Pending Program Approvals ({pendingPrograms.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingPrograms.map((prog) => (
              <div
                key={prog.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3"
              >
                <div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">{prog.title}</h4>
                  <p className="text-xs text-slate-500">
                    By {prog.instructorName} • {prog.categoryName || prog.categoryId}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleProgramDecision(prog.id, true)}
                    disabled={busyId === `prog-${prog.id}`}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                  >
                    Approve Program
                  </button>
                  <button
                    onClick={() => handleProgramDecision(prog.id, false)}
                    disabled={busyId === `prog-${prog.id}`}
                    className="flex-1 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-black cursor-pointer disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── VERIFIED INSTRUCTOR ROSTER ── */}
      <div className="space-y-3">
        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
          Verified Community Instructor Roster
        </h3>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
            <p className="text-xs font-semibold">Loading instructors...</p>
          </div>
        ) : instructors.length === 0 ? (
          <div className="p-8 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
            No approved community instructors yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {instructors.map((instr) => (
              <div
                key={instr.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    {instr.profilePicUrl ? (
                      <AuthenticatedImage
                        src={resolveImageUrl(instr.profilePicUrl)}
                        alt={instr.fullName}
                        className="w-12 h-12 rounded-2xl object-cover border-2 border-indigo-500 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-black text-lg flex items-center justify-center shrink-0">
                        {instr.fullName[0]}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">
                        {instr.fullName}
                      </h4>
                      <p className="text-xs text-slate-500 truncate">{instr.profession}</p>
                      <span className="text-[10px] text-slate-400">
                        {instr.tower || "Resident"} {instr.flatNumber ? `• Flat ${instr.flatNumber}` : ""}
                      </span>
                    </div>
                  </div>

                  {instr.bio && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {instr.bio}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1">
                    {instr.skills?.split(",").map((sk, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-400"
                      >
                        {sk.trim()}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase">
                    ✓ {instr.status}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleViewHistory(instr)}
                      className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Audit Log
                    </button>
                    <div className="text-right text-xs font-bold text-amber-500">
                      ★ {Number(instr.averageRating ?? 5).toFixed(1)} ({instr.reviewCount} reviews)
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {historyModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 max-w-md w-full shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-black text-sm">Approval Audit History — {historyModal.name}</h4>
              <button onClick={() => setHistoryModal(null)} className="text-xs font-bold text-slate-400">Close</button>
            </div>
            {historyModal.rows.length === 0 ? (
              <p className="text-xs text-slate-500">No approval transitions recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {historyModal.rows.map((r) => (
                  <div key={r.id} className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 text-xs space-y-0.5">
                    <div className="font-bold">{r.previous_status || "NEW"} → {r.new_status}</div>
                    {r.reason && <div className="text-slate-600 dark:text-slate-300">Note: {r.reason}</div>}
                    <div className="text-[10px] text-slate-400">{new Date(r.changed_at).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
