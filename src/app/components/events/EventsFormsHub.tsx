import { Link } from "react-router";
import { ArrowUpRight, ClipboardList } from "lucide-react";
import { EventsRegistrationForms } from "./EventsRegistrationForms";

/**
 * Forms tab. Keeps a stable /events/forms route while sharing the real registration-form
 * management UI (draft templates + public registration link) instead of duplicating
 * hardcoded sample forms and no-op actions.
 */
export function EventsFormsHub() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50/50 px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-indigo-800">
          <ClipboardList className="w-4 h-4 shrink-0" />
          <span>Manage registration form templates and jump to the registration workspace.</span>
        </div>
        <Link
          to="/events/registration"
          className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:text-indigo-900"
        >
          Open Registration Hub <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <EventsRegistrationForms />
    </div>
  );
}
