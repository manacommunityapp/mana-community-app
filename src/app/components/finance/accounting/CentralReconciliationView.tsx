import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  cfbosAccountingService,
  type CentralReconciliationReport,
} from "../../../../services/finance/cfbosAccountingService";

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  RECONCILED: { bg: "#dcfce7", color: "#15803d" },
  UNPOSTED: { bg: "#fef3c7", color: "#b45309" },
  UNPOSTED_PENDING: { bg: "#fef3c7", color: "#b45309" },
  DISCREPANCY: { bg: "#fee2e2", color: "#dc2626" },
};

function fmt(n: number): string {
  return `₹${(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function CentralReconciliationView() {
  const [report, setReport] = useState<CentralReconciliationReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [reconciling, setReconciling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReport(await cfbosAccountingService.getReconciliationReport());
    } catch {
      toast.error("Failed to load central accounting reconciliation report");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleReconcile = async () => {
    setReconciling(true);
    try {
      const res = await cfbosAccountingService.reconcileCentralAccounting();
      setReport(res.reportAfter);
      toast.success(`Reconciliation complete: ${res.entriesPosted} canonical entries posted.`);
    } catch {
      toast.error("Failed to run central accounting reconciliation");
    } finally {
      setReconciling(false);
    }
  };

  const overallBadge = report ? (STATUS_STYLE[report.overallStatus] ?? STATUS_STYLE.UNPOSTED) : STATUS_STYLE.UNPOSTED;

  return (
    <section className="view">
      <div className="masthead">
        <div>
          <p className="masthead-eyebrow">Accounting Control</p>
          <h1>Central Ledger Reconciliation</h1>
          <p className="masthead-desc">
            Reconciles legacy ledgers, invoices, payment orders, Events, Sports, Mana Fresh, Marketplace, and Kitty Party records into the authoritative CFBOS journal.
          </p>
        </div>
        <div className="masthead-actions" style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={load}
            disabled={loading || reconciling}
            style={{
              padding: "9px 16px",
              borderRadius: 8,
              border: "1px solid #dfe4f5",
              background: "#fff",
              fontWeight: 600,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Refresh Report
          </button>
          <button
            type="button"
            onClick={handleReconcile}
            disabled={reconciling || loading}
            style={{
              padding: "9px 18px",
              borderRadius: 8,
              border: "none",
              background: "linear-gradient(135deg,#4f46e5,#7c3aed)",
              color: "#fff",
              fontWeight: 600,
              fontSize: 13,
              cursor: "pointer",
              opacity: reconciling ? 0.6 : 1,
            }}
          >
            {reconciling ? "Reconciling…" : "Run Idempotent Reconcile"}
          </button>
        </div>
      </div>

      {report && (
        <>
          <div
            className="card"
            style={{
              marginBottom: 18,
              padding: 18,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: 14,
            }}
          >
            <div>
              <p style={{ margin: "0 0 4px", fontSize: 11, color: "#8b8fc8", textTransform: "uppercase" }}>Overall Status</p>
              <span
                style={{
                  display: "inline-block",
                  padding: "4px 10px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                  background: overallBadge.bg,
                  color: overallBadge.color,
                }}
              >
                {report.overallStatus}
              </span>
            </div>
            <div>
              <p style={{ margin: "0 0 4px", fontSize: 11, color: "#8b8fc8", textTransform: "uppercase" }}>Posted CFBOS Entries</p>
              <strong style={{ fontSize: 18 }}>{report.ledgerIntegrity.totalPostedEntries}</strong>
            </div>
            <div>
              <p style={{ margin: "0 0 4px", fontSize: 11, color: "#8b8fc8", textTransform: "uppercase" }}>Debits / Credits</p>
              <strong style={{ fontSize: 14 }}>
                {fmt(report.ledgerIntegrity.totalDebits)} / {fmt(report.ledgerIntegrity.totalCredits)}
              </strong>
              <p style={{ margin: "2px 0 0", fontSize: 11, color: report.ledgerIntegrity.balanced ? "#15803d" : "#dc2626" }}>
                Variance: {fmt(report.ledgerIntegrity.debitCreditVariance)}
              </p>
            </div>
            <div>
              <p style={{ margin: "0 0 4px", fontSize: 11, color: "#8b8fc8", textTransform: "uppercase" }}>Integrity Checks</p>
              <p style={{ margin: 0, fontSize: 12.5 }}>
                Unbalanced: <strong>{report.ledgerIntegrity.unbalancedEntryCount}</strong> · Missing Ref:{" "}
                <strong>{report.ledgerIntegrity.missingSourceReferenceCount}</strong> · Duplicates:{" "}
                <strong>{report.ledgerIntegrity.duplicateSourceReferenceCount}</strong>
              </p>
            </div>
            <div>
              <p style={{ margin: "0 0 4px", fontSize: 11, color: "#8b8fc8", textTransform: "uppercase" }}>Pending / Issues</p>
              <strong style={{ fontSize: 16 }}>
                {report.totalUnpostedRecords} unposted · {report.totalIssues} issues
              </strong>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h2>Source-by-Source Reconciliation ({report.modules.length} Sources)</h2>
              {loading && <span className="tag">Refreshing…</span>}
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>Source / Sub-ledger</th>
                    <th style={{ textAlign: "right" }}>Source Records</th>
                    <th style={{ textAlign: "right" }}>Source Amount</th>
                    <th style={{ textAlign: "right" }}>Matched CFBOS</th>
                    <th style={{ textAlign: "right" }}>Unposted</th>
                    <th style={{ textAlign: "right" }}>Issues</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {report.modules.map((m) => {
                    const st = STATUS_STYLE[m.status] ?? STATUS_STYLE.UNPOSTED;
                    return (
                      <tr key={m.moduleKey}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{m.label}</div>
                          {m.sampleIssues.length > 0 && (
                            <div style={{ fontSize: 11.5, color: "#9a3412", marginTop: 4 }}>
                              {m.sampleIssues.slice(0, 2).join(" | ")}
                            </div>
                          )}
                        </td>
                        <td style={{ textAlign: "right" }}>{m.sourceRecords}</td>
                        <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{fmt(m.sourceAmount)}</td>
                        <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                          {m.canonicalEntriesMatched} ({fmt(m.canonicalAmountMatched)})
                        </td>
                        <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                          {m.unpostedRecords} ({fmt(m.unpostedAmount)})
                        </td>
                        <td style={{ textAlign: "right" }}>{m.issueCount}</td>
                        <td>
                          <span
                            style={{
                              fontSize: 11,
                              textTransform: "uppercase",
                              borderRadius: 999,
                              padding: "3px 9px",
                              fontWeight: 600,
                              background: st.bg,
                              color: st.color,
                            }}
                          >
                            {m.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
