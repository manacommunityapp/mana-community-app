import { useEffect, useState } from "react";
import { X, Bell, MapPin, ExternalLink, Clock, Calendar, Trash2, Edit2, ArrowUpRight } from "lucide-react";
import { CalendarEventDto, calendarService } from "../../../services/calendar/calendarService";
import { CALENDAR_CONFIG } from "./calendarConfig";
import {
  buildSingleIcs,
  formatEventDateRangeLabel,
  getEventDateBounds,
  isAddress,
  resolveEventDeepLink,
} from "./calendarDateUtils";
import { useNavigate } from "react-router";

interface Props {
  event: CalendarEventDto;
  onClose: () => void;
  onEdit?: (event: CalendarEventDto) => void;
  onDelete?: (id: string) => void;
  onReminderChanged?: () => void;
}

const REMINDER_OPTIONS = [
  { label: "None", value: -1 },
  { label: "15 min before", value: 15 },
  { label: "30 min before", value: 30 },
  { label: "1 hour before", value: 60 },
  { label: "1 day before", value: 1440 },
];

function fmtDatetime(iso: string, tz?: string) {
  return new Date(iso).toLocaleString("en-IN", {
    weekday: "short", year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true,
    timeZone: tz || Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
}

export function EventDetailModal({ event, onClose, onEdit, onDelete, onReminderChanged }: Props) {
  const cfg = CALENDAR_CONFIG[event.calendarType] ?? CALENDAR_CONFIG.COMMUNITY_CALENDAR;
  const navigate = useNavigate();
  const isPersonal = event.eventSource === "PERSONAL";
  const metadata = event.metadata ?? {};
  const organizerName = typeof metadata.organizerName === "string" ? metadata.organizerName : undefined;
  const category = typeof metadata.category === "string" ? metadata.category : undefined;
  const capacity = typeof metadata.capacity === "number" ? metadata.capacity : undefined;
  const bannerUrl = typeof metadata.imageUrl === "string" ? metadata.imageUrl : undefined;
  const [reminderVal, setReminderVal] = useState(event.hasReminder ? 15 : -1);
  const [savingReminder, setSavingReminder] = useState(false);
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const rangeLabel = formatEventDateRangeLabel(event);
  const { particularDate } = getEventDateBounds(event);
  const deepLink = resolveEventDeepLink(event);

  useEffect(() => {
    setReminderVal(event.hasReminder ? 15 : -1);
    setReminderStatus(null);
    setConfirmDelete(false);
  }, [event.id, event.hasReminder]);

  const handleReminderSave = async () => {
    setSavingReminder(true);
    setReminderStatus(null);
    try {
      if (reminderVal === -1) {
        await calendarService.removeReminder(event.eventSource, event.sourceId);
        setReminderStatus("Reminder removed");
      } else {
        await calendarService.setReminder(event.eventSource, event.sourceId, reminderVal, event.startTime);
        setReminderStatus("Reminder saved");
      }
      onReminderChanged?.();
    } catch {
      setReminderStatus("Could not update reminder. Please try again.");
    } finally {
      setSavingReminder(false);
    }
  };

  const handleAddToCalendar = () => {
    const ics = buildSingleIcs(event);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${event.title.replace(/\s+/g, "-")}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[9000] flex justify-end bg-slate-950/50" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="calendar-event-title" className="flex h-full w-full flex-col overflow-hidden border-l border-slate-200 bg-white shadow-2xl sm:max-w-[540px] sm:rounded-l-2xl">
        {bannerUrl && <img src={bannerUrl} alt="" className="h-36 w-full shrink-0 object-cover" />}
        {/* Header */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid rgba(148,163,184,0.1)", display: "flex", alignItems: "flex-start", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{
                fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 10,
                background: `${event.color || cfg.color}18`, color: event.color || cfg.color,
              }}>
                {cfg.icon} {cfg.label}
              </span>
              {event.isCancelled && (
                <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 10, background: "#FEE2E2", color: "#DC2626" }}>
                  CANCELLED
                </span>
              )}
            </div>
            <h2 id="calendar-event-title" style={{
              fontSize: 17, fontWeight: 800, color: "var(--text)", margin: "6px 0 0",
              textDecoration: event.isCancelled ? "line-through" : "none",
            }}>
              {event.title}
            </h2>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12, overflowY: "auto", flex: 1 }}>
          {/* Date/Time */}
          <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            <Clock size={15} style={{ color: "var(--muted)", marginTop: 1, flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 13, color: "var(--text)", fontWeight: 600 }}>
                {event.allDay
                  ? `${particularDate.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric", year: "numeric" })} · All day`
                  : fmtDatetime(event.startTime, event.timezone)}
              </div>
              {!event.allDay && (
                <div style={{ fontSize: 11, color: "var(--muted)" }}>
                  to {fmtDatetime(event.endTime, event.timezone)}
                </div>
              )}
              {rangeLabel && (
                <div style={{ fontSize: 11, color: "#4F46E5", fontWeight: 600, marginTop: 2 }}>
                  Schedule window: {rangeLabel}
                </div>
              )}
            </div>
          </div>

          {/* Location */}
          {event.location && (
            <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <MapPin size={15} style={{ color: "var(--muted)", marginTop: 1, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <span style={{ fontSize: 13, color: "var(--text)" }}>{event.location}</span>
                {isAddress(event.location) && (
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(event.location)}`}
                    target="_blank" rel="noreferrer"
                    style={{ display: "inline-flex", alignItems: "center", gap: 3, marginLeft: 8, fontSize: 11, color: "#2563EB" }}
                  >
                    Map <ExternalLink size={10} />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Description */}
          {event.description && (
            <div style={{ display: "flex", gap: 8 }}>
              <Calendar size={15} style={{ color: "var(--muted)", marginTop: 1, flexShrink: 0 }} />
              <p style={{ fontSize: 13, color: "var(--muted)", margin: 0, lineHeight: 1.5 }}>{event.description}</p>
            </div>
          )}

          {(organizerName || category || capacity !== undefined) && <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            {organizerName && <div className="text-xs text-slate-600">Organized by <strong className="text-[#1E255E]">{organizerName}</strong></div>}
            {category && <div className="mt-1 text-xs text-slate-600">Category: {category}</div>}
            {capacity !== undefined && <div className="mt-1 text-xs text-slate-600">Capacity: {capacity} attendees</div>}
          </div>}

          {/* Reminder */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <Bell size={15} style={{ color: "var(--muted)", flexShrink: 0 }} />
              <select
                aria-label="Reminder lead time"
                value={reminderVal}
                onChange={(e) => setReminderVal(Number(e.target.value))}
                style={{
                  flex: 1, fontSize: 12, padding: "6px 10px", borderRadius: 8,
                  border: "1px solid rgba(148,163,184,0.2)", background: "var(--card)", color: "var(--text)",
                }}
              >
                {REMINDER_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <button
                onClick={handleReminderSave}
                disabled={savingReminder}
                style={{
                  fontSize: 12, fontWeight: 600, padding: "6px 14px", borderRadius: 8, border: "none",
                  background: "#4F46E5", color: "#fff", cursor: "pointer", opacity: savingReminder ? 0.6 : 1,
                }}
              >
                {savingReminder ? "Saving..." : "Save"}
              </button>
            </div>
            {reminderStatus && (
              <div style={{ fontSize: 11, paddingLeft: 23, color: reminderStatus.startsWith("Could not") ? "#DC2626" : "#059669", fontWeight: 600 }}>
                {reminderStatus}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: "12px 20px", borderTop: "1px solid rgba(148,163,184,0.1)",
          display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
        }}>
          <button
            onClick={handleAddToCalendar}
            style={{
              fontSize: 11, fontWeight: 600, padding: "7px 14px", borderRadius: 8, border: "1px solid rgba(148,163,184,0.2)",
              background: "transparent", color: "var(--muted)", cursor: "pointer", display: "flex", alignItems: "center", gap: 5,
            }}
          >
            <Calendar size={12} /> Add to phone calendar
          </button>
          <div style={{ flex: 1 }} />
          {deepLink && (
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(deepLink.to);
              }}
              style={{
                fontSize: 11, fontWeight: 700, padding: "7px 12px", borderRadius: 8, border: "none",
                background: "#4F46E5", color: "#fff", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4,
              }}
            >
              {deepLink.label} <ArrowUpRight size={12} />
            </button>
          )}
          {isPersonal && onDelete && (
            confirmDelete ? (
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <button
                  type="button"
                  onClick={() => onDelete(event.id)}
                  style={{
                    fontSize: 11, fontWeight: 700, padding: "7px 12px", borderRadius: 8, border: "none",
                    background: "#DC2626", color: "#fff", cursor: "pointer",
                  }}
                >
                  Confirm delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  style={{
                    fontSize: 11, fontWeight: 600, padding: "7px 10px", borderRadius: 8, border: "1px solid #CBD5E1",
                    background: "#fff", color: "#475569", cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                style={{
                  fontSize: 11, fontWeight: 600, padding: "7px 12px", borderRadius: 8, border: "none",
                  background: "#FEE2E2", color: "#DC2626", cursor: "pointer", display: "flex", alignItems: "center", gap: 5,
                }}
              >
                <Trash2 size={12} /> Delete
              </button>
            )
          )}
          {isPersonal && onEdit && (
            <button
              onClick={() => onEdit(event)}
              style={{
                fontSize: 11, fontWeight: 600, padding: "7px 14px", borderRadius: 8, border: "none",
                background: "#4F46E5", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 5,
              }}
            >
              <Edit2 size={12} /> Edit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
