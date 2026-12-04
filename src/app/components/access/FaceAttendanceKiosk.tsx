import React, { useCallback, useState, useEffect } from "react";
import {
  Lock,
  Wifi,
  WifiOff,
  Settings,
  RefreshCw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  KeyRound
} from "lucide-react";
import {
  turnstileService,
  type KioskConfig,
  type KioskPunchType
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
  minConfidenceThreshold: 0.85,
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

  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(() =>
    turnstileService.getOfflinePunches().filter((p) => !p.synced).length
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [punchType, setPunchType] = useState<KioskPunchType>("CLOCK_IN");

  // Settings & PIN dialog
  const [pinDialogOpen, setPinDialogOpen] = useState<boolean>(false);
  const [enteredPin, setEnteredPin] = useState<string>("");
  const [settingsDialogOpen, setSettingsDialogOpen] = useState<boolean>(false);
  const [tempConfig, setTempConfig] = useState<KioskConfig>(config);

  const triggerFaceScan = () => {
    showError("Trusted biometric verification is unavailable. No attendance was recorded; the gate remains locked.");
  };

  const autoSync = useCallback(async () => {
    try {
      const res = await turnstileService.syncOfflinePunches();
      setOfflineQueueCount(turnstileService.getOfflinePunches().filter((p) => !p.synced).length);
      if (res.synced > 0) {
        showSuccess(`Auto-synced ${res.synced} offline punch records to cloud.`);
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

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [autoSync]);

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
          <div className="p-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold tracking-tight text-white">{config.kioskName}</h1>
              <Badge variant="outline" className="text-xs bg-slate-800 text-slate-300 border-slate-700">
                {config.turnstileIdentifier}
              </Badge>
            </div>
            <p className="text-xs text-slate-400">
              Biometric access disabled until trusted verification is configured
            </p>
          </div>
        </div>

        {/* Status badges & controls */}
        <div className="flex items-center space-x-3">
          {/* Mode Pill */}
          <div className="flex bg-slate-800 p-1 rounded-lg border border-slate-700 text-xs font-medium">
            <button
              onClick={() => setPunchType("CLOCK_IN")}
              className={`px-3 py-1 rounded-md transition-all ${
                punchType === "CLOCK_IN"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Clock In
            </button>
            <button
              onClick={() => setPunchType("CLOCK_OUT")}
              className={`px-3 py-1 rounded-md transition-all ${
                punchType === "CLOCK_OUT"
                  ? "bg-amber-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Clock Out
            </button>
          </div>

          {/* Network status */}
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

          {/* Offline Queue Badge */}
          {offlineQueueCount > 0 && (
            <button
              onClick={autoSync}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs hover:bg-amber-500/30 transition-colors"
              title="Click to force sync offline punches"
            >
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>{offlineQueueCount} Cached Punches</span>
            </button>
          )}

          {/* Audio toggle */}
          <button
            onClick={() => setConfig((c) => ({ ...c, audioFeedbackEnabled: !c.audioFeedbackEnabled }))}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            title={config.audioFeedbackEnabled ? "Audio On" : "Audio Muted"}
          >
            {config.audioFeedbackEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Admin Settings PIN */}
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
          {/* Left/Center: Locked access status */}
        <div className="lg:col-span-8 relative flex flex-col items-center justify-center bg-black overflow-hidden p-6">
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 text-amber-200 p-8 text-center">
            <Lock className="w-16 h-16 mb-4 text-amber-400" />
            <p className="text-base font-medium">Trusted biometric verifier unavailable</p>
            <p className="text-xs text-slate-400 max-w-md mt-1">Access and attendance remain disabled until a trusted verifier is configured.</p>
          </div>

          {/* Dark Vignette Overlay */}
          <div className="absolute inset-0 bg-radial from-transparent via-slate-950/40 to-slate-950/80 pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center pointer-events-none">
            <div className="mt-5 px-5 py-2 rounded-full bg-slate-900/90 border border-amber-700/80 text-sm font-medium shadow-lg flex items-center space-x-2">
              <Lock className="w-4 h-4 text-amber-400" />
              <span className="text-amber-200">Gate locked — verification unavailable</span>
            </div>
          </div>

          <div className="absolute bottom-4 left-6 z-20 flex items-center space-x-3 bg-amber-950/90 border border-amber-700 p-3 rounded-xl backdrop-blur-sm">
            <span className="text-xs text-amber-200">Trusted biometric verifier unavailable. Gate remains locked.</span>
            <Button size="sm" variant="secondary" onClick={triggerFaceScan}>
              Check verification
            </Button>
          </div>
        </div>

        {/* Right: Live Result Card & Gate Activity Sidebar (Col 9-12) */}
        <div className="lg:col-span-4 bg-slate-900 border-l border-slate-800 flex flex-col p-6 overflow-y-auto">
          {/* Active Status Header */}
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
              <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-800 text-slate-400">
                <Lock className="w-3.5 h-3.5" />
                <span>LOCKED</span>
              </div>
            </div>
          </div>

          <div className="p-8 rounded-2xl bg-slate-800/40 border border-amber-800 text-center text-amber-200 mb-6">
            <Lock className="w-10 h-10 mx-auto text-amber-400 mb-2" />
            <p className="text-sm font-medium">Biometric verification is unavailable</p>
            <p className="text-xs text-slate-400 mt-1">No attendance event has been recorded.</p>
          </div>
          {/* Kiosk Specifications & Security Policy */}
          <div className="mt-auto space-y-3 pt-4 border-t border-slate-800 text-xs text-slate-400">
            <div className="flex items-center justify-between">
              <span>Anti-Spoofing Liveness:</span>
              <span className="text-amber-300 font-medium">Unavailable</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Confidence Cutoff:</span>
              <span className="text-slate-200 font-medium">{(config.minConfidenceThreshold * 100).toFixed(0)}%</span>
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
              Enter Kiosk Security PIN to configure turnstile settings, offline sync, or exit kiosk mode. (Default:{" "}
              <code className="text-cyan-400">1234</code>)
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
            <DialogTitle className="text-white">Kiosk Hardware & Policy Configuration</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4 text-xs">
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
                  <SelectItem value="STAFF_ATTENDANCE">Staff & Contractor Attendance (Clock-In/Out)</SelectItem>
                  <SelectItem value="TURNSTILE_GATE">Turnstile Barrier Access (Relay Unlock Only)</SelectItem>
                  <SelectItem value="VISITOR_KIOSK">Visitor Self Check-In Kiosk</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300">Min Confidence Threshold</Label>
                <Input
                  type="number"
                  step="0.05"
                  min="0.5"
                  max="0.99"
                  value={tempConfig.minConfidenceThreshold}
                  onChange={(e) =>
                    setTempConfig({ ...tempConfig, minConfidenceThreshold: parseFloat(e.target.value) || 0.85 })
                  }
                  className="mt-1 bg-slate-800 border-slate-700 text-white"
                />
              </div>

              <div>
                <Label className="text-slate-300">Relay Unlock Duration (ms)</Label>
                <Input
                  type="number"
                  step="500"
                  min="1000"
                  max="10000"
                  value={tempConfig.relayUnlockDurationMs}
                  onChange={(e) =>
                    setTempConfig({ ...tempConfig, relayUnlockDurationMs: parseInt(e.target.value) || 3000 })
                  }
                  className="mt-1 bg-slate-800 border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between py-2 border-t border-slate-800">
              <div>
                <span className="font-medium text-slate-200 block">Audible Speech & Chime</span>
                <span className="text-slate-400 text-[11px]">Play audio prompts on clock-in and errors</span>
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
