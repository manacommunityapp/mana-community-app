import { useEffect, useState } from "react";
import { Link } from "react-router";
import { X } from "lucide-react";
import { CalendarEventDto, PersonalEventRequest, CalendarType, calendarService } from "../../../services/calendar/calendarService";
import { CALENDAR_CONFIG, ALL_CALENDAR_TYPES } from "./calendarConfig";
import { getPersonalEventNumericId } from "./calendarDateUtils";

interface Props {
  event?: CalendarEventDto;
  defaultDate?: Date;
  onClose: () => void;
  onSaved: () => void;
}

const PRESET_COLORS = ["#4F46E5", "#7C3AED", "#059669", "#16A34A", "#EA580C", "#0284C7", "#DB2777", "#475569"];
const STEPS = ["Basics", "Schedule", "Location", "Audience", "Registration", "Review"];
type Recurrence = "NONE" | "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

function buildRrule(value: Recurrence): string | undefined {
  return value === "NONE" ? undefined : `FREQ=${value}`;
}

function toLocalDateTime(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  const pad = (number: number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocalDateTime(value: string): string {
  if (!value) return "";
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value;
  return new Date(normalized).toISOString();
}

function defaultStart(day?: Date): string {
  const value = day ? new Date(day) : new Date();
  value.setMinutes(0, 0, 0);
  value.setHours(value.getHours() + 1);
  return toLocalDateTime(value.toISOString());
}

function defaultEnd(start: string): string {
  if (!start) return "";
  const value = new Date(start);
  value.setHours(value.getHours() + 1);
  return toLocalDateTime(value.toISOString());
}

export function PersonalEventModal({ event, defaultDate, onClose, onSaved }: Props) {
  const editing = Boolean(event);
  const [title, setTitle] = useState(event?.title ?? "");
  const [calendarType, setCalendarType] = useState<CalendarType>(event?.calendarType ?? "MY_CALENDAR");
  const [start, setStart] = useState(event ? toLocalDateTime(event.startTime) : defaultStart(defaultDate));
  const [end, setEnd] = useState(event ? toLocalDateTime(event.endTime) : "");
  const [allDay, setAllDay] = useState(event?.allDay ?? false);
  const [location, setLocation] = useState(event?.location ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [recurrence, setRecurrence] = useState<Recurrence>("NONE");
  const [color, setColor] = useState(event?.color ?? PRESET_COLORS[0]);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!end && start) setEnd(defaultEnd(start));
  }, []);

  const handleStartChange = (value: string) => {
    const nextStart = allDay && /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T09:00` : value;
    setStart(nextStart);
    if (end && end < nextStart) setEnd(defaultEnd(nextStart));
  };

  const handleAllDayChange = (checked: boolean) => {
    setAllDay(checked);
    if (!checked && start) {
      const normalizedStart = /^\d{4}-\d{2}-\d{2}$/.test(start) ? `${start}T09:00` : start;
      setStart(normalizedStart);
      if (!end || end <= normalizedStart) {
        setEnd(defaultEnd(normalizedStart));
      }
    }
  };

  const next = () => {
    setError(null);
    if (step === 0 && !title.trim()) { setError("Add a title before continuing."); return; }
    if (step === 1) {
      if (!start) { setError("Choose a start date and time."); return; }
      if (!allDay && (!end || new Date(end) < new Date(start))) { setError("Choose an end time after the start."); return; }
    }
    setStep((value) => Math.min(value + 1, STEPS.length - 1));
  };

  const save = async () => {
    if (!title.trim() || !start || (!allDay && (!end || new Date(end) < new Date(start)))) {
      setError("Check the title and event dates before saving.");
      setStep(!title.trim() ? 0 : 1);
      return;
    }
    setSaving(true);
    setError(null);
    const request: PersonalEventRequest = {
      title: title.trim(),
      description: description.trim() || undefined,
      location: location.trim() || undefined,
      startTime: fromLocalDateTime(start),
      endTime: allDay ? fromLocalDateTime(start) : fromLocalDateTime(end),
      allDay,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      calendarType,
      rrule: buildRrule(recurrence),
      color,
    };
    try {
      if (editing && event) await calendarService.updatePersonal(getPersonalEventNumericId(event), request);
      else await calendarService.createPersonal(request);
      onSaved();
      onClose();
    } catch (cause: unknown) {
      setError((cause as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Could not save this calendar item.");
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", boxSizing: "border-box", border: "1px solid #dbe2ee", borderRadius: 10,
    padding: "9px 11px", background: "white", color: "#1e255e", fontSize: 13, outlineColor: "#4f46e5",
  };
  const fieldLabel: React.CSSProperties = { display: "block", marginBottom: 5, color: "#64748b", fontSize: 10, fontWeight: 800, letterSpacing: ".06em" };

  return <div role="presentation" className="fixed inset-0 z-[9100] flex items-center justify-center bg-slate-950/50 p-3 sm:p-5" onClick={(event) => event.target === event.currentTarget && onClose()}>
    <section role="dialog" aria-modal="true" aria-labelledby="calendar-wizard-title" className="flex max-h-[92vh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <header className="border-b border-slate-100 px-5 py-4">
        <div className="flex items-center justify-between gap-3"><div><h2 id="calendar-wizard-title" className="m-0 text-base font-extrabold text-[#1E255E]">{editing ? "Edit calendar item" : "Create an event"}</h2><p className="mb-0 mt-1 text-[11px] text-slate-500">Step {step + 1} of {STEPS.length} · {STEPS[step]}</p></div><button type="button" onClick={onClose} aria-label="Close event wizard" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
        <div aria-label="Creation progress" className="mt-3 grid grid-cols-6 gap-1">{STEPS.map((name, index) => <div key={name} title={name} className={`h-1 rounded-full ${index <= step ? "bg-indigo-600" : "bg-slate-200"}`} />)}</div>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>}
        {step === 0 && <>
          <label><span style={fieldLabel}>TITLE *</span><input autoFocus style={inputStyle} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give your event a clear name" /></label>
          <label><span style={fieldLabel}>DESCRIPTION</span><textarea style={{ ...inputStyle, minHeight: 100, resize: "vertical" }} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Share a few details" /></label>
        </>}
        {step === 1 && <>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700"><input type="checkbox" checked={allDay} onChange={(event) => handleAllDayChange(event.target.checked)} /> All day</label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><label><span style={fieldLabel}>START *</span><input style={inputStyle} type={allDay ? "date" : "datetime-local"} value={allDay ? start.slice(0, 10) : start} onChange={(event) => handleStartChange(event.target.value)} /></label>{!allDay && <label><span style={fieldLabel}>END *</span><input style={inputStyle} type="datetime-local" value={end} onChange={(event) => setEnd(event.target.value)} /></label>}</div>
          <label><span style={fieldLabel}>REPEAT</span><select style={inputStyle} value={recurrence} onChange={(event) => setRecurrence(event.target.value as Recurrence)}><option value="NONE">Does not repeat</option><option value="DAILY">Daily</option><option value="WEEKLY">Weekly</option><option value="MONTHLY">Monthly</option><option value="YEARLY">Yearly</option></select></label>
        </>}
        {step === 2 && <div className="space-y-2"><label><span style={fieldLabel}>VENUE OR MEETING LINK</span><input style={inputStyle} value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Optional location" /></label><p className="m-0 text-xs text-slate-500">Add a place people can find, or leave it blank for a flexible or online activity.</p></div>}
        {step === 3 && <div className="space-y-3"><label><span style={fieldLabel}>CALENDAR</span><select style={inputStyle} value={calendarType} onChange={(event) => setCalendarType(event.target.value as CalendarType)}>{ALL_CALENDAR_TYPES.map((type) => <option key={type} value={type}>{CALENDAR_CONFIG[type].icon} {CALENDAR_CONFIG[type].label}</option>)}</select></label><div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">This item is visible according to the selected calendar&apos;s existing access rules. Community events and tournaments are created in their source modules.</div></div>}
        {step === 4 && <div className="space-y-3"><div className="rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs leading-relaxed text-indigo-900">Registration, attendee capacity and payments belong to the Events module. This calendar wizard creates personal or family items through the existing calendar API.</div><Link to="/events" onClick={onClose} className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline">Open Events to create a community event <span aria-hidden="true">↗</span></Link></div>}
        {step === 5 && <>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4"><h3 className="m-0 text-sm font-extrabold text-[#1E255E]">{title || "Untitled event"}</h3><p className="mb-0 mt-1 text-xs text-slate-600">{start ? new Date(start).toLocaleString() : "Choose a date"}{!allDay && end ? ` – ${new Date(end).toLocaleTimeString()}` : allDay ? " · All day" : ""}</p>{location && <p className="mb-0 mt-1 text-xs text-slate-600">{location}</p>}{description && <p className="mb-0 mt-2 text-xs leading-relaxed text-slate-500">{description}</p>}<div className="mt-3 text-xs font-bold text-indigo-700">{CALENDAR_CONFIG[calendarType].label} · {recurrence === "NONE" ? "Does not repeat" : `Repeats ${recurrence.toLowerCase()}`}</div></div>
          <div><span style={fieldLabel}>EVENT COLOR</span><div className="flex flex-wrap gap-2">{PRESET_COLORS.map((value) => <button key={value} type="button" aria-label={`Choose color ${value}`} aria-pressed={color === value} onClick={() => setColor(value)} className={`h-7 w-7 rounded-full ${color === value ? "ring-2 ring-indigo-700 ring-offset-2" : ""}`} style={{ background: value }} />)}</div></div>
        </>}
      </div>

      <footer className="flex items-center justify-between gap-2 border-t border-slate-100 px-5 py-3">
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
        <div className="flex gap-2">{step > 0 && <button type="button" onClick={() => { setStep((value) => value - 1); setError(null); }} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">Back</button>}{step < STEPS.length - 1 ? <button type="button" onClick={next} className="rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white hover:bg-[#4338CA]">Continue</button> : <button type="button" onClick={save} disabled={saving} className="rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white hover:bg-[#4338CA] disabled:opacity-60">{saving ? "Saving…" : editing ? "Save changes" : "Create event"}</button>}</div>
      </footer>
    </section>
  </div>;
}
