import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Ban,
  Check,
  Clock,
  Loader2,
  Play,
  Search,
  Send,
  ShieldOff,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import {
  BlockedUser,
  MatchRequest,
  OnlineMatchDoc,
  PublicPlayer,
  UserProfile,
  isPlayerLiveOnline,
} from '../services/onlineFriends';

interface OnlineFriendsModalProps {
  open: boolean;
  authReady: boolean;
  authUser: User | null;
  profileLoading: boolean;
  profileError: string | null;
  userProfile: UserProfile | null;
  publicPlayers: PublicPlayer[];
  incomingRequests: MatchRequest[];
  outgoingRequests: MatchRequest[];
  activeMatches: OnlineMatchDoc[];
  blockedPlayers: BlockedUser[];
  onSignInWithGoogle: () => Promise<void>;
  onSendInvite: (target: PublicPlayer) => Promise<void>;
  onAcceptInvite: (req: MatchRequest) => Promise<void>;
  onDeclineInvite: (requestId: string) => Promise<void>;
  onBlockSender: (targetUid: string, targetName: string) => Promise<void>;
  onUnblockPlayer: (targetUid: string) => Promise<void>;
  onCancelInvite: (requestId: string) => Promise<void>;
  onDismissRequest: (requestId: string) => Promise<void>;
  onJoinMatch: (matchId: string) => void;
  onDeleteMatch: (matchId: string) => Promise<void>;
  onClose: () => void;
}

