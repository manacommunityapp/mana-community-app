import { useState, useEffect } from "react";
import { useHrmOrg } from "../../../contexts/HrmOrgContext";
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  UserX,
  ScanFace,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Filter,
  RefreshCw,
  Zap,
  SlidersHorizontal,
  ChevronRight,
  TrendingDown
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { hrmService } from "../../../services/hrm/hrmService";
import { showError, showSuccess } from "../../../utils/ToastUtils";
import type { AiTimeGuardAnomaly, TimeGuardStats } from "../../../types/hrm";

export function AiTimeGuardDashboard() {
  const { activeOrgId: orgId } = useHrmOrg();
  const [anomalies, setAnomalies] = useState<AiTimeGuardAnomaly[]>([]);
  const [stats, setStats] = useState<TimeGuardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterType, setFilterType] = useState<string>("ALL");
  const [filterSeverity, setFilterSeverity] = useState<string>("ALL");

  // Detail / Resolution modal
  const [selectedAnomaly, setSelectedAnomaly] = useState<AiTimeGuardAnomaly | null>(null);
  const [actionNotes, setActionNotes] = useState<string>("");

  useEffect(() => {
    loadAnomalies();
  }, [orgId]);

  const loadAnomalies = async () => {
    setLoading(true);
    try {
      if (!orgId) {
        setAnomalies([]);
        setStats(null);
      } else {
        const [list, telemetry] = await Promise.all([
          hrmService.getAiTimeGuardAnomalies(orgId),
          hrmService.getAiTimeGuardStats(orgId).catch(() => null),
        ]);
        setAnomalies(list);
        setStats(telemetry);
      }
    } catch (e) {
      setAnomalies([]);
      setStats(null);
      showError(e instanceof Error && e.message ? e.message : "Could not load attendance alerts.");
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (status: "APPROVED_EXCEPTION" | "DISMISSED") => {
    if (!selectedAnomaly || !orgId) return;
    try {
      await hrmService.resolveTimeGuardAnomaly(
        orgId,
        selectedAnomaly.id,
        status,
        actionNotes || (status === "APPROVED_EXCEPTION" ? "Approved exception by HR Admin" : "Dismissed as false positive"),
      );
      showSuccess(`Anomaly marked as ${status.replace("_", " ").toLowerCase()}.`);
      setSelectedAnomaly(null);
      setActionNotes("");
      await loadAnomalies();
    } catch (e) {
      showError(e instanceof Error && e.message ? e.message : "Could not save the decision.");
    }
  };

  const filtered = anomalies.filter((a) => {
    const matchType = filterType === "ALL" || a.type === filterType;
    const matchSev = filterSeverity === "ALL" || a.severity === filterSeverity;
    return matchType && matchSev;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold tracking-tight">Attendance alerts</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Alerts raised by attendance kiosk checks, for review before payroll
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadAnomalies} disabled={loading} className="text-xs">
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-xs border-rose-200 dark:border-rose-900/50">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Critical Fraud Alerts</CardDescription>
            <CardTitle className="text-2xl font-bold text-rose-600 flex items-center justify-between">
              <span>{stats?.criticalOpenCount ?? anomalies.filter((a) => a.severity === "CRITICAL" && a.status === "FLAGGED").length}</span>
              <ShieldAlert className="w-5 h-5 text-rose-600" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Open buddy-punch, spoof &amp; geo-jump alerts ({stats?.geoJumps ?? anomalies.filter((a) => a.type === "GEO_JUMP").length} geo-jumps)
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Anti-Spoof Triggers</CardDescription>
            <CardTitle className="text-2xl font-bold text-amber-600 flex items-center justify-between">
              <span>{stats?.livenessFailures ?? anomalies.filter((a) => a.type === "FACE_LIVENESS_FAILED").length}</span>
              <ScanFace className="w-5 h-5 text-amber-600" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Blocked photo prints &amp; screen replay attempts
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Quota Exceeded Flags</CardDescription>
            <CardTitle className="text-2xl font-bold text-blue-600 flex items-center justify-between">
              <span>{stats?.quotaExceededCount ?? anomalies.filter((a) => a.type === "AGENCY_QUOTA_EXCEEDED").length}</span>
              <SlidersHorizontal className="w-5 h-5 text-blue-600" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Prevented contractor over-deployment ({stats?.offShiftAttempts ?? anomalies.filter((a) => a.type === "OFF_SHIFT_ATTEMPT").length} off-shift)
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-medium">Payroll Loss Prevented</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600 flex items-center justify-between">
              <span>₹{Number(stats?.estimatedLossPrevented ?? anomalies.filter((a) => a.status !== "APPROVED_EXCEPTION").reduce((sum, a) => sum + (a.estimatedLossAmount ?? 0), 0)).toLocaleString("en-IN", { maximumFractionDigits: 0 })}</span>
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Computed from flagged violations &amp; blocked ghost shifts
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-muted/40 rounded-xl border">
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <span className="text-xs font-semibold">Filters:</span>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-44 text-xs h-8 bg-background">
              <SelectValue placeholder="All Anomaly Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Anomaly Types</SelectItem>
              <SelectItem value="BUDDY_PUNCH_SUSPECTED">Buddy Punch Suspected</SelectItem>
              <SelectItem value="GEO_JUMP">Geo-Jump (Impossible Speed)</SelectItem>
              <SelectItem value="FACE_LIVENESS_FAILED">Anti-Spoof Liveness Fail</SelectItem>
              <SelectItem value="AGENCY_QUOTA_EXCEEDED">Agency Quota Exceeded</SelectItem>
              <SelectItem value="OFF_SHIFT_ATTEMPT">Off-Shift Clock Attempt</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterSeverity} onValueChange={setFilterSeverity}>
            <SelectTrigger className="w-36 text-xs h-8 bg-background">
              <SelectValue placeholder="All Severities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Severities</SelectItem>
              <SelectItem value="CRITICAL">Critical</SelectItem>
              <SelectItem value="WARNING">Warning</SelectItem>
              <SelectItem value="INFO">Info</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <span className="text-xs text-muted-foreground">{filtered.length} Anomaly Events Recorded</span>
      </div>

      {/* Anomalies Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="text-xs">
                <TableHead>Severity</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Person / Role</TableHead>
                <TableHead>Location & Time</TableHead>
                <TableHead>Forensic Anomaly Details</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((item) => (
                <TableRow key={item.id} className="text-xs">
                  <TableCell>
                    <Badge
                      className={
                        item.severity === "CRITICAL"
                          ? "bg-rose-500 text-white"
                          : item.severity === "WARNING"
                          ? "bg-amber-500 text-white"
                          : "bg-blue-500 text-white"
                      }
                    >
                      {item.severity}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-semibold text-foreground">
                    {item.type.replace(/_/g, " ")}
                  </TableCell>
                  <TableCell>
                    <div>
                      <span className="font-bold block">{item.personName}</span>
                      <span className="text-muted-foreground text-[11px]">
                        {item.personRole} {item.agencyName ? `• ${item.agencyName}` : ""}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-1 text-muted-foreground">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>{item.gateLocation}</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground block">{item.timestamp}</span>
                  </TableCell>
                  <TableCell className="max-w-md">
                    <p className="text-slate-700 dark:text-slate-300 line-clamp-2">{item.description}</p>
                    {item.confidenceScore && (
                      <span className="text-[10px] font-mono text-muted-foreground block mt-0.5">
                        Match Confidence: {(item.confidenceScore * 100).toFixed(1)}%
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        item.status === "FLAGGED"
                          ? "bg-rose-50 text-rose-700 border-rose-300"
                          : item.status === "INVESTIGATING"
                          ? "bg-amber-50 text-amber-700 border-amber-300"
                          : "bg-emerald-50 text-emerald-700 border-emerald-300"
                      }
                    >
                      {item.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => setSelectedAnomaly(item)}
                    >
                      Review
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Review Modal */}
      <Dialog open={!!selectedAnomaly} onOpenChange={() => setSelectedAnomaly(null)}>
        {selectedAnomaly && (
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center space-x-2">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <span>Review Attendance Anomaly: {selectedAnomaly.id}</span>
              </DialogTitle>
            </DialogHeader>

            <div className="py-4 space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Target Person:</span>
                  <span className="font-bold">{selectedAnomaly.personName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Role / Vendor:</span>
                  <span>{selectedAnomaly.personRole} {selectedAnomaly.agencyName ? `(${selectedAnomaly.agencyName})` : ""}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Location & Time:</span>
                  <span>{selectedAnomaly.gateLocation} • {selectedAnomaly.timestamp}</span>
                </div>
              </div>

              <div>
                <Label className="text-xs font-semibold">Forensic Description</Label>
                <p className="mt-1 p-2.5 bg-muted/50 rounded-md border text-muted-foreground">
                  {selectedAnomaly.description}
                </p>
              </div>

              <div>
                <Label className="text-xs font-semibold">Resolution Notes / Action Taken</Label>
                <Input
                  placeholder="Enter reason for approval or disciplinary notice..."
                  value={actionNotes}
                  onChange={(e) => setActionNotes(e.target.value)}
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <DialogFooter className="space-x-2">
              <Button
                variant="outline"
                className="text-rose-600 border-rose-300 hover:bg-rose-50"
                onClick={() => handleResolve("DISMISSED")}
              >
                Dismiss / Reject Punch
              </Button>
              <Button
                className="bg-emerald-600 hover:bg-emerald-500 text-white"
                onClick={() => handleResolve("APPROVED_EXCEPTION")}
              >
                Approve as Legitimate Exception
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
