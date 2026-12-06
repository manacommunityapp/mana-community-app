import { useEffect, useState } from "react";
import { rolePresetService, type RolePreset } from "../../../services/community/modulesService";

const label = (name: string) =>
  name
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");

/** Ready-made roles: a view-only admin, an auditor and a utility manager, built from the permissions that exist. */
export function RolePresetsPanel({ onInstalled }: { onInstalled?: () => void }) {
  const [presets, setPresets] = useState<RolePreset[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    rolePresetService.list().then(setPresets).catch(() => setPresets([]));
  }, []);

  if (presets.length === 0) return null;

  const install = async (preset: RolePreset) => {
    setBusy(preset.name);
    try {
      const done = await rolePresetService.install(preset.name);
      setMessage(`${label(done.name)} is ready with ${done.permissions.length} permissions. Give it to a member from the user list.`);
      onInstalled?.();
    } catch (e) {
      setMessage(e instanceof Error && e.message ? e.message : "Could not set up the role.");
    } finally {
      setBusy("");
    }
  };

  return (
    <section className="bg-card border border-border/80 rounded-xl p-3 sm:p-3.5 space-y-2" aria-label="Ready-made roles">
      <h3 className="text-xs sm:text-sm font-bold text-foreground">Ready-made roles</h3>
      {message && <p role="status" className="text-[11px] text-foreground">{message}</p>}
      <div className="grid gap-2 sm:grid-cols-3">
        {presets.map((p) => (
          <div key={p.name} className="rounded-lg border border-border/70 p-2.5 space-y-1.5">
            <p className="text-xs font-bold text-foreground">{label(p.name)}</p>
            <p className="text-[11px] text-muted-foreground">{p.description}</p>
            <button
              type="button"
              disabled={busy === p.name || p.permissionCount === 0}
              onClick={() => install(p)}
              className="text-[11px] font-semibold text-primary underline disabled:opacity-50"
            >
              Set up with {p.permissionCount} permissions
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
