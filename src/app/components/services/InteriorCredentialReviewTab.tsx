import { useCallback, useEffect, useState } from "react";
import { Award, CheckCircle, ExternalLink, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { mediaService, type MediaResponse } from "../../../services/files/mediaService";
import {
  interiorsService,
  type InteriorCredential,
} from "../../../services/interiors/interiorsService";

export function InteriorCredentialReviewTab() {
  const [items, setItems] = useState<InteriorCredential[]>([]);
  const [mediaMap, setMediaMap] = useState<Record<string, MediaResponse | null>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const pending = await interiorsService.listPendingCredentials();
      setItems(pending);
      const entries = await Promise.all(
        pending.map(async (c) => {
          try {
            return [c.evidenceMediaId, await mediaService.getById(c.evidenceMediaId)] as const;
          } catch {
            return [c.evidenceMediaId, null] as const;
          }
        }),
      );
      setMediaMap(Object.fromEntries(entries));
    } catch {
      toast.error("Failed to load pending designer credentials");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    interiorsService
      .listPendingCredentials()
      .then(async (pending) => {
        if (!active) return;
        setItems(pending);
        const entries = await Promise.all(
          pending.map(async (c) => {
            try {
              return [c.evidenceMediaId, await mediaService.getById(c.evidenceMediaId)] as const;
            } catch {
              return [c.evidenceMediaId, null] as const;
            }
          }),
        );
        if (active) setMediaMap(Object.fromEntries(entries));
      })
      .catch(() => {
        if (active) toast.error("Failed to load pending designer credentials");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const decide = async (id: number, decision: "APPROVED" | "REJECTED") => {
    setBusyId(id);
    try {
      await interiorsService.reviewCredential(id, decision, notes[id]?.trim() || undefined);
      toast.success(`Credential ${decision.toLowerCase()}`);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not review credential");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Award className="h-4 w-4 text-emerald-700" />
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          Pending Designer Credentials ({items.length})
        </h3>
      </div>

      {items.map((cred) => {
        const evidenceUrl = mediaMap[cred.evidenceMediaId]?.url;
        return (
          <div
            key={cred.id}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-[#1E1E36]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Provider #{cred.providerId} · {cred.credentialType} ({cred.credentialLevel})
                </h4>
                <p className="mt-0.5 text-xs text-slate-500">
                  {cred.issuer || "Issuer not provided"}
                  {cred.credentialNumber ? ` · Reg #${cred.credentialNumber}` : ""}
                </p>
              </div>
              {evidenceUrl && (
                <a
                  href={evidenceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  View evidence <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={notes[cred.id] ?? ""}
                onChange={(e) => setNotes((prev) => ({ ...prev, [cred.id]: e.target.value }))}
                placeholder="Verification note (required if rejecting)…"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
              <Button
                size="sm"
                disabled={busyId === cred.id}
                onClick={() => void decide(cred.id, "APPROVED")}
              >
                <CheckCircle className="mr-1 h-4 w-4" /> Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busyId === cred.id}
                onClick={() => void decide(cred.id, "REJECTED")}
              >
                <XCircle className="mr-1 h-4 w-4" /> Reject
              </Button>
            </div>
          </div>
        );
      })}

      {items.length === 0 && (
        <p className="py-8 text-center text-slate-400">No pending designer credentials to review</p>
      )}
    </div>
  );
}
