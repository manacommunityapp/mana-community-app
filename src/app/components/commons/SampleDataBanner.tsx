import { useShowingSampleData } from "../../../hooks/useSampleDataNotice";

export function SampleDataBanner() {
  if (!useShowingSampleData()) return null;

  return (
    <div role="status" className="fixed top-2 left-1/2 -translate-x-1/2 z-[60] px-4 py-1.5 rounded-full bg-amber-400 text-amber-950 text-sm font-bold shadow-lg pointer-events-none whitespace-nowrap">
      Sample data — these are not real records
    </div>
  );
}
