import { useState } from "react";
import { Badge } from "../../app/components/ui/badge";
import { Button } from "../../app/components/ui/button";
import { Card, CardContent } from "../../app/components/ui/card";
import { MODE_LABELS, STATUS_LABELS, dayLabel, healthService, timeLabel } from "../../services/healthService";
import type { Appointment, ConsultationMode, Doctor, FamilyMember, FamilyRelationship, RecordType } from "../../types/health";
import { Field, LoadedList, Outcome, Section, errorText, fieldClass, rupees, useLoad, useSubmit } from "./shared";

const RELATIONSHIPS: Record<FamilyRelationship, string> = {
  SELF: "Self", SPOUSE: "Spouse", CHILD: "Child", PARENT: "Parent", DEPENDENT: "Dependent",
};

const RECORD_LABELS: Record<RecordType, string> = {
  PRESCRIPTION: "Prescription", LAB_REPORT: "Lab report", VACCINATION: "Vaccination", ALLERGY: "Allergy",
  CONDITION: "Condition", DISCHARGE_SUMMARY: "Discharge summary",
};

const slotLabel = (date: string, time: string) => `${dayLabel(date)}, ${timeLabel(time)}`;

export function PatientOptions({ family }: { family: FamilyMember[] }) {
  return family.map((person) => (
    <option key={person.patientUuid} value={person.patientUuid}>
      {person.fullName} ({RELATIONSHIPS[person.relationship] ?? person.relationship})
    </option>
  ));
}

function DoctorCard({ doctor, family }: { doctor: Doctor; family: FamilyMember[] }) {
  const [open, setOpen] = useState(false);
  const [slotIndex, setSlotIndex] = useState(0);
  const [mode, setMode] = useState<ConsultationMode>(doctor.consultationModes[0] ?? "IN_PERSON");
  const [patientId, setPatientId] = useState("");
  const [note, setNote] = useState("");
  const { busy, error, done, run } = useSubmit();
  // Someone already listed as "Self" is the same person as "Me".
  const others = family.filter((person) => person.relationship !== "SELF");

  const request = async () => {
    const slot = doctor.slots[slotIndex];
    if (!slot) return;
    const sent = await run(async () => {
      await healthService.requestAppointment({ doctorId: doctor.id, patientId: patientId || null, slot, mode, note });
      return `Request sent for ${slotLabel(slot.date, slot.startTime)}. The doctor still has to confirm it.`;
    }, "Your request was not sent. Please try again.");
    if (sent) setOpen(false);
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">{doctor.name}</h3>
            <p className="text-sm text-muted-foreground">
              {[doctor.specialty, ...doctor.qualifications].filter(Boolean).join(" · ")}
            </p>
            {doctor.clinicName && (
              <p className="text-sm">{[doctor.clinicName, doctor.clinicAddress].filter(Boolean).join(", ")}</p>
            )}
            {doctor.registrationNumber && (
              <p className="text-xs text-muted-foreground">
                Registration {doctor.registrationNumber}{doctor.medicalCouncil ? `, ${doctor.medicalCouncil}` : ""}
              </p>
            )}
          </div>
          <div className="text-right shrink-0 space-y-1">
            <p className="font-semibold">{doctor.consultationFee > 0 ? rupees(doctor.consultationFee) : "No fee"}</p>
            {doctor.verifiedBadge && <Badge variant="secondary">Verified</Badge>}
          </div>
        </div>

        {doctor.slots.length === 0 ? (
          <p className="text-sm text-muted-foreground">No free times this week.</p>
        ) : open ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Time">
              <select className={fieldClass} value={slotIndex} onChange={(e) => setSlotIndex(Number(e.target.value))}>
                {doctor.slots.map((slot, index) => (
                  <option key={`${slot.date}-${slot.startTime}`} value={index}>{slotLabel(slot.date, slot.startTime)}</option>
                ))}
              </select>
            </Field>
            <Field label="Type of visit">
              <select className={fieldClass} value={mode} onChange={(e) => setMode(e.target.value as ConsultationMode)}>
                {doctor.consultationModes.map((m) => <option key={m} value={m}>{MODE_LABELS[m] ?? m}</option>)}
              </select>
            </Field>
            <Field label="Patient">
              <select className={fieldClass} value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                <option value="">Me</option>
                <PatientOptions family={others} />
              </select>
            </Field>
            <Field label="Reason (optional)">
              <input className={fieldClass} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <div className="sm:col-span-2 flex gap-2">
              <Button onClick={request} disabled={busy}>{busy ? "Sending..." : "Send request"}</Button>
              <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>Close</Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm">Next free: {slotLabel(doctor.slots[0].date, doctor.slots[0].startTime)}</p>
            <Button size="sm" onClick={() => setOpen(true)}>Request appointment</Button>
          </div>
        )}
        <Outcome error={error} done={done} />
      </CardContent>
    </Card>
  );
}

export function DoctorsSection() {
  const doctors = useLoad(healthService.getDoctors);
  const family = useLoad(healthService.getFamily);
  return (
    <Section title="Doctors" note="Doctors your society has added.">
      <LoadedList state={doctors} what="doctors" empty="Your society has not added any doctors yet.">
        {(items) => (
          <div className="grid gap-3 lg:grid-cols-2">
            {items.map((doctor) => <DoctorCard key={doctor.id} doctor={doctor} family={family.data ?? []} />)}
          </div>
        )}
      </LoadedList>
    </Section>
  );
}

