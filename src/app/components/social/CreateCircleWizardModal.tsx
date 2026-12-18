import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Check, ChevronLeft, ChevronRight, Loader2, ShieldAlert, Sparkles, X } from "lucide-react";
import {
  SOCIAL_HUB_CAPABILITY_LABELS,
  socialHubService,
  type SocialHubBootstrap,
  type SocialHubCircle,
} from "../../../services/socialHubService";
import { CAPABILITY_META, SOCIAL_CATEGORY_OPTIONS } from "./socialHubConstants";

export type CircleArchetype = "KITTY" | "SOCIAL" | "WOMEN_NETWORK";

interface ArchetypePreset {
  id: CircleArchetype;
  title: string;
  createLabel: string;
  eyebrow: string;
  namePlaceholder: string;
  descPlaceholder: string;
  subtitle: string;
  categoryCode: string;
  privacyType: "COMMUNITY_PUBLIC" | "PRIVATE" | "INVITE_ONLY";
  maxMembers: string;
  capabilities: string[];
}

const ARCHETYPE_PRESETS: ArchetypePreset[] = [
  {
    id: "KITTY",
    title: "Kitty Party & Recurring Gatherings",
    createLabel: "Kitty Circle",
    eyebrow: "Social Hub · Kitty Circle",
    namePlaceholder: "e.g. Mana Queens Monthly Kitty",
    descPlaceholder: "e.g. Monthly 1st Saturday high-tea, ₹2,000 rotating ledger & 90-ball Tambola...",
    subtitle: "Includes host rotation, record-only kitty ledger & 90-ball Tambola.",
    categoryCode: "KITTY_PARTY",
    privacyType: "PRIVATE",
    maxMembers: "16",
    capabilities: ["MEMBERSHIP", "CHAT", "FEED_POLLS", "EVENTS", "EXPENSES", "KITTY_LEDGER", "GAMES", "VENDORS"],
  },
  {
    id: "SOCIAL",
    title: "Social / Interest Club",
    createLabel: "Interest Club",
    eyebrow: "Social Hub · Interest Club",
    namePlaceholder: "e.g. Cyber Life Book & Coffee Club",
    descPlaceholder: "e.g. Weekly book discussions, morning walks, hobby meetups & polls...",
    subtitle: "Book clubs, morning fitness, parents, hobbies & travel groups.",
    categoryCode: "BOOK_CLUB",
    privacyType: "COMMUNITY_PUBLIC",
    maxMembers: "50",
    capabilities: ["MEMBERSHIP", "CHAT", "FEED_POLLS", "EVENTS", "EXPENSES"],
  },
  {
    id: "WOMEN_NETWORK",
    title: "Women Entrepreneur Network",
    createLabel: "Women Network Circle",
    eyebrow: "Social Hub · Women Network",
    namePlaceholder: "e.g. Aparna Women Entrepreneurs",
    descPlaceholder: "e.g. Home bakers, boutiques, tutoring, demo days & community workshops...",
    subtitle: "Showcase home businesses, community workshops & vendor offers.",
    categoryCode: "LADIES_CLUB",
    privacyType: "COMMUNITY_PUBLIC",
    maxMembers: "100",
    capabilities: ["MEMBERSHIP", "CHAT", "FEED_POLLS", "EVENTS", "VENDORS", "ANALYTICS"],
  },
];

const TOGGLEABLE_CAPABILITIES = [
  "CHAT",
  "FEED_POLLS",
  "EVENTS",
  "EXPENSES",
  "KITTY_LEDGER",
  "GAMES",
  "VENDORS",
  "ANALYTICS",
] as const;

