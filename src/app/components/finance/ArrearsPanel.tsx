import { useEffect, useState } from "react";
import { maintenanceDuesService, type ArrearsReport } from "../../../services/finance/maintenanceDuesService";

const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;

/** Unpaid maintenance per account, aged from the due date. */
export function ArrearsPanel({ communityId, refreshKey }: { communityId: number; refreshKey?: unknown }) {
  const [report, setReport] = useState<ArrearsReport>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    maintenanceDuesService
      .getArrears(communityId)
      .then(found => {
        if (!cancelled) {
          setReport(found);
          setFailed(false);
        }
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [communityId, refreshKey]);

  if (failed) return <p role="alert" className="text-xs text-red-600">Arrears could not be loaded.</p>;
  if (!report) return null;

  return (
    <section className="bg-white dark:bg-[#1E1E36] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
        Arrears: {rupees(report.totalOverdue)} overdue of {rupees(report.totalOutstanding)} outstanding
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left text-slate-700 dark:text-slate-300">
          <thead className="text-slate-400">
            <tr>
              {["Flat", "Name", "Bills", "Not yet due", "1-30 days", "31-60", "61-90", "Over 90", "Total"].map(h => (
                <th key={h} className="py-1 pr-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.rows.map(row => (
              <tr key={row.residentId} className="border-t border-slate-100 dark:border-slate-800">
                <td className="py-1.5 pr-3">{row.flatNumber ?? "-"}</td>
                <td className="pr-3">{row.residentName}</td>
                <td className="pr-3">{row.openInvoices}</td>
                <td className="pr-3">{rupees(row.notYetDue)}</td>
                <td className="pr-3">{rupees(row.days1To30)}</td>
                <td className="pr-3">{rupees(row.days31To60)}</td>
                <td className="pr-3">{rupees(row.days61To90)}</td>
                <td className="pr-3">{rupees(row.over90Days)}</td>
                <td className="font-bold">{rupees(row.outstanding)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {report.rows.length === 0 && <p className="text-xs text-slate-500">Nothing outstanding.</p>}
    </section>
  );
}