export const OnlineFriendsModal: React.FC<OnlineFriendsModalProps> = ({
  open,
  authReady,
  authUser,
  profileLoading,
  profileError,
  userProfile,
  publicPlayers,
  incomingRequests,
  outgoingRequests,
  activeMatches,
  blockedPlayers,
  onSignInWithGoogle,
  onSendInvite,
  onAcceptInvite,
  onDeclineInvite,
  onBlockSender,
  onUnblockPlayer,
  onCancelInvite,
  onDismissRequest,
  onJoinMatch,
  onDeleteMatch,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showBlocked, setShowBlocked] = useState(false);

  const blockedSet = useMemo(
    () => new Set(blockedPlayers.map((b) => b.blockedUid)),
    [blockedPlayers]
  );

  const outgoingByTargetUid = useMemo(() => {
    const map = new Map<string, MatchRequest>();
    for (const req of outgoingRequests) {
      if (req.status === 'PENDING' || req.status === 'DECLINED') {
        const prev = map.get(req.toUid);
        if (!prev || req.updatedAtMs > prev.updatedAtMs) {
          map.set(req.toUid, req);
        }
      }
    }
    return map;
  }, [outgoingRequests]);

  const playerNumberByUid = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of publicPlayers) {
      if (p.playerNumber !== null) {
        map.set(p.uid, p.playerNumber);
      }
    }
    return map;
  }, [publicPlayers]);

  // Strictly exclude the current signed-in user so ONLY other players appear
  const otherPlayers = useMemo(() => {
    const myUid = authUser?.uid;
    const term = searchQuery.trim().toLowerCase();
    const cleanNumTerm = term.startsWith('#') ? term.slice(1) : term;
    return publicPlayers.filter((p) => {
      if (myUid && p.uid === myUid) return false;
      if (blockedSet.has(p.uid)) return false;
      if (term) {
        const matchesName = p.displayName.toLowerCase().includes(term);
        const matchesNum =
          cleanNumTerm.length > 0 &&
          p.playerNumber !== null &&
          String(p.playerNumber).includes(cleanNumTerm);
        if (!matchesName && !matchesNum) return false;
      }
      return true;
    });
  }, [publicPlayers, authUser?.uid, blockedSet, searchQuery]);

  if (!open) return null;

  const handleSend = async (target: PublicPlayer) => {
    setActionError(null);
    setBusyId(target.uid);
    try {
      await onSendInvite(target);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('permission-denied') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('Missing or insufficient permissions')
      ) {
        setActionError(
          `${target.displayName} ko request nahi bhej sakte (ho sakta hai unhone aapko block kiya ho).`
        );
      } else {
        setActionError('Request bhejne me dikkat aayi — dobara try karein.');
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-friends-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl futuristic-surface border border-[#EAE1D0]/25 p-5 sm:p-6 max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet handle */}
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-3 sm:hidden shrink-0" />

        {/* Modal Header (no self-name shown) */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl border border-[#EAE1D0]/25 bg-[#1D1D22] text-[#F4EFE6] flex items-center justify-center shrink-0">
              <Wifi className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="online-friends-title"
                className="font-display text-lg font-extrabold text-[#F4EFE6] truncate"
              >
                Play with Your Friends Online
              </h2>
              <p className="text-xs text-[#B8B0A2]">
                Choose another online player to start a match
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-[#B8B0A2] hover:text-[#F4EFE6] hover:bg-white/10 transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="mt-4 flex-1 overflow-y-auto space-y-4 pr-0.5">
          {(!authReady || profileLoading) && (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-sm text-[#B8B0A2]">
              <Loader2 className="w-6 h-6 animate-spin text-[#F4EFE6]" />
              <span>Connecting to online players...</span>
            </div>
          )}

          {authReady && !authUser && !profileLoading && (
            <div className="rounded-2xl border border-[#EAE1D0]/20 bg-[#0E0E12] p-4 text-center space-y-3">
              <p className="text-sm text-[#F4EFE6] font-semibold">
                Online khelne ke liye login verify karein
              </p>
              <button
                type="button"
                onClick={() => void onSignInWithGoogle()}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#F6F1E7] to-[#E5DAC5] text-[#111114] font-bold text-sm"
              >
                Continue with Google
              </button>
            </div>
          )}

          {(profileError || actionError) && (
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              {actionError || profileError}
            </div>
          )}

          {authReady && authUser && userProfile && (
            <>
              {/* Incoming Match Requests */}
              {incomingRequests.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Incoming Requests ({incomingRequests.length})
                  </div>
                  <div className="space-y-2">
                    {incomingRequests.map((req) => {
                      const senderNum = playerNumberByUid.get(req.fromUid);
                      return (
                        <div
                          key={req.id}
                          className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-3 space-y-2.5"
                        >
                          <div className="text-sm font-bold text-[#F4EFE6] flex items-center gap-1.5 flex-wrap">
                            <span>{req.fromName}</span>
                            {senderNum !== undefined && (
                              <span className="px-1.5 py-0.5 rounded-md bg-[#121216] border border-[#EAE1D0]/25 text-[11px] font-bold font-mono-num text-[#E5DAC5]">
                                #{senderNum}
                              </span>
                            )}
                            <span>ne khelne ki request bheji hai</span>
                          </div>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={async () => {
                              setBusyId(req.id);
                              try {
                                await onAcceptInvite(req);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="min-h-[38px] rounded-xl bg-[#F4EFE6] text-[#111114] font-bold text-xs flex items-center justify-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => void onDeclineInvite(req.id)}
                            className="min-h-[38px] rounded-xl bg-[#1E1E24] text-[#EAE1D0] border border-[#EAE1D0]/18 font-semibold text-xs flex items-center justify-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() =>
                              void onBlockSender(req.fromUid, req.fromName)
                            }
                            className="min-h-[38px] rounded-xl bg-red-500/15 text-red-200 border border-red-400/35 font-semibold text-xs flex items-center justify-center gap-1"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Block</span>
                          </button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Active Ongoing Matches */}
              {activeMatches.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#C8BFA8]">
                    Active Matches ({activeMatches.length})
                  </div>
                  <div className="space-y-2">
                    {activeMatches.map((m) => {
                      const oppUid =
                        m.player1Uid === authUser.uid
                          ? m.player2Uid
                          : m.player1Uid;
                      const oppName =
                        m.player1Uid === authUser.uid
                          ? m.player2Name
                          : m.player1Name;
                      const oppNum = playerNumberByUid.get(oppUid);
                      return (
                        <div
                          key={m.id}
                          className="rounded-2xl border border-[#EAE1D0]/25 bg-[#121216] px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#F4EFE6] flex items-center gap-1.5 min-w-0">
                              <span className="truncate">vs {oppName}</span>
                              {oppNum !== undefined && (
                                <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-[#1E1E24] border border-[#EAE1D0]/25 text-[11px] font-bold font-mono-num text-[#E5DAC5]">
                                  #{oppNum}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#B8B0A2]">
                              Move {m.moveCount} ·{' '}
                              {m.currentTurn ===
                              (m.player1Uid === authUser.uid ? 1 : 2)
                                ? 'Your turn'
                                : `${oppName}'s turn`}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onJoinMatch(m.id)}
                              className="min-h-[38px] px-3.5 rounded-xl bg-[#F4EFE6] text-[#111114] font-bold text-xs flex items-center gap-1.5"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Resume</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteMatch(m.id)}
                              title="Delete match"
                              aria-label="Delete active match"
                              className="min-h-[38px] min-w-[36px] rounded-xl border border-[#EAE1D0]/15 bg-[#1D1D22] text-[#B8B0A2] hover:text-red-300 hover:border-red-400/35 flex items-center justify-center transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Current Player's Name & Unique Number right before Search */}
              <div className="rounded-xl border border-[#EAE1D0]/25 bg-[#121216] px-3.5 py-2.5 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full border border-[#EAE1D0]/25 bg-[#1D1D22] text-[#F4EFE6] font-display font-bold text-xs flex items-center justify-center shrink-0">
                    {userProfile.displayName.charAt(0).toUpperCase() || 'P'}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#B8B0A2]">
                      Your Name &amp; Number
                    </div>
                    <div className="text-sm font-bold text-[#F4EFE6] truncate">
                      {userProfile.displayName}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-lg bg-[#F4EFE6] text-[#111114] text-xs font-extrabold font-mono-num">
                  #{userProfile.playerNumber}
                </span>
              </div>

              {/* Name Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#8D8578] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search player by name or #number..."
                  aria-label="Search player by name or number"
                  className="w-full min-h-[42px] pl-10 pr-9 rounded-xl border border-[#EAE1D0]/22 bg-[#0E0E12] text-xs sm:text-sm text-[#F4EFE6] placeholder:text-[#787166] focus:outline-none focus:border-[#EAE1D0]/55"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-[#B8B0A2] hover:text-[#F4EFE6] hover:bg-white/10 flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Other Players List (NEVER shows own name) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#B8B0A2]">
                  <span className="font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Other Players ({otherPlayers.length})
                  </span>
                  {blockedPlayers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowBlocked((prev) => !prev)}
                      className="text-[11px] text-[#C8BFA8] hover:text-[#F4EFE6] underline"
                    >
                      {showBlocked
                        ? 'Hide Blocked'
                        : `Blocked (${blockedPlayers.length})`}
                    </button>
                  )}
                </div>

                {otherPlayers.length === 0 ? (
                  <div className="rounded-2xl border border-[#EAE1D0]/15 bg-[#0E0E12]/90 p-5 text-center space-y-1.5">
                    <div className="text-sm font-semibold text-[#F4EFE6]">
                      {searchQuery.trim()
                        ? `"${searchQuery.trim()}" naam ka koi player nahi mila`
                        : 'Abhi koi aur player list me nahi hai'}
                    </div>
                    <p className="text-xs text-[#B8B0A2]">
                      {searchQuery.trim()
                        ? 'Doosra naam search karein ya search clear karein.'
                        : 'Jab aapke dost apne phone me app khol kar naam se login karenge, unka naam yahan dikhai dega.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {otherPlayers.map((player) => {
                      const liveOnline = isPlayerLiveOnline(player);
                      const outgoing = outgoingByTargetUid.get(player.uid);
                      const isPending = outgoing?.status === 'PENDING';
                      const wasDeclined = outgoing?.status === 'DECLINED';
                      const initial =
                        player.displayName.charAt(0).toUpperCase() || 'P';

                      return (
                        <div
                          key={player.uid}
                          className="rounded-2xl border border-[#EAE1D0]/18 bg-[#121216]/95 px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {player.photoUrl ? (
                              <img
                                src={player.photoUrl}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-full border border-[#EAE1D0]/25 object-cover shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full border border-[#EAE1D0]/25 bg-[#1D1D22] text-[#F4EFE6] font-display font-bold text-sm flex items-center justify-center shrink-0">
                                {initial}
                              </div>
                            )}

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-sm font-bold text-[#F4EFE6] truncate">
                                  {player.displayName}
                                </span>
                                {player.playerNumber !== null && (
                                  <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-[#1E1E24] border border-[#EAE1D0]/25 text-[11px] font-bold font-mono-num text-[#E5DAC5]">
                                    #{player.playerNumber}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px]">
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    liveOnline
                                      ? 'bg-emerald-400'
                                      : 'bg-[#5A554C]'
                                  }`}
                                />
                                <span
                                  className={
                                    liveOnline
                                      ? 'text-emerald-300 font-medium'
                                      : 'text-[#8D8578]'
                                  }
                                >
                                  {liveOnline ? 'Online' : 'Offline'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isPending && outgoing ? (
                              <button
                                type="button"
                                onClick={() => void onCancelInvite(outgoing.id)}
                                className="min-h-[36px] px-3 rounded-xl border border-amber-400/35 bg-amber-500/12 text-amber-200 text-xs font-semibold flex items-center gap-1"
                              >
                                <Clock className="w-3.5 h-3.5" />
                                <span>Cancel</span>
                              </button>
                            ) : wasDeclined && outgoing ? (
                              <button
                                type="button"
                                onClick={() =>
                                  void onDismissRequest(outgoing.id).then(() =>
                                    handleSend(player)
                                  )
                                }
                                className="min-h-[36px] px-3 rounded-xl border border-[#EAE1D0]/25 bg-[#1D1D22] text-[#EAE1D0] hover:bg-[#282830] text-xs font-semibold flex items-center gap-1"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>Rejected · Request</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyId === player.uid}
                                onClick={() => void handleSend(player)}
                                className={`min-h-[36px] px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
                                  liveOnline
                                    ? 'bg-[#F4EFE6] text-[#111114] hover:bg-[#FAF7F0]'
                                    : 'bg-[#1E1E24] text-[#EAE1D0] border border-[#EAE1D0]/20 hover:bg-[#282830]'
                                }`}
                              >
                                {busyId === player.uid ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Send className="w-3.5 h-3.5" />
                                )}
                                <span>Request</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                void onBlockSender(
                                  player.uid,
                                  player.displayName
                                )
                              }
                              title={`Block ${player.displayName}`}
                              aria-label={`Block ${player.displayName}`}
                              className="min-h-[36px] min-w-[36px] rounded-xl border border-[#EAE1D0]/12 bg-[#16161B] text-[#8D8578] hover:text-red-300 hover:border-red-400/35 flex items-center justify-center transition-colors"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Blocked Players Management */}
              {showBlocked && blockedPlayers.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <div className="text-xs font-bold uppercase tracking-wider text-red-300">
                    Blocked Players ({blockedPlayers.length})
                  </div>
                  <div className="space-y-1.5">
                    {blockedPlayers.map((b) => {
                      const bNum = playerNumberByUid.get(b.blockedUid);
                      return (
                        <div
                          key={b.blockedUid}
                          className="rounded-xl border border-red-400/20 bg-red-500/8 px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-semibold text-[#F4EFE6] flex items-center gap-1.5 min-w-0">
                            <span className="truncate">{b.blockedName}</span>
                            {bNum !== undefined && (
                              <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-[#121216] border border-[#EAE1D0]/20 text-[10px] font-bold font-mono-num text-[#C8BFA8]">
                                #{bNum}
                              </span>
                            )}
                          </span>
                        <button
                          type="button"
                          onClick={() => void onUnblockPlayer(b.blockedUid)}
                          className="min-h-[32px] px-2.5 rounded-lg bg-[#1E1E24] border border-[#EAE1D0]/20 text-[11px] font-semibold text-[#F4EFE6] flex items-center gap-1"
                        >
                          <ShieldOff className="w-3 h-3" />
                          <span>Unblock</span>
                        </button>
                      </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
