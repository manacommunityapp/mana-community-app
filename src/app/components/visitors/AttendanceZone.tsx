import { useEffect, useState } from "react";
import { gateOpsService, type AttendanceZone as Zone } from "../../../services/security/gateOpsService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-50";

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Where staff may punch in from their phones. Left empty, punches are accepted from anywhere. */
export function AttendanceZone() {
  const [zone, setZone] = useState<Zone>();
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [radius, setRadius] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    gateOpsService.attendanceZone().then((z) => {
      setZone(z);
      setLatitude(z.latitude != null ? String(z.latitude) : "");
      setLongitude(z.longitude != null ? String(z.longitude) : "");
      setRadius(z.radiusMeters != null ? String(z.radiusMeters) : "");
    }).catch((e) => setMessage(reason(e, "Could not load the zone.")));
  }, []);

  const useHere = () => {
    if (!navigator.geolocation) {
      setMessage("This browser cannot find your location.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLatitude(p.coords.latitude.toFixed(6));
        setLongitude(p.coords.longitude.toFixed(6));
        setMessage("Location filled in. Stand at the middle of the society for the best result.");
      },
      () => setMessage("Allow location access to use this."),
    );
  };

  const save = async (clear: boolean) => {
    setBusy(true);
    try {
      const saved = await gateOpsService.setAttendanceZone(
        clear
          ? { latitude: null, longitude: null, radiusMeters: null }
          : { latitude: Number(latitude), longitude: Number(longitude), radiusMeters: Number(radius) },
      );
      setZone(saved);
      setMessage(clear ? "Zone switched off. Punches are accepted from anywhere." : "Zone saved.");
    } catch (e) {
      setMessage(reason(e, "That could not be saved."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Attendance zone</h2>
      <p className="text-xs text-slate-500">
        Staff punching in from their phone must be within this distance of the society. Gate devices are not affected.
        {zone?.radiusMeters ? ` Now: within ${zone.radiusMeters} m.` : " Now: switched off."}
      </p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <div className="flex flex-wrap gap-2">
        <input aria-label="Latitude" className={`${field} w-32`} placeholder="Latitude" value={latitude} onChange={(e) => setLatitude(e.target.value)} />
        <input aria-label="Longitude" className={`${field} w-32`} placeholder="Longitude" value={longitude} onChange={(e) => setLongitude(e.target.value)} />
        <input aria-label="Radius in metres" type="number" min={50} max={5000} className={`${field} w-32`} placeholder="Metres (50-5000)" value={radius} onChange={(e) => setRadius(e.target.value)} />
        <button type="button" className={quiet} onClick={useHere}>Use my location</button>
        <button type="button" className={button} disabled={busy || !latitude || !longitude || !(Number(radius) >= 50)} onClick={() => save(false)}>Save zone</button>
        <button type="button" className={quiet} disabled={busy || !zone?.radiusMeters} onClick={() => save(true)}>Switch off</button>
      </div>
    </section>
  );
}

/** How many parking slots one flat may hold. */
export function ParkingLimit() {
  const [limit, setLimit] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    gateOpsService.parkingLimit().then((l) => setLimit(l.perFlat != null ? String(l.perFlat) : ""))
      .catch((e) => setMessage(reason(e, "Could not load the limit.")));
  }, []);

  const save = async (value: number | null) => {
    setBusy(true);
    try {
      const saved = await gateOpsService.setParkingLimit(value);
      setLimit(saved.perFlat != null ? String(saved.perFlat) : "");
      setMessage(saved.perFlat != null ? `Each flat may hold ${saved.perFlat} parking slot${saved.perFlat === 1 ? "" : "s"}.` : "No limit on parking slots per flat.");
    } catch (e) {
      setMessage(reason(e, "That could not be saved."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">Parking slots per flat</h2>
      <p className="text-xs text-slate-500">A flat at the limit cannot be given another slot. Flats that already hold more keep what they have.</p>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <div className="flex flex-wrap gap-2">
        <input aria-label="Slots per flat" type="number" min={1} max={20} className={`${field} w-28`} placeholder="Slots" value={limit} onChange={(e) => setLimit(e.target.value)} />
        <button type="button" className={button} disabled={busy || !(Number(limit) >= 1)} onClick={() => save(Number(limit))}>Save</button>
        <button type="button" className={quiet} disabled={busy} onClick={() => save(null)}>No limit</button>
      </div>
    </section>
  );
}

