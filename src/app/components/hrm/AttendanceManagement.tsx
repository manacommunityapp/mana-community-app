import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useHrmOrg } from "../../../contexts/HrmOrgContext";
import {
  Clock,
  UserCheck,
  UserX,
  CalendarOff,
  Timer,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Pencil,
  ScanFace,
  ShieldAlert,
  ListOrdered,
  FileSpreadsheet,
  MapPin,
  Trash2,
  Plus,
} from "lucide-react";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { hrmService } from "../../../services/hrm/hrmService";
import { showError, showSuccess } from "../../../utils/ToastUtils";
import type { AttendanceSummary, AttendanceCorrectionRequest, AttendanceZone } from "../../../types/hrm";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { AiTimeGuardDashboard } from "./AiTimeGuardDashboard";

interface AttendanceRow {
  id: number;
  employeeId: number;
  employeeName?: string;
  employeeCode?: string;
  attendanceDate: string;
  firstCheckIn?: string;
  lastCheckOut?: string;
  totalWorkMinutes: number;
  attendanceStatus: string;
  overtimeMinutes?: number;
  overtimeApproved?: boolean;
}

const STATUS_BADGE: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  PRESENT: "default",
  ABSENT: "destructive",
  HALF_DAY: "secondary",
  ON_LEAVE: "outline",
  HOLIDAY: "outline",
  WEEK_OFF: "outline",
};

