import { useState } from "react";
import { Badge } from "../../app/components/ui/badge";
import { Button } from "../../app/components/ui/button";
import { Card, CardContent } from "../../app/components/ui/card";
import { HOMECARE_SHIFTS, dayLabel, healthService, homecareFee, indianDate, timeLabel } from "../../services/healthService";
import type { FamilyMember, HealthCamp, HomecareProvider, LabPackage } from "../../types/health";
import { PatientOptions } from "./CareSections";
import { Field, LoadedList, Outcome, Section, fieldClass, rupees, useLoad, useSubmit } from "./shared";

const statusText = (status: string) => {
  const words = status.replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const upcomingDays = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => indianDate(from + i));

function CampCard({ camp, family, onChanged }: { camp: HealthCamp; family: FamilyMember[]; onChanged: () => void }) {
  const [patientId, setPatientId] = useState("");
  const { busy, error, done, run } = useSubmit();
  const seatsLeft = camp.maxSlots == null ? null : Math.max(0, camp.maxSlots - (camp.registeredSlots ?? 0));

  const register = async () => {
    const ok = await run(async () => {
      const r = await healthService.registerForCamp(camp.id, patientId || null);
      return r?.tokenNumber ? `Registered. Your token is ${r.tokenNumber}.` : "Registered.";
    }, "You were not registered. Please try again.");
    if (ok) onChanged();
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div>
          <h3 className="font-semibold">{camp.title}</h3>
          <p className="text-sm">{dayLabel(camp.campDate)}, {timeLabel(camp.startTime)} to {timeLabel(camp.endTime)}</p>
          <p className="text-sm text-muted-foreground">{[camp.venue, camp.partnerProviderName].filter(Boolean).join(" · ")}</p>
          {camp.description && <p className="text-sm mt-1">{camp.description}</p>}
          <p className="text-sm mt-1">
            {camp.isFree === false ? rupees(Number(camp.feeAmount ?? 0)) : "Free"}
            {seatsLeft !== null && ` · ${seatsLeft === 0 ? "Full" : `${seatsLeft} places left`}`}
          </p>
        </div>
        {!done && seatsLeft !== 0 && (
          <div className="flex gap-2 items-end">
            <Field label="Who is coming">
              <select className={fieldClass} value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                <option value="">Me</option>
                <PatientOptions family={family.filter((p) => p.relationship !== "SELF")} />
              </select>
            </Field>
            <Button onClick={register} disabled={busy}>{busy ? "Registering..." : "Register"}</Button>
          </div>
        )}
        <Outcome error={error} done={done} />
      </CardContent>
    </Card>
  );
}

export function CampsSection() {
  const camps = useLoad(healthService.getCamps);
  const family = useLoad(healthService.getFamily);
  return (
    <Section title="Health camps">
      <LoadedList state={camps} what="health camps" empty="No health camps are planned.">
        {(items) => (
          <div className="grid gap-3 lg:grid-cols-2">
            {items.map((camp) => <CampCard key={camp.id} camp={camp} family={family.data ?? []} onChanged={camps.reload} />)}
          </div>
        )}
      </LoadedList>
    </Section>
  );
}

const LAB_TIMES = ["6:00 AM – 9:00 AM", "9:00 AM – 12:00 PM", "12:00 PM – 3:00 PM"];

