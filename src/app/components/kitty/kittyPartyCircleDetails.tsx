import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router";
import { Check, Dices, Globe, MessageCircle, UserPlus, Wallet } from "lucide-react";
import { kittyPartyService, type KittyPartyJoinRequest } from "../../../services/kittyPartyService";
import type { KittyPartyCircleSummary, KittyPartyMember } from "../../../types/kittyPartyTypes";
import { hasPermission, isAdminOrOwner as checkAdminOrOwner, getRoleLabel, getRoleBadgeColor } from "../../../utils/kittyPartyPermissions";
import { KittyPartyEventView } from "./kittyPartyEventView";
import { KittyPartyFeedView } from "./kittyPartyFeedView";
import { KittyPartyLeaderboardView } from "./kittyPartyLeaderboardView";
import { KittyPartyVendorPackagesView } from "./kittyPartyVendorPackagesView";
import { SocialHubSubHeader } from "../social/SocialHubSubHeader";

export const KittyPartyCircleDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const circleId = Number(id);

  const [activeTab, setActiveTab] = useState<"OVERVIEW" | "FEED" | "EVENTS" | "LEADERBOARD" | "VENDORS">("OVERVIEW");
  const [circle, setCircle] = useState<KittyPartyCircleSummary | null>(null);
  const [members, setMembers] = useState<KittyPartyMember[]>([]);
  const [joinRequests, setJoinRequests] = useState<KittyPartyJoinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [invitePhone, setInvitePhone] = useState("");
  const [isExternalGuest, setIsExternalGuest] = useState(false);
  const [externalSociety, setExternalSociety] = useState("");
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  useEffect(() => {
    if (circleId) {
      loadDetails();
    }
  }, [circleId]);

  const loadDetails = async () => {
    try {
      setLoading(true);
      const [circleData, membersData] = await Promise.all([
        kittyPartyService.getCircleDetails(circleId),
        kittyPartyService.getCircleMembers(circleId),
      ]);
      setCircle(circleData);
      setMembers(membersData);
      if (checkAdminOrOwner(circleData?.currentUserRole)) {
        kittyPartyService.getPendingJoinRequests(circleId)
          .then(setJoinRequests)
          .catch(() => setJoinRequests([]));
      }
    } catch (e) {
      console.error("Failed to load circle details", e);
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invitePhone.trim()) return;
    try {
      const res = await kittyPartyService.inviteMember(
        circleId,
        undefined,
        invitePhone.trim(),
        isExternalGuest,
        isExternalGuest ? externalSociety.trim() : undefined
      );
      if (res?.inviteToken) {
        setInviteToken(res.inviteToken);
        setActionMsg("Invitation generated! Share the token or link with your friend.");
        loadDetails();
      }
    } catch (e: any) {
      setActionMsg(e?.message || "Failed to generate invitation");
    }
  };

  const handleJoin = async () => {
    try {
      await kittyPartyService.requestToJoin(circleId, "Hi! I would like to join this circle.");
      setActionMsg("Join request submitted to circle admin!");
      loadDetails();
    } catch (e: any) {
      setActionMsg(e?.message || "Failed to request join");
    }
  };

  const handleApproveJoinRequest = async (requestId: number) => {
    try {
      await kittyPartyService.approveJoinRequest(circleId, requestId);
      setActionMsg("Join request approved and resident added to circle!");
      loadDetails();
    } catch (e: any) {
      setActionMsg(e?.message || "Failed to approve join request");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl p-8 text-center text-muted-foreground text-sm font-sans">
        Loading circle details...
      </div>
    );
  }

  if (!circle) {
    return (
      <div className="mx-auto max-w-7xl space-y-5 text-left font-sans">
        <SocialHubSubHeader section="Circle Details" />
        <div className="bg-card rounded-2xl p-8 text-center border border-border shadow-sm">
          <h2 className="m-0 text-xl font-bold text-foreground">Circle Not Found</h2>
          <Link to="/kitty-party" className="text-primary text-sm font-semibold mt-2 inline-block hover:underline">
            ← Back to Kitty &amp; Play
          </Link>
        </div>
      </div>
    );
  }

  const currentUserRole = circle.currentUserRole;
  const isMember = !!currentUserRole;
  const isAdminOrOwner = checkAdminOrOwner(currentUserRole);

  return (
    <div className="mx-auto max-w-7xl space-y-3.5 text-left font-sans">
      <SocialHubSubHeader
        section={circle.circleName}
        subtitle={circle.description || "Circle workspace, kitty ledger, and live Tambola access."}
      />

      {/* Circle Header Card */}
      <div className="bg-card rounded-2xl p-4 sm:p-5 border border-border shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                {circle.categoryCode}
              </span>
              <span className="text-xs text-muted-foreground uppercase font-medium">
                {circle.privacyType.replace("_", " ")}
              </span>
              {circle.currentUserRole && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-200/70">
                  Role: {circle.currentUserRole}
                </span>
              )}
              {circle.allowExternalMembers && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                  <Globe className="w-3 h-3" />
                  Guests Allowed ({circle.externalMembersCount || 0}/{circle.maxExternalMembers || 0})
                </span>
              )}
            </div>
            <h1 className="m-0 text-2xl font-extrabold text-foreground">{circle.circleName}</h1>
            <p className="m-0 text-sm text-muted-foreground mt-1 max-w-2xl">{circle.description || "Active community circle."}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!isMember ? (
              <button
                type="button"
                onClick={handleJoin}
                className="px-5 py-2 bg-primary text-primary-foreground font-bold rounded-xl text-sm shadow-sm hover:opacity-90 transition"
              >
                Request to Join
              </button>
            ) : (
              <>
                {isAdminOrOwner && (
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-50 text-primary font-semibold rounded-xl text-sm border border-indigo-200 hover:bg-indigo-100"
                  >
                    <UserPlus className="w-4 h-4" />
                    Invite Friend
                  </button>
                )}
                <Link
                  to={`/kitty-party/${circleId}/ledger`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground font-semibold rounded-xl text-sm shadow-sm hover:opacity-90 transition"
                >
                  <Wallet className="w-4 h-4" />
                  Kitty Ledger
                </Link>
                <Link
                  to={`/kitty-party/${circleId}/housie`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-950 text-white font-semibold rounded-xl text-sm shadow-sm hover:bg-indigo-900 transition"
                >
                  <Dices className="w-4 h-4" />
                  Mana Play (Tambola)
                </Link>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Hey neighbor! Join our "${circle.circleName}" circle on Mana Community App: ${window.location.href}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-50 text-emerald-700 font-semibold rounded-xl text-sm border border-emerald-200 hover:bg-emerald-100 transition"
                  title="Share on WhatsApp"
                >
                  <MessageCircle className="w-4 h-4" />
                  Share WhatsApp
                </a>
              </>
            )}
          </div>
        </div>

        {actionMsg && (
          <div className="mt-4 p-3 bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs rounded-xl font-medium">
            {actionMsg}
          </div>
        )}

        {isAdminOrOwner && joinRequests.length > 0 && (
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
            <div className="text-xs font-bold text-amber-900 uppercase">
              Pending Join Requests ({joinRequests.length})
            </div>
            <div className="divide-y divide-amber-200/60">
              {joinRequests.map((jr) => (
                <div key={jr.id} className="py-2 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-foreground">{jr.fullName}</div>
                    {jr.requestMessage && (
                      <div className="text-[11px] text-muted-foreground">{jr.requestMessage}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApproveJoinRequest(jr.id)}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab("OVERVIEW")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
            activeTab === "OVERVIEW"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Circle Overview
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("FEED")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "FEED"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Discussion Feed &amp; Announcements
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("EVENTS")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "EVENTS"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Gatherings &amp; RSVP
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("LEADERBOARD")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "LEADERBOARD"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Leaderboard &amp; Trophies
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("VENDORS")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "VENDORS"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Party Vendors &amp; Packages
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === "FEED" ? (
        <KittyPartyFeedView circleId={circleId} currentUserRole={currentUserRole} />
      ) : activeTab === "EVENTS" ? (
        <KittyPartyEventView circleId={circleId} currentUserRole={currentUserRole} />
      ) : activeTab === "LEADERBOARD" ? (
        <KittyPartyLeaderboardView circleId={circleId} />
      ) : activeTab === "VENDORS" ? (
        <KittyPartyVendorPackagesView circleId={circleId} />
      ) : (
        /* Main Grid: Modules & Members */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Quick Features */}
        <div className="lg:col-span-2 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Monthly Kitty Card */}
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
              <div>
                <div className="text-2xl mb-2">👛</div>
                <h3 className="font-bold text-gray-900 text-base">Monthly Kitty & Savings</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Rotating monthly collection ledger, payment tracking, and disbursement receipts (Record-Only mode).
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100">
                <Link
                  to={`/kitty-party/${circleId}/ledger`}
                  className="text-xs font-bold text-pink-600 hover:text-pink-700"
                >
                  Open Kitty Ledger →
                </Link>
              </div>
            </div>

            {/* Housie Game Card */}
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
              <div>
                <div className="text-2xl mb-2">🎟️</div>
                <h3 className="font-bold text-gray-900 text-base">Housie / Tambola Rooms</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Live 90-ball Tambola game with automatic number calling, ticket dabbing, and instant prize validations.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100">
                <Link
                  to={`/kitty-party/${circleId}/housie`}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700"
                >
                  Go to Game Rooms →
                </Link>
              </div>
            </div>
          </div>

          {/* Party Expenses & Bill Split */}
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-gray-900 text-base">Party Expenses & Bill Splitting</h3>
              <Link
                to={`/kitty-party/${circleId}/expenses`}
                className="text-xs font-bold text-pink-600 hover:text-pink-700"
              >
                Manage Expenses →
              </Link>
            </div>
            <p className="text-xs text-gray-500">
              Track food, venue, decoration, and cake expenditures for monthly gatherings. Split costs equally among attendees and verify member settlements.
            </p>
          </div>
        </div>

        {/* Right Column: Members Directory */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 text-base">Circle Members ({members.length})</h3>
            <span className="text-xs text-gray-400">Max: {circle.maxMembers || "∞"}</span>
          </div>

          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {members.map((m) => (
              <div key={m.memberId} className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition border border-gray-50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-pink-100 text-pink-700 font-bold text-xs flex items-center justify-center">
                    {m.fullName.charAt(0)}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                      {m.fullName}
                      {m.isExternal && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          Guest
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-gray-500 flex items-center gap-1">
                      {m.isExternal ? (
                        <span className="font-medium text-emerald-700 bg-emerald-50 px-1 rounded">
                          🌍 {m.externalSocietyName || "External Friend"} {m.sponsorName ? `(via ${m.sponsorName})` : ""}
                        </span>
                      ) : m.flatUnit ? (
                        <span className="font-medium text-pink-600 bg-pink-50 px-1 rounded">🏢 {m.flatUnit}</span>
                      ) : (
                        <span>{m.phone || "Resident"}</span>
                      )}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                  {m.roleCode}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      )}

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">Invite Friend to Circle</h3>
              <button onClick={() => setShowInviteModal(false)} className="text-gray-400 hover:text-gray-600 text-lg">
                ✕
              </button>
            </div>

            <form onSubmit={handleInvite} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Friend's Phone Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 9876543210"
                  value={invitePhone}
                  onChange={(e) => setInvitePhone(e.target.value)}
                  className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-pink-500"
                />
              </div>

              {circle.allowExternalMembers && (
                <div className="space-y-2 pt-2 border-t border-gray-100">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isExternalGuest}
                      onChange={(e) => setIsExternalGuest(e.target.checked)}
                      className="rounded border-gray-300 text-pink-600 focus:ring-pink-500"
                    />
                    <span className="text-xs font-semibold text-gray-800">
                      🌍 Invite as Outside-of-Community Guest
                    </span>
                  </label>
                  {isExternalGuest && (
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                        Friend's Society / Area (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Palm Meadows / Whitefield"
                        value={externalSociety}
                        onChange={(e) => setExternalSociety(e.target.value)}
                        className="w-full px-3 py-1.5 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-pink-500"
                      />
                      <p className="text-[10px] text-gray-400 mt-1">
                        You will be recorded as this guest's community sponsor.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {inviteToken && (
                <div className="p-3 bg-pink-50 border border-pink-200 rounded-xl text-xs space-y-1">
                  <div className="font-bold text-pink-900">Invite Token Created:</div>
                  <div className="font-mono text-gray-700 break-all select-all">{inviteToken}</div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-pink-600 text-white font-bold rounded-xl text-xs shadow hover:bg-pink-700"
                >
                  Generate Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default KittyPartyCircleDetails;
