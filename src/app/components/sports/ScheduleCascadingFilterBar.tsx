import React, { useState } from "react";
import { Activity, Calendar, Check, ChevronDown, Filter, Layers, Trophy, Users } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "../ui/command";

export interface SearchablePickerOption {
  key: string;
  value: string;
  label: string;
  subtitle?: string;
  badge?: string;
  searchValue: string;
}

export function SearchableSchedulePicker({
  id,
  label,
  icon,
  placeholder,
  allLabel,
  allSubtitle,
  value,
  options,
  onSelect,
  searchPlaceholder,
  accent = "indigo",
  includeAllOption = true,
  onClear,
}: {
  id: string;
  label: string;
  icon: React.ReactNode;
  placeholder: string;
  allLabel?: string;
  allSubtitle?: string;
  value: string;
  options: SearchablePickerOption[];
  onSelect: (value: string) => void;
  searchPlaceholder: string;
  accent?: "indigo" | "sky" | "emerald" | "amber";
  includeAllOption?: boolean;
  onClear?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedOption = options.find(opt => opt.value === value) || null;
  const focusRing =
    accent === "sky"
      ? "focus:border-sky-500 focus:ring-sky-100"
      : accent === "emerald"
        ? "focus:border-emerald-500 focus:ring-emerald-100"
        : accent === "amber"
          ? "focus:border-amber-500 focus:ring-amber-100"
          : "focus:border-indigo-500 focus:ring-indigo-100";

  return (
    <div className="relative flex flex-col gap-1 min-w-0">
      <div className="flex min-w-0 items-center justify-between gap-1">
        <label
          htmlFor={id}
          className="flex min-w-0 items-center gap-1 text-[10px] sm:text-xs font-bold text-slate-600 uppercase tracking-wider"
        >
          {icon}
          <span className="truncate">{label}</span>
        </label>
        {onClear && selectedOption && (
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 text-[10px] font-semibold text-slate-400 hover:text-indigo-600 transition cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-label={`Search and select ${label}`}
            className={`flex w-full items-center justify-between gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-2 sm:px-3 sm:py-2 text-left text-xs sm:text-sm font-semibold text-slate-900 shadow-xs outline-none transition-all hover:bg-white focus:bg-white focus:ring-2 min-w-0 cursor-pointer ${focusRing}`}
          >
            <span className={`min-w-0 truncate ${selectedOption ? "text-slate-900" : "text-slate-500"}`}>
              {selectedOption ? selectedOption.label : placeholder}
            </span>
            <ChevronDown className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-slate-400" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="z-[80] w-[max(var(--radix-popover-trigger-width),260px)] max-w-[92vw] overflow-hidden rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl"
        >
          <Command>
            <CommandInput placeholder={searchPlaceholder} />
            <CommandList>
              <CommandEmpty className="px-3 py-6 text-center text-xs text-slate-500">
                No matching {label.toLowerCase()} found.
              </CommandEmpty>
              <CommandGroup>
                {includeAllOption && allLabel && (
                  <CommandItem
                    value={`all ${allLabel} ${allSubtitle || ""}`}
                    onSelect={() => {
                      onSelect("");
                      setOpen(false);
                    }}
                    className="cursor-pointer px-3 py-2 aria-selected:bg-indigo-50 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs font-bold text-slate-800 truncate">{allLabel}</span>
                      {allSubtitle && (
                        <span className="mt-0.5 block text-[10px] text-slate-500 truncate">{allSubtitle}</span>
                      )}
                    </div>
                    {!selectedOption && <Check className="h-4 w-4 text-indigo-600 shrink-0" />}
                  </CommandItem>
                )}
                {options.map(opt => (
                  <CommandItem
                    key={opt.key}
                    value={opt.searchValue}
                    onSelect={() => {
                      onSelect(opt.value);
                      setOpen(false);
                    }}
                    className="cursor-pointer px-3 py-2 aria-selected:bg-indigo-50 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-bold text-slate-900 truncate">{opt.label}</span>
                        {opt.badge && (
                          <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.subtitle && (
                        <span className="mt-0.5 block text-[10px] text-slate-500 truncate">{opt.subtitle}</span>
                      )}
                    </div>
                    {opt.value === value && <Check className="h-4 w-4 text-indigo-600 shrink-0" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export interface ScheduleCascadingFilterBarProps {
  idPrefix: string;
  tournamentValue: string;
  tournamentOptions: SearchablePickerOption[];
  onTournamentChange: (value: string) => void;
  sportValue: string;
  sportOptions: SearchablePickerOption[];
  onSportChange: (value: string) => void;
  genderValue: string;
  genderOptions: SearchablePickerOption[];
  onGenderChange: (value: string) => void;
  formatValue: string;
  formatOptions: SearchablePickerOption[];
  onFormatChange: (value: string) => void;
  eventValue: string;
  eventOptions: SearchablePickerOption[];
  onEventChange: (value: string) => void;
  hasActiveFilters: boolean;
  onResetAll: () => void;
  allTournamentsSubtitle?: string;
  allSportsSubtitle?: string;
  allGendersSubtitle?: string;
  allFormatsSubtitle?: string;
  allEventsSubtitle?: string;
}

export function ScheduleCascadingFilterBar({
  idPrefix,
  tournamentValue,
  tournamentOptions,
  onTournamentChange,
  sportValue,
  sportOptions,
  onSportChange,
  genderValue,
  genderOptions,
  onGenderChange,
  formatValue,
  formatOptions,
  onFormatChange,
  eventValue,
  eventOptions,
  onEventChange,
  hasActiveFilters,
  onResetAll,
  allTournamentsSubtitle = "Show items from all tournaments",
  allSportsSubtitle = "Show items across all sports",
  allGendersSubtitle = "Show every gender category",
  allFormatsSubtitle = "Show every match format",
  allEventsSubtitle = "Show every event in scope",
}: ScheduleCascadingFilterBarProps) {
  return (
    <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-sm space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
          <Filter className="w-3.5 h-3.5 text-indigo-600" />
          Select Tournament, Sports, Gender, Format &amp; Sports Event
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetAll}
            className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition cursor-pointer"
          >
            Reset filters
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
        <SearchableSchedulePicker
          id={`${idPrefix}TournamentFilter`}
          label="Tournament"
          icon={<Trophy className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
          placeholder="All Tournaments"
          allLabel="All Tournaments"
          allSubtitle={allTournamentsSubtitle}
          value={tournamentValue}
          options={tournamentOptions}
          onSelect={onTournamentChange}
          searchPlaceholder="Search tournaments..."
          onClear={() => onTournamentChange("")}
        />
        <SearchableSchedulePicker
          id={`${idPrefix}SportFilter`}
          label="Sports"
          icon={<Activity className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
          placeholder="All Sports"
          allLabel="All Sports"
          allSubtitle={allSportsSubtitle}
          accent="emerald"
          value={sportValue}
          options={sportOptions}
          onSelect={onSportChange}
          searchPlaceholder="Search sports..."
          onClear={() => onSportChange("All")}
        />
        <SearchableSchedulePicker
          id={`${idPrefix}GenderFilter`}
          label="Gender"
          icon={<Users className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
          placeholder="All Genders"
          allLabel="All Genders"
          allSubtitle={allGendersSubtitle}
          accent="amber"
          value={genderValue}
          options={genderOptions}
          onSelect={onGenderChange}
          searchPlaceholder="Search genders..."
          onClear={() => onGenderChange("All")}
        />
        <SearchableSchedulePicker
          id={`${idPrefix}FormatFilter`}
          label="Format"
          icon={<Layers className="w-3.5 h-3.5 text-violet-600 shrink-0" />}
          placeholder="All Formats"
          allLabel="All Formats"
          allSubtitle={allFormatsSubtitle}
          accent="indigo"
          value={formatValue}
          options={formatOptions}
          onSelect={onFormatChange}
          searchPlaceholder="Search formats..."
          onClear={() => onFormatChange("All")}
        />
        <SearchableSchedulePicker
          id={`${idPrefix}SportsEventFilter`}
          label="Sports Event"
          icon={<Calendar className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
          placeholder="All Sports Events"
          allLabel="All Sports Events"
          allSubtitle={allEventsSubtitle}
          accent="sky"
          value={eventValue}
          options={eventOptions}
          onSelect={onEventChange}
          searchPlaceholder="Search sports events..."
          onClear={() => onEventChange("")}
        />
      </div>
    </div>
  );
}
