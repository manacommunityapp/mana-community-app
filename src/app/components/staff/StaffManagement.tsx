import { useState, useEffect, useCallback } from "react";
import { Users, Shield, Calendar, Plus, X, Loader2, Trash2, BarChart3, CheckCircle, XCircle, Clock } from "lucide-react";
import {
  WEEKDAYS, staffAccessRuleService, staffLeaveService,
  type StaffAccessRule, type StaffLeave, type Weekday,
} from "../../../services/security/securityService";
import { apiClient } from "../../../services/common/apiClient";

type TabKey = "access-rules" | "leaves" | "attendance";

export function StaffManagement() {
  const [tab, setTab] = useState<TabKey>("access-rules");

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: "access-rules", label: "Access Rules", icon: <Shield className="w-4 h-4" /> },
    { key: "leaves", label: "Leave Management", icon: <Calendar className="w-4 h-4" /> },
    { key: "attendance", label: "Attendance", icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Users className="w-6 h-6 text-blue-600" /> Staff Management
        </h1>
        <p className="text-slate-500 text-sm mt-0.5">Manage staff access rules and leave records</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === t.key ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === "access-rules" && <StaffAccessRulesTab />}
      {tab === "leaves" && <StaffLeavesTab />}
      {tab === "attendance" && <StaffAttendanceTab />}
    </div>
  );
}

// ── Access Rules ──────────────────────────────────────────────────────────────

const dayName = (day: Weekday) => day.charAt(0) + day.slice(1).toLowerCase();
const errorText = (error: unknown) => (error instanceof Error && error.message ? error.message : "Please try again.");

