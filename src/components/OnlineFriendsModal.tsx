import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Contact,
  Edit3,
  LogOut,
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

const CONTACT_NAMES_STORAGE_KEY = 'rajantigri_contact_names_v1';

function loadSavedContactNames(): string[] {
  try {
    const raw = localStorage.getItem(CONTACT_NAMES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveContactNames(names: string[]) {
  try {
    localStorage.setItem(
      CONTACT_NAMES_STORAGE_KEY,
      JSON.stringify(names.slice(0, 300))
    );
  } catch {
    // Ignore storage limits
  }
}

function matchesSavedContact(
  playerName: string,
  savedContactNames: string[]
): boolean {
  if (savedContactNames.length === 0) return false;
  const pLower = playerName.trim().toLowerCase();
  if (!pLower) return false;
  return savedContactNames.some((c) => {
    const cLower = c.trim().toLowerCase();
    if (!cLower) return false;
    return (
      pLower === cLower ||
      pLower.includes(cLower) ||
      cLower.includes(pLower)
    );
  });
}

interface OnlineFriendsModalProps {
  open: boolean;
  authReady: boolean;
  authUser: User | null;
  profileLoading: boolean;
  profileError: string | null;
  userProfile: UserProfile | null;
  publicPlayers: PublicPlayer[];
  highlightedFriend: PublicPlayer | null;
  incomingRequests: MatchRequest[];
  outgoingRequests: MatchRequest[];
  activeMatches: OnlineMatchDoc[];
  onSignInWithName: (name: string) => Promise<void>;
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
  profileError,
  userProfile,
  publicPlayers,
  highlightedFriend,
  incomingRequests,
  outgoingRequests,
  activeMatches,
  onSignInWithName,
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
  const [loginNameInput, setLoginNameInput] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [savedContactNames, setSavedContactNames] = useState<string[]>(() =>
    loadSavedContactNames()
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [anonDisabledHelp, setAnonDisabledHelp] = useState(false);

  const supportsContactPicker =
    typeof navigator !== 'undefined' &&
    'contacts' in navigator &&
    typeof (navigator as ContactsManagerNavigator).contacts?.select ===
      'function';

  // Split players into: (1) Contacts & Invite Link Friends on top, (2) All other app users below
  const { contactPlayers, otherPlayers } = useMemo(() => {
    const map = new Map<string, PublicPlayer>();
    if (highlightedFriend && highlightedFriend.uid !== authUser?.uid) {
      map.set(highlightedFriend.uid, highlightedFriend);
    }
    for (const p of publicPlayers) {
      if (p.uid !== authUser?.uid) {
        map.set(p.uid, p);
      }
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = Array.from(map.values()).filter((p) =>
      q ? p.displayName.toLowerCase().includes(q) : true
    );

    const contacts: PublicPlayer[] = [];
    const others: PublicPlayer[] = [];

    for (const p of filtered) {
      const isContact =
        (highlightedFriend && highlightedFriend.uid === p.uid) ||
        matchesSavedContact(p.displayName, savedContactNames);
      if (isContact) {
        contacts.push(p);
      } else {
        others.push(p);
      }
    }

    return { contactPlayers: contacts, otherPlayers: others };
  }, [highlightedFriend, publicPlayers, authUser, searchQuery, savedContactNames]);

  if (!open) return null;

  const isLoading = !authReady || (Boolean(authUser) && profileLoading);
  const isLoggedInReady = Boolean(authReady && authUser && !profileLoading && userProfile);
  const needsNameLogin = !isLoading && !isLoggedInReady;

  const handleNameLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setAnonDisabledHelp(false);
    const trimmed = loginNameInput.trim();
    if (!trimmed) {
      setErrorMsg('Apna naam dalein tabhi aage badh payenge.');
      return;
    }
    setBusyAction('namelogin');
    try {
      await onSignInWithName(trimmed);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: string }).code)
          : '';
      if (
        code === 'auth/admin-restricted-operation' ||
        code === 'auth/operation-not-allowed'
      ) {
        setAnonDisabledHelp(true);
        setErrorMsg(
          'Firebase Console me Anonymous Login abhi OFF hai. Neeche steps dekh kar ON karein ya Google se login karein.'
        );
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'Login nahi ho paya.'
        );
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setAnonDisabledHelp(false);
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
      setInfoMsg('Naam update ho gaya.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update name.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSyncContacts = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const nav = navigator as ContactsManagerNavigator;
      const picked = await nav.contacts?.select(['name'], { multiple: true });
      if (!picked || picked.length === 0) return;

      const pickedNames = picked
        .flatMap((c) => c.name || [])
        .map((n) => n.trim())
        .filter(Boolean);

      if (pickedNames.length > 0) {
        const merged = Array.from(
          new Set([...savedContactNames, ...pickedNames])
        );
        setSavedContactNames(merged);
        saveContactNames(merged);
        setInfoMsg(
          `${pickedNames.length} contact(s) upar list me add kar diye gaye!`
        );
      }
    } catch {
      // User cancelled picker
    }
  };

  const handleShareLink = async () => {
    const baseUrl = 'https://tigri-loyc.vercel.app';
    const shareUrl = authUser
      ? `${baseUrl}/?friend=${encodeURIComponent(authUser.uid)}`
      : baseUrl;
    const myName = userProfile?.displayName || 'Your friend';
    const shareText = `${myName} ne aapko RajanTigri online khelne ke liye invite kiya hai! Link kholo, apna naam daal kar login karo aur request accept karo: ${shareUrl}`;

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
        `${player.displayName} ko request bhej di gayi! Accept karte hi match shuru ho jayega.`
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

  const renderPlayerRow = (player: PublicPlayer, badge?: string) => {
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
            <div className="w-9 h-9 rounded-full bg-cyan-400/15 border border-cyan-400/30 flex items-center justify-center text-xs font-bold text-cyan-200 shrink-0">
              {player.displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm font-semibold text-[#F1F5F9] truncate">
                {player.displayName}
              </span>
              {badge && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-cyan-400/15 text-cyan-200 shrink-0">
                  {badge}
                </span>
              )}
            </div>
            <div className="text-[11px] flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full inline-block ${
                  player.online ? 'bg-emerald-400' : 'bg-slate-500'
                }`}
              />
              <span
                className={
                  player.online ? 'text-emerald-300' : 'text-[#94A3B8]'
                }
              >
                {player.online ? 'Online' : 'Offline'}
              </span>
            </div>
          </div>
        </div>

        {/* Request button right next to player's name */}
        {outgoing?.status === 'ACCEPTED' && outgoing.matchId ? (
          <button
            type="button"
            onClick={() => onJoinMatch(outgoing.matchId)}
            className="min-h-[38px] px-3 rounded-xl bg-emerald-400 text-[#051812] font-bold text-xs hover:bg-emerald-300 whitespace-nowrap shrink-0"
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
              {busyAction === `invite_${player.uid}` ? 'Sending...' : 'Request'}
            </span>
          </button>
        )}
      </li>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-friends-title"
    >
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
              <span>Friends Online &amp; Live Mic</span>
            </div>
            <h2
              id="online-friends-title"
              className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-[#F1F5F9]"
            >
              Play with Your Friends Online
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
              Apne naam se login karein, sabhi app players dekhein aur naam ke
              side me Request bhej kar live khelte waqt mic par baat karein.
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

        {(errorMsg || profileError) && (
          <div className="mt-3 rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2.5 text-xs sm:text-sm text-red-200">
            {errorMsg || profileError}
          </div>
        )}

        {infoMsg && (
          <div className="mt-3 rounded-xl border border-cyan-400/40 bg-cyan-400/12 px-3.5 py-2.5 text-xs sm:text-sm text-cyan-100">
            {infoMsg}
          </div>
        )}

        {anonDisabledHelp && (
          <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3.5 text-xs text-amber-100 space-y-1.5">
            <div className="font-bold text-amber-200">
              Anonymous Name Login ON karne ke 3 asaan steps:
            </div>
            <p>1. Firebase Console me Authentication → Sign-in method kholein.</p>
            <p>2. &quot;Add new provider&quot; par tap karke Anonymous chunein.</p>
            <p>3. Enable karke Save kar dein — phir sirf Naam se login chal jayega!</p>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="mt-6 py-8 text-center text-sm text-[#94A3B8]">
            Connecting to Friends Lobby...
          </div>
        )}

        {/* Step 1: Name Login Form (Always visible when user has not completed profile/login) */}
        {needsNameLogin && (
          <div className="mt-5 rounded-2xl border border-white/10 bg-[#091020]/75 p-4 space-y-3.5">
            <form onSubmit={handleNameLoginSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="online-login-name"
                  className="block text-xs font-semibold text-[#CBD5E1] mb-1.5"
                >
                  Login karne ke liye Apna Naam Dalein
                </label>
                <input
                  id="online-login-name"
                  type="text"
                  maxLength={40}
                  required
                  value={loginNameInput}
                  onChange={(e) => setLoginNameInput(e.target.value)}
                  placeholder="Apna naam likhein (e.g. Rajan)"
                  className="w-full min-h-[46px] rounded-xl bg-[#0E1629] border border-white/15 px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-cyan-400"
                />
              </div>
              <button
                type="submit"
                disabled={busyAction === 'namelogin'}
                className="w-full min-h-[48px] rounded-xl bg-cyan-400 text-[#07101F] font-bold text-sm sm:text-base hover:bg-cyan-300 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                <span>
                  {busyAction === 'namelogin'
                    ? 'Logging in...'
                    : 'Naam Se Login Karein'}
                </span>
              </button>
            </form>

            <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
              <span className="flex-1 h-px bg-white/10" />
              <span>ya</span>
              <span className="flex-1 h-px bg-white/10" />
            </div>

            <button
              type="button"
              disabled={busyAction === 'signin'}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[44px] rounded-xl bg-white/10 text-[#F1F5F9] font-semibold text-xs sm:text-sm hover:bg-white/15 disabled:opacity-60 transition-colors"
            >
              {busyAction === 'signin'
                ? 'Signing in...'
                : 'Continue with Google'}
            </button>
          </div>
        )}

        {/* Step 2: Direct Friends & All App Users Lobby */}
        {isLoggedInReady && userProfile && authUser && (
          <div className="mt-4 space-y-4">
            {/* My Profile Strip */}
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
                        <span>Online</span>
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
                    placeholder="Enter your name"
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
                  Incoming Requests ({incomingRequests.length})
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

            {/* Contacts First + All Players Directory */}
            <div className="rounded-2xl border border-white/10 bg-[#091020]/75 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-bold text-[#F1F5F9] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-cyan-300" />
                  <span>Players ({contactPlayers.length + otherPlayers.length})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {supportsContactPicker && (
                    <button
                      type="button"
                      onClick={() => void handleSyncContacts()}
                      className="min-h-[34px] px-2.5 rounded-lg bg-white/10 text-[#F1F5F9] text-xs font-medium hover:bg-white/15 flex items-center gap-1"
                      title="Show your phone contacts at the top"
                    >
                      <Contact className="w-3.5 h-3.5 text-cyan-300" />
                      <span>Contacts Upar Laayein</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleShareLink()}
                    className="min-h-[34px] px-2.5 rounded-lg bg-cyan-400/15 border border-cyan-400/35 text-cyan-200 text-xs font-semibold hover:bg-cyan-400/25 flex items-center gap-1"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Naam search karein..."
                  className="w-full min-h-[42px] rounded-xl bg-[#0E1629] border border-white/15 pl-9 pr-8 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-cyan-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-white"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {contactPlayers.length === 0 && otherPlayers.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#0E1629]/80 p-3.5 text-center space-y-2.5">
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    {searchQuery
                      ? 'Is naam ka koi player abhi nahi mila. Dost ko app ka link bhejein!'
                      : 'Abhi koi aur player lobby me nahi dikh raha. Dost ko link bhejein — jaise hi woh naam daal kar login karega, yahin dikh jayega!'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleShareLink()}
                    className="w-full min-h-[42px] rounded-xl bg-cyan-400 text-[#07101F] font-bold text-xs hover:bg-cyan-300 flex items-center justify-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share Invite Link</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto pr-0.5">
                  {/* Section 1: Saved Contacts & Invited Friends First */}
                  {contactPlayers.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                        Your Contacts &amp; Friends
                      </div>
                      <ul className="space-y-2">
                        {contactPlayers.map((p) =>
                          renderPlayerRow(p, 'Contact')
                        )}
                      </ul>
                    </div>
                  )}

                  {/* Section 2: All Other App Users Below */}
                  {otherPlayers.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                        {contactPlayers.length > 0
                          ? 'Other App Players'
                          : 'All App Players'}
                      </div>
                      <ul className="space-y-2">
                        {otherPlayers.map((p) => renderPlayerRow(p))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Declined Notifications */}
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
