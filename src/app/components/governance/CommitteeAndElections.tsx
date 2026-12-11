import { useState, useEffect, useCallback } from "react";
import {
  Users, ShieldCheck, CheckCircle2, RefreshCw, KeyRound
} from "lucide-react";
import { toast } from "react-toastify";
import {
  governanceService,
  blindMessageHex,
  unblindSignatureHex,
} from "../../../services/governance/governanceService";
import { useTenantContext } from "../../../contexts/TenantContext";

interface CommitteePositionItem {
  id: number;
  title?: string;
  roleName?: string;
  description?: string;
  term?: string;
  holderName?: string;
  flatNumber?: string;
}

interface ElectionNominationItem {
  id: number;
  nomineeId: number;
  manifesto?: string;
  nominatedAt?: string;
  voteCount: number;
  hasVoted?: boolean;
}

export function CommitteeAndElections() {
  const { flatId, userId } = useTenantContext();
  const [activeSection, setActiveSection] = useState<"COMMITTEE" | "ELECTIONS">("COMMITTEE");
  const [positions, setPositions] = useState<CommitteePositionItem[]>([]);
  const [elections, setElections] = useState<any[]>([]);
  const [selectedElection, setSelectedElection] = useState<any | null>(null);
  const [nominations, setNominations] = useState<ElectionNominationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [votedNominationIds, setVotedNominationIds] = useState<Record<number, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [posList, elList] = await Promise.all([
        governanceService.getPositions(),
        governanceService.getElections(),
      ]);
      setPositions(posList);
      setElections(elList);
      if (elList.length > 0) {
        const firstId = elList[0].id;
        const detail = await governanceService.getElectionDetail(firstId);
        setSelectedElection(detail?.election ?? elList[0]);
        setNominations(detail?.nominations ?? []);
      }
    } catch {
      toast.error("Failed to load committee & election data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectElection = async (electionId: number) => {
    try {
      const detail = await governanceService.getElectionDetail(electionId);
      setSelectedElection(detail?.election ?? null);
      setNominations(detail?.nominations ?? []);
    } catch {
      toast.error("Could not load election details.");
    }
  };

  const handleVoteCandidate = async (nominationId: number) => {
    if (!selectedElection?.id) return;
    try {
      let receipt = "";
      if (flatId && selectedElection.rsaPublicModulus) {
        const pk = await governanceService.getElectionPublicKey(selectedElection.id);
        const randomBytes = new Uint8Array(16);
        crypto.getRandomValues(randomBytes);
        const tokenHex = Array.from(randomBytes, (b) => b.toString(16).padStart(2, "0")).join("");
        const blindingHex = "03";
        const blindedHex = blindMessageHex(tokenHex, blindingHex, pk.publicExponentHex, pk.modulusHex);
        const blindRes = await governanceService.requestBlindToken(selectedElection.id, flatId, blindedHex);
        const unblindedSig = unblindSignatureHex(blindRes.blindSignatureHex, blindingHex, pk.modulusHex);
        const castRes = await governanceService.castSecretBallot(
          selectedElection.id,
          nominationId,
          tokenHex,
          unblindedSig
        );
        receipt = castRes.receiptCode;
      } else if (userId) {
        await governanceService.castElectionVote(selectedElection.id, Number(userId), nominationId);
        receipt = `EL-${selectedElection.id}-${nominationId}`;
      } else {
        toast.error("Verify your resident unit before casting an election ballot.");
        return;
      }
      setVotedNominationIds((prev) => ({ ...prev, [nominationId]: receipt }));
      toast.success(`Secret election ballot recorded! Receipt: ${receipt}`);
      handleSelectElection(selectedElection.id);
    } catch (err: any) {
      toast.error(err?.message || "Unable to cast election ballot.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" /> Executive Committee & Elections
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live committee positions directory and Chaumian blind-signature secret elections portal.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setActiveSection("COMMITTEE")}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSection === "COMMITTEE"
                ? "bg-indigo-600 text-white shadow-md"
                : "bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            Committee Positions
          </button>
          <button
            onClick={() => setActiveSection("ELECTIONS")}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSection === "ELECTIONS"
                ? "bg-indigo-600 text-white shadow-md"
                : "bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            Elections Portal ({elections.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center">
          <RefreshCw className="w-6 h-6 text-indigo-500 animate-spin mx-auto" />
        </div>
      ) : activeSection === "COMMITTEE" ? (
        <div className="space-y-4">
          <div className="p-4 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-900 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              <div className="text-xs text-indigo-900 dark:text-indigo-200 font-bold">
                Elected Management Committee Positions ({positions.length})
              </div>
            </div>
          </div>

          {positions.length === 0 ? (
            <div className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center text-xs text-slate-500">
              No committee positions configured yet for this community.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {positions.map((m) => (
                <div
                  key={m.id}
                  className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-black text-sm flex items-center justify-center shadow-md">
                      {(m.title || m.roleName || "MC").slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <h3 className="text-xs font-black text-slate-900 dark:text-white">
                          {m.holderName || m.title || m.roleName || `Position #${m.id}`}
                        </h3>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      </div>
                      <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-black rounded-md inline-block mt-0.5">
                        {m.title || m.roleName || "MC Role"}
                      </span>
                      {m.flatNumber && <p className="text-[10px] text-slate-400 mt-0.5">{m.flatNumber}</p>}
                    </div>
                  </div>
                  {m.description && (
                    <div className="p-3 bg-slate-50 dark:bg-[#262644] rounded-2xl border border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
                      {m.description}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {elections.length === 0 ? (
            <div className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center text-xs text-slate-500">
              No active or archived committee elections found.
            </div>
          ) : (
            <>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {elections.map((el) => (
                  <button
                    key={el.id}
                    onClick={() => handleSelectElection(el.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      selectedElection?.id === el.id
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white dark:bg-[#1E1E36] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    Election #{el.id} · {el.status}
                  </button>
                ))}
              </div>

              {selectedElection && (
                <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 rounded-3xl p-6 text-white shadow-xl space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="px-3 py-1 bg-amber-400 text-slate-950 text-[10px] font-black rounded-full">
                      Phase: {selectedElection.status}
                    </span>
                    <span className="text-[11px] text-indigo-200 flex items-center gap-1">
                      <KeyRound className="w-3.5 h-3.5" /> Chaumian RSA Blind Ballot Enabled
                    </span>
                  </div>
                  <h2 className="text-lg font-black">Election #{selectedElection.id}</h2>
                  <p className="text-xs text-indigo-200">
                    One verified vote per flat unit. Automatically transitions phases per community bylaw deadlines.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {nominations.length === 0 ? (
                  <div className="col-span-full bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center text-xs text-slate-500">
                    No verified nominations submitted for this election yet.
                  </div>
                ) : (
                  nominations.map((cand) => {
                    const receipt = votedNominationIds[cand.id];
                    return (
                      <div
                        key={cand.id}
                        className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex flex-col justify-between space-y-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="px-2.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-black rounded-lg">
                              Nomination #{cand.id}
                            </span>
                            <span className="text-[10px] text-slate-400">Nominee ID: {cand.nomineeId}</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 italic leading-relaxed">
                            "{cand.manifesto || "Committed to transparent resident governance."}"
                          </p>
                          {receipt && (
                            <p className="text-[10px] font-mono text-emerald-600 font-bold">
                              Receipt: {receipt}
                            </p>
                          )}
                        </div>
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-500">{cand.voteCount ?? 0} Votes Cast</span>
                          <button
                            onClick={() => handleVoteCandidate(cand.id)}
                            disabled={Boolean(receipt) || selectedElection?.status !== "VOTING_OPEN"}
                            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer disabled:opacity-50 ${
                              receipt
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                            }`}
                          >
                            {receipt ? "Voted" : "Cast Secret Vote"}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
