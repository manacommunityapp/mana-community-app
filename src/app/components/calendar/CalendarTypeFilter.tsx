import { CalendarType } from "../../../services/calendar/calendarService";
import { ALL_CALENDAR_TYPES, CALENDAR_CONFIG } from "./calendarConfig";

interface Props {
  active: CalendarType[];
  onToggle: (t: CalendarType) => void;
  onSelectAll?: () => void;
}

export function CalendarTypeFilter({ active, onToggle, onSelectAll }: Props) {
  const showAll = active.length === 0;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {onSelectAll && (
        <button
          type="button"
          onClick={onSelectAll}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition-all cursor-pointer border ${
            showAll
              ? "bg-[#4F46E5] border-[#4F46E5] text-white shadow-2xs"
              : "bg-white border-slate-200 text-slate-600 hover:border-indigo-200 hover:text-[#4F46E5]"
          }`}
        >
          All Categories
        </button>
      )}
      {ALL_CALENDAR_TYPES.map((t) => {
        const cfg = CALENDAR_CONFIG[t];
        const isSelected = active.includes(t);
        const tinted = showAll || isSelected;
        return (
          <button
            key={t}
            type="button"
            onClick={() => onToggle(t)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-all cursor-pointer border ${
              isSelected ? "ring-1 ring-[#4F46E5]/30 shadow-2xs" : "hover:brightness-97"
            }`}
            style={{
              backgroundColor: tinted ? cfg.pastelBg : "#FFFFFF",
              borderColor: tinted ? cfg.pastelBorder : "#E2E8F0",
              color: tinted ? cfg.pastelText : "#64748B",
            }}
          >
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: tinted ? cfg.color : "#CBD5E1" }}
            />
            <span>{cfg.icon}</span>
            <span>{cfg.label}</span>
          </button>
        );
      })}
    </div>
  );
}
