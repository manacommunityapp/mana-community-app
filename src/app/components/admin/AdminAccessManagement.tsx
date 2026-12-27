import { useState } from "react";
import { useSearchParams } from "react-router";
import { AccessControlView, type AccessControlClient } from "@manacommunityapp/ui-kit";
import { useAuth } from "../../../contexts/AuthContext";
import { accessControlService } from "../../../services/admin/accessControlService";
import { RolePresetsPanel } from "./RolePresetsPanel";

// A platform administrator edits the shared templates. People get, and ask for, their roles in their own society.
const {
  getRoleHolders: _holders, searchPeople: _search, setPersonRoles: _assign,
  getRequests: _requests, approveRequest: _approve, declineRequest: _decline,
  getTemporaryRoles: _held, giveTemporaryRole: _give, changeTemporaryRole: _change, endTemporaryRole: _end, keepTemporaryRole: _keep,
  getReviews: _reviews, startReview: _start, scheduleReviews: _schedule, getReviewItems: _items, decideReview: _decide, finishReview: _finish,
  ...templates
} = accessControlService;
const templateClient: AccessControlClient = templates;

/** The same role management page that the Community Admin and Super Admin portals use. */
export function AdminAccessManagement() {
  const { isSuperAdmin } = useAuth();
  const [params] = useSearchParams();
  // A ready-made role is set up outside the page, so the page is started again to show it.
  const [reloads, setReloads] = useState(0);
  return (
    <div className="space-y-5">
      <RolePresetsPanel onInstalled={() => setReloads((count) => count + 1)} />
      <AccessControlView
        key={reloads}
        client={isSuperAdmin ? templateClient : accessControlService}
        scope={isSuperAdmin ? "platform" : "society"}
        startTab={params.get("show")}
      />
    </div>
  );
}
