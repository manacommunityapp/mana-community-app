import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CreditCard,
  Download,
  FileCheck2,
  GitPullRequest,
  Loader2,
  MapPin,
  PackageCheck,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import {
  interiorsService,
  type InteriorChangeRequest,
  type InteriorPaymentMilestone,
  type InteriorProject,
  type InteriorQuote,
  type InteriorSiteVisit,
} from "../../../services/interiors/interiorsService";
import { mediaService, type MediaResponse } from "../../../services/files/mediaService";
import { useAuth } from "../../../contexts/AuthContext";
import type { RazorpayCheckoutOptions, RazorpaySuccessPayload } from "../../../types/payment";
import { InteriorProjectProgress } from "./InteriorProjectProgress";

declare global {
  interface Window {
    Cashfree?: (opts: { mode: "sandbox" | "production" }) => {
      checkout: (opts: { paymentSessionId: string; redirectTarget?: "_modal" | "_self" | "_blank" }) => Promise<{ error?: { message?: string }; paymentDetails?: unknown }>;
    };
  }
}

function loadScript(src: string, check: () => boolean): Promise<boolean> {
  if (typeof window !== "undefined" && check()) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function money(value: number | null | undefined) {
  return `₹${(value ?? 0).toLocaleString("en-IN")}`;
}

function ProjectAttachments({ attachments }: { attachments: InteriorProject["attachments"] }) {
  const [media, setMedia] = useState<Record<string, MediaResponse | null>>({});
  useEffect(() => {
    let active = true;
    void Promise.all(
      attachments.map(async (attachment) => {
        try {
          return [attachment.mediaId, await mediaService.getById(attachment.mediaId)] as const;
        } catch {
          return [attachment.mediaId, null] as const;
        }
      }),
    ).then((items) => {
      if (active) setMedia(Object.fromEntries(items));
    });
    return () => {
      active = false;
    };
  }, [attachments]);
  if (!attachments.length) return null;
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-bold">Plans and reference files</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {attachments.map((attachment) => (
          <li key={attachment.mediaId}>
            {media[attachment.mediaId]?.url ? (
              <a
                href={media[attachment.mediaId]?.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                <Download className="h-3.5 w-3.5" />
                {attachment.fileName}
              </a>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {attachment.fileName}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function downloadQuotePdf(project: InteriorProject, quote: InteriorQuote) {
  const lines = [
    "MANA INTERIORS - PROJECT QUOTATION",
    `Project: ${project.title}`,
    `Designer: ${quote.providerName}`,
    `Version: v${quote.versionNumber ?? 1}`,
    `Area: ${project.locality}`,
    `Home: ${project.propertyType}, ${project.homeSize}`,
    `Prepared: ${new Date(quote.createdAt).toLocaleDateString("en-IN")}`,
    "",
    "COST BREAKDOWN",
    `Materials allowance: ${money(quote.materialAllowance)}`,
    `Labour: ${money(quote.laborAmount)}`,
    `GST / tax: ${money(quote.taxAmount)}`,
    `Quoted total: ${money(quote.quotedAmount)}`,
    `Estimated duration: ${quote.estimatedDurationDays ?? "To be agreed"} days`,
    "",
    "BILL OF QUANTITIES",
    ...(quote.lineItems.length
      ? quote.lineItems.map(
          (item) =>
            `${item.category} | ${item.description} | ${item.quantity} ${item.unit} x ${money(item.unitPrice)} | margin ${item.marginPercent}% | GST ${item.taxPercent}% | ${money(item.lineTotal)}`,
        )
      : ["No itemized BOQ supplied."]),
    "",
    "SCOPE AND NOTES",
    project.projectScope,
    quote.notes || "No additional notes provided.",
    "",
    "This quotation was generated from the Mana Community Interiors marketplace.",
  ];
  const escaped = lines.map((line) =>
    line
      .normalize("NFKD")
      .replace(/[^\x20-\x7E]/g, "")
      .replace(/([\\()])/g, "\\$1")
      .slice(0, 105),
  );
  const pageLines = Array.from({ length: Math.ceil(escaped.length / 40) }, (_, index) =>
    escaped.slice(index * 40, (index + 1) * 40),
  );
  const fontObjectId = 3 + pageLines.length * 2;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pageLines.map((_, index) => `${3 + index * 2} 0 R`).join(" ")}] /Count ${pageLines.length} >>`,
  ];
  pageLines.forEach((page, index) => {
    const pageObjectId = 3 + index * 2;
    const contentObjectId = pageObjectId + 1;
    const stream = [
      "BT",
      "/F1 10 Tf",
      "48 790 Td",
      ...page.flatMap((line, lineIndex) =>
        index === 0 && lineIndex === 0
          ? [`/F1 15 Tf (${line}) Tj`, "/F1 10 Tf", "0 -28 Td"]
          : [`(${line}) Tj`, "0 -18 Td"],
      ),
      "ET",
    ].join("\n");
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 ${fontObjectId} 0 R >> >> /Contents ${contentObjectId} 0 R >>`,
    );
    objects.push(`<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`);
  });
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(new TextEncoder().encode(pdf).length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = new TextEncoder().encode(pdf).length;
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)
    .join("")}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `mana-interiors-quote-${quote.id}.pdf`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function InteriorProjects() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUserId = user?.userId ? Number(user.userId) : null;

  const [projects, setProjects] = useState<InteriorProject[]>([]);
  const [project, setProject] = useState<InteriorProject | null>(null);
  const [siteVisits, setSiteVisits] = useState<InteriorSiteVisit[]>([]);
  const [changes, setChanges] = useState<InteriorChangeRequest[]>([]);
  const [milestones, setMilestones] = useState<InteriorPaymentMilestone[]>([]);
  const [designerNames, setDesignerNames] = useState<Record<number, string>>({});

  const [loading, setLoading] = useState(true);
  const [acceptingQuote, setAcceptingQuote] = useState<number | null>(null);
  const [revisingQuoteId, setRevisingQuoteId] = useState<number | null>(null);
  const [revisionNote, setRevisionNote] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Site visit form state
  const [visitProviderId, setVisitProviderId] = useState<string>("");
  const [visitDate, setVisitDate] = useState<string>("");
  const [visitSlot, setVisitSlot] = useState<string>("10:00 AM - 12:00 PM");
  const [visitNotes, setVisitNotes] = useState<string>("");
  const [visitBusy, setVisitBusy] = useState(false);

  // Change request form state
  const [changeDesc, setChangeDesc] = useState("");
  const [changeScope, setChangeScope] = useState("");
  const [changePrice, setChangePrice] = useState("");
  const [changeBusy, setChangeBusy] = useState(false);

  // Milestone payment state
  const [msTitle, setMsTitle] = useState("");
  const [msAmount, setMsAmount] = useState("");
  const [msDueDate, setMsDueDate] = useState("");
  const [msTaskLink, setMsTaskLink] = useState("");
  const [msBusyId, setMsBusyId] = useState<number | null>(null);
  const [addingMilestone, setAddingMilestone] = useState(false);
  const [invoiceDrafts, setInvoiceDrafts] = useState<Record<number, string>>({});
  const [procuringBoq, setProcuringBoq] = useState(false);

  const loadProjectDetails = useCallback(async (projectId: number) => {
    const proj = await interiorsService.getProject(projectId);
    setProject(proj);

    const [visitList, changeList, milestoneList] = await Promise.all([
      interiorsService.listSiteVisits(projectId).catch(() => proj.siteVisits ?? []),
      proj.workOrder ? interiorsService.listChangeRequests(projectId).catch(() => []) : Promise.resolve([]),
      proj.workOrder ? interiorsService.listPaymentMilestones(projectId).catch(() => []) : Promise.resolve([]),
    ]);
    setSiteVisits(visitList);
    setChanges(changeList);
    setMilestones(milestoneList);

    if (proj.invitedDesignerIds?.length) {
      setVisitProviderId((current) => current || String(proj.invitedDesignerIds[0]));
      const entries = await Promise.all(
        proj.invitedDesignerIds.map(async (providerId) => {
          try {
            const d = await interiorsService.getDesigner(providerId);
            return [providerId, d.businessName || d.userName || `Designer #${providerId}`] as const;
          } catch {
            return [providerId, `Designer #${providerId}`] as const;
          }
        }),
      );
      setDesignerNames(Object.fromEntries(entries));
    }
  }, []);

  const load = useCallback(async () => {
    try {
      if (id) await loadProjectDetails(Number(id));
      else setProjects(await interiorsService.listMyProjects());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load your interiors projects");
    } finally {
      setLoading(false);
    }
  }, [id, loadProjectDetails]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        if (id) {
          await loadProjectDetails(Number(id));
        } else {
          const list = await interiorsService.listMyProjects();
          if (active) setProjects(list);
        }
      } catch (error) {
        if (active) toast.error(error instanceof Error ? error.message : "Could not load your interiors projects");
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [id, loadProjectDetails]);

  const acceptQuote = async (quoteId: number) => {
    if (!project) return;
    setAcceptingQuote(quoteId);
    try {
      await interiorsService.acceptQuote(project.id, quoteId);
      toast.success("Quote accepted. Your project is now assigned.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not accept this quote");
    } finally {
      setAcceptingQuote(null);
    }
  };

  const sendRevisionRequest = async (quoteId: number) => {
    if (!project || !revisionNote.trim()) return;
    try {
      await interiorsService.requestQuoteRevision(project.id, quoteId, revisionNote.trim());
      toast.success("Revision request sent to designer");
      setRevisingQuoteId(null);
      setRevisionNote("");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not request quote revision");
    }
  };

  const scheduleSiteVisit = async (event: FormEvent) => {
    event.preventDefault();
    if (!project || !visitProviderId || !visitDate) return;
    setVisitBusy(true);
    try {
      await interiorsService.requestSiteVisit(project.id, {
        providerId: Number(visitProviderId),
        scheduledDate: visitDate,
        timeSlot: visitSlot.trim() || undefined,
        visitNotes: visitNotes.trim() || undefined,
      });
      toast.success("Site visit requested");
      setVisitNotes("");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not request site visit");
    } finally {
      setVisitBusy(false);
    }
  };

  const cancelSiteVisit = async (visitId: number) => {
    if (!project) return;
    setVisitBusy(true);
    try {
      await interiorsService.updateSiteVisit(project.id, visitId, { status: "CANCELLED" });
      toast.success("Site visit cancelled");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not cancel site visit");
    } finally {
      setVisitBusy(false);
    }
  };

  const submitChangeRequest = async (event: FormEvent) => {
    event.preventDefault();
    if (!project || !changeDesc.trim()) return;
    setChangeBusy(true);
    try {
      await interiorsService.createChangeRequest(project.id, {
        description: changeDesc.trim(),
        scopeDelta: changeScope.trim() || undefined,
        priceDelta: changePrice ? Number(changePrice) : undefined,
      });
      setChangeDesc("");
      setChangeScope("");
      setChangePrice("");
      toast.success("Change request submitted");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit change request");
    } finally {
      setChangeBusy(false);
    }
  };

  const decideChange = async (changeId: number, decision: "APPROVED" | "REJECTED") => {
    if (!project) return;
    setChangeBusy(true);
    try {
      await interiorsService.decideChangeRequest(project.id, changeId, decision);
      toast.success(`Change request ${decision.toLowerCase()}`);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update change request");
    } finally {
      setChangeBusy(false);
    }
  };

  const addPaymentMilestone = async (event: FormEvent) => {
    event.preventDefault();
    const amount = Number(msAmount);
    if (!project || !msTitle.trim() || !Number.isFinite(amount) || amount <= 0) return;
    setAddingMilestone(true);
    try {
      await interiorsService.addPaymentMilestone(project.id, {
        title: msTitle.trim(),
        amount,
        dueDate: msDueDate || undefined,
        workMilestoneId: msTaskLink || undefined,
      });
      setMsTitle("");
      setMsAmount("");
      setMsDueDate("");
      setMsTaskLink("");
      toast.success("Payment milestone added");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add payment milestone");
    } finally {
      setAddingMilestone(false);
    }
  };

  const payMilestone = async (milestone: InteriorPaymentMilestone) => {
    if (!project) return;
    setMsBusyId(milestone.id);
    try {
      const checkout = await interiorsService.checkoutMilestone(project.id, milestone.id);
      if (checkout.gateway === "RAZORPAY" && checkout.razorpayKeyId) {
        const ok = await loadScript("https://checkout.razorpay.com/v1/checkout.js", () => Boolean(window.Razorpay));
        if (!ok || !window.Razorpay) throw new Error("Failed to load Razorpay checkout");
        const options: RazorpayCheckoutOptions = {
          key: checkout.razorpayKeyId,
          amount: Math.round(checkout.amount * 100),
          currency: checkout.currency || "INR",
          name: "Mana Interiors Escrow",
          description: milestone.title,
          order_id: checkout.orderId,
          prefill: {
            name: (user as { fullName?: string } | null)?.fullName ?? "",
            email: (user as { email?: string } | null)?.email ?? "",
            contact: (user as { phone?: string } | null)?.phone ?? "",
          },
          theme: { color: "#17261f" },
          handler: async (payload: RazorpaySuccessPayload) => {
            try {
              await interiorsService.authorizeMilestone(project.id, milestone.id, {
                gateway: "RAZORPAY",
                orderId: payload.razorpay_order_id,
                paymentId: payload.razorpay_payment_id,
                signature: payload.razorpay_signature,
              });
              toast.success("Milestone payment authorized in escrow");
              await load();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Payment verification failed");
            }
          },
        };
        new window.Razorpay(options).open();
      } else if (checkout.gateway === "CASHFREE" && checkout.paymentSessionId) {
        const ok = await loadScript("https://sdk.cashfree.com/js/v3/cashfree.js", () => Boolean(window.Cashfree));
        if (ok && window.Cashfree) {
          const cfMode = import.meta.env.MODE === "production" ? "production" : "sandbox";
          const cashfree = window.Cashfree({ mode: cfMode });
          const result = await cashfree.checkout({
            paymentSessionId: checkout.paymentSessionId,
            redirectTarget: "_modal",
          });
          if (result?.error?.message) {
            throw new Error(result.error.message);
          }
          await interiorsService.authorizeMilestone(project.id, milestone.id, {
            gateway: "CASHFREE",
            orderId: checkout.orderId,
          });
          toast.success("Milestone payment authorized in escrow");
          await load();
        } else {
          toast.info(`Cashfree order ${checkout.orderId} created. Complete payment and click Verify payment.`);
          await load();
        }
      } else {
        toast.info(`Payment order ${checkout.orderId} initiated.`);
        await load();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not initiate milestone payment");
    } finally {
      setMsBusyId(null);
    }
  };

  const verifyPendingMilestone = async (milestone: InteriorPaymentMilestone) => {
    if (!project || !milestone.paymentGateway) return;
    const orderId =
      milestone.paymentGateway === "CASHFREE" ? milestone.cashfreeManaOrderId : milestone.razorpayOrderId;
    if (!orderId) return;
    setMsBusyId(milestone.id);
    try {
      await interiorsService.authorizeMilestone(project.id, milestone.id, {
        gateway: milestone.paymentGateway,
        orderId,
        paymentId: milestone.razorpayPaymentId || undefined,
      });
      toast.success("Milestone payment verified and authorized");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Payment not yet settled");
    } finally {
      setMsBusyId(null);
    }
  };

  const releaseMilestone = async (milestone: InteriorPaymentMilestone) => {
    if (!project) return;
    setMsBusyId(milestone.id);
    try {
      await interiorsService.releaseMilestone(project.id, milestone.id);
      toast.success("Escrow milestone released to designer");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not release milestone");
    } finally {
      setMsBusyId(null);
    }
  };

  const linkInvoice = async (milestoneId: number) => {
    if (!project) return;
    const ref = (invoiceDrafts[milestoneId] || "").trim();
    if (!ref) return;
    setMsBusyId(milestoneId);
    try {
      await interiorsService.linkMilestoneInvoice(project.id, milestoneId, ref);
      toast.success("Invoice linked");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not link invoice");
    } finally {
      setMsBusyId(null);
    }
  };

  const procureBoq = async () => {
    if (!project) return;
    setProcuringBoq(true);
    try {
      const order = await interiorsService.checkoutProjectBoq(project.id);
      toast.success(`Material order ${order.orderNumber} created from BOQ`);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create BOQ material order");
    } finally {
      setProcuringBoq(false);
    }
  };

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!project) return;
    const form = new FormData(event.currentTarget);
    setSubmittingReview(true);
    try {
      await interiorsService.reviewProject(project.id, {
        rating: Number(form.get("rating")),
        qualityRating: Number(form.get("qualityRating")),
        punctualityRating: Number(form.get("punctualityRating")),
        behaviorRating: Number(form.get("behaviorRating")),
        comment: String(form.get("comment") || "").trim(),
      });
      await load();
      toast.success("Thanks for reviewing your designer");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit your review");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-700" />
      </div>
    );
  }

  if (!id) {
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9b7651]">Mana Interiors</p>
            <h1 className="mt-1 text-2xl font-bold">My projects</h1>
            <p className="mt-1 text-sm text-slate-500">Track enquiries and compare designer quotes.</p>
          </div>
          <Button variant="outline" onClick={() => navigate("/services/interiors")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Browse designers
          </Button>
        </div>
        {projects.length ? (
          <div className="space-y-3">
            {projects.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(`/services/interiors/projects/${item.id}`)}
                className="flex w-full items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-emerald-300 hover:shadow-sm"
              >
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold">{item.title}</h2>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3 w-3" />
                    {item.locality} · {item.propertyType} · {item.homeSize}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {item.quotes.length} quote{item.quotes.length === 1 ? "" : "s"} ·{" "}
                    {new Date(item.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-600">
                  {item.status.replaceAll("_", " ")}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-emerald-700" />
            <h2 className="mt-3 text-base font-bold">No interiors projects yet</h2>
            <p className="mt-1 text-sm text-slate-500">Create a project brief to get matched with designers.</p>
            <Button className="mt-5" onClick={() => navigate("/services/interiors")}>
              Explore designers <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-4xl py-12 text-center">
        <h1 className="text-xl font-bold">Project not found</h1>
        <Button className="mt-4" variant="outline" onClick={() => navigate("/services/interiors/projects")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to my projects
        </Button>
      </div>
    );
  }

  const workTasks: Array<{ id?: string; title?: string }> = (() => {
    if (!project.workOrder?.checklistItems) return [];
    try {
      const parsed: unknown = JSON.parse(project.workOrder.checklistItems);
      return Array.isArray(parsed) ? (parsed as Array<{ id?: string; title?: string }>) : [];
    } catch {
      return [];
    }
  })();

  const acceptedQuote = project.quotes.find((q) => q.status === "ACCEPTED");
  const hasMappedBoq = Boolean(acceptedQuote?.lineItems?.some((li) => li.catalogProductId && li.procurementQuantity));
  const visitDesignerOptions = Array.from(
    new Map(
      [
        ...(project.workOrder ? [[project.workOrder.providerId ?? 0, project.workOrder.providerName] as const] : []),
        ...project.quotes.map((q) => [q.providerId, q.providerName] as const),
        ...(project.invitedDesignerIds ?? []).map((pid) => [pid, designerNames[pid] || `Designer #${pid}`] as const),
      ].filter(([pid]) => pid > 0),
    ).entries(),
  );

  const lifecycleSteps = [
    { label: "Brief", done: true },
    { label: "Site Visit", done: siteVisits.some((v) => v.status === "CONFIRMED" || v.status === "COMPLETED") },
    { label: "Quotation", done: project.quotes.length > 0 },
    { label: "Approval", done: Boolean(acceptedQuote || project.workOrder) },
    { label: "Escrow", done: milestones.some((m) => m.status === "AUTHORIZED" || m.status === "RELEASED") },
    { label: "Completion", done: project.workOrder?.status === "COMPLETED" && project.workOrder?.residentSignoff },
    { label: "Review", done: Boolean(project.review) },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" className="px-0" onClick={() => navigate("/services/interiors/projects")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            My projects
          </Button>
          <div className="flex flex-wrap gap-2">
            {hasMappedBoq && (
              <Button variant="outline" disabled={procuringBoq} onClick={() => void procureBoq()}>
                {procuringBoq ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PackageCheck className="mr-2 h-4 w-4" />}
                Order BOQ materials
              </Button>
            )}
            <Button variant="outline" onClick={() => navigate(`/services/interiors/vendors?projectId=${project.id}`)}>
              <Store className="mr-2 h-4 w-4" />
              Shop project materials
            </Button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9b7651]">Project #{project.id}</p>
            <h1 className="mt-1 text-2xl font-bold">{project.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {project.locality}
              </span>
              <span>
                {project.propertyType} · {project.homeSize}
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-4 w-4" />
                Created {new Date(project.createdAt).toLocaleDateString("en-IN")}
              </span>
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold uppercase text-emerald-800">
            {project.status.replaceAll("_", " ")}
          </span>
        </div>

        <ol className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7">
          {lifecycleSteps.map((step, index) => (
            <li
              key={step.label}
              className={`rounded-xl border px-2.5 py-2 text-center text-[11px] font-semibold ${
                step.done ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white text-slate-500"
              }`}
            >
              <span className="block text-[9px] font-bold uppercase opacity-70">0{index + 1}</span>
              {step.label}
            </li>
          ))}
        </ol>
      </div>

      {project.workOrder && (
        <InteriorProjectProgress
          workOrder={project.workOrder}
          projectId={project.id}
          milestoneApprovals={project.milestoneApprovals ?? []}
          onChanged={() => {
            void load();
          }}
        />
      )}

      <ProjectAttachments attachments={project.attachments ?? []} />

      {Boolean(project.materialOrders?.length) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold">Material orders</h2>
            <span className="text-xs text-slate-500">
              {project.materialOrders.length} order{project.materialOrders.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {project.materialOrders.map((order) => (
              <article
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5"
              >
                <div>
                  <p className="text-xs font-bold">{order.orderNumber}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {order.items.map((item) => `${item.title} × ${item.quantity}`).join(", ")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold">{money(order.totalAmount)}</p>
                  <p className="mt-1 text-[10px] font-semibold uppercase text-emerald-700">
                    {order.status.replaceAll("_", " ")}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {project.workOrder && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                Project tracking · {project.workOrder.providerName}
              </p>
              <h2 className="mt-1 text-lg font-bold">{project.workOrder.status.replaceAll("_", " ")}</h2>
              <p className="mt-1 text-sm text-emerald-900/70">
                {project.workOrder.notes || "Your designer will update the work order as the project progresses."}
              </p>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-emerald-800">
              {project.workOrder.status === "COMPLETED" ? "Completed" : "In progress"}
            </span>
          </div>
          <div className="mt-4 grid gap-2 text-xs text-emerald-900/80 sm:grid-cols-3">
            <span>
              Scheduled start:{" "}
              <strong>
                {project.workOrder.scheduledStart
                  ? new Date(project.workOrder.scheduledStart).toLocaleDateString("en-IN")
                  : "To be scheduled"}
              </strong>
            </span>
            <span>
              Provider sign-off: <strong>{project.workOrder.providerSignoff ? "Complete" : "Pending"}</strong>
            </span>
            <span>
              Your sign-off: <strong>{project.workOrder.residentSignoff ? "Complete" : "Pending"}</strong>
            </span>
          </div>
        </section>
      )}

      {project.workOrder?.status === "COMPLETED" &&
        (project.review ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold">Your review</h2>
            <p className="mt-2 text-sm">
              {"★".repeat(project.review.rating)}
              {"☆".repeat(5 - project.review.rating)}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{project.review.comment}</p>
          </section>
        ) : (
          <form onSubmit={submitReview} className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold">Review your completed project</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              {[
                ["rating", "Overall"],
                ["qualityRating", "Quality"],
                ["punctualityRating", "Punctuality"],
                ["behaviorRating", "Communication"],
              ].map(([name, label]) => (
                <label key={name} className="text-xs font-semibold text-slate-600">
                  {label}
                  <select
                    name={name}
                    required
                    defaultValue="5"
                    className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm"
                  >
                    <option value="5">5 · Excellent</option>
                    <option value="4">4 · Good</option>
                    <option value="3">3 · Okay</option>
                    <option value="2">2 · Poor</option>
                    <option value="1">1 · Bad</option>
                  </select>
                </label>
              ))}
            </div>
            <textarea
              name="comment"
              rows={3}
              maxLength={2000}
              placeholder="Share a few details about your experience"
              className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
            <Button type="submit" className="mt-3" disabled={submittingReview}>
              {submittingReview ? "Submitting…" : "Submit review"}
            </Button>
          </form>
        ))}

      {/* Brief & Quotes */}
      <section className="grid gap-4 lg:grid-cols-[.8fr_1.2fr]">
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold">Project brief</h2>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{project.projectScope}</p>
          {(project.stylePreference || project.focusAreas?.length > 0) && (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="text-xs font-bold text-slate-600">Design preferences</p>
              {project.stylePreference && <p className="mt-1 text-sm text-slate-800">{project.stylePreference}</p>}
              {Boolean(project.focusAreas?.length) && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {project.focusAreas.map((area) => (
                    <span
                      key={area}
                      className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-500">Budget range</p>
            <p className="mt-1 text-sm font-bold">
              {money(project.budgetMin)} – {money(project.budgetMax)}
            </p>
          </div>
          {project.preferredStart && <p className="mt-2 text-xs text-slate-500">Preferred start: {project.preferredStart}</p>}
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Designer quotes</h2>
            <span className="text-xs text-slate-500">{project.quotes.length} received</span>
          </div>
          {project.quotes.length ? (
            <div className="mt-4 space-y-3">
              {project.quotes.map((quote) => (
                <div key={quote.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold">{quote.providerName}</h3>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          v{quote.versionNumber ?? 1}
                        </span>
                        {quote.status === "ACCEPTED" && <BadgeCheck className="h-4 w-4 text-emerald-700" />}
                        {quote.status === "REVISION_REQUESTED" && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Revision requested
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {quote.estimatedDurationDays ?? "—"} days · sent {new Date(quote.createdAt).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                    <p className="text-lg font-bold">{money(quote.quotedAmount)}</p>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600 sm:grid-cols-4">
                    <span>
                      Materials <strong className="block text-slate-900">{money(quote.materialAllowance)}</strong>
                    </span>
                    <span>
                      Labour <strong className="block text-slate-900">{money(quote.laborAmount)}</strong>
                    </span>
                    <span>
                      GST / tax <strong className="block text-slate-900">{money(quote.taxAmount)}</strong>
                    </span>
                    <span>
                      Total <strong className="block text-slate-900">{money(quote.quotedAmount)}</strong>
                    </span>
                  </div>
                  {quote.notes && <p className="mt-3 whitespace-pre-wrap text-xs leading-5 text-slate-600">{quote.notes}</p>}
                  {quote.revisionNote && (
                    <p className="mt-2 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900">
                      <strong>Your revision request:</strong> {quote.revisionNote}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => downloadQuotePdf(project, quote)}>
                      <Download className="mr-2 h-3.5 w-3.5" />
                      Download PDF
                    </Button>
                    {!project.workOrder && quote.status === "SUBMITTED" && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setRevisingQuoteId(revisingQuoteId === quote.id ? null : quote.id);
                            setRevisionNote("");
                          }}
                        >
                          <RotateCcw className="mr-2 h-3.5 w-3.5" />
                          Request revision
                        </Button>
                        <Button
                          size="sm"
                          disabled={acceptingQuote !== null}
                          onClick={() => void acceptQuote(quote.id)}
                        >
                          {acceptingQuote === quote.id ? (
                            <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ReceiptText className="mr-2 h-3.5 w-3.5" />
                          )}
                          Accept quote
                        </Button>
                      </>
                    )}
                  </div>
                  {revisingQuoteId === quote.id && (
                    <div className="mt-3 flex flex-col gap-2 rounded-lg bg-slate-50 p-3 sm:flex-row">
                      <input
                        value={revisionNote}
                        onChange={(e) => setRevisionNote(e.target.value)}
                        placeholder="Describe changes needed to BOQ, materials or pricing…"
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      />
                      <Button size="sm" disabled={!revisionNote.trim()} onClick={() => void sendRevisionRequest(quote.id)}>
                        Send revision request
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-xl bg-slate-50 px-4 py-8 text-center">
              <p className="text-sm font-semibold">Waiting for designer quotes</p>
              <p className="mt-1 text-xs text-slate-500">We’ll show proposals here as designers respond.</p>
            </div>
          )}
        </article>
      </section>

      {/* Site Visits */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-emerald-700" />
            <h2 className="text-sm font-bold">Site visits &amp; measurements</h2>
          </div>
          <span className="text-xs text-slate-500">{siteVisits.length} scheduled</span>
        </div>
        {visitDesignerOptions.length > 0 && (
          <form onSubmit={(e) => void scheduleSiteVisit(e)} className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-4">
            <select
              value={visitProviderId}
              onChange={(e) => setVisitProviderId(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
              required
            >
              {visitDesignerOptions.map(([pid, name]) => (
                <option key={pid} value={pid}>
                  {name}
                </option>
              ))}
            </select>
            <input
              type="date"
              required
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
            />
            <input
              value={visitSlot}
              onChange={(e) => setVisitSlot(e.target.value)}
              placeholder="Preferred slot (e.g. 10 AM - 12 PM)"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
            />
            <Button size="sm" type="submit" disabled={visitBusy || !visitDate}>
              {visitBusy ? "Saving…" : "Request site visit"}
            </Button>
            <input
              value={visitNotes}
              onChange={(e) => setVisitNotes(e.target.value)}
              placeholder="Gate instructions, tower/flat number, areas to measure…"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs sm:col-span-4"
            />
          </form>
        )}
        {siteVisits.length > 0 ? (
          <div className="mt-3 space-y-2">
            {siteVisits.map((visit) => (
              <div key={visit.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs">
                <div>
                  <p className="font-bold text-slate-800">
                    {visit.providerName} · {visit.scheduledDate}
                    {visit.timeSlot ? ` (${visit.timeSlot})` : ""}
                  </p>
                  {visit.visitNotes && <p className="mt-0.5 text-slate-600">{visit.visitNotes}</p>}
                  {visit.measurementsSummary && (
                    <p className="mt-1 font-medium text-emerald-800">Site measurements: {visit.measurementsSummary}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-700">
                    {visit.status}
                  </span>
                  {(visit.status === "REQUESTED" || visit.status === "CONFIRMED" || visit.status === "RESCHEDULED") && (
                    <button
                      type="button"
                      disabled={visitBusy}
                      onClick={() => void cancelSiteVisit(visit.id)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-xs text-slate-500">Schedule an on-site visit before finalizing your quotation.</p>
        )}
      </section>

      {/* Post-award Change Requests & Escrow Milestones */}
      {project.workOrder && (
        <section className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold">
                <GitPullRequest className="h-4 w-4 text-emerald-700" />
                Scope change requests
              </h2>
              <span className="text-xs text-slate-500">{changes.length} total</span>
            </div>
            <form onSubmit={(e) => void submitChangeRequest(e)} className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3">
              <input
                required
                value={changeDesc}
                onChange={(e) => setChangeDesc(e.target.value)}
                placeholder="Change summary (e.g. Upgrade kitchen shutters to acrylic)"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  value={changeScope}
                  onChange={(e) => setChangeScope(e.target.value)}
                  placeholder="Scope / material delta"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  step="0.01"
                  value={changePrice}
                  onChange={(e) => setChangePrice(e.target.value)}
                  placeholder="Price delta ₹ (optional)"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                />
              </div>
              <Button size="sm" type="submit" disabled={changeBusy || !changeDesc.trim()}>
                {changeBusy ? "Submitting…" : "Propose change request"}
              </Button>
            </form>
            <div className="mt-3 space-y-2">
              {changes.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">{c.description}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                      {c.status}
                    </span>
                  </div>
                  {(c.scopeDelta || c.priceDelta != null) && (
                    <p className="mt-1 text-slate-600">
                      {c.scopeDelta}
                      {c.priceDelta != null ? `${c.scopeDelta ? " · " : ""}Cost impact: ${money(c.priceDelta)}` : ""}
                    </p>
                  )}
                  {c.status === "PENDING" && currentUserId !== c.proposedBy && (
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" disabled={changeBusy} onClick={() => void decideChange(c.id, "APPROVED")}>
                        Approve change
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={changeBusy}
                        onClick={() => void decideChange(c.id, "REJECTED")}
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              {!changes.length && <p className="text-xs text-slate-500">No scope change requests yet.</p>}
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Escrow payment schedule
              </h2>
              <span className="text-xs text-slate-500">{milestones.length} milestone{milestones.length === 1 ? "" : "s"}</span>
            </div>
            <form onSubmit={(e) => void addPaymentMilestone(e)} className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  required
                  value={msTitle}
                  onChange={(e) => setMsTitle(e.target.value)}
                  placeholder="Milestone title (e.g. Booking advance)"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  value={msAmount}
                  onChange={(e) => setMsAmount(e.target.value)}
                  placeholder="Amount ₹"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="date"
                  value={msDueDate}
                  onChange={(e) => setMsDueDate(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <select
                  value={msTaskLink}
                  onChange={(e) => setMsTaskLink(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="">Optional work-milestone gate</option>
                  {workTasks
                    .filter((t) => Boolean(t.id))
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        Gate: {t.title || t.id}
                      </option>
                    ))}
                </select>
              </div>
              <Button size="sm" type="submit" disabled={addingMilestone || !msTitle.trim() || !msAmount}>
                {addingMilestone ? "Adding…" : "Add payment milestone"}
              </Button>
            </form>
            <div className="mt-3 space-y-2">
              {milestones.map((m) => (
                <div key={m.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">{m.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {m.dueDate ? `Due ${m.dueDate} · ` : ""}
                        {m.status.replaceAll("_", " ")}
                        {m.payoutReference ? ` · Ref: ${m.payoutReference}` : ""}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-emerald-800">{money(m.amount)}</p>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(m.status === "SCHEDULED" || m.status === "PAYMENT_PENDING") && (
                      <Button size="sm" disabled={msBusyId === m.id} onClick={() => void payMilestone(m)}>
                        <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                        Pay milestone
                      </Button>
                    )}
                    {m.status === "PAYMENT_PENDING" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={msBusyId === m.id}
                        onClick={() => void verifyPendingMilestone(m)}
                      >
                        Verify payment
                      </Button>
                    )}
                    {m.status === "AUTHORIZED" && (
                      <Button size="sm" disabled={msBusyId === m.id} onClick={() => void releaseMilestone(m)}>
                        <FileCheck2 className="mr-1.5 h-3.5 w-3.5" />
                        Release escrow
                      </Button>
                    )}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      value={invoiceDrafts[m.id] ?? m.invoiceReference ?? ""}
                      onChange={(e) => setInvoiceDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))}
                      placeholder="Tax invoice ref (e.g. INV-2026-01)"
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px]"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={msBusyId === m.id}
                      onClick={() => void linkInvoice(m.id)}
                    >
                      Save invoice
                    </Button>
                  </div>
                </div>
              ))}
              {!milestones.length && <p className="text-xs text-slate-500">No payment milestones scheduled yet.</p>}
            </div>
          </article>
        </section>
      )}

      {project.quotes.some((quote) => quote.lineItems?.length) && (
        <section className="space-y-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9b7651]">Itemized proposals</p>
            <h2 className="mt-1 text-lg font-bold">Quotation and BOQ comparison</h2>
            <p className="mt-1 text-xs text-slate-500">
              Compare quantities, unit rates, margins, GST and totals from each proposal.
            </p>
          </div>
          {project.quotes
            .filter((quote) => quote.lineItems?.length)
            .map((quote) => (
              <article key={quote.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
                  <h3 className="text-sm font-bold">
                    {quote.providerName} · v{quote.versionNumber ?? 1}
                  </h3>
                  <span className="text-sm font-bold">{money(quote.quotedAmount)}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-4 py-2">Category / item</th>
                        <th className="px-3 py-2">Qty</th>
                        <th className="px-3 py-2">Unit rate</th>
                        <th className="px-3 py-2">Margin</th>
                        <th className="px-3 py-2">GST</th>
                        <th className="px-4 py-2 text-right">Line total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quote.lineItems.map((item) => (
                        <tr key={item.id} className="border-t border-slate-100">
                          <td className="px-4 py-2">
                            <span className="font-semibold">{item.category}</span>
                            <span className="ml-2 text-slate-600">{item.description}</span>
                          </td>
                          <td className="px-3 py-2">
                            {item.quantity} {item.unit}
                          </td>
                          <td className="px-3 py-2">{money(item.unitPrice)}</td>
                          <td className="px-3 py-2">{item.marginPercent}%</td>
                          <td className="px-3 py-2">{item.taxPercent}%</td>
                          <td className="px-4 py-2 text-right font-semibold">{money(item.lineTotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-slate-200 bg-slate-50 font-bold">
                      <tr>
                        <td colSpan={5} className="px-4 py-2 text-right">
                          Total including taxes
                        </td>
                        <td className="px-4 py-2 text-right">{money(quote.quotedAmount)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </article>
            ))}
        </section>
      )}
    </div>
  );
}
