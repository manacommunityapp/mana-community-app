import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Award, Loader2, MessageSquareReply, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { fileUploadService } from "../../../services/files/fileUploadService";
import {
  interiorsService,
  type InteriorCredential,
  type InteriorReview,
} from "../../../services/interiors/interiorsService";

const LEVELS = ["ENTRY", "ASSOCIATE", "LICENSED", "CERTIFIED", "PROFESSIONAL", "SENIOR", "MASTER"] as const;

export function InteriorCredentialsTab({ providerId }: { providerId: number }) {
  const [credentials, setCredentials] = useState<InteriorCredential[]>([]);
  const [reviews, setReviews] = useState<InteriorReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [credentialType, setCredentialType] = useState("Professional registration");
  const [credentialLevel, setCredentialLevel] = useState<string>("CERTIFIED");
  const [issuer, setIssuer] = useState("");
  const [credentialNumber, setCredentialNumber] = useState("");
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [replyBusyId, setReplyBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [creds, revList] = await Promise.all([
        interiorsService.listMyCredentials(),
        interiorsService.getDesignerReviews(providerId).catch(() => [] as InteriorReview[]),
      ]);
      setCredentials(creds);
      setReviews(revList);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load credentials");
    } finally {
      setLoading(false);
    }
  }, [providerId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      interiorsService.listMyCredentials(),
      interiorsService.getDesignerReviews(providerId).catch(() => [] as InteriorReview[]),
    ])
      .then(([creds, revList]) => {
        if (!active) return;
        setCredentials(creds);
        setReviews(revList);
      })
      .catch(() => {
        if (active) toast.error("Could not load credentials");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [providerId]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!evidenceFile) {
      toast.error("Choose a credential document image or PDF first");
      return;
    }
    setSubmitting(true);
    try {
      const uploaded = await fileUploadService.upload(
        evidenceFile,
        "INTERIORS",
        String(providerId),
        undefined,
        "provider-credential",
      );
      if (!uploaded.id) throw new Error("Upload did not return a media ID");
      await interiorsService.submitCredential({
        credentialType: credentialType.trim(),
        credentialLevel,
        issuer: issuer.trim() || undefined,
        credentialNumber: credentialNumber.trim() || undefined,
        evidenceMediaId: String(uploaded.id),
      });
      setEvidenceFile(null);
      setIssuer("");
      setCredentialNumber("");
      toast.success("Credential submitted for admin verification");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit credential");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (reviewId: number) => {
    const reply = (replyDrafts[reviewId] || "").trim();
    if (!reply) return;
    setReplyBusyId(reviewId);
    try {
      await interiorsService.respondToReview(reviewId, reply);
      toast.success("Reply posted to review");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not post reply");
    } finally {
      setReplyBusyId(null);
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
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-emerald-700" />
          <h3 className="text-base font-bold text-slate-900">Professional credentials</h3>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 rounded-xl bg-slate-50 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600">
              Credential type
              <input
                required
                value={credentialType}
                onChange={(e) => setCredentialType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Level
              <select
                value={credentialLevel}
                onChange={(e) => setCredentialLevel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600">
              Issuer
              <input
                value={issuer}
                onChange={(e) => setIssuer(e.target.value)}
                placeholder="e.g. COA / IIID"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Registration number
              <input
                value={credentialNumber}
                onChange={(e) => setCredentialNumber(e.target.value)}
                placeholder="Optional license / reg no."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </label>
          </div>
          <label className="block text-xs font-semibold text-slate-600">
            Evidence file (image or PDF)
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setEvidenceFile(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-emerald-800"
            />
          </label>
          <Button size="sm" type="submit" disabled={submitting}>
            {submitting ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-2 h-3.5 w-3.5" />}
            Submit credential
          </Button>
        </form>

        <div className="space-y-2">
          {credentials.map((c) => (
            <div key={c.id} className="rounded-lg border border-slate-200 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900">
                  {c.credentialType} · {c.credentialLevel}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                  {c.status}
                </span>
              </div>
              <p className="mt-1 text-slate-500">
                {c.issuer || "Issuer not specified"}
                {c.credentialNumber ? ` · #${c.credentialNumber}` : ""}
              </p>
              {c.reviewNote && <p className="mt-1 text-slate-600">Review note: {c.reviewNote}</p>}
            </div>
          ))}
          {!credentials.length && <p className="text-xs text-slate-500">No credentials submitted yet.</p>}
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <MessageSquareReply className="h-4 w-4 text-emerald-700" />
          <h3 className="text-base font-bold text-slate-900">Resident reviews ({reviews.length})</h3>
        </div>
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div key={rev.id} className="rounded-lg border border-slate-200 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900">{rev.reviewerName}</span>
                <span className="font-bold text-amber-600">{"★".repeat(rev.rating)}</span>
              </div>
              {rev.comment && <p className="mt-1 text-slate-600">{rev.comment}</p>}
              {rev.providerResponse ? (
                <p className="mt-2 rounded bg-emerald-50 p-2 text-emerald-900">
                  <strong>Your reply:</strong> {rev.providerResponse}
                </p>
              ) : (
                <div className="mt-2 flex gap-2">
                  <input
                    value={replyDrafts[rev.id] ?? ""}
                    onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))}
                    placeholder="Write a public response to this review…"
                    className="min-w-0 flex-1 rounded border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={replyBusyId === rev.id || !(replyDrafts[rev.id] || "").trim()}
                    onClick={() => void handleReply(rev.id)}
                  >
                    Reply
                  </Button>
                </div>
              )}
            </div>
          ))}
          {!reviews.length && <p className="text-xs text-slate-500">No resident reviews yet.</p>}
        </div>
      </section>
    </div>
  );
}
