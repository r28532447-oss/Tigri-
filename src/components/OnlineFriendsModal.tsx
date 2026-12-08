import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Contact,
  Edit3,
  LogOut,
  Mic,
  Search,
  Send,
  Share2,
  UserPlus,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import {
  MatchRequest,
  OnlineMatchDoc,
  PublicPlayer,
  UserProfile,
} from '../services/onlineFriends';

interface ContactsManagerNavigator extends Navigator {
  contacts?: {
    select: (
      properties: Array<'name' | 'tel' | 'email'>,
      options?: { multiple?: boolean }
    ) => Promise<Array<{ name?: string[] }>>;
  };
}

interface OnlineFriendsModalProps {
  open: boolean;
  authReady: boolean;
  authUser: User | null;
  profileLoading: boolean;
  userProfile: UserProfile | null;
  publicPlayers: PublicPlayer[];
  highlightedFriend: PublicPlayer | null;
  incomingRequests: MatchRequest[];
  outgoingRequests: MatchRequest[];
  activeMatches: OnlineMatchDoc[];
  onSignInWithGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateName: (name: string) => Promise<void>;
  onSendInvite: (target: PublicPlayer) => Promise<void>;
  onAcceptInvite: (req: MatchRequest) => Promise<void>;
  onDeclineInvite: (requestId: string) => Promise<void>;
  onCancelInvite: (requestId: string) => Promise<void>;
  onDismissRequest: (requestId: string) => Promise<void>;
  onJoinMatch: (matchId: string) => void;
  onClose: () => void;
}

