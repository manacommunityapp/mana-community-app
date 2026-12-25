import React, { useCallback, useEffect, useState } from "react";
import { BatteryCharging, Calendar, Car, Gauge, Power, Receipt, RefreshCw, Zap } from "lucide-react";
import { evChargingService } from "../../../services/parking/evChargingService";
import type {
  EvChargerResponse,
  EvChargingSessionResponse,
  EvLiveTelemetryResponse,
} from "../../../services/parking/evChargingService";
import { parkingService, type ResidentVehicleResponse } from "../../../services/parking/parkingService";
import { DialogError, ListNote, messageOf } from "./parkingFeedback";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";

type Dataset = "chargers" | "sessions" | "live" | "vehicles";
type OpenDialog = { action: "reserve" | "start"; charger: EvChargerResponse } | { action: "stop" };

const CHARGER_STATUS: Record<string, { label: string; className: string }> = {
  AVAILABLE: { label: "AVAILABLE", className: "bg-emerald-500 text-white" },
  CHARGING: { label: "CHARGING", className: "bg-amber-500 text-white" },
  OCCUPIED_IDLE: { label: "PLUGGED IN, IDLE", className: "bg-blue-600 text-white" },
  FAULT: { label: "FAULT", className: "bg-red-600 text-white" },
  OFFLINE: { label: "OFFLINE", className: "bg-slate-500 text-white" },
};

const EMPTY_FORM = { vehicleId: "", vehicleNumber: "", date: "", startTime: "", hours: "1", meter: "" };

const SELECT = "w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs";

/** A figure the server gave, or a dash: a missing one is never filled in. */
const figure = (value: number | null | undefined, unit: string, digits = 1) =>
  value == null ? "–" : `${Number(value).toFixed(digits)} ${unit}`;
const rupees = (value: number | null) => (value == null ? "–" : `₹${Number(value).toFixed(2)}`);
const when = (value: string | null) => (value ? new Date(value).toLocaleString() : "–");

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-slate-500 font-semibold space-y-1">
      <span className="block">{label}</span>
      {children}
    </label>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">{label}</span>
      <span className="text-lg font-black text-slate-900 dark:text-white mt-1 block">{value}</span>
    </div>
  );
}