function LabCard({ pack, family, onBooked }: { pack: LabPackage; family: FamilyMember[]; onBooked: () => void }) {
  const [open, setOpen] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [date, setDate] = useState(indianDate(1));
  const [time, setTime] = useState(LAB_TIMES[0]);
  const [address, setAddress] = useState("");
  const { busy, error, done, run } = useSubmit();
  const patient = patientId || family[0]?.patientUuid || "";

  const book = async () => {
    const ok = await run(async () => {
      await healthService.bookLab({ packageId: pack.id, patientId: patient, collectionDate: date, collectionSlot: time, address: address.trim() });
      return `Booked for ${dayLabel(date)}, ${time}. The lab will assign someone to collect the sample.`;
    }, "The collection was not booked. Please try again.");
    if (ok) {
      setOpen(false);
      onBooked();
    }
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">{pack.name}</h3>
            {pack.providerName && <p className="text-sm text-muted-foreground">{pack.providerName}</p>}
            {!!pack.testsIncluded?.length && <p className="text-sm">{pack.testsIncluded.join(", ")}</p>}
            {pack.fastingRequired && <p className="text-sm">Fasting needed before the sample.</p>}
          </div>
          <p className="font-semibold shrink-0">{rupees(pack.price)}</p>
        </div>
        {!pack.homeCollectionAvailable ? (
          <p className="text-sm text-muted-foreground">Home collection is not offered for this package.</p>
        ) : !open ? (
          <Button size="sm" onClick={() => setOpen(true)}>Book home collection</Button>
        ) : family.length === 0 ? (
          <p className="text-sm">Add the patient in the Family tab first, then book the collection.</p>
        ) : (
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void book(); }}>
            <Field label="Patient">
              <select className={fieldClass} value={patient} onChange={(e) => setPatientId(e.target.value)}>
                <PatientOptions family={family} />
              </select>
            </Field>
            <Field label="Day">
              <select className={fieldClass} value={date} onChange={(e) => setDate(e.target.value)}>
                {upcomingDays(1, 7).map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
              </select>
            </Field>
            <Field label="Time">
              <select className={fieldClass} value={time} onChange={(e) => setTime(e.target.value)}>
                {LAB_TIMES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Flat or house address">
              <input className={fieldClass} value={address} required maxLength={500} onChange={(e) => setAddress(e.target.value)} />
            </Field>
            <Button type="submit" disabled={busy || !address.trim()}>{busy ? "Booking..." : "Confirm booking"}</Button>
          </form>
        )}
        <Outcome error={error} done={done} />
      </CardContent>
    </Card>
  );
}