export function CreateCircleWizardModal({
  bootstrap,
  initialArchetype = "KITTY",
  initialStep = 1,
  onClose,
  onCreated,
}: {
  bootstrap: SocialHubBootstrap | null;
  initialArchetype?: CircleArchetype;
  initialStep?: 1 | 2 | 3;
  onClose: () => void;
  onCreated: (circle: SocialHubCircle) => void;
}) {
  const initialPreset = useMemo(
    () => ARCHETYPE_PRESETS.find((p) => p.id === initialArchetype) ?? ARCHETYPE_PRESETS[0],
    [initialArchetype],
  );

  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [archetype, setArchetype] = useState<CircleArchetype>(initialPreset.id);
  const activePreset = useMemo(
    () => ARCHETYPE_PRESETS.find((p) => p.id === archetype) ?? initialPreset,
    [archetype, initialPreset],
  );
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryCode, setCategoryCode] = useState(initialPreset.categoryCode);
  const [privacyType, setPrivacyType] = useState<"COMMUNITY_PUBLIC" | "PRIVATE" | "INVITE_ONLY">(initialPreset.privacyType);
  const [approvalRequired, setApprovalRequired] = useState(true);
  const [maxMembers, setMaxMembers] = useState(initialPreset.maxMembers);
  const [allowExternalMembers, setAllowExternalMembers] = useState(false);
  const [maxExternalMembers, setMaxExternalMembers] = useState("4");
  const [selectedCaps, setSelectedCaps] = useState<Set<string>>(() => new Set(initialPreset.capabilities));
  const [kittyConsentAccepted, setKittyConsentAccepted] = useState(true);
  const [creating, setCreating] = useState(false);

  const writableCaps = useMemo(() => {
    if (!bootstrap?.writableCapabilities || bootstrap.writableCapabilities.length === 0) {
      return new Set<string>(["MEMBERSHIP", ...TOGGLEABLE_CAPABILITIES]);
    }
    return new Set(bootstrap.writableCapabilities);
  }, [bootstrap]);

  function selectArchetype(preset: ArchetypePreset) {
    setArchetype(preset.id);
    setCategoryCode(preset.categoryCode);
    setPrivacyType(preset.privacyType);
    setMaxMembers(preset.maxMembers);
    setSelectedCaps(new Set(preset.capabilities));
  }

  function toggleCapability(code: string) {
    if (!writableCaps.has(code)) return;
    setSelectedCaps((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      next.add("MEMBERSHIP");
      return next;
    });
  }

  async function handleCreate() {
    if (!name.trim()) {
      toast.error("Please enter a circle name.");
      setStep(2);
      return;
    }
    if (selectedCaps.has("KITTY_LEDGER") && !kittyConsentAccepted) {
      toast.error("Please acknowledge record-only kitty compliance before creating.");
      return;
    }
    setCreating(true);
    try {
      const enabledCapabilities = Array.from(selectedCaps).filter(
        (code) => code === "MEMBERSHIP" || writableCaps.has(code),
      );
      const circle = await socialHubService.createCircle({
        name: name.trim(),
        description: description.trim() || undefined,
        categoryCode,
        privacyType,
        approvalRequired,
        maxMembers: Number(maxMembers) || undefined,
        allowExternalMembers,
        maxExternalMembers: allowExternalMembers ? Number(maxExternalMembers) || 4 : undefined,
        enabledCapabilities,
      });
      toast.success(`Created ${circle.name}`);
      onCreated(circle);
    } catch {
      toast.error("Could not create circle. Check Social Hub write permissions.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs text-left font-sans"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        {/* Header & Stepper */}
        <div className="border-b border-border bg-muted/40 px-6 py-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="m-0 text-[11px] font-bold uppercase tracking-wider text-primary">
                {step === 1 ? "Social Hub · Unified Setup" : activePreset.eyebrow}
              </p>
              <h2 className="m-0 mt-0.5 text-lg font-extrabold text-foreground">
                {step === 1
                  ? "Create a Social Circle"
                  : `Create ${activePreset.createLabel}`}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              aria-label="Close wizard"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-2">
            {([
              [1, "1. Circle Type"],
              [2, "2. Details & Privacy"],
              [3, "3. Enable Capabilities"],
            ] as const).map(([num, label]) => {
              const active = step === num;
              const done = step > num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setStep(num)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                      : done
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-border bg-card text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : null}
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="m-0 text-sm font-bold text-foreground">Choose your circle type</h3>
                <p className="m-0 mt-1 text-xs text-muted-foreground">
                  Presets configure recommended capabilities and privacy. You can customize or toggle any capability later.
                </p>
              </div>
              <div className="grid gap-3">
                {ARCHETYPE_PRESETS.map((preset) => {
                  const selected = archetype === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        selectArchetype(preset);
                        setStep(2);
                      }}
                      className={`flex items-start justify-between gap-4 rounded-2xl border p-4 text-left transition cursor-pointer ${
                        selected
                          ? "border-primary bg-primary/5 ring-2 ring-primary/15"
                          : "border-border bg-card hover:border-primary/40 hover:bg-muted/40"
                      }`}
                    >
                      <div className="space-y-1">
                        <p className={`m-0 text-sm font-bold ${selected ? "text-primary" : "text-foreground"}`}>
                          {preset.title}
                        </p>
                        <p className="m-0 text-xs text-muted-foreground">{preset.subtitle}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5 pt-1">
                          {preset.capabilities
                            .filter((c) => c !== "MEMBERSHIP")
                            .map((c) => (
                              <span
                                key={c}
                                className="rounded-full bg-card px-2 py-0.5 text-[10px] font-semibold text-muted-foreground ring-1 ring-border"
                              >
                                {SOCIAL_HUB_CAPABILITY_LABELS[c] ?? c}
                              </span>
                            ))}
                        </div>
                      </div>
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card"
                        }`}
                      >
                        {selected ? <Check className="h-3 w-3" /> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-primary">{activePreset.title}</div>
                  <div className="text-[11px] text-muted-foreground">{activePreset.subtitle}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="shrink-0 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-muted cursor-pointer"
                >
                  Change Type
                </button>
              </div>
              <div className="space-y-3">
                <label className="block space-y-1 text-xs font-semibold text-foreground">
                  {activePreset.createLabel} name <span className="text-rose-500">*</span>
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder={activePreset.namePlaceholder}
                    className="w-full rounded-xl border border-border bg-input-background px-3.5 py-2 text-sm font-normal text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold text-foreground">
                  Description
                  <textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder={activePreset.descPlaceholder}
                    rows={3}
                    className="w-full rounded-xl border border-border bg-input-background px-3.5 py-2 text-sm font-normal text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="space-y-1 text-xs font-semibold text-foreground">
                    Category
                    <select
                      value={categoryCode}
                      onChange={(event) => setCategoryCode(event.target.value)}
                      className="w-full rounded-xl border border-border bg-input-background px-3 py-2 text-sm font-normal text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      {SOCIAL_CATEGORY_OPTIONS.map((option) => (
                        <option key={option.code} value={option.code}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-xs font-semibold text-foreground">
                    Privacy
                    <select
                      value={privacyType}
                      onChange={(event) => setPrivacyType(event.target.value as typeof privacyType)}
                      className="w-full rounded-xl border border-border bg-input-background px-3 py-2 text-sm font-normal text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="PRIVATE">Private (Approval required)</option>
                      <option value="COMMUNITY_PUBLIC">Community Public</option>
                      <option value="INVITE_ONLY">Invite Only</option>
                    </select>
                  </label>

                  <label className="space-y-1 text-xs font-semibold text-foreground">
                    Max members
                    <input
                      value={maxMembers}
                      onChange={(event) => setMaxMembers(event.target.value)}
                      inputMode="numeric"
                      className="w-full rounded-xl border border-border bg-input-background px-3 py-2 text-sm font-mono font-normal text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </label>
                </div>

                <div className="grid gap-3 pt-1 sm:grid-cols-2">
                  <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700">
                    <span>Require admin approval for join requests</span>
                    <input
                      type="checkbox"
                      checked={approvalRequired}
                      onChange={(e) => setApprovalRequired(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700">
                    <span>Allow external society guests</span>
                    <input
                      type="checkbox"
                      checked={allowExternalMembers}
                      onChange={(e) => setAllowExternalMembers(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </label>
                </div>

                {allowExternalMembers && (
                  <label className="block space-y-1 text-xs font-semibold text-slate-700">
                    Max external guests
                    <input
                      value={maxExternalMembers}
                      onChange={(event) => setMaxExternalMembers(event.target.value)}
                      inputMode="numeric"
                      className="w-40 rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
                    />
                  </label>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Configure circle capabilities</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Capabilities determine which workspace tabs appear inside this circle. You can update them anytime without creating another circle.
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {TOGGLEABLE_CAPABILITIES.map((code) => {
                  const meta = CAPABILITY_META[code];
                  const Icon = meta?.icon ?? Sparkles;
                  const enabled = selectedCaps.has(code);
                  const writable = writableCaps.has(code);
                  return (
                    <button
                      key={code}
                      type="button"
                      disabled={!writable}
                      onClick={() => toggleCapability(code)}
                      className={`flex items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                        enabled
                          ? "border-indigo-300 bg-indigo-50/70"
                          : "border-slate-200 bg-slate-50/60 hover:bg-slate-100/70"
                      } ${!writable ? "cursor-not-allowed opacity-55" : ""}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className={`mt-0.5 rounded-xl p-2 ${enabled ? "bg-indigo-600 text-white" : "bg-white text-slate-500 ring-1 ring-slate-200"}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900">
                              {meta?.label ?? SOCIAL_HUB_CAPABILITY_LABELS[code] ?? code}
                            </span>
                            {code === "KITTY_LEDGER" && (
                              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                Record-Only
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                            {meta?.description}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          enabled ? "bg-indigo-600 text-white" : "bg-white text-slate-500 ring-1 ring-slate-200"
                        }`}
                      >
                        {enabled ? "ON" : "OFF"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedCaps.has("KITTY_LEDGER") && (
                <label className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div className="flex-1 space-y-1">
                    <p className="font-bold">Record-Only Compliance Acknowledgement</p>
                    <p className="text-amber-800">
                      Mana tracks contribution statuses and member-uploaded UPI receipts only. Payouts happen directly between members with no platform fund custody.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={kittyConsentAccepted}
                    onChange={(e) => setKittyConsentAccepted(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-amber-400 text-indigo-600 focus:ring-indigo-500"
                  />
                </label>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-6 py-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 2 && !name.trim()) {
                  toast.error("Please enter a circle name.");
                  return;
                }
                setStep((s) => (s === 1 ? 2 : 3));
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700"
            >
              Next Step <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleCreate()}
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF5722] px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#E64A19] disabled:opacity-50"
            >
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Create {activePreset.createLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
