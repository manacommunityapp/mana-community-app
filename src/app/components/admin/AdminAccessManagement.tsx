import { useState } from "react";
import { AccessControlView, type AccessControlClient } from "@manacommunityapp/ui-kit";
import { useAuth } from "../../../contexts/AuthContext";
import { accessControlService } from "../../../services/admin/accessControlService";
import { RolePresetsPanel } from "./RolePresetsPanel";

// A platform administrator edits the shared templates. People get their roles in their own society.
const { getRoleHolders: _holders, searchPeople: _search, setPersonRoles: _assign, ...templates } = accessControlService;
const templateClient: AccessControlClient = templates;

/** The same role management page that the Community Admin and Super Admin portals use. */
export function AdminAccessManagement() {
  const { isSuperAdmin } = useAuth();
  // A ready-made role is set up outside the page, so the page is started again to show it.
  const [reloads, setReloads] = useState(0);
  return (
    <div className="space-y-5">
      <RolePresetsPanel onInstalled={() => setReloads((count) => count + 1)} />
      <AccessControlView
        key={reloads}
        client={isSuperAdmin ? templateClient : accessControlService}
        scope={isSuperAdmin ? "platform" : "society"}
      />
    </div>
  );
}