function StaffAccessRulesTab() {
  const [staffId, setStaffId] = useState("");
  const [rules, setRules] = useState<StaffAccessRule[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ allowedFrom: "08:00", allowedUntil: "20:00" });
  const [days, setDays] = useState<Weekday[]>([...WEEKDAYS]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const load = useCallback(async () => {
    if (!staffId) return;
    setLoading(true);
    setLoadError("");
    try {
      const found = await staffAccessRuleService.getRules(Number(staffId));
      setRules([...found].sort((a, b) => WEEKDAYS.indexOf(a.dayOfWeek) - WEEKDAYS.indexOf(b.dayOfWeek)));
    } catch (error) {
      // An empty list means "no time limit", so a failure must not look like one.
      setRules([]);
      setLoadError(errorText(error));
    } finally { setLoading(false); }
  }, [staffId]);

  useEffect(() => { load(); }, [load]);

  const toggleDay = (day: Weekday) =>
    setDays((picked) => (picked.includes(day) ? picked.filter((d) => d !== day) : [...picked, day]));

  // Both times are HH:mm, so they compare as text.
  const timesValid = form.allowedFrom !== "" && form.allowedFrom < form.allowedUntil;

  const save = async () => {
    if (!staffId) return;
    setSaving(true);
    setSaveError("");
    // The server keeps one rule per day. Days that fail stay picked, so Save retries only those.
    const failed: Weekday[] = [];
    let reason = "";
    for (const dayOfWeek of WEEKDAYS.filter((day) => days.includes(day))) {
      try {
        await staffAccessRuleService.setRule({ staffId: Number(staffId), dayOfWeek, ...form });
      } catch (error) {
        failed.push(dayOfWeek);
        reason = errorText(error);
      }
    }
    if (failed.length > 0) {
      setDays(failed);
      setSaveError(`Not saved for ${failed.map(dayName).join(", ")}: ${reason}`);
    } else {
      setDays([...WEEKDAYS]);
      setShowForm(false);
    }
    setSaving(false);
    load();
  };

  const del = async (id: number) => {
    if (!confirm("Delete this access rule?")) return;
    try { await staffAccessRuleService.deleteRule(id); load(); } catch { alert("Failed."); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3 flex-wrap">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Staff ID</label>
          <input value={staffId} onChange={(e) => setStaffId(e.target.value)}
            placeholder="Enter staff ID to load rules"
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-48" />
        </div>
        <button onClick={load} disabled={!staffId}
          className="px-4 py-2 bg-slate-100 text-slate-700 text-sm rounded-lg hover:bg-slate-200 disabled:opacity-50">Load</button>
        <button onClick={() => { setSaveError(""); setShowForm(true); }} disabled={!staffId}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 ml-auto">
          <Plus className="w-4 h-4" /> Add Rule
        </button>
      </div>

      {showForm && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <h4 className="font-medium text-slate-900">Set gate hours</h4>
          <fieldset>
            <legend className="block text-sm font-medium text-slate-700 mb-1">Days *</legend>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => (
                <label key={day}
                  className={`flex items-center gap-1.5 px-3 py-1.5 border rounded-lg text-sm cursor-pointer ${
                    days.includes(day) ? "bg-blue-50 border-blue-300 text-blue-700" : "bg-white border-slate-200 text-slate-600"
                  }`}>
                  <input type="checkbox" checked={days.includes(day)} onChange={() => toggleDay(day)} />
                  {dayName(day)}
                </label>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Existing hours for these days are replaced. Days without a rule have no time limit.
            </p>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rule-from" className="block text-sm font-medium text-slate-700 mb-1">Allowed From *</label>
              <input id="rule-from" type="time" value={form.allowedFrom} onChange={(e) => setForm({ ...form, allowedFrom: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label htmlFor="rule-until" className="block text-sm font-medium text-slate-700 mb-1">Allowed Until *</label>
              <input id="rule-until" type="time" value={form.allowedUntil} onChange={(e) => setForm({ ...form, allowedUntil: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          {!timesValid && <p role="alert" className="text-sm text-red-600">The start time must be earlier than the end time.</p>}
          {saveError && <p role="alert" className="text-sm text-red-600">{saveError}</p>}
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowForm(false)}
              className="px-4 py-2 border border-slate-200 text-slate-700 text-sm rounded-lg hover:bg-slate-50">Cancel</button>
            <button onClick={save} disabled={saving || days.length === 0 || !timesValid}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin inline" /> : "Save"}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
      ) : loadError ? (
        <p role="alert" className="text-center py-10 text-red-600">Could not load access rules. {loadError}</p>
      ) : rules.length === 0 ? (
        <div className="text-center py-10 text-slate-400">
          <Shield className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p>{staffId ? "No access rules: this staff member can enter at any time" : "Enter a staff ID above to load rules"}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {["Day", "Time Window", ""].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rules.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-700">{dayName(r.dayOfWeek)}</td>
                  <td className="px-4 py-3 font-mono text-slate-700">{r.allowedFrom.slice(0, 5)} – {r.allowedUntil.slice(0, 5)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => del(r.id)} aria-label={`Delete rule for ${dayName(r.dayOfWeek)}`} className="p-1.5 rounded hover:bg-red-50">
                      <Trash2 className="w-3.5 h-3.5 text-red-500" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Leave Management ──────────────────────────────────────────────────────────

function StaffLeavesTab() {
  const [staffId, setStaffId] = useState("");
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [leaves, setLeaves] = useState<StaffLeave[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ leaveDate: new Date().toISOString().slice(0, 10), leaveType: "FULL_DAY", reason: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!staffId) return;
    setLoading(true);
    try { setLeaves(await staffLeaveService.getLeaves(Number(staffId), month)); } catch { setLeaves([]); }
    finally { setLoading(false); }
  }, [staffId, month]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!staffId) return;
    setSaving(true);
    try {
      await staffLeaveService.markLeave({
        staffId: Number(staffId),
        leaveDate: form.leaveDate,
        leaveType: form.leaveType || undefined,
        reason: form.reason || undefined,
      });
      setShowForm(false);
      load();
    } catch { alert("Failed to mark leave."); }
    finally { setSaving(false); }
  };

  const cancel = async (id: number) => {
    if (!confirm("Cancel this leave?")) return;
    try { await staffLeaveService.cancelLeave(id); load(); } catch { alert("Failed."); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3 flex-wrap">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Staff ID</label>
          <input value={staffId} onChange={(e) => setStaffId(e.target.value)}
            placeholder="Enter staff ID"
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-40" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Month</label>
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <button onClick={load} disabled={!staffId}
          className="px-4 py-2 bg-slate-100 text-slate-700 text-sm rounded-lg hover:bg-slate-200 disabled:opacity-50">Load</button>
        <button onClick={() => setShowForm(true)} disabled={!staffId}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 ml-auto">
          <Plus className="w-4 h-4" /> Mark Leave
        </button>
      </div>

      {showForm && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <h4 className="font-medium text-slate-900">Mark Leave</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Leave Date *</label>
              <input type="date" value={form.leaveDate} onChange={(e) => setForm({ ...form, leaveDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Leave Type</label>
              <select value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                <option value="FULL_DAY">Full Day</option>
                <option value="HALF_DAY">Half Day</option>
                <option value="SICK_LEAVE">Sick Leave</option>
                <option value="CASUAL_LEAVE">Casual Leave</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
              <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Optional reason"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowForm(false)}
              className="px-4 py-2 border border-slate-200 text-slate-700 text-sm rounded-lg hover:bg-slate-50">Cancel</button>
            <button onClick={save} disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin inline" /> : "Save"}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
      ) : leaves.length === 0 ? (
        <div className="text-center py-10 text-slate-400">
          <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p>{staffId ? "No leaves recorded this month" : "Enter a staff ID above"}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {["Date", "Type", "Reason", "Status", ""].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaves.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{l.leaveDate}</td>
                  <td className="px-4 py-3 text-slate-600">{l.leaveType ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-500">{l.reason ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                      l.status === "APPROVED" ? "bg-emerald-50 border-emerald-200 text-emerald-700" :
                      l.status === "CANCELLED" ? "bg-red-50 border-red-200 text-red-700" :
                      "bg-amber-50 border-amber-200 text-amber-700"
                    }`}>{l.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    {l.status !== "CANCELLED" && (
                      <button onClick={() => cancel(l.id)} className="p-1.5 rounded hover:bg-red-50" title="Cancel Leave">
                        <X className="w-3.5 h-3.5 text-red-500" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Staff Attendance Tab ──────────────────────────────────────────────────────

interface AttendanceRecord {
  id: number;
  staffId: string;
  staffName: string;
  date: string;
  scheduledShift: string;
  status: "PRESENT" | "ABSENT" | "LATE" | "HALF_DAY" | "ON_LEAVE";
  checkInTime?: string;
  checkOutTime?: string;
}

function StaffAttendanceTab() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.get<AttendanceRecord[]>(`/staff/attendance?date=${date}`);
      setRecords(data);
    } catch {
      setError("Failed to load attendance data");
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => { load(); }, [load]);

  const attStatusConfig: Record<AttendanceRecord["status"], { label: string; icon: React.ReactNode; bg: string; text: string }> = {
    PRESENT: { label: "Present", icon: <CheckCircle className="w-3.5 h-3.5" />, bg: "bg-emerald-50 border-emerald-200", text: "text-emerald-700" },
    ABSENT: { label: "Absent", icon: <XCircle className="w-3.5 h-3.5" />, bg: "bg-red-50 border-red-200", text: "text-red-700" },
    LATE: { label: "Late", icon: <Clock className="w-3.5 h-3.5" />, bg: "bg-amber-50 border-amber-200", text: "text-amber-700" },
    HALF_DAY: { label: "Half Day", icon: <Clock className="w-3.5 h-3.5" />, bg: "bg-blue-50 border-blue-200", text: "text-blue-700" },
    ON_LEAVE: { label: "On Leave", icon: <Calendar className="w-3.5 h-3.5" />, bg: "bg-slate-50 border-slate-200", text: "text-slate-500" },
  };

  const summary = {
    present: records.filter(r => r.status === "PRESENT").length,
    absent: records.filter(r => r.status === "ABSENT").length,
    late: records.filter(r => r.status === "LATE").length,
    onLeave: records.filter(r => r.status === "ON_LEAVE").length,
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <input type="date" value={date} onChange={e => setDate(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        <button onClick={load} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Load</button>
      </div>

      {!loading && records.length > 0 && (
        <div className="grid grid-cols-4 gap-3">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-emerald-700">{summary.present}</p>
            <p className="text-xs text-emerald-600">Present</p>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-red-700">{summary.absent}</p>
            <p className="text-xs text-red-600">Absent</p>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-amber-700">{summary.late}</p>
            <p className="text-xs text-amber-600">Late</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-slate-600">{summary.onLeave}</p>
            <p className="text-xs text-slate-500">On Leave</p>
          </div>
        </div>
      )}

      {error && <p className="text-red-600 text-sm">{error}</p>}
      {loading ? (
        <div className="flex items-center justify-center h-32"><Loader2 className="w-6 h-6 animate-spin text-blue-500" /></div>
      ) : records.length === 0 && !error ? (
        <div className="text-center py-12 text-slate-400 bg-white rounded-xl border border-slate-200">
          No attendance records for this date.
        </div>
      ) : !loading && records.length > 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Staff</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">ID</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Scheduled Shift</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Check In</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Check Out</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map(r => {
                const sc = attStatusConfig[r.status];
                return (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{r.staffName}</td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs">{r.staffId}</td>
                    <td className="px-4 py-3 text-slate-600">{r.scheduledShift}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded border ${sc.bg} ${sc.text}`}>
                        {sc.icon} {sc.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 text-xs">{r.checkInTime ? new Date(r.checkInTime).toLocaleTimeString() : "—"}</td>
                    <td className="px-4 py-3 text-slate-600 text-xs">{r.checkOutTime ? new Date(r.checkOutTime).toLocaleTimeString() : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
