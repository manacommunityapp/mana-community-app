import { Check } from "lucide-react";
import { Button } from "../ui/button";

export function EventEmailQueued({ recipients, onClose }: { recipients: number; onClose: () => void }) {
  return (
    <div className="py-8 text-center space-y-3" role="status">
      <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
        <Check className="w-8 h-8" />
      </div>
      <h4 className="text-lg font-bold text-slate-800">Email is on its way</h4>
      <p className="text-xs text-slate-500 max-w-xs mx-auto">
        It is being sent to {recipients} registered {recipients === 1 ? "attendee" : "attendees"}. The event's
        notification history shows when it has gone out, or if it failed.
      </p>
      <Button size="sm" variant="outline" onClick={onClose}>Close</Button>
    </div>
  );
}
