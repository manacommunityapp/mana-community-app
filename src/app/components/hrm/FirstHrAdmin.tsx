import { useState, type FormEvent } from "react";
import { UserCog } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { hrmService } from "../../../services/hrm/hrmService";
import { userService } from "../../../services/common/userService";
import type { UserResponse } from "../../../types/api";
import { showSuccess } from "../../../utils/ToastUtils";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

const MAY_APPOINT = ["SUPER_ADMIN", "ADMIN", "SOCIETY_ADMIN", "COMMUNITY_ADMIN"];

/**
 * Lets a society administrator choose the first HR admin of an organisation that has none. From then on the
 * HR admins decide, and the server refuses this.
 */
export function FirstHrAdmin({ orgId, onAppointed }: { orgId: number; onAppointed: () => void }) {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<UserResponse[] | null>(null);
  const [person, setPerson] = useState<UserResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const roles = user?.roles ?? [];
  if (!roles.some((role) => MAY_APPOINT.includes(role.replace(/^ROLE_/, "")))) return null;

  const run = async (action: () => Promise<void>, failed: string) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err: unknown) {
      setError((err as Error)?.message || failed);
    } finally {
      setBusy(false);
    }
  };

  const search = (event: FormEvent) => {
    event.preventDefault();
    if (!query.trim() || !user?.communityId) return;
    setPerson(null);
    void run(async () => setFound(await userService.searchUsers(user.communityId!, query.trim())), "The search did not work");
  };

  const appoint = () => {
    if (!person) return;
    void run(async () => {
      await hrmService.appointFirstHrAdmin(orgId, person.id);
      showSuccess(`${person.fullName} is now HR admin`);
      setPerson(null);
      setFound(null);
      setQuery("");
      onAppointed();
    }, "The HR admin could not be appointed");
  };

  return (
    <section aria-labelledby="first-hr-admin" className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div>
        <h3 id="first-hr-admin" className="text-sm font-semibold flex items-center gap-2">
          <UserCog className="h-4 w-4" /> Appoint the first HR admin
        </h3>
        <p className="text-sm text-muted-foreground">
          If this organisation has no HR admin yet, choose a member of your society. HR admins decide all other HR roles.
        </p>
      </div>
      <form onSubmit={search} className="flex flex-wrap gap-2">
        <Input
          aria-label="Member's name"
          placeholder="Search members by name"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-[180px] flex-1"
        />
        <Button type="submit" variant="outline" disabled={busy || !query.trim()}>Search</Button>
      </form>
      {found && found.length === 0 && <p className="text-sm text-muted-foreground">No member matches that name.</p>}
      {found && found.length > 0 && (
        <ul className="max-h-56 divide-y divide-border overflow-auto rounded-lg border border-border">
          {found.map((member) => (
            <li key={member.id}>
              <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-accent">
                <input type="radio" name="first-hr-admin" checked={person?.id === member.id} onChange={() => setPerson(member)} />
                <span className="flex-1 text-left">{member.fullName}</span>
                {member.flatNo && <span className="text-xs text-muted-foreground">Flat {member.flatNo}</span>}
              </label>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      {person && (
        <Button onClick={appoint} disabled={busy}>{busy ? "Appointing…" : `Make ${person.fullName} HR admin`}</Button>
      )}
    </section>
  );
}