export const EvChargingManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState("SESSION");
  const [chargers, setChargers] = useState<EvChargerResponse[]>([]);
  const [sessions, setSessions] = useState<EvChargingSessionResponse[]>([]);
  const [vehicles, setVehicles] = useState<ResidentVehicleResponse[]>([]);
  const [live, setLive] = useState<EvLiveTelemetryResponse | null>(null);
  const [problems, setProblems] = useState<Partial<Record<Dataset, string>>>({});
  const [loading, setLoading] = useState(true);

  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const activeSession = sessions.find((s) => s.status === "ACTIVE") ?? null;
  const finished = sessions.filter((s) => s.status !== "ACTIVE");
  const change = (field: keyof typeof EMPTY_FORM) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const fetchData = useCallback(async () => {
    setLoading(true);
    const failed: Partial<Record<Dataset, string>> = {};
    const load = async <T,>(name: Dataset, request: Promise<T[]>, show: (items: T[]) => void) => {
      try {
        const items = await request;
        show(items);
        return items;
      } catch (e) {
        failed[name] = messageOf(e, "Could not load this list.");
        show([]);
        return [];
      }
    };
    const [mine] = await Promise.all([
      load("sessions", evChargingService.getMySessions(), setSessions),
      load("chargers", evChargingService.getChargers(), setChargers),
      load("vehicles", parkingService.getMyVehicles(), setVehicles),
    ]);
    const running = mine.find((s) => s.status === "ACTIVE");
    setLive(null);
    if (running) {
      try {
        setLive(await evChargingService.getLiveTelemetry(running.chargerId));
      } catch (e) {
        failed.live = messageOf(e, "Could not load the charger's readings.");
      }
    }
    setProblems(failed);
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const open = (next: OpenDialog) => {
    setForm(EMPTY_FORM);
    setDialogError(null);
    setNotice(null);
    setDialog(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dialog) return;
    setSending(true);
    setDialogError(null);
    try {
      if (dialog.action === "reserve") {
        const booking = await evChargingService.bookStation({
          chargerId: dialog.charger.id,
          vehicleNumber: form.vehicleNumber.trim(),
          date: form.date,
          startTime: form.startTime,
          durationHours: Number(form.hours),
        });
        setNotice(`${dialog.charger.deviceId} is reserved. Booking reference: ${booking.bookingId}`);
      } else if (dialog.action === "start") {
        const started = await evChargingService.startSession({
          chargerId: dialog.charger.id,
          ...(form.vehicleId ? { vehicleId: Number(form.vehicleId) } : {}),
          ...(form.meter ? { currentMeterReading: Number(form.meter) } : {}),
        });
        setNotice(`Charging started at ${started.chargerDeviceId}.`);
        setActiveTab("SESSION");
      } else if (activeSession) {
        const stopped = await evChargingService.stopSession(activeSession.id, {
          finalMeterReading: Number(form.meter),
          stopReason: "USER_COMPLETED",
        });
        setNotice(`Charging stopped. Total: ${rupees(stopped.totalCost)}`);
        setActiveTab("HISTORY");
      }
      setDialog(null);
      await fetchData();
    } catch (e) {
      setDialogError(messageOf(e, "The request failed. Nothing was changed."));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-500/10 text-emerald-600 rounded-xl">
              <Zap className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white">EV Charging Hub</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">Your society's chargers and your charging sessions</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void fetchData()} disabled={loading} className="text-xs font-semibold">
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> {loading ? "Loading..." : "Refresh"}
        </Button>
      </div>

      {notice && (
        <p role="status" className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-800">{notice}</p>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <TabsTrigger value="SESSION" className="flex items-center gap-2 text-xs font-bold">
            <Gauge className="w-4 h-4 text-amber-500" /> Charging Now
          </TabsTrigger>
          <TabsTrigger value="CHARGERS" className="flex items-center gap-2 text-xs font-bold">
            <Car className="w-4 h-4 text-emerald-600" /> Chargers{!loading && !problems.chargers && ` (${chargers.length})`}
          </TabsTrigger>
          <TabsTrigger value="HISTORY" className="flex items-center gap-2 text-xs font-bold">
            <Receipt className="w-4 h-4 text-blue-600" /> History{!loading && !problems.sessions && ` (${finished.length})`}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="SESSION" className="space-y-6">
          <ListNote problem={problems.sessions} empty={!loading && !activeSession}>
            You have no charging session running.
          </ListNote>
          {activeSession && (
            <Card className="border-amber-400 border-2">
              <CardHeader className="py-4 px-6 flex flex-row items-center justify-between border-b border-amber-200/50">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-amber-500 text-white rounded-2xl">
                    <BatteryCharging className="w-6 h-6" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-black">Charging Session #{activeSession.id}</CardTitle>
                    <CardDescription className="text-xs mt-0.5">
                      Charger {activeSession.chargerDeviceId}
                      {activeSession.slotNumber && ` (slot ${activeSession.slotNumber})`}
                      {activeSession.vehicleNumber && ` • ${activeSession.vehicleNumber}`} • Since {when(activeSession.startedAt)}
                    </CardDescription>
                  </div>
                </div>
                <Button variant="destructive" size="sm" onClick={() => open({ action: "stop" })} className="font-bold text-xs">
                  <Power className="w-4 h-4 mr-1.5" /> Stop Charging
                </Button>
              </CardHeader>
              <CardContent className="p-6 space-y-3">
                <ListNote problem={problems.live} empty={false}>{null}</ListNote>
                {live && (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                      <Fact label="Battery" value={figure(live.stateOfChargePercent, "%", 0)} />
                      <Fact label="Power" value={figure(live.currentPowerKw, "kW")} />
                      <Fact label="Meter Reading" value={figure(live.meterReadingKwh, "kWh")} />
                      <Fact label="Voltage" value={figure(live.voltage, "V")} />
                      <Fact label="Current" value={figure(live.currentAmps, "A")} />
                      <Fact label="Connector Temperature" value={figure(live.temperatureCelsius, "°C")} />
                    </div>
                    <p className="text-xs text-slate-500">
                      {live.timestamp ? `Last reported by the charger: ${when(live.timestamp)}` : "The charger has not reported any readings yet."}
                    </p>
                  </>
                )}
                <p className="text-xs text-slate-500">Meter reading at the start: {figure(activeSession.startMeterKwh, "kWh")}</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="CHARGERS" className="space-y-6">
          <ListNote problem={problems.chargers} empty={!loading && chargers.length === 0}>
            No chargers have been set up for your society yet.
          </ListNote>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chargers.map((charger) => {
              const status = CHARGER_STATUS[charger.status] ?? { label: charger.status, className: "bg-slate-500 text-white" };
              return (
                <Card key={charger.id} role="group" aria-label={charger.deviceId} className="flex flex-col justify-between">
                  <CardHeader className="py-3 px-4 flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <CardTitle className="text-sm font-extrabold">{charger.deviceId}</CardTitle>
                      {charger.slotNumber && <CardDescription className="text-xs">Slot {charger.slotNumber}</CardDescription>}
                    </div>
                    <Badge className={status.className}>{status.label}</Badge>
                  </CardHeader>
                  <CardContent className="p-4 space-y-4 text-xs">
                    <dl className="grid grid-cols-2 gap-2">
                      <div>
                        <dt className="text-slate-400">Connector</dt>
                        <dd className="font-bold">{charger.connectorType || "–"}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Maximum power</dt>
                        <dd className="font-bold">{figure(charger.maxKwRating, "kW")}</dd>
                      </div>
                    </dl>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" className="flex-1 text-xs font-bold"
                        disabled={charger.status !== "AVAILABLE"} onClick={() => open({ action: "reserve", charger })}>
                        <Calendar className="w-3.5 h-3.5 mr-1.5" /> Reserve
                      </Button>
                      <Button size="sm" className="flex-1 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                        disabled={charger.status !== "AVAILABLE" || activeSession !== null}
                        onClick={() => open({ action: "start", charger })}>
                        <Zap className="w-3.5 h-3.5 mr-1.5" /> Start Charging
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="HISTORY">
          <ListNote problem={problems.sessions} empty={!loading && finished.length === 0}>
            You have no finished charging sessions.
          </ListNote>
          {finished.length > 0 && (
            <Card>
              <CardContent className="p-0">
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {finished.map((session) => (
                    <li key={session.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm">Session #{session.id}</span>
                          <Badge variant={session.status === "COMPLETED" ? "secondary" : "outline"} className="text-[10px]">{session.status}</Badge>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {session.chargerDeviceId}{session.vehicleNumber && ` • ${session.vehicleNumber}`} • {when(session.startedAt)} to {when(session.endedAt)}
                        </p>
                        {session.cfbosWalletTransactionId != null && (
                          <p className="text-xs text-slate-500">Paid from wallet, transaction {session.cfbosWalletTransactionId}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-6 text-xs">
                        <div><span className="text-slate-400 block">Energy</span><span className="font-bold">{figure(session.totalKwh, "kWh")}</span></div>
                        <div><span className="text-slate-400 block">Cost</span><span className="font-bold">{rupees(session.totalCost)}</span></div>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={dialog !== null} onOpenChange={(isOpen) => !isOpen && setDialog(null)}>
        <DialogContent className="max-w-md">
          {dialog && (
            <form onSubmit={submit} className="space-y-4 text-xs">
              <DialogHeader>
                <DialogTitle>
                  {dialog.action === "stop" ? "Stop Charging" : `${dialog.action === "reserve" ? "Reserve" : "Start Charging at"} ${dialog.charger.deviceId}`}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {dialog.action === "reserve" && "Choose when you want to charge, and which vehicle."}
                  {dialog.action === "start" && "The cost is taken from your wallet when charging stops."}
                  {dialog.action === "stop" && "Enter the reading on the charger. The cost is worked out from it and taken from your wallet."}
                </DialogDescription>
              </DialogHeader>
              <DialogError message={dialogError} />

              {dialog.action === "reserve" && (
                <>
                  <Field label="Vehicle number"><Input required value={form.vehicleNumber} onChange={change("vehicleNumber")} /></Field>
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="Date"><Input required type="date" value={form.date} onChange={change("date")} /></Field>
                    <Field label="Start time"><Input required type="time" value={form.startTime} onChange={change("startTime")} /></Field>
                    <Field label="Hours">
                      <select className={SELECT} value={form.hours} onChange={change("hours")}>
                        {[1, 2, 3, 4].map((hours) => <option key={hours} value={hours}>{hours}</option>)}
                      </select>
                    </Field>
                  </div>
                </>
              )}
              {dialog.action === "start" && (
                <>
                  <Field label="Vehicle (optional)">
                    <select className={SELECT} value={form.vehicleId} onChange={change("vehicleId")}>
                      <option value="">Not specified</option>
                      {vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.numberPlate}</option>)}
                    </select>
                  </Field>
                  {problems.vehicles && <p className="text-amber-700">Your vehicles could not be loaded: {problems.vehicles}</p>}
                  <Field label="Reading on the charger, kWh (optional)">
                    <Input type="number" min="0" step="any" value={form.meter} onChange={change("meter")} />
                  </Field>
                </>
              )}
              {dialog.action === "stop" && (
                <Field label="Reading on the charger, kWh">
                  <Input required type="number" min={activeSession?.startMeterKwh ?? 0} step="any" value={form.meter} onChange={change("meter")} />
                </Field>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
                <Button type="submit" disabled={sending} variant={dialog.action === "stop" ? "destructive" : "default"}>
                  {sending ? "Sending..." : dialog.action === "reserve" ? "Confirm Reservation" : dialog.action === "start" ? "Start" : "Stop and Pay"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