export function AttendanceManagement() {
  const navigate = useNavigate();
  const { activeOrgId: orgId } = useHrmOrg();
  const [viewTab, setViewTab] = useState<"roster" | "timeguard">("roster");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [correctOpen, setCorrectOpen] = useState(false);
  const [correctingId, setCorrectingId] = useState<number | null>(null);
  const [correction, setCorrection] = useState<AttendanceCorrectionRequest>({ reason: "" });
  const [savingCorrection, setSavingCorrection] = useState(false);

  // Geofence Zone Manager (Circle + Polygon)
  const [zonesOpen, setZonesOpen] = useState(false);
  const [zones, setZones] = useState<AttendanceZone[]>([]);
  const [zoneForm, setZoneForm] = useState({
    zoneName: "",
    zoneType: "CIRCLE" as "CIRCLE" | "POLYGON",
    latitude: "",
    longitude: "",
    radiusMeters: "250",
    polygonText: "",
  });
  const [savingZone, setSavingZone] = useState(false);

  useEffect(() => {
    if (orgId) loadData();
  }, [orgId, date, page]);

  async function loadData() {
    if (!orgId) return;
    setLoading(true);
    try {
      const [summaryData, reportData] = await Promise.all([
        hrmService.getAttendanceSummary(orgId, date),
        hrmService.getAttendanceReport(orgId, { date, page, size: 20 }),
      ]);
      setSummary(summaryData);
      setRows(reportData.content);
      setTotalPages(reportData.totalPages);
    } catch (err: any) {
      showError(err.message || "Failed to load attendance");
    } finally {
      setLoading(false);
    }
  }

  function openCorrect(id: number) {
    setCorrectingId(id);
    setCorrection({ reason: "" });
    setCorrectOpen(true);
  }

  async function handleCorrect() {
    if (!orgId || !correctingId || !correction.reason.trim()) return;
    setSavingCorrection(true);
    try {
      await hrmService.correctAttendance(orgId, correctingId, correction);
      showSuccess("Attendance corrected");
      setCorrectOpen(false);
      await loadData();
    } catch (err: any) {
      showError(err.message || "Failed to correct attendance");
    } finally {
      setSavingCorrection(false);
    }
  }

  const handleExportPayroll = async (formatType: string) => {
    if (!orgId) return;
    const selectedDate = new Date(date + "T00:00:00");
    const from = format(startOfMonth(selectedDate), "yyyy-MM-dd");
    const to = format(endOfMonth(selectedDate), "yyyy-MM-dd");
    const formatParam = (
      formatType === "KEKA" || formatType === "GREYTHR" || formatType === "TALLY"
        ? formatType
        : "MUSTER_ROLL_FORM_D"
    ) as "KEKA" | "GREYTHR" | "TALLY" | "MUSTER_ROLL_FORM_D";

    try {
      const blob = await hrmService.exportAttendanceCsv(orgId, from, to, formatParam);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `attendance_${formatParam.toLowerCase()}_${from}_to_${to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showSuccess(`Exported full-month ${formatParam.replace(/_/g, " ")} report (${from} to ${to}).`);
    } catch (err: any) {
      showError(err?.message || "Failed to export attendance report.");
    }
  };

  async function openZonesModal() {
    if (!orgId) return;
    setZonesOpen(true);
    try {
      setZones(await hrmService.getAttendanceZones(orgId));
    } catch {
      setZones([]);
    }
  }

  async function handleAddZone() {
    if (!orgId || !zoneForm.zoneName.trim()) return;
    setSavingZone(true);
    try {
      if (zoneForm.zoneType === "POLYGON") {
        const vertices = zoneForm.polygonText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => line.split(",").map((v) => Number(v.trim())))
          .filter((pair) => pair.length >= 2 && !Number.isNaN(pair[0]) && !Number.isNaN(pair[1]));
        await hrmService.createAttendanceZone({
          organizationId: orgId,
          zoneName: zoneForm.zoneName,
          zoneType: "POLYGON",
          polygonVertices: vertices,
        });
      } else {
        await hrmService.createAttendanceZone({
          organizationId: orgId,
          zoneName: zoneForm.zoneName,
          zoneType: "CIRCLE",
          latitude: Number(zoneForm.latitude),
          longitude: Number(zoneForm.longitude),
          radiusMeters: Number(zoneForm.radiusMeters) || 250,
        });
      }
      showSuccess("Geofence zone added.");
      setZoneForm({ zoneName: "", zoneType: "CIRCLE", latitude: "", longitude: "", radiusMeters: "250", polygonText: "" });
      setZones(await hrmService.getAttendanceZones(orgId));
    } catch (err: any) {
      showError(err?.message || "Could not create geofence zone.");
    } finally {
      setSavingZone(false);
    }
  }

  async function handleDeleteZone(zoneId: number) {
    if (!orgId) return;
    try {
      await hrmService.deleteAttendanceZone(zoneId);
      setZones(await hrmService.getAttendanceZones(orgId));
      showSuccess("Geofence zone removed.");
    } catch (err: any) {
      showError(err?.message || "Failed to remove zone.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-foreground">Attendance & TimeGuard</h1>
            <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-300">
              AI Face Kiosk Integrated
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">Daily attendance logs, shift timings, and AI TimeGuard anomaly detection</p>
        </div>

        <div className="flex items-center space-x-2">
          <Button
            size="sm"
            onClick={() => navigate("/access/kiosk")}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <ScanFace className="w-4 h-4 mr-1.5" />
            Launch Face Kiosk Mode
          </Button>

          {viewTab === "roster" && (
            <>
              <Button size="sm" variant="outline" onClick={openZonesModal} className="h-9 text-xs">
                <MapPin className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
                Geofence Zones
              </Button>
              <Input
                id="attendance-date"
                type="date"
                value={date}
                onChange={(e) => { setDate(e.target.value); setPage(0); }}
                className="w-auto h-9"
              />
              <Select onValueChange={handleExportPayroll}>
                <SelectTrigger className="w-48 h-9 text-xs bg-background">
                  <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                  <SelectValue placeholder="Export Month CSV" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="KEKA">Keka Full Month (.csv)</SelectItem>
                  <SelectItem value="GREYTHR">greytHR Swipes (.csv)</SelectItem>
                  <SelectItem value="TALLY">Tally / Darwinbox (.csv)</SelectItem>
                  <SelectItem value="MUSTER_ROLL_FORM_D">Govt Form D Muster Roll (.csv)</SelectItem>
                </SelectContent>
              </Select>
            </>
          )}
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex border-b space-x-4 text-sm font-medium">
        <button
          onClick={() => setViewTab("roster")}
          className={`pb-2 border-b-2 transition-colors flex items-center space-x-1.5 ${
            viewTab === "roster"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <ListOrdered className="w-4 h-4" />
          <span>Attendance Roster</span>
        </button>

        <button
          onClick={() => setViewTab("timeguard")}
          className={`pb-2 border-b-2 transition-colors flex items-center space-x-1.5 ${
            viewTab === "timeguard"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <ShieldAlert className="w-4 h-4 text-purple-600" />
          <span>AI TimeGuard (Fraud & Anomalies)</span>
        </button>
      </div>

      {viewTab === "timeguard" ? (
        <AiTimeGuardDashboard />
      ) : (
        <>
          {summary && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-4 flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-green-50 flex items-center justify-center">
                    <UserCheck className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-xl font-bold">{summary.totalPresent}</p>
                    <p className="text-xs text-muted-foreground">Present</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-red-50 flex items-center justify-center">
                    <UserX className="h-5 w-5 text-red-500" />
                  </div>
                  <div>
                    <p className="text-xl font-bold">{summary.totalAbsent}</p>
                    <p className="text-xs text-muted-foreground">Absent</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-amber-50 flex items-center justify-center">
                    <CalendarOff className="h-5 w-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-xl font-bold">{summary.totalLeave}</p>
                    <p className="text-xs text-muted-foreground">On Leave</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-blue-50 flex items-center justify-center">
                    <Timer className="h-5 w-5 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-xl font-bold">{summary.totalHalfDay}</p>
                    <p className="text-xs text-muted-foreground">Half Day</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

      <Card>
        <CardContent className="pt-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Clock className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No attendance records for this date</p>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Check In</TableHead>
                      <TableHead>Check Out</TableHead>
                      <TableHead>Work Hours</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>OT</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <div>
                            <p className="text-sm font-medium">{r.employeeName || "—"}</p>
                            <p className="text-xs text-muted-foreground">{r.employeeCode || ""}</p>
                          </div>
                        </TableCell>
                        <TableCell>{r.firstCheckIn || "—"}</TableCell>
                        <TableCell>{r.lastCheckOut || "—"}</TableCell>
                        <TableCell>
                          {r.totalWorkMinutes > 0
                            ? `${Math.floor(r.totalWorkMinutes / 60)}h ${r.totalWorkMinutes % 60}m`
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <Badge variant={STATUS_BADGE[r.attendanceStatus] || "outline"}>
                            {r.attendanceStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {(r.overtimeMinutes ?? 0) > 0 && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-1.5 py-0.5 bg-orange-100 text-orange-700 rounded text-xs font-medium">
                                OT: {r.overtimeMinutes}m
                              </span>
                              {!r.overtimeApproved && orgId && (
                                <button
                                  onClick={() => hrmService.approveOvertime(orgId, r.id).then(() => { showSuccess("Overtime approved"); loadData(); }).catch((e: any) => showError(e.message))}
                                  className="text-xs text-blue-600 hover:underline"
                                >
                                  Approve
                                </button>
                              )}
                              {r.overtimeApproved && (
                                <span className="text-xs text-green-600">✓</span>
                              )}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => openCorrect(r.id)} title="Correct attendance">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">Page {page + 1} of {totalPages}</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
      </>
      )}

      <Dialog open={correctOpen} onOpenChange={setCorrectOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Correct Attendance</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="corr-cin">Check-In Time</Label>
                <Input id="corr-cin" type="time" value={correction.correctedCheckIn || ""} onChange={(e) => setCorrection({ ...correction, correctedCheckIn: e.target.value || undefined })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="corr-cout">Check-Out Time</Label>
                <Input id="corr-cout" type="time" value={correction.correctedCheckOut || ""} onChange={(e) => setCorrection({ ...correction, correctedCheckOut: e.target.value || undefined })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Override Status</Label>
              <Select value={correction.correctedStatus || ""} onValueChange={(v) => setCorrection({ ...correction, correctedStatus: v || undefined })}>
                <SelectTrigger><SelectValue placeholder="Keep existing" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PRESENT">Present</SelectItem>
                  <SelectItem value="ABSENT">Absent</SelectItem>
                  <SelectItem value="LATE">Late</SelectItem>
                  <SelectItem value="HALF_DAY">Half Day</SelectItem>
                  <SelectItem value="ON_LEAVE">On Leave</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="corr-reason">Reason *</Label>
              <Textarea id="corr-reason" value={correction.reason} onChange={(e) => setCorrection({ ...correction, reason: e.target.value })} placeholder="Explain the correction..." rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCorrectOpen(false)}>Cancel</Button>
            <Button onClick={handleCorrect} disabled={savingCorrection || !correction.reason.trim()}>
              {savingCorrection && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Correction
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={zonesOpen} onOpenChange={setZonesOpen}>
        <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-600" />
              <span>Multi-Site Geofence Zones (Circle &amp; Polygon)</span>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-xs">
            <div className="space-y-2 p-3 rounded-lg border bg-muted/30">
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="Zone Name (e.g. Gate A Campus)"
                  value={zoneForm.zoneName}
                  onChange={(e) => setZoneForm({ ...zoneForm, zoneName: e.target.value })}
                />
                <Select
                  value={zoneForm.zoneType}
                  onValueChange={(v: "CIRCLE" | "POLYGON") => setZoneForm({ ...zoneForm, zoneType: v })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CIRCLE">Circle Radius</SelectItem>
                    <SelectItem value="POLYGON">Custom Polygon</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {zoneForm.zoneType === "CIRCLE" ? (
                <div className="grid grid-cols-3 gap-2">
                  <Input placeholder="Latitude" type="number" step="any" value={zoneForm.latitude} onChange={(e) => setZoneForm({ ...zoneForm, latitude: e.target.value })} />
                  <Input placeholder="Longitude" type="number" step="any" value={zoneForm.longitude} onChange={(e) => setZoneForm({ ...zoneForm, longitude: e.target.value })} />
                  <Input placeholder="Radius (m)" type="number" value={zoneForm.radiusMeters} onChange={(e) => setZoneForm({ ...zoneForm, radiusMeters: e.target.value })} />
                </div>
              ) : (
                <Textarea
                  rows={3}
                  placeholder={"One lat,lng vertex per line (min 3), e.g.\n12.9700, 77.5900\n12.9750, 77.5900\n12.9750, 77.5980"}
                  value={zoneForm.polygonText}
                  onChange={(e) => setZoneForm({ ...zoneForm, polygonText: e.target.value })}
                />
              )}
              <Button size="sm" onClick={handleAddZone} disabled={savingZone || !zoneForm.zoneName.trim()}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                {savingZone ? "Adding..." : "Add Geofence Zone"}
              </Button>
            </div>

            <div className="space-y-2">
              {zones.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">
                  No custom zones defined yet (default society circular boundary applies if configured).
                </p>
              ) : (
                zones.map((z) => (
                  <div key={z.id} className="flex items-center justify-between p-2.5 rounded-lg border">
                    <div>
                      <span className="font-semibold text-sm">{z.zoneName}</span>
                      <Badge variant="outline" className="ml-2 text-[10px]">{z.zoneType}</Badge>
                      <div className="text-muted-foreground mt-0.5">
                        {z.zoneType === "CIRCLE"
                          ? `${z.latitude}, ${z.longitude} (${z.radiusMeters}m)`
                          : `Polygon vertices configured`}
                      </div>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => handleDeleteZone(z.id)}>
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