const CAN_CANCEL = new Set(["REQUESTED", "CONFIRMED", "RESCHEDULED"]);

function AppointmentRow({ appointment, onChanged }: { appointment: Appointment; onChanged: () => void }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancel = async () => {
    setBusy(true);
    setError(null);
    try {
      await healthService.cancelAppointment(appointment.appointmentUuid);
      setAsking(false);
      onChanged();
    } catch (e) {
      setError(errorText(e, "The appointment was not cancelled. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">{appointment.doctorName ?? "Doctor"}</h3>
            <p className="text-sm">{slotLabel(appointment.slotDate, appointment.slotStartTime)} · {MODE_LABELS[appointment.mode] ?? appointment.mode}</p>
            {appointment.patientName && <p className="text-sm text-muted-foreground">For {appointment.patientName}</p>}
            {appointment.cancellationReason && <p className="text-sm text-muted-foreground">{appointment.cancellationReason}</p>}
          </div>
          <Badge variant="secondary">{STATUS_LABELS[appointment.status] ?? appointment.status}</Badge>
        </div>
        {CAN_CANCEL.has(appointment.status) && (asking ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>Cancel this appointment?</span>
            <Button size="sm" variant="destructive" onClick={cancel} disabled={busy}>Yes, cancel it</Button>
            <Button size="sm" variant="outline" onClick={() => setAsking(false)} disabled={busy}>Keep it</Button>
          </div>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setAsking(true)}>Cancel appointment</Button>
        ))}
        <Outcome error={error} done={null} />
      </CardContent>
    </Card>
  );
}

export function AppointmentsSection() {
  const appointments = useLoad(healthService.getAppointments);
  return (
    <Section title="My appointments">
      <LoadedList state={appointments} what="your appointments" empty="You have no appointments.">
        {(items) => (
          <div className="grid gap-3 lg:grid-cols-2">
            {items.map((a) => <AppointmentRow key={a.appointmentUuid} appointment={a} onChanged={appointments.reload} />)}
          </div>
        )}
      </LoadedList>
    </Section>
  );
}

export function FamilySection() {
  const family = useLoad(healthService.getFamily);
  const [fullName, setFullName] = useState("");
  const [relationship, setRelationship] = useState<FamilyRelationship>("SPOUSE");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const { busy, error, done, run } = useSubmit();

  const add = async () => {
    const name = fullName.trim();
    const saved = await run(async () => {
      await healthService.addFamilyMember({ fullName: name, relationship, dateOfBirth: dateOfBirth || undefined });
      return `${name} was added.`;
    }, "They were not added. Please try again.");
    if (saved) {
      setFullName("");
      setDateOfBirth("");
      void family.reload();
    }
  };

  return (
    <Section title="Family" note="People you can book for.">
      <LoadedList state={family} what="your family" empty="You have not added anyone yet.">
        {(items) => (
          <ul className="grid gap-2 sm:grid-cols-2">
            {items.map((person) => (
              <li key={person.patientUuid} className="rounded-lg border border-border p-3">
                <p className="font-medium">{person.fullName}</p>
                <p className="text-sm text-muted-foreground">
                  {[RELATIONSHIPS[person.relationship] ?? person.relationship, person.dateOfBirth && `Born ${person.dateOfBirth}`, person.bloodGroup && `Blood group ${person.bloodGroup}`].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </LoadedList>
      <form className="grid gap-3 sm:grid-cols-4 items-end" onSubmit={(e) => { e.preventDefault(); void add(); }}>
        <Field label="Full name">
          <input className={fieldClass} value={fullName} required maxLength={150} onChange={(e) => setFullName(e.target.value)} />
        </Field>
        <Field label="Relationship">
          <select className={fieldClass} value={relationship} onChange={(e) => setRelationship(e.target.value as FamilyRelationship)}>
            {Object.entries(RELATIONSHIPS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </Field>
        <Field label="Date of birth (optional)">
          <input type="date" className={fieldClass} value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
        </Field>
        <Button type="submit" disabled={busy || !fullName.trim()}>{busy ? "Adding..." : "Add person"}</Button>
      </form>
      <Outcome error={error} done={done} />
    </Section>
  );
}

export function RecordsSection() {
  const records = useLoad(healthService.getRecords);
  return (
    <Section title="Health records" note="Records for everyone in your family. Add new ones from the Mana Community app.">
      <LoadedList state={records} what="your health records" empty="There are no health records yet.">
        {(items) => (
          <ul className="space-y-2">
            {items.map((record) => (
              <li key={record.id} className="rounded-lg border border-border p-3 flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{record.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {[RECORD_LABELS[record.recordType] ?? record.recordType, record.patientName, record.recordDate].filter(Boolean).join(" · ")}
                  </p>
                  {record.clinicalNotes && <p className="text-sm mt-1 whitespace-pre-wrap">{record.clinicalNotes}</p>}
                </div>
                {/^https?:\/\//.test(record.documentFileUrl ?? "") && (
                  <Button asChild size="sm" variant="outline">
                    <a href={record.documentFileUrl!} target="_blank" rel="noopener noreferrer">Open file</a>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </LoadedList>
    </Section>
  );
}
