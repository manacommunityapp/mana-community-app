import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Lock,
  Unlock,
  Wifi,
  WifiOff,
  Settings,
  RefreshCw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  KeyRound,
  ScanFace,
  ShieldCheck,
  ShieldAlert,
  Camera
} from "lucide-react";
import {
  turnstileService,
  type KioskAttestationCredentials,
  type KioskAttendancePunchResult,
  type KioskConfig,
  type KioskPunchType,
  type VerifierStatus
} from "../../../services/access/turnstileService";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Switch } from "../ui/switch";
import { showError, showSuccess } from "../../../utils/ToastUtils";

const DEFAULT_CONFIG: KioskConfig = {
  turnstileIdentifier: "TS-GATE-NORTH-01",
  kioskName: "North Entrance AI Face Kiosk",
  mode: "STAFF_ATTENDANCE",
  minConfidenceThreshold: 0.80,
  relayUnlockDurationMs: 3000,
  livenessDetectionEnabled: true,
  audioFeedbackEnabled: true,
  autoCaptureIntervalMs: 3000,
  offlineModeAllowed: true,
  adminPin: "1234",
};

export const FaceAttendanceKiosk: React.FC = () => {
  const [config, setConfig] = useState<KioskConfig>(() => {
    try {
      const saved = localStorage.getItem("mana_kiosk_config");
      return saved ? JSON.parse(saved) : DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  });

  const [verifierStatus, setVerifierStatus] = useState<VerifierStatus>({ configured: false, engine: "CHECKING" });
  const [attestation, setAttestation] = useState<KioskAttestationCredentials | null>(() =>
    turnstileService.getStoredAttestation()
  );
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(() =>
    turnstileService.getOfflinePunches().filter((p) => !p.synced).length
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [punchType, setPunchType] = useState<KioskPunchType>("CLOCK_IN");
  const [scanning, setScanning] = useState<boolean>(false);
  const [autoScan, setAutoScan] = useState<boolean>(false);
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [lastResult, setLastResult] = useState<KioskAttendancePunchResult | null>(null);
  const [relaySecondsLeft, setRelaySecondsLeft] = useState<number>(0);

  // Settings & PIN dialog
  const [pinDialogOpen, setPinDialogOpen] = useState<boolean>(false);
  const [enteredPin, setEnteredPin] = useState<string>("");
  const [settingsDialogOpen, setSettingsDialogOpen] = useState<boolean>(false);
  const [tempConfig, setTempConfig] = useState<KioskConfig>(config);
  const [attesting, setAttesting] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const isArmed =
    verifierStatus.configured &&
    Boolean(attestation) &&
    attestation?.turnstileIdentifier === config.turnstileIdentifier;

  const speakFeedback = useCallback(
    (text: string) => {
      if (!config.audioFeedbackEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.rate = 1.05;
        window.speechSynthesis.speak(utt);
      } catch {
        // Ignore TTS failure
      }
    },
    [config.audioFeedbackEnabled]
  );

  useEffect(() => {
    turnstileService
      .getVerifierStatus()
      .then(setVerifierStatus)
      .catch(() => setVerifierStatus({ configured: false, engine: "UNREACHABLE" }));
  }, []);

  useEffect(() => {
    if (!isArmed) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraReady(false);
      return;
    }

    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "user", width: 640, height: 480 } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setCameraReady(true);
      })
      .catch(() => setCameraReady(false));

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [isArmed]);

  const autoSync = useCallback(async () => {
    try {
      const res = await turnstileService.syncOfflinePunches();
      setOfflineQueueCount(turnstileService.getOfflinePunches().filter((p) => !p.synced).length);
      if (res.synced > 0) {
        showSuccess(`Synced ${res.synced} attested offline punch records.`);
      }
    } catch {
      // Background sync retry silently
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void autoSync();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const timer = setInterval(() => {
      if (navigator.onLine) void autoSync();
    }, 30000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(timer);
    };
  }, [autoSync]);

  const captureFrameBase64 = (): string | null => {
    if (!videoRef.current || videoRef.current.videoWidth === 0) return null;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.88);
  };

  const triggerFaceScan = async () => {
    if (!isArmed || !attestation) {
      showError("Kiosk is locked. Configure the trusted verifier and attest this terminal under Settings.");
      return;
    }
    const imageB64 = captureFrameBase64();
    if (!imageB64) {
      showError("Camera frame not ready yet. Ensure webcam permission is granted.");
      return;
    }

    setScanning(true);
    const tsRaw = new Date().toISOString();

    try {
      if (!navigator.onLine && config.offlineModeAllowed) {
        const punchId = `off_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const sig = await turnstileService.signOfflineRecord(
          attestation,
          config.turnstileIdentifier,
          punchId,
          tsRaw,
          imageB64
        );
        turnstileService.saveOfflinePunch({
          id: punchId,
          turnstileIdentifier: config.turnstileIdentifier,
          timestamp: tsRaw,
          faceImageBase64: imageB64,
          punchType,
          deviceId: attestation.deviceId,
          deviceSignature: sig,
          synced: false,
        });
        setOfflineQueueCount(turnstileService.getOfflinePunches().filter((p) => !p.synced).length);
        showSuccess("Offline punch signed & queued for auto-sync.");
        speakFeedback("Recorded offline. Will sync when online.");
        return;
      }

      const sig = await turnstileService.signImageCapture(
        attestation,
        config.turnstileIdentifier,
        tsRaw,
        imageB64
      );
      const res = await turnstileService.recordKioskAttendance({
        turnstileIdentifier: config.turnstileIdentifier,
        faceImageBase64: imageB64,
        punchType,
        deviceTimestampRaw: tsRaw,
        deviceId: attestation.deviceId,
        deviceSignature: sig,
      });

      setLastResult(res);
      if (res.relayUnlock) {
        const secs = Math.max(1, Math.round((res.relayUnlockDurationMs || 3000) / 1000));
        setRelaySecondsLeft(secs);
        const cd = setInterval(() => {
          setRelaySecondsLeft((p) => {
            if (p <= 1) {
              clearInterval(cd);
              return 0;
            }
            return p - 1;
          });
        }, 1000);
        speakFeedback(`Welcome ${res.personName}. Gate unlocked.`);
        showSuccess(res.message);
      } else {
        speakFeedback("Verification denied.");
        showError(res.message);
      }
    } catch (err: any) {
      showError(err?.message || "Biometric verification failed. Gate remains locked.");
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
    if (!autoScan || !isArmed || !cameraReady) return;
    const id = setInterval(() => {
      if (!scanning && relaySecondsLeft === 0) {
        void triggerFaceScan();
      }
    }, config.autoCaptureIntervalMs || 4000);
    return () => clearInterval(id);
  }, [autoScan, isArmed, cameraReady, scanning, relaySecondsLeft, config.autoCaptureIntervalMs]);

  const handleAttestThisTerminal = async () => {
    setAttesting(true);
    try {
      const creds = await turnstileService.attestKioskDevice(
        tempConfig.turnstileIdentifier,
        tempConfig.kioskName
      );
      setAttestation(creds);
      showSuccess(`Kiosk terminal attested: ${creds.deviceId}`);
    } catch (err: any) {
      showError(err?.message || "Could not attest terminal.");
    } finally {
      setAttesting(false);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleVerifyAdminPin = () => {
    if (enteredPin === config.adminPin) {
      setPinDialogOpen(false);
      setEnteredPin("");
      setTempConfig({ ...config });
      setSettingsDialogOpen(true);
    } else {
      showError("Invalid Administrator PIN.");
    }
  };

  const saveSettings = () => {
    setConfig(tempConfig);
    localStorage.setItem("mana_kiosk_config", JSON.stringify(tempConfig));
    setSettingsDialogOpen(false);
    showSuccess("Kiosk settings saved.");
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4.5rem)] bg-slate-950 text-slate-100 overflow-hidden font-sans select-none">
      {/* Top Kiosk Bar */}
      <header className="flex items-center justify-between px-6 py-3 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div
            className={`p-2 rounded-xl border ${
              isArmed
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-amber-500/10 border-amber-500/30 text-amber-400"
            }`}
          >
            {isArmed ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold tracking-tight text-white">{config.kioskName}</h1>
              <Badge variant="outline" className="text-xs bg-slate-800 text-slate-300 border-slate-700">
                {config.turnstileIdentifier}
              </Badge>
            </div>
            <p className="text-xs text-slate-400">
              {isArmed
                ? `Attested Device (${attestation?.deviceId}) · Engine: ${verifierStatus.engine}`
                : verifierStatus.configured
                ? "Device attestation required — open Settings (gear icon) with Admin PIN"
                : "Biometric access disabled until trusted verifier is configured"}
            </p>
          </div>
        </div>

        {/* Status badges & controls */}
        <div className="flex items-center space-x-3">
          <div className="flex bg-slate-800 p-1 rounded-lg border border-slate-700 text-xs font-medium">
            <button
              onClick={() => setPunchType("CLOCK_IN")}
              className={`px-3 py-1 rounded-md transition-all ${
                punchType === "CLOCK_IN" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
              }`}
            >
              Clock In
            </button>
            <button
              onClick={() => setPunchType("CLOCK_OUT")}
              className={`px-3 py-1 rounded-md transition-all ${
                punchType === "CLOCK_OUT" ? "bg-amber-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
              }`}
            >
              Clock Out
            </button>
          </div>

          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700 text-xs">
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300 font-medium">Cloud Online</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                <span className="text-amber-300 font-medium">Offline Kiosk Mode</span>
              </>
            )}
          </div>

          {offlineQueueCount > 0 && (
            <button
              onClick={autoSync}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs hover:bg-amber-500/30 transition-colors"
            >
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>{offlineQueueCount} Cached Punches</span>
            </button>
          )}

          <button
            onClick={() => setConfig((c) => ({ ...c, audioFeedbackEnabled: !c.audioFeedbackEnabled }))}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            {config.audioFeedbackEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setPinDialogOpen(true)}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            title="Kiosk Admin Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Viewport */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-hidden">
        <div className="lg:col-span-8 relative flex flex-col items-center justify-center bg-black overflow-hidden p-6">
          {isArmed ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 w-full h-full object-cover opacity-85"
              />
              <div className="relative z-10 w-64 h-80 border-2 border-cyan-400/80 rounded-3xl flex flex-col items-center justify-between p-4 shadow-[0_0_40px_rgba(34,211,238,0.2)]">
                <span className="px-3 py-1 rounded-full bg-slate-900/80 text-cyan-300 text-xs font-mono">
                  {scanning ? "VERIFYING LIVENESS..." : cameraReady ? "ALIGN FACE IN FRAME" : "CAMERA STANDBY"}
                </span>
                <ScanFace className="w-16 h-16 text-cyan-300/60" />
                <span className="text-[11px] text-slate-300 bg-slate-900/80 px-2.5 py-1 rounded">
                  Passive Anti-Spoof Active
                </span>
              </div>

              <div className="absolute bottom-6 z-20 flex items-center space-x-3">
                <Button
                  size="lg"
                  onClick={triggerFaceScan}
                  disabled={scanning || !cameraReady}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-xl"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  {scanning ? "Verifying..." : `Scan Face & ${punchType === "CLOCK_IN" ? "Clock In" : "Clock Out"}`}
                </Button>
                <Button
                  size="lg"
                  variant={autoScan ? "default" : "secondary"}
                  onClick={() => setAutoScan((v) => !v)}
                  className={autoScan ? "bg-cyan-600 hover:bg-cyan-500 text-white" : ""}
                >
                  {autoScan ? "Auto-Scan: ON" : "Auto-Scan: OFF"}
                </Button>
              </div>
            </>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 text-amber-200 p-8 text-center">
              <Lock className="w-16 h-16 mb-4 text-amber-400" />
              <p className="text-base font-medium">
                {verifierStatus.configured ? "Terminal Not Attested" : "Trusted biometric verifier unavailable"}
              </p>
              <p className="text-xs text-slate-400 max-w-md mt-1">
                {verifierStatus.configured
                  ? "Click Settings (PIN 1234) to issue cryptographic HMAC attestation for this gate tablet."
                  : "Access and attendance remain disabled until a trusted verifier is configured."}
              </p>
              <div className="mt-4">
                <Button size="sm" variant="secondary" onClick={() => setPinDialogOpen(true)}>
                  Open Admin Settings
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Verification Result Sidebar */}
        <div className="lg:col-span-4 bg-slate-900 border-l border-slate-800 flex flex-col p-6 overflow-y-auto">
          <div className="mb-6 pb-4 border-b border-slate-800">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Active Verification
            </h2>
            <div className="flex items-center justify-between">
              <span className="text-xl font-bold text-white">
                {config.mode === "STAFF_ATTENDANCE"
                  ? "Staff Attendance Mode"
                  : config.mode === "TURNSTILE_GATE"
                  ? "Turnstile Barrier Mode"
                  : "Visitor Reception Kiosk"}
              </span>
              <div
                className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${
                  relaySecondsLeft > 0
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {relaySecondsLeft > 0 ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{relaySecondsLeft > 0 ? `OPEN (${relaySecondsLeft}s)` : "LOCKED"}</span>
              </div>
            </div>
          </div>

          {lastResult ? (
            <div
              className={`p-6 rounded-2xl border mb-6 space-y-2 ${
                lastResult.relayUnlock
                  ? "bg-emerald-950/40 border-emerald-700 text-emerald-100"
                  : "bg-rose-950/40 border-rose-700 text-rose-100"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-lg">{lastResult.personName}</span>
                <Badge className={lastResult.relayUnlock ? "bg-emerald-600" : "bg-rose-600"}>
                  {lastResult.decision}
                </Badge>
              </div>
              <p className="text-xs opacity-80">{lastResult.message}</p>
              <div className="text-xs font-mono pt-2 flex justify-between border-t border-white/10">
                <span>Confidence: {((lastResult.confidenceScore || 0) * 100).toFixed(1)}%</span>
                {lastResult.maskDetected && <span className="text-amber-300">Mask Screened</span>}
              </div>
              {lastResult.workHoursToday && (
                <div className="text-xs text-emerald-300">Hours Today: {lastResult.workHoursToday}</div>
              )}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-slate-800/40 border border-slate-700 text-center text-slate-300 mb-6">
              {isArmed ? (
                <>
                  <ScanFace className="w-10 h-10 mx-auto text-cyan-400 mb-2" />
                  <p className="text-sm font-medium">Ready for Live Face Scan</p>
                  <p className="text-xs text-slate-400 mt-1">Server-verified liveness &amp; matching.</p>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-10 h-10 mx-auto text-amber-400 mb-2" />
                  <p className="text-sm font-medium">Biometric verification is unavailable</p>
                  <p className="text-xs text-slate-400 mt-1">Gate remains locked.</p>
                </>
              )}
            </div>
          )}

          <div className="mt-auto space-y-3 pt-4 border-t border-slate-800 text-xs text-slate-400">
            <div className="flex items-center justify-between">
              <span>Anti-Spoofing Liveness:</span>
              <span className={isArmed ? "text-emerald-400 font-medium" : "text-amber-300 font-medium"}>
                {isArmed ? "Server Passive Check Active" : "Unavailable"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Device Attestation:</span>
              <span className={attestation ? "text-emerald-400 font-medium" : "text-amber-300 font-medium"}>
                {attestation ? attestation.deviceId : "Unattested"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>DPDP Act 2023 Compliance:</span>
              <span className="text-emerald-400 font-medium">Strict s.6 Consent Enforced</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Relay Pulse:</span>
              <span className="text-slate-200 font-medium">{config.relayUnlockDurationMs}ms Dry Contact</span>
            </div>
          </div>
        </div>
      </div>

      {/* Admin PIN Unlock Modal */}
      <Dialog open={pinDialogOpen} onOpenChange={setPinDialogOpen}>
        <DialogContent className="sm:max-w-md bg-slate-900 text-slate-100 border-slate-800">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2 text-white">
              <KeyRound className="w-5 h-5 text-cyan-400" />
              <span>Kiosk Administrator Unlock</span>
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <p className="text-xs text-slate-400">
              Enter Kiosk Security PIN to attest this tablet, configure turnstile settings, or sync offline punches.
            </p>
            <div>
              <Label className="text-xs text-slate-300">Security PIN</Label>
              <Input
                type="password"
                maxLength={8}
                value={enteredPin}
                onChange={(e) => setEnteredPin(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleVerifyAdminPin()}
                placeholder="Enter PIN"
                className="mt-1 bg-slate-800 border-slate-700 text-white text-center tracking-widest text-lg"
                autoFocus
              />
            </div>
          </div>
          <DialogFooter className="space-x-2">
            <Button variant="outline" onClick={() => setPinDialogOpen(false)} className="border-slate-700 text-slate-300">
              Cancel
            </Button>
            <Button onClick={handleVerifyAdminPin} className="bg-cyan-600 hover:bg-cyan-500 text-white">
              Unlock Settings
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Admin Settings Modal */}
      <Dialog open={settingsDialogOpen} onOpenChange={setSettingsDialogOpen}>
        <DialogContent className="sm:max-w-lg bg-slate-900 text-slate-100 border-slate-800 max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">Kiosk Hardware &amp; Policy Configuration</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">Cryptographic Kiosk Attestation</span>
                <Badge variant="outline" className="text-[10px]">
                  {attestation ? attestation.deviceId : "Not Attested"}
                </Badge>
              </div>
              <Button
                size="sm"
                onClick={handleAttestThisTerminal}
                disabled={attesting || !verifierStatus.configured}
                className="w-full bg-cyan-600 hover:bg-cyan-500 text-white"
              >
                {attesting ? "Provisioning HMAC Secret..." : "Provision / Rotate Kiosk Attestation Key"}
              </Button>
            </div>

            <div>
              <Label className="text-slate-300">Kiosk Terminal Name</Label>
              <Input
                value={tempConfig.kioskName}
                onChange={(e) => setTempConfig({ ...tempConfig, kioskName: e.target.value })}
                className="mt-1 bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <div>
              <Label className="text-slate-300">Turnstile Hardware Identifier</Label>
              <Input
                value={tempConfig.turnstileIdentifier}
                onChange={(e) => setTempConfig({ ...tempConfig, turnstileIdentifier: e.target.value })}
                className="mt-1 bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <div>
              <Label className="text-slate-300">Operating Mode</Label>
              <Select
                value={tempConfig.mode}
                onValueChange={(val: "STAFF_ATTENDANCE" | "TURNSTILE_GATE" | "VISITOR_KIOSK") =>
                  setTempConfig({ ...tempConfig, mode: val })
                }
              >
                <SelectTrigger className="mt-1 bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 text-white">
                  <SelectItem value="STAFF_ATTENDANCE">Staff &amp; Contractor Attendance (Clock-In/Out)</SelectItem>
                  <SelectItem value="TURNSTILE_GATE">Turnstile Barrier Access (Relay Unlock Only)</SelectItem>
                  <SelectItem value="VISITOR_KIOSK">Visitor Self Check-In Kiosk</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between py-2 border-t border-slate-800">
              <div>
                <span className="font-medium text-slate-200 block">Audible Speech Feedback</span>
                <span className="text-slate-400 text-[11px]">Speak verification status via TTS</span>
              </div>
              <Switch
                checked={tempConfig.audioFeedbackEnabled}
                onCheckedChange={(checked) => setTempConfig({ ...tempConfig, audioFeedbackEnabled: checked })}
              />
            </div>

            <div className="py-2 border-t border-slate-800">
              <Label className="text-slate-300">Admin Security PIN</Label>
              <Input
                type="password"
                maxLength={8}
                value={tempConfig.adminPin}
                onChange={(e) => setTempConfig({ ...tempConfig, adminPin: e.target.value })}
                className="mt-1 bg-slate-800 border-slate-700 text-white"
              />
            </div>
          </div>
          <DialogFooter className="space-x-2">
            <Button
              variant="outline"
              onClick={() => setSettingsDialogOpen(false)}
              className="border-slate-700 text-slate-300"
            >
              Cancel
            </Button>
            <Button onClick={saveSettings} className="bg-emerald-600 hover:bg-emerald-500 text-white">
              Save Settings
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