export function LabsSection() {
  const packages = useLoad(healthService.getLabPackages);
  const bookings = useLoad(healthService.getLabBookings);
  const family = useLoad(healthService.getFamily);
  return (
    <div className="space-y-6">
      <Section title="Lab tests" note="Packages from labs your society has verified.">
        <LoadedList state={packages} what="lab packages" empty="No lab is offering packages in your society yet.">
          {(items) => (
            <div className="grid gap-3 lg:grid-cols-2">
              {items.map((pack) => <LabCard key={pack.id} pack={pack} family={family.data ?? []} onBooked={bookings.reload} />)}
            </div>
          )}
        </LoadedList>
      </Section>
      <Section title="My lab bookings">
        <LoadedList state={bookings} what="your lab bookings" empty="You have no lab bookings.">
          {(items) => (
            <ul className="space-y-2">
              {items.map((b) => (
                <li key={b.bookingUuid} className="rounded-lg border border-border p-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{b.packageName}</p>
                    <p className="text-sm text-muted-foreground">{[dayLabel(b.collectionDate), b.collectionSlot, b.providerName].filter(Boolean).join(" · ")}</p>
                  </div>
                  <Badge variant="secondary">{statusText(b.status)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </LoadedList>
      </Section>
    </div>
  );
}

const CARE_TIMES = ["08:00 AM", "09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM", "04:00 PM", "06:00 PM"];

function HomecareCard({ provider, onBooked }: { provider: HomecareProvider; onBooked: () => void }) {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState<string>(HOMECARE_SHIFTS[0]);
  const [date, setDate] = useState(indianDate(1));
  const [time, setTime] = useState(CARE_TIMES[1]);
  const [patientName, setPatientName] = useState("");
  const [address, setAddress] = useState("");
  const { busy, error, done, run } = useSubmit();

  const book = async () => {
    const ok = await run(async () => {
      const booking = await healthService.bookHomecare({
        providerId: provider.id, patientName: patientName.trim(), serviceType: provider.role, shiftType: shift,
        serviceDate: date, startTime: time, address: address.trim(),
      });
      return `Booked for ${dayLabel(date)} at ${time}. The charge is ${rupees(booking.fee)}.`;
    }, "The visit was not booked. Please try again.");
    if (ok) {
      setOpen(false);
      onBooked();
    }
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div>
          <h3 className="font-semibold">{provider.name}</h3>
          <p className="text-sm text-muted-foreground">{provider.role}</p>
          {provider.description && <p className="text-sm">{provider.description}</p>}
          <p className="text-sm">{rupees(provider.hourlyRate)} per visit · {rupees(provider.dailyRate)} per shift</p>
        </div>
        {!provider.available ? (
          <p className="text-sm text-muted-foreground">Not taking bookings right now.</p>
        ) : !open ? (
          <Button size="sm" onClick={() => setOpen(true)}>Book home care</Button>
        ) : (
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void book(); }}>
            <Field label="Shift">
              <select className={fieldClass} value={shift} onChange={(e) => setShift(e.target.value)}>
                {HOMECARE_SHIFTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Day">
              <select className={fieldClass} value={date} onChange={(e) => setDate(e.target.value)}>
                {upcomingDays(1, 7).map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
              </select>
            </Field>
            <Field label="Start time">
              <select className={fieldClass} value={time} onChange={(e) => setTime(e.target.value)}>
                {CARE_TIMES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Patient name">
              <input className={fieldClass} value={patientName} required maxLength={255} onChange={(e) => setPatientName(e.target.value)} />
            </Field>
            <Field label="Flat or house address">
              <input className={fieldClass} value={address} required maxLength={500} onChange={(e) => setAddress(e.target.value)} />
            </Field>
            <div className="flex items-end">
              <Button type="submit" disabled={busy || !patientName.trim() || !address.trim()}>
                {busy ? "Booking..." : `Book for ${rupees(homecareFee(provider, shift))}`}
              </Button>
            </div>
          </form>
        )}
        <Outcome error={error} done={done} />
      </CardContent>
    </Card>
  );
}

export function HomecareSection() {
  const providers = useLoad(healthService.getHomecareProviders);
  const bookings = useLoad(healthService.getHomecareBookings);
  return (
    <div className="space-y-6">
      <Section title="Home care" note="Nurses, attendants and other carers your society has added.">
        <LoadedList state={providers} what="home-care providers" empty="Your society has not added any home-care providers yet.">
          {(items) => (
            <div className="grid gap-3 lg:grid-cols-2">
              {items.map((provider) => <HomecareCard key={provider.id} provider={provider} onBooked={bookings.reload} />)}
            </div>
          )}
        </LoadedList>
      </Section>
      <Section title="My home-care bookings">
        <LoadedList state={bookings} what="your home-care bookings" empty="You have no home-care bookings.">
          {(items) => (
            <ul className="space-y-2">
              {items.map((b) => (
                <li key={b.bookingUuid} className="rounded-lg border border-border p-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{b.serviceType} for {b.patientName}</p>
                    <p className="text-sm text-muted-foreground">
                      {[dayLabel(b.serviceDate), b.startTime, b.shiftType, b.providerName, rupees(b.fee)].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <Badge variant="secondary">{statusText(b.status)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </LoadedList>
      </Section>
    </div>
  );
}

export function AllowanceSection() {
  const allowance = useLoad(async () => [await healthService.getAllowance()]);
  return (
    <Section title="Health allowance" note="Money your society sets aside for your health costs. It is not insurance.">
      <LoadedList state={allowance} what="your health allowance" empty="">
        {([a]) => a.communityAllowance > 0 ? (
          <dl className="grid gap-3 sm:grid-cols-3">
            {([["Allowance", a.communityAllowance], ["Used", a.usedAllowance], ["Left", a.remainingAllowance]] as const).map(([label, amount]) => (
              <div key={label} className="rounded-lg border border-border p-4">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-xl font-semibold">{rupees(amount)}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">Your society has not given you a health allowance.</p>
        )}
      </LoadedList>
    </Section>
  );
}
