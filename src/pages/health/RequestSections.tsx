import { useState } from "react";
import { Badge } from "../../app/components/ui/badge";
import { Button } from "../../app/components/ui/button";
import { ADMISSION_STATUS, MEDICINE_STATUS, dayLabel, healthService, indianDate } from "../../services/healthService";
import type { WardType } from "../../types/health";
import { Field, LoadedList, Outcome, Section, fieldClass, useLoad, useSubmit } from "./shared";

const TIMES = ["Any time", "Morning", "Afternoon", "Evening"];
const MAX_MEDICINES = 20;
const newLine = (id: number) => ({ id, name: "", quantity: 1 });

export function MedicinesSection() {
  const orders = useLoad(healthService.getMedicineOrders);
  const [lines, setLines] = useState([newLine(1)]);
  const [when, setWhen] = useState(TIMES[0]);
  const [address, setAddress] = useState("");
  const { busy, error, done, run } = useSubmit();
  const wanted = lines.filter((line) => line.name.trim());

  const change = (id: number, next: { name?: string; quantity?: number }) =>
    setLines((all) => all.map((line) => (line.id === id ? { ...line, ...next } : line)));

  const send = async () => {
    const ok = await run(async () => {
      await healthService.requestMedicines({
        items: wanted.map((line) => ({ medicineName: line.name.trim(), quantity: line.quantity })),
        deliverySlot: when, deliveryAddress: address.trim(),
      });
      return "Sent to your society office. Nothing has been ordered or charged yet. If you need the medicine soon, call a pharmacy.";
    }, "Your request was not sent. Please try again.");
    if (ok) {
      setLines([newLine(Date.now())]);
      void orders.reload();
    }
  };

  return (
    <div className="space-y-6">
      <Section title="Ask for medicines" note="Your society admins will see your name, flat, phone number and this list. This is a request for help, not an order with a pharmacy.">
        <form className="space-y-3 max-w-2xl" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          {lines.map((line, i) => (
            <div key={line.id} className="grid grid-cols-[1fr_6rem] gap-3">
              <Field label={`Medicine ${i + 1}`}>
                <input className={fieldClass} value={line.name} maxLength={200} placeholder="Name and strength" onChange={(e) => change(line.id, { name: e.target.value })} />
              </Field>
              <Field label="Quantity">
                <input className={fieldClass} type="number" min={1} max={100} required value={line.quantity || ""} onChange={(e) => change(line.id, { quantity: Math.trunc(Number(e.target.value)) })} />
              </Field>
            </div>
          ))}
          {lines.length < MAX_MEDICINES && (
            <Button type="button" size="sm" variant="outline" onClick={() => setLines((all) => [...all, newLine(Date.now())])}>Add another medicine</Button>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="When">
              <select className={fieldClass} value={when} onChange={(e) => setWhen(e.target.value)}>
                {TIMES.map((time) => <option key={time}>{time}</option>)}
              </select>
            </Field>
            <Field label="Deliver to">
              <input className={fieldClass} value={address} required maxLength={500} placeholder="Tower and flat" onChange={(e) => setAddress(e.target.value)} />
            </Field>
          </div>
          <Button type="submit" disabled={busy || wanted.length === 0 || !address.trim()}>{busy ? "Sending..." : "Send to society office"}</Button>
          <Outcome error={error} done={done} />
        </form>
      </Section>
      <Section title="My medicine requests">
        <LoadedList state={orders} what="your medicine requests" empty="You have not asked for any medicines.">
          {(items) => (
            <ul className="space-y-2">
              {items.map((order) => (
                <li key={order.orderUuid} className="rounded-lg border border-border p-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{order.items.map((item) => `${item.medicineName} × ${item.quantity}`).join(", ")}</p>
                    <p className="text-sm text-muted-foreground">{[order.placedAt && dayLabel(order.placedAt.slice(0, 10)), order.deliverySlot].filter(Boolean).join(" · ")}</p>
                  </div>
                  <Badge variant="secondary">{MEDICINE_STATUS[order.status] ?? order.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </LoadedList>
      </Section>
    </div>
  );
}

const WARDS: [WardType, string][] = [
  ["GENERAL", "General ward"], ["SEMI_PRIVATE", "Semi-private"], ["PRIVATE", "Private room"], ["ICU", "ICU"],
];
const EMPTY_ADMISSION = { patientName: "", hospitalName: "", department: "", contactPhone: "", date: "" };

export function AdmissionsSection() {
  const admissions = useLoad(healthService.getAdmissions);
  const [form, setForm] = useState(EMPTY_ADMISSION);
  const [ward, setWard] = useState<WardType>("GENERAL");
  const { busy, error, done, run } = useSubmit();
  const set = (field: keyof typeof EMPTY_ADMISSION) => (e: { target: { value: string } }) =>
    setForm((all) => ({ ...all, [field]: e.target.value }));

  const send = async () => {
    const ok = await run(async () => {
      await healthService.requestAdmission({
        patientName: form.patientName.trim(), hospitalName: form.hospitalName.trim(),
        department: form.department.trim() || undefined, wardPreference: ward,
        expectedAdmissionDate: form.date || undefined, contactPhone: form.contactPhone.trim(),
      });
      return "Sent to your society office. The hospital has not been contacted and no bed is reserved, so please call its admission desk too.";
    }, "Your request was not sent. Please try again.");
    if (ok) {
      setForm(EMPTY_ADMISSION);
      void admissions.reload();
    }
  };

  return (
    <div className="space-y-6">
      <Section title="Ask for help with a hospital admission" note="Your society admins will see your name, phone number and these details. This does not reserve a bed. In an emergency call 108.">
        <form className="grid gap-3 sm:grid-cols-2 max-w-3xl" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <Field label="Patient name"><input className={fieldClass} required maxLength={120} value={form.patientName} onChange={set("patientName")} /></Field>
          <Field label="Hospital"><input className={fieldClass} required maxLength={200} value={form.hospitalName} onChange={set("hospitalName")} /></Field>
          <Field label="Department (optional)"><input className={fieldClass} maxLength={100} value={form.department} onChange={set("department")} /></Field>
          <Field label="Contact phone"><input className={fieldClass} type="tel" required maxLength={20} value={form.contactPhone} onChange={set("contactPhone")} /></Field>
          <Field label="Ward">
            <select className={fieldClass} value={ward} onChange={(e) => setWard(e.target.value as WardType)}>
              {WARDS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </Field>
          <Field label="Admission date (optional)"><input className={fieldClass} type="date" min={indianDate(0)} value={form.date} onChange={set("date")} /></Field>
          <div className="sm:col-span-2 space-y-3">
            <Button type="submit" disabled={busy || !form.patientName.trim() || !form.hospitalName.trim() || !form.contactPhone.trim()}>
              {busy ? "Sending..." : "Send to society office"}
            </Button>
            <Outcome error={error} done={done} />
          </div>
        </form>
      </Section>
      <Section title="My admission requests">
        <LoadedList state={admissions} what="your admission requests" empty="You have no admission requests.">
          {(items) => (
            <ul className="space-y-2">
              {items.map((a) => (
                <li key={a.admissionUuid} className="rounded-lg border border-border p-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{a.patientName}, {a.hospitalName}</p>
                    <p className="text-sm text-muted-foreground">{[a.department, a.expectedAdmissionDate && dayLabel(a.expectedAdmissionDate)].filter(Boolean).join(" · ")}</p>
                  </div>
                  <Badge variant="secondary">{ADMISSION_STATUS[a.status] ?? a.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </LoadedList>
      </Section>
    </div>
  );
}
