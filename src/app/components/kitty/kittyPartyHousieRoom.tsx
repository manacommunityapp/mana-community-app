import React, { useEffect, useState } from "react";
import { useParams } from "react-router";
import { Copy, Dices, Globe, KeyRound, Play, Plus, Ticket, Trophy } from "lucide-react";
import { kittyPartyService } from "../../../services/kittyPartyService";
import type { KittyPartyGameRoom, KittyPartyTicket, KittyPartyWinnerClaim, KittyPartyCircleSummary, MemberRole } from "../../../types/kittyPartyTypes";
import { hasPermission, isGameHost } from "../../../utils/kittyPartyPermissions";
import { SocialHubSubHeader } from "../social/SocialHubSubHeader";

interface EmbeddedViewProps {
  circleId?: number;
  embedded?: boolean;
}

export const KittyPartyHousieRoom: React.FC<EmbeddedViewProps> = ({ circleId: circleIdProp, embedded = false }) => {
  const { id } = useParams<{ id: string }>();
  const circleId = circleIdProp ?? Number(id);

  const [room, setRoom] = useState<KittyPartyGameRoom | null>(null);
  const [tickets, setTickets] = useState<KittyPartyTicket[]>([]);
  const [dabbedNumbers, setDabbedNumbers] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [roomNameInput, setRoomNameInput] = useState("");
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [allowGuestPlayers, setAllowGuestPlayers] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isCalling, setIsCalling] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<MemberRole | undefined>();

  useEffect(() => {
    if (circleId) {
      loadGame();
    }
  }, [circleId]);

  const loadGame = async () => {
    try {
      setLoading(true);
      try {
        const circleData = await kittyPartyService.getCircleDetails(circleId);
        setCurrentUserRole(circleData?.currentUserRole);
      } catch { /* ignore */ }
      try {
        const rooms = await kittyPartyService.getCircleRooms(circleId);
        if (rooms?.length > 0) {
          const activeRoom = rooms.find(r => r.status === "IN_PROGRESS" || r.status === "WAITING") || rooms[0];
          setRoom(activeRoom);
          const myTickets = await kittyPartyService.getMyTickets(activeRoom.id);
          setTickets(myTickets || []);
        }
      } catch {
        // No active room
      }
    } catch (e) {
      console.error("Failed to load Housie room", e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const newRoom = await kittyPartyService.createGameRoom(circleId, {
        roomName: roomNameInput.trim() || "Mana Queens Tambola Night",
        maxPlayers: 50,
        allowGuestPlayers,
      });
      setRoom(newRoom);
      setFeedback("Game room created! Click 'Get Ticket' to participate.");
    } catch (err: any) {
      setFeedback(err?.message || "Failed to create room");
    } finally {
      setLoading(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    try {
      setLoading(true);
      const joinedRoom = await kittyPartyService.joinGameRoomByCode(joinCodeInput.trim().toUpperCase());
      setRoom(joinedRoom);
      const myTickets = await kittyPartyService.getMyTickets(joinedRoom.id);
      setTickets(myTickets || []);
      setFeedback(`Successfully joined room "${joinedRoom.roomName}"!`);
    } catch (err: any) {
      setFeedback(err?.message || "Failed to join room by PIN code");
    } finally {
      setLoading(false);
    }
  };

  const handleGetTicket = async () => {
    if (!room) return;
    try {
      const ticket = await kittyPartyService.generateTicket(room.id);
      setTickets((prev) => [...prev, ticket]);
      setFeedback("New Tambola ticket generated! You are ready to play.");
    } catch (err: any) {
      setFeedback(err?.message || "Failed to generate ticket");
    }
  };

  const handleStartGame = async () => {
    if (!room) return;
    try {
      await kittyPartyService.startGame(room.id);
      setFeedback("Game has started! Numbers can now be drawn.");
      refreshRoom();
    } catch (err: any) {
      setFeedback(err?.message || "Failed to start game");
    }
  };

  const handleCallNumber = async () => {
    if (!room || isCalling) return;
    try {
      setIsCalling(true);
      const res = await kittyPartyService.callNextNumber(room.id);
      setFeedback(`Number called: ${res.calledNumber}!`);
      refreshRoom();
    } catch (err: any) {
      setFeedback(err?.message || "All numbers called or game over");
    } finally {
      setIsCalling(false);
    }
  };

  const handleClaim = async (ticketId: number, claimType: string) => {
    if (!room) return;
    try {
      const claim = await kittyPartyService.claimPrize(room.id, ticketId, claimType);
      setFeedback(`🎉 WINNER! Claim '${claim.claimType}' validated for ${claim.userName}!`);
      refreshRoom();
    } catch (err: any) {
      setFeedback(err?.message || "Claim validation failed");
    }
  };

  const refreshRoom = async () => {
    if (!room) return;
    try {
      const updated = await kittyPartyService.getRoomDetails(room.id);
      setRoom(updated);
    } catch (e) {
      console.error(e);
    }
  };

  const toggleDab = (num: number) => {
    if (!num) return;
    setDabbedNumbers((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  const calledSet = new Set(room?.calledNumbers || []);

  if (loading) {
    return (
      <div className={embedded ? "py-12 text-center text-muted-foreground text-sm font-sans" : "mx-auto max-w-7xl p-8 text-center text-muted-foreground text-sm font-sans"}>
        Loading Housie game room...
      </div>
    );
  }

  return (
    <div className={embedded ? "space-y-3.5 text-left font-sans" : "mx-auto max-w-7xl space-y-3.5 text-left font-sans"}>
      {!embedded && (
        <SocialHubSubHeader
          section="Play Tambola"
          subtitle="90-ball multiplayer game with server-authoritative numbers and instant pattern checks."
          backToCircleId={circleId}
        />
      )}

      {/* Compact Header */}
      <div className="bg-card rounded-2xl px-5 py-3.5 border border-border shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Dices className="w-4 h-4" />
          </div>
          <div>
            <h1 className="m-0 text-lg sm:text-xl font-extrabold text-foreground">
              Mana Play — Live Housie / Tambola
            </h1>
            <p className="m-0 text-xs text-muted-foreground">
              90-ball multiplayer game with server-authoritative numbers and instant pattern validations.
            </p>
          </div>
        </div>

        {room && (
          <div className="flex flex-wrap items-center gap-2">
            {room.roomCode && (
              <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl">
                <span className="text-xs font-bold text-indigo-900">Room PIN:</span>
                <span className="font-mono text-sm font-extrabold tracking-wider text-indigo-700 bg-white px-2 py-0.5 rounded shadow-sm">
                  {room.roomCode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(room.roomCode!);
                    setFeedback("Room PIN copied to clipboard!");
                  }}
                  className="inline-flex items-center text-xs text-indigo-600 hover:text-indigo-800"
                  title="Copy PIN"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                {room.allowGuestPlayers && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full">
                    <Globe className="w-3 h-3" />
                    Guests Allowed
                  </span>
                )}
              </div>
            )}

            {tickets.length === 0 && room.status === "WAITING" && (
              <button
                type="button"
                onClick={handleGetTicket}
                style={{ backgroundColor: "#FF5722" }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-white font-semibold rounded-xl text-xs shadow-sm hover:opacity-90 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Get Free Ticket
              </button>
            )}

            {room.status === "WAITING" && hasPermission(currentUserRole, 'START_GAME') && (
              <button
                type="button"
                onClick={handleStartGame}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white font-semibold rounded-xl text-xs shadow-sm hover:bg-emerald-700"
              >
                <Play className="w-3.5 h-3.5" />
                Start Game
              </button>
            )}

            {room.status === "IN_PROGRESS" && hasPermission(currentUserRole, 'CALL_NUMBERS') && (
              <button
                type="button"
                onClick={handleCallNumber}
                disabled={isCalling}
                style={{ backgroundColor: "#FF5722" }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-white font-bold rounded-xl text-sm shadow-sm hover:opacity-90 transition cursor-pointer disabled:opacity-60"
              >
                <Dices className="w-4 h-4" />
                Call Next Number
              </button>
            )}
          </div>
        )}
      </div>

      {feedback && (
        <div className="p-3 bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs rounded-xl font-medium">
          {feedback}
        </div>
      )}

      {!room ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Create Room — Game Hosts only */}
          {hasPermission(currentUserRole, 'CREATE_GAME_ROOM') ? (
          <div className="bg-card rounded-2xl p-6 text-center border border-border shadow-sm flex flex-col justify-between">
            <div>
              <div className="mx-auto mb-3 w-11 h-11 rounded-xl bg-indigo-50 text-primary flex items-center justify-center">
                <Ticket className="w-5 h-5" />
              </div>
              <h3 className="m-0 text-lg font-bold text-foreground">Host New Housie Room</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Start a live Tambola session for your circle and invited guests.
              </p>

              <form onSubmit={handleCreateRoom} className="mt-4 space-y-3 text-left">
                <div>
                  <label className="block text-xs font-bold text-foreground uppercase mb-1">Room Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Sunday Tambola Fun"
                    value={roomNameInput}
                    onChange={(e) => setRoomNameInput(e.target.value)}
                    className="w-full px-3.5 py-2 bg-input-background border border-border rounded-xl text-sm text-foreground"
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={allowGuestPlayers}
                    onChange={(e) => setAllowGuestPlayers(e.target.checked)}
                    className="rounded border-border text-primary focus:ring-primary"
                  />
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <Globe className="w-3.5 h-3.5 text-primary" />
                    Allow Outside Guests via Room PIN
                  </span>
                </label>
                <button
                  type="submit"
                  style={{ backgroundColor: "#FF5722" }}
                  className="w-full py-2.5 text-white font-bold rounded-xl text-xs shadow-sm hover:opacity-90 mt-2 cursor-pointer"
                >
                  Create Game Room
                </button>
              </form>
            </div>
          </div>
          ) : (
          <div className="bg-card rounded-2xl p-6 text-center border border-border shadow-sm flex flex-col justify-center items-center">
            <div className="mx-auto mb-3 w-11 h-11 rounded-xl bg-indigo-50 text-primary flex items-center justify-center">
              <Ticket className="w-5 h-5" />
            </div>
            <h3 className="m-0 text-lg font-bold text-foreground">Housie / Tambola</h3>
            <p className="text-xs text-muted-foreground mt-1">Join an existing game room using a 6-digit PIN shared by the host.</p>
          </div>
          )}

          {/* Join By PIN */}
          <div className="bg-card rounded-2xl p-6 text-center border border-border shadow-sm flex flex-col justify-between">
            <div>
              <div className="mx-auto mb-3 w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <h3 className="m-0 text-lg font-bold text-foreground">Join via 6-Digit PIN</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Have a room code shared by a neighbor or friend? Join immediately!
              </p>

              <form onSubmit={handleJoinByCode} className="mt-4 space-y-3 text-left">
                <div>
                  <label className="block text-xs font-bold text-foreground uppercase mb-1">Room Code / PIN</label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="e.g. AB12CD"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    className="w-full px-3.5 py-2 bg-input-background border border-border rounded-xl text-sm font-mono tracking-wider uppercase text-center font-bold text-foreground"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-indigo-950 text-white font-bold rounded-xl text-xs shadow-sm hover:bg-indigo-900 mt-4"
                >
                  Join Game by PIN
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left 2 Cols: Number Board & Tickets */}
          <div className="lg:col-span-2 space-y-4">
            {/* Compact Last Called Ball Banner */}
            <div
              className="rounded-2xl px-5 py-3.5 text-white flex items-center justify-between shadow-md"
              style={{ backgroundImage: "var(--hero-gradient)" }}
            >
              <div className="flex items-center gap-4">
                <div className="font-mono text-3xl sm:text-4xl font-black">
                  {room.lastCalledNumber ? `#${room.lastCalledNumber}` : "--"}
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-200 block">
                    Last Called Number
                  </span>
                  <div className="text-xs text-indigo-100/90 font-mono">
                    {room.lastCalledNumber ? `Called: ${room.calledNumbers.length} / 90 balls` : "Waiting for next call · 0 / 90"}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span className="px-2.5 py-0.5 bg-white/20 rounded-full text-[11px] font-bold uppercase">
                  {room.status}
                </span>
                <div className="text-[11px] text-indigo-200 mt-1 font-mono">Players: {room.activePlayersCount}</div>
              </div>
            </div>

            {/* 1–90 Caller Board */}
            <div className="bg-card rounded-2xl p-5 border border-border shadow-sm">
              <h3 className="m-0 text-xs font-bold text-foreground uppercase tracking-wider mb-3">
                90-Ball Calling Board
              </h3>
              <div className="grid grid-cols-10 gap-1 sm:gap-1.5 text-center">
                {Array.from({ length: 90 }, (_, i) => i + 1).map((n) => {
                  const isCalled = calledSet.has(n);
                  const isLatest = room.lastCalledNumber === n;
                  return (
                    <div
                      key={n}
                      className={`h-7 sm:h-8 flex items-center justify-center rounded-lg font-mono text-xs font-bold transition ${
                        isLatest
                          ? "bg-amber-500 text-white shadow-md ring-2 ring-amber-300 animate-pulse"
                          : isCalled
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {n}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* My Tickets */}
            <div className="bg-card rounded-2xl p-5 border border-border shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="m-0 text-sm font-bold text-foreground uppercase">My Tickets ({tickets.length})</h3>
                {tickets.length === 0 && (
                  <button
                    type="button"
                    onClick={handleGetTicket}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    + Get Ticket
                  </button>
                )}
              </div>

              {tickets.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  You haven&apos;t taken a ticket yet. Click &apos;Get Free Ticket&apos; above!
                </div>
              ) : (
                tickets.map((t, idx) => (
                  <div key={t.ticketId} className="border-2 border-indigo-200 rounded-2xl p-4 bg-indigo-50/30">
                    <div className="flex items-center justify-between text-xs font-bold text-foreground mb-2">
                      <span>Ticket #{idx + 1}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">{t.ticketHash.substring(0, 8)}...</span>
                    </div>

                    {/* 3x9 Matrix Grid */}
                    <div className="grid grid-cols-9 gap-1 bg-card p-2 rounded-xl border border-indigo-100 shadow-sm">
                      {t.matrix.flatMap((row, rIdx) =>
                        row.map((val, cIdx) => {
                          const isDabbed = dabbedNumbers.has(val);
                          const isCalled = val > 0 && calledSet.has(val);
                          return (
                            <div
                              key={`${rIdx}-${cIdx}`}
                              onClick={() => val > 0 && toggleDab(val)}
                              className={`h-9 sm:h-10 flex items-center justify-center rounded-lg font-mono font-bold text-xs select-none transition ${
                                val === 0
                                  ? "bg-muted/50 border border-border/50"
                                  : isDabbed
                                  ? "bg-primary text-primary-foreground shadow ring-2 ring-indigo-300 cursor-pointer"
                                  : isCalled
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300 cursor-pointer"
                                  : "bg-card border border-border text-foreground hover:bg-muted cursor-pointer"
                              }`}
                            >
                              {val > 0 ? val : ""}
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Claim Buttons */}
                    <div className="flex flex-wrap gap-1.5 mt-3 pt-2 border-t border-indigo-100">
                      {[
                        { type: "EARLY_FIVE", label: "Early 5" },
                        { type: "FOUR_CORNERS", label: "4 Corners" },
                        { type: "TOP_LINE", label: "Top Line" },
                        { type: "MIDDLE_LINE", label: "Mid Line" },
                        { type: "BOTTOM_LINE", label: "Bot Line" },
                        { type: "FULL_HOUSE", label: "Full House" },
                      ].map((claim) => (
                        <button
                          key={claim.type}
                          type="button"
                          onClick={() => handleClaim(t.ticketId, claim.type)}
                          className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-card border border-indigo-200 text-primary hover:bg-primary hover:text-primary-foreground transition shadow-sm"
                        >
                          Claim {claim.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right Col: Winners & Leaderboard */}
          <div className="space-y-6">
            <div className="bg-card rounded-2xl p-5 border border-border shadow-sm">
              <h3 className="m-0 flex items-center gap-2 font-bold text-foreground text-base mb-3">
                <Trophy className="w-4 h-4 text-amber-500" />
                Game Winners
              </h3>
              {room.winners.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No claims awarded yet. Keep dabbing your tickets!
                </div>
              ) : (
                <div className="space-y-2.5">
                  {room.winners.map((w) => (
                    <div
                      key={w.id}
                      className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-indigo-950">{w.claimType.replace("_", " ")}</div>
                        <div className="text-[11px] text-muted-foreground font-medium">Winner: {w.userName}</div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-primary">
                        {w.claimStatus}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tambola Rules Card */}
            <div className="bg-indigo-50/60 rounded-2xl p-5 border border-indigo-100 text-xs text-indigo-950 space-y-2">
              <h4 className="m-0 font-bold uppercase tracking-wider text-[10px] text-indigo-800">Winning Rules</h4>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li><strong>Early 5:</strong> Any 5 called numbers marked.</li>
                <li><strong>4 Corners:</strong> Top &amp; bottom row corners.</li>
                <li><strong>Lines:</strong> All 5 numbers in a single horizontal row.</li>
                <li><strong>Full House:</strong> All 15 numbers completed!</li>
              </ul>
              <div className="pt-2 text-[10px] text-muted-foreground">
                Free-to-play social entertainment. No cash wagering.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default KittyPartyHousieRoom;