export const OnlineFriendsModal: React.FC<OnlineFriendsModalProps> = ({
  open,
  authReady,
  authUser,
  profileLoading,
  userProfile,
  publicPlayers,
  highlightedFriend,
  incomingRequests,
  outgoingRequests,
  activeMatches,
  onSignInWithGoogle,
  onSignOut,
  onUpdateName,
  onSendInvite,
  onAcceptInvite,
  onDeclineInvite,
  onCancelInvite,
  onDismissRequest,
  onJoinMatch,
  onClose,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [pickedContactName, setPickedContactName] = useState<string | null>(
    null
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const supportsContactPicker =
    typeof navigator !== 'undefined' &&
    'contacts' in navigator &&
    typeof (navigator as ContactsManagerNavigator).contacts?.select ===
      'function';

  // Merge highlighted friend (from ?friend=uid invite link) with lobby list
  const mergedPlayers = useMemo(() => {
    const map = new Map<string, PublicPlayer>();
    if (highlightedFriend && highlightedFriend.uid !== authUser?.uid) {
      map.set(highlightedFriend.uid, highlightedFriend);
    }
    for (const p of publicPlayers) {
      if (p.uid !== authUser?.uid) {
        map.set(p.uid, p);
      }
    }
    const list = Array.from(map.values());
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((p) => p.displayName.toLowerCase().includes(q));
  }, [highlightedFriend, publicPlayers, authUser, searchQuery]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusyAction('signin');
    try {
      await onSignInWithGoogle();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Google Sign-In failed.';
      setErrorMsg(msg);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setErrorMsg('Please enter your name.');
      return;
    }
    setBusyAction('name');
    try {
      await onUpdateName(trimmed);
      setEditingName(false);
      setInfoMsg('Your display name has been updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update name.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePickContact = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const nav = navigator as ContactsManagerNavigator;
      const picked = await nav.contacts?.select(['name'], { multiple: false });
      const chosen = picked?.[0]?.name?.[0]?.trim();
      if (chosen) {
        setPickedContactName(chosen);
        setSearchQuery(chosen);
      }
    } catch {
      // User dismissed picker or browser blocked access
    }
  };

  const handleShareLink = async (friendNameHint?: string) => {
    const baseUrl = 'https://tigri-loyc.vercel.app';
    const shareUrl = authUser
      ? `${baseUrl}/?friend=${encodeURIComponent(authUser.uid)}`
      : baseUrl;
    const myName = userProfile?.displayName || 'Your friend';
    const shareText = friendNameHint
      ? `Hi ${friendNameHint}, RajanTigri par mere saath live game khelne aur baat karne ke liye yeh link kholo: ${shareUrl}`
      : `${myName} ne aapko RajanTigri online khelne ke liye invite kiya hai! Link khol kar Google se Login karein aur request accept karein: ${shareUrl}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Play RajanTigri Live with Me',
          text: shareText,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setInfoMsg(
          'Invite link copy ho gaya! WhatsApp par dost ko bhej dein.'
        );
      }
    } catch {
      // User cancelled share sheet
    }
  };

  const handleSendPlayerRequest = async (player: PublicPlayer) => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusyAction(`invite_${player.uid}`);
    try {
      await onSendInvite(player);
      setInfoMsg(
        `${player.displayName} ko request bhej di gayi! Accept karte hi game shuru ho jayega.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to send request.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const findOutgoingForPlayer = (uid: string): MatchRequest | undefined => {
    return outgoingRequests.find(
      (r) =>
        r.toUid === uid && (r.status === 'PENDING' || r.status === 'ACCEPTED')
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-friends-title"
    >
      {/* Background scrim */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className="relative w-full max-w-md rounded-3xl bg-[#0E1629] border border-cyan-300/25 shadow-2xl p-5 sm:p-6 max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5" />
              <span>1-Tap Friends &amp; Live Voice</span>
            </div>
            <h2
              id="online-friends-title"
              className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-[#F1F5F9]"
            >
              Play with Your Friends Online
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
              App par maujood doston ko seedhe dekhein, 1-tap request bhejein aur
              khelte waqt mic par live baat karein.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-1 -mt-1 flex items-center justify-center rounded-xl text-[#94A3B8] hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2.5 text-xs sm:text-sm text-red-200">
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="mt-3 rounded-xl border border-cyan-400/40 bg-cyan-400/12 px-3.5 py-2.5 text-xs sm:text-sm text-cyan-100">
            {infoMsg}
          </div>
        )}

        {/* Loading State */}
        {(!authReady || (authUser && profileLoading)) && (
          <div className="mt-6 py-8 text-center text-sm text-[#94A3B8]">
            Connecting to Friends Lobby...
          </div>
        )}

        {/* Step 1: 1-Tap Google Sign-In (Zero Phone Number Needed) */}
        {authReady && !authUser && (
          <div className="mt-5 rounded-2xl border border-white/10 bg-[#091020]/75 p-4 space-y-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
              <Mic className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
              <span>
                1-tap Google login ke baad aapko turant baaki friends dikh
                jayenge — koi phone number daalne ki zaroorat nahi hai.
              </span>
            </div>
            <button
              type="button"
              disabled={busyAction === 'signin'}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[48px] rounded-xl bg-cyan-400 text-[#07101F] font-bold text-sm sm:text-base hover:bg-cyan-300 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>
                {busyAction === 'signin'
                  ? 'Signing in...'
                  : 'Continue with Google'}
              </span>
            </button>
          </div>
        )}

        {/* Step 2: Direct Friends Online Lobby */}
        {authReady && authUser && !profileLoading && userProfile && (
          <div className="mt-4 space-y-4">
            {/* Compact Signed-In Card */}
            <div className="rounded-2xl border border-white/10 bg-[#091020]/75 px-3.5 py-3">
              {!editingName ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {userProfile.photoUrl ? (
                      <img
                        src={userProfile.photoUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border border-cyan-400/40 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-cyan-400/20 border border-cyan-400/40 flex items-center justify-center text-sm font-bold text-cyan-200 shrink-0">
                        {userProfile.displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F1F5F9] truncate">
                        {userProfile.displayName}
                      </div>
                      <div className="text-[11px] text-emerald-300 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                        <span>Online in lobby</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setNameInput(userProfile.displayName);
                        setEditingName(true);
                      }}
                      className="min-h-[38px] px-2.5 rounded-lg text-xs font-medium text-[#CBD5E1] hover:text-white hover:bg-white/10 flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Name</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onSignOut()}
                      className="min-h-[38px] px-2.5 rounded-lg text-xs font-medium text-[#94A3B8] hover:text-white hover:bg-white/10 flex items-center gap-1"
                      aria-label="Sign out"
                      title="Sign out"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSaveName} className="flex gap-2">
                  <input
                    type="text"
                    maxLength={40}
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Enter display name"
                    className="flex-1 min-w-0 min-h-[40px] rounded-xl bg-[#0E1629] border border-white/15 px-3 text-sm text-[#F1F5F9] focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="submit"
                    disabled={busyAction === 'name'}
                    className="min-h-[40px] px-3 rounded-xl bg-cyan-400 text-[#07101F] font-bold text-xs hover:bg-cyan-300 whitespace-nowrap"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingName(false)}
                    className="min-h-[40px] px-2.5 rounded-xl bg-white/5 text-xs text-[#CBD5E1] hover:bg-white/10"
                  >
                    Cancel
                  </button>
                </form>
              )}
            </div>

            {/* Highlighted Friend from Invite Link (?friend=uid) */}
            {highlightedFriend && highlightedFriend.uid !== authUser.uid && (
              <div className="rounded-2xl border border-cyan-400/60 bg-cyan-400/12 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                    Invited Friend
                  </div>
                  <div className="text-sm font-bold text-[#F1F5F9] truncate">
                    {highlightedFriend.displayName}
                  </div>
                </div>
                {(() => {
                  const sent = findOutgoingForPlayer(highlightedFriend.uid);
                  if (sent?.status === 'ACCEPTED' && sent.matchId) {
                    return (
                      <button
                        type="button"
                        onClick={() => onJoinMatch(sent.matchId)}
                        className="min-h-[40px] px-3.5 rounded-xl bg-cyan-400 text-[#07101F] font-bold text-xs hover:bg-cyan-300 whitespace-nowrap shrink-0"
                      >
                        Play Now
                      </button>
                    );
                  }
                  if (sent?.status === 'PENDING') {
                    return (
                      <button
                        type="button"
                        onClick={() => void onCancelInvite(sent.id)}
                        className="min-h-[40px] px-3 rounded-xl bg-white/10 text-xs font-semibold text-[#CBD5E1] hover:bg-white/15 whitespace-nowrap shrink-0"
                      >
                        Sent · Cancel
                      </button>
                    );
                  }
                  return (
                    <button
                      type="button"
                      disabled={busyAction === `invite_${highlightedFriend.uid}`}
                      onClick={() => void handleSendPlayerRequest(highlightedFriend)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-cyan-400 text-[#07101F] font-bold text-xs hover:bg-cyan-300 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Request</span>
                    </button>
                  );
                })()}
              </div>
            )}

            {/* Active Matches Ready to Rejoin */}
            {activeMatches.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Live Match Ready
                </div>
                {activeMatches.map((m) => {
                  const opponentName =
                    m.player1Uid === authUser.uid
                      ? m.player2Name
                      : m.player1Name;
                  return (
                    <div
                      key={m.id}
                      className="rounded-2xl border border-cyan-400/50 bg-cyan-400/12 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#F1F5F9] truncate">
                          Match vs {opponentName}
                        </div>
                        <div className="text-xs text-cyan-200/80">
                          Tap Resume to play &amp; talk on mic
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinMatch(m.id)}
                        className="min-h-[40px] px-3.5 rounded-xl bg-cyan-400 text-[#07101F] font-bold text-xs hover:bg-cyan-300 whitespace-nowrap shrink-0"
                      >
                        Resume
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Incoming Friend Requests */}
            {incomingRequests.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Incoming Game Requests ({incomingRequests.length})
                </div>
                {incomingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-2xl border border-cyan-400/45 bg-[#091020]/90 p-3.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F1F5F9] truncate">
                        {req.fromName}
                      </div>
                      <div className="text-xs text-[#94A3B8]">
                        Invited you to play RajanTigri
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyAction === `accept_${req.id}`}
                        onClick={async () => {
                          setErrorMsg(null);
                          setBusyAction(`accept_${req.id}`);
                          try {
                            await onAcceptInvite(req);
                          } catch (err) {
                            setErrorMsg(
                              err instanceof Error
                                ? err.message
                                : 'Could not accept request.'
                            );
                          } finally {
                            setBusyAction(null);
                          }
                        }}
                        className="min-h-[40px] px-3 rounded-xl bg-cyan-400 text-[#07101F] font-bold text-xs hover:bg-cyan-300 flex items-center gap-1 whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyAction === `decline_${req.id}`}
                        onClick={async () => {
                          setBusyAction(`decline_${req.id}`);
                          try {
                            await onDeclineInvite(req.id);
                          } finally {
                            setBusyAction(null);
                          }
                        }}
                        className="min-h-[40px] px-2.5 rounded-xl bg-white/5 text-[#CBD5E1] text-xs font-medium border border-white/10 hover:bg-white/10 whitespace-nowrap"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Players Directory + Optional Contacts Name Search + Invite Link */}
            <div className="rounded-2xl border border-white/10 bg-[#091020]/75 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-bold text-[#F1F5F9] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-cyan-300" />
                  <span>Friends on RajanTigri</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {supportsContactPicker && (
                    <button
                      type="button"
                      onClick={() => void handlePickContact()}
                      className="min-h-[34px] px-2.5 rounded-lg bg-white/10 text-[#F1F5F9] text-xs font-medium hover:bg-white/15 flex items-center gap-1"
                      title="Pick a friend's name from Contacts"
                    >
                      <Contact className="w-3.5 h-3.5 text-cyan-300" />
                      <span>Contacts</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleShareLink()}
                    className="min-h-[34px] px-2.5 rounded-lg bg-cyan-400/15 border border-cyan-400/35 text-cyan-200 text-xs font-semibold hover:bg-cyan-400/25 flex items-center gap-1"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Invite Link</span>
                  </button>
                </div>
              </div>

              {/* Quick Name Filter */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPickedContactName(null);
                  }}
                  placeholder="Friend ka naam search karein..."
                  className="w-full min-h-[42px] rounded-xl bg-[#0E1629] border border-white/15 pl-9 pr-8 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-cyan-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setPickedContactName(null);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-white"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {mergedPlayers.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#0E1629]/80 p-3.5 text-center space-y-2.5">
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    {pickedContactName
                      ? `${pickedContactName} abhi RajanTigri par nahi dikhe. Unhe WhatsApp par 1-tap link bhejein — login karte hi woh yahin dikh jayenge!`
                      : searchQuery
                        ? 'Is naam ka koi dost abhi nahi mila. Dost ko app ka link bhejein!'
                        : 'Abhi koi aur dost lobby me nahi hai. Dost ko link bhejein — jaise hi woh Google se login karega, yahin dikh jayega!'}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      void handleShareLink(pickedContactName || undefined)
                    }
                    className="w-full min-h-[42px] rounded-xl bg-cyan-400 text-[#07101F] font-bold text-xs hover:bg-cyan-300 flex items-center justify-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share 1-Tap Invite Link</span>
                  </button>
                </div>
              ) : (
                <ul className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                  {mergedPlayers.map((player) => {
                    const outgoing = findOutgoingForPlayer(player.uid);
                    return (
                      <li
                        key={player.uid}
                        className="rounded-xl border border-white/10 bg-[#0E1629]/85 px-3 py-2.5 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {player.photoUrl ? (
                            <img
                              src={player.photoUrl}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-full object-cover border border-white/15 shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold text-[#F1F5F9] shrink-0">
                              {player.displayName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#F1F5F9] truncate">
                              {player.displayName}
                            </div>
                            <div className="text-[11px] flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full inline-block ${
                                  player.online
                                    ? 'bg-emerald-400'
                                    : 'bg-slate-500'
                                }`}
                              />
                              <span
                                className={
                                  player.online
                                    ? 'text-emerald-300'
                                    : 'text-[#94A3B8]'
                                }
                              >
                                {player.online ? 'Online' : 'Recently active'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {outgoing?.status === 'ACCEPTED' && outgoing.matchId ? (
                          <button
                            type="button"
                            onClick={() => onJoinMatch(outgoing.matchId)}
                            className="min-h-[38px] px-3 rounded-xl bg-cyan-400 text-[#07101F] font-bold text-xs hover:bg-cyan-300 whitespace-nowrap shrink-0"
                          >
                            Play Now
                          </button>
                        ) : outgoing?.status === 'PENDING' ? (
                          <button
                            type="button"
                            onClick={() => void onCancelInvite(outgoing.id)}
                            className="min-h-[38px] px-3 rounded-xl bg-white/10 text-[#CBD5E1] text-xs font-medium hover:bg-white/15 whitespace-nowrap shrink-0"
                          >
                            Sent · Cancel
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyAction === `invite_${player.uid}`}
                            onClick={() => void handleSendPlayerRequest(player)}
                            className="min-h-[38px] px-3 rounded-xl bg-cyan-400 text-[#07101F] font-bold text-xs hover:bg-cyan-300 disabled:opacity-60 flex items-center gap-1 whitespace-nowrap shrink-0"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>
                              {busyAction === `invite_${player.uid}`
                                ? 'Sending...'
                                : 'Request'}
                            </span>
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Declined / Accepted History Notifications */}
            {outgoingRequests.some((r) => r.status === 'DECLINED') && (
              <div className="space-y-1.5">
                {outgoingRequests
                  .filter((r) => r.status === 'DECLINED')
                  .map((req) => (
                    <div
                      key={req.id}
                      className="rounded-xl border border-white/10 bg-[#091020]/60 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-[#94A3B8] truncate">
                        {req.toName} declined your request.
                      </span>
                      <button
                        type="button"
                        onClick={() => void onDismissRequest(req.id)}
                        className="px-2 py-1 rounded-lg bg-white/5 text-[#CBD5E1] hover:bg-white/10 shrink-0"
                      >
                        Clear
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
