import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Ban,
  BookUser,
  Check,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Share2,
  ShieldOff,
  Trash2,
  UserPlus,
  Wifi,
  X,
} from 'lucide-react';
import {
  BlockedUser,
  MatchRequest,
  OnlineMatchDoc,
  PublicPlayer,
  UserProfile,
  isPlayerCurrentlyOnline,
} from '../services/onlineFriends';
import {
  StoredPhoneContacts,
  clearStoredPhoneContacts,
  doesPlayerMatchPhoneContacts,
  isPhoneContactPickerSupported,
  loadStoredPhoneContacts,
  pickPhoneContactsFromDevice,
  saveStoredPhoneContacts,
} from '../utils/phoneContacts';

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
  blockedPlayers: BlockedUser[];
  onSignInWithName: (name: string) => Promise<void>;
  onSignInWithGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateName: (name: string) => Promise<void>;
  onSendInvite: (target: PublicPlayer) => Promise<void>;
  onAcceptInvite: (req: MatchRequest) => Promise<void>;
  onDeclineInvite: (requestId: string) => Promise<void>;
  onBlockSender: (uid: string, name: string) => Promise<void>;
  onUnblockPlayer: (uid: string) => Promise<void>;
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
  blockedPlayers,
  onSignInWithName,
  onSignInWithGoogle,
  onSignOut,
  onUpdateName,
  onSendInvite,
  onAcceptInvite,
  onDeclineInvite,
  onBlockSender,
  onUnblockPlayer,
  onCancelInvite,
  onDismissRequest,
  onJoinMatch,
  onClose,
}) => {
  const [loginNameInput, setLoginNameInput] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [anonDisabledHelp, setAnonDisabledHelp] = useState(false);

  const [storedContacts, setStoredContacts] = useState<StoredPhoneContacts>(
    () => loadStoredPhoneContacts()
  );
  const [manualNameInput, setManualNameInput] = useState('');
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [showBlockedList, setShowBlockedList] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!open) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 10_000);
    return () => window.clearInterval(id);
  }, [open]);

  const pickerSupported = useMemo(() => isPhoneContactPickerSupported(), []);

  const blockedUidSet = useMemo(
    () => new Set(blockedPlayers.map((b) => b.blockedUid)),
    [blockedPlayers]
  );

  // Show ONLY players saved in the user's phone contact list (excluding blocked players)
  const visibleContactPlayers = useMemo(() => {
    const map = new Map<string, { player: PublicPlayer; badge: string }>();

    if (
      highlightedFriend &&
      highlightedFriend.uid !== authUser?.uid &&
      !blockedUidSet.has(highlightedFriend.uid)
    ) {
      map.set(highlightedFriend.uid, {
        player: highlightedFriend,
        badge: 'Invited',
      });
    }

    if (storedContacts.names.length > 0) {
      for (const p of publicPlayers) {
        if (p.uid === authUser?.uid || blockedUidSet.has(p.uid)) continue;
        if (doesPlayerMatchPhoneContacts(p.displayName, storedContacts.names)) {
          if (!map.has(p.uid)) {
            map.set(p.uid, { player: p, badge: 'Contact' });
          }
        }
      }
    }

    const q = searchQuery.trim().toLowerCase();
    return Array.from(map.values()).filter(({ player }) =>
      q ? player.displayName.toLowerCase().includes(q) : true
    );
  }, [
    highlightedFriend,
    publicPlayers,
    storedContacts.names,
    authUser,
    blockedUidSet,
    searchQuery,
  ]);

  if (!open) return null;

  const isLoading = !authReady || (Boolean(authUser) && profileLoading);
  const isLoggedInReady = Boolean(
    authReady && authUser && !profileLoading && userProfile
  );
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
        setErrorMsg(err instanceof Error ? err.message : 'Login nahi ho paya.');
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

  const handleSyncPhoneContacts = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusyAction('sync_contacts');
    try {
      const { cancelled, pickedNames } = await pickPhoneContactsFromDevice();
      if (cancelled) {
        return;
      }
      if (pickedNames.length === 0) {
        setErrorMsg('Select kiye gaye contacts me naam nahi mila.');
        return;
      }
      const next = saveStoredPhoneContacts({
        synced: true,
        names: [...storedContacts.names, ...pickedNames],
        updatedAt: Date.now(),
      });
      setStoredContacts(next);
      setInfoMsg(
        `${pickedNames.length} contact${pickedNames.length === 1 ? '' : 's'} sync ho gaye (Total: ${next.names.length}).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Phone contacts load nahi ho paye.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddManualContact = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    const clean = manualNameInput.trim();
    if (clean.length < 2) {
      setErrorMsg('Kam se kam 2 akshar ka contact naam likhein.');
      return;
    }
    const next = saveStoredPhoneContacts({
      synced: true,
      names: [...storedContacts.names, clean],
      updatedAt: Date.now(),
    });
    setStoredContacts(next);
    setManualNameInput('');
    setInfoMsg(`"${clean}" aapki contact list me add ho gaya.`);
  };

  const handleClearContacts = () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setStoredContacts(clearStoredPhoneContacts());
    setSearchQuery('');
    setInfoMsg('Synced contacts list clear kar di gayi.');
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
        `${player.displayName} ko request bhej di gayi! Jab unka app khula hoga tab unhe Accept / Reject dikh jayega.`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to send request.';
      if (msg.toLowerCase().includes('permission')) {
        setErrorMsg('Aap is player ko request nahi bhej sakte.');
      } else {
        setErrorMsg(msg);
      }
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
    const isOnlineNow = isPlayerCurrentlyOnline(player, nowMs);
    return (
      <li
        key={player.uid}
        className="rounded-xl border border-[#EAE1D0]/15 bg-[#121216]/95 px-3 py-2.5 flex items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {player.photoUrl ? (
            <img
              src={player.photoUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-[#EAE1D0]/25 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#F4EFE6]/15 border border-[#EAE1D0]/30 flex items-center justify-center text-xs font-bold text-[#F4EFE6] shrink-0">
              {player.displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm font-semibold text-[#F4EFE6] truncate">
                {player.displayName}
              </span>
              {badge && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#F4EFE6]/12 text-[#EAE1D0] border border-[#EAE1D0]/20 shrink-0">
                  {badge}
                </span>
              )}
            </div>
            <div className="text-[11px] flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full inline-block ${
                  isOnlineNow ? 'bg-emerald-400' : 'bg-[#7C756A]'
                }`}
              />
              <span
                className={
                  isOnlineNow ? 'text-emerald-300' : 'text-[#9E9689]'
                }
              >
                {isOnlineNow ? 'Online' : 'Offline'}
              </span>
            </div>
          </div>
        </div>

        {/* Request button right next to matched contact's name */}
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
            className="min-h-[38px] px-3 rounded-xl bg-[#24242A] text-[#EAE1D0] border border-[#EAE1D0]/15 text-xs font-medium hover:bg-[#2F2F37] whitespace-nowrap shrink-0"
          >
            Sent · Cancel
          </button>
        ) : (
          <button
            type="button"
            disabled={busyAction === `invite_${player.uid}`}
            onClick={() => void handleSendPlayerRequest(player)}
            className="min-h-[38px] px-3 rounded-xl bg-gradient-to-r from-[#F6F1E7] to-[#E5DAC5] text-[#111114] font-bold text-xs hover:from-[#FAF7F0] hover:to-[#EDE4D2] disabled:opacity-60 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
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
        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className="relative w-full max-w-md rounded-3xl futuristic-surface border border-[#EAE1D0]/25 p-5 sm:p-6 max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#C8BFA8] flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5" />
              <span>Contacts Only</span>
            </div>
            <h2
              id="online-friends-title"
              className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-[#F4EFE6]"
            >
              Play with Your Friends Online
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-1 -mt-1 flex items-center justify-center rounded-xl text-[#B8B0A2] hover:text-[#F4EFE6] hover:bg-white/10 transition-colors"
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
          <div className="mt-3 rounded-xl border border-[#EAE1D0]/30 bg-[#F4EFE6]/10 px-3.5 py-2.5 text-xs sm:text-sm text-[#F4EFE6]">
            {infoMsg}
          </div>
        )}

        {anonDisabledHelp && (
          <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3.5 text-xs text-amber-100 space-y-1.5">
            <div className="font-bold text-amber-200">
              Anonymous Name Login ON karne ke 3 asaan steps:
            </div>
            <p>
              1. Firebase Console me Authentication → Sign-in method kholein.
            </p>
            <p>
              2. &quot;Add new provider&quot; par tap karke Anonymous chunein.
            </p>
            <p>
              3. Enable karke Save kar dein — phir sirf Naam se login chal
              jayega!
            </p>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="mt-6 py-8 text-center text-sm text-[#B8B0A2]">
            Connecting to Friends Lobby...
          </div>
        )}

        {/* Step 1: Name Login Form */}
        {needsNameLogin && (
          <div className="mt-5 rounded-2xl border border-[#EAE1D0]/15 bg-[#0E0E12]/90 p-4 space-y-3.5">
            <form onSubmit={handleNameLoginSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="online-login-name"
                  className="block text-xs font-semibold text-[#EAE1D0] mb-1.5"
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
                  className="w-full min-h-[46px] rounded-xl bg-[#16161B] border border-[#EAE1D0]/20 px-3.5 text-sm text-[#F4EFE6] placeholder-[#8C8476] focus:outline-none focus:border-[#F4EFE6]"
                />
              </div>
              <button
                type="submit"
                disabled={busyAction === 'namelogin'}
                className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#F6F1E7] to-[#E5DAC5] text-[#111114] font-bold text-sm sm:text-base hover:from-[#FAF7F0] hover:to-[#EDE4D2] disabled:opacity-60 transition-all flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                <span>
                  {busyAction === 'namelogin'
                    ? 'Logging in...'
                    : 'Naam Se Login Karein'}
                </span>
              </button>
            </form>

            <div className="flex items-center gap-2 text-[11px] text-[#8C8476]">
              <span className="flex-1 h-px bg-[#EAE1D0]/15" />
              <span>ya</span>
              <span className="flex-1 h-px bg-[#EAE1D0]/15" />
            </div>

            <button
              type="button"
              disabled={busyAction === 'signin'}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[44px] rounded-xl bg-[#1C1C22] border border-[#EAE1D0]/15 text-[#F4EFE6] font-semibold text-xs sm:text-sm hover:bg-[#25252D] disabled:opacity-60 transition-colors"
            >
              {busyAction === 'signin'
                ? 'Signing in...'
                : 'Continue with Google'}
            </button>
          </div>
        )}

        {/* Step 2: Saved Contacts Online Lobby */}
        {isLoggedInReady && userProfile && authUser && (
          <div className="mt-4 space-y-4">
            {/* Self Status Chip */}
            <div className="rounded-2xl border border-[#EAE1D0]/15 bg-[#0E0E12]/90 px-3.5 py-2.5">
              {!editingName ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                    <span className="text-xs text-[#B8B0A2] shrink-0">
                      You:
                    </span>
                    <span className="text-sm font-bold text-[#F4EFE6] truncate">
                      {userProfile.displayName}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(userProfile.displayName);
                      setEditingName(true);
                    }}
                    className="min-h-[34px] px-2.5 rounded-lg text-xs font-medium text-[#EAE1D0] hover:text-[#F4EFE6] hover:bg-[#F4EFE6]/10 flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Name</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <form onSubmit={handleSaveName} className="flex gap-2">
                    <input
                      type="text"
                      maxLength={40}
                      required
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Enter your name"
                      className="flex-1 min-w-0 min-h-[40px] rounded-xl bg-[#16161B] border border-[#EAE1D0]/20 px-3 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#F4EFE6]"
                    />
                    <button
                      type="submit"
                      disabled={busyAction === 'name'}
                      className="min-h-[40px] px-3 rounded-xl bg-[#F4EFE6] text-[#111114] font-bold text-xs hover:bg-[#FAF7F0] whitespace-nowrap"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingName(false)}
                      className="min-h-[40px] px-2.5 rounded-xl bg-[#1E1E24] text-xs text-[#D6CFC2] hover:bg-[#282830]"
                    >
                      Cancel
                    </button>
                  </form>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingName(false);
                        void onSignOut();
                      }}
                      className="text-[11px] text-[#B8B0A2] hover:text-red-300 underline"
                    >
                      Switch account / Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Active Matches Ready to Rejoin */}
            {activeMatches.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#C8BFA8]">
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
                      className="rounded-2xl border border-[#EAE1D0]/40 bg-[#F4EFE6]/10 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#F4EFE6] truncate">
                          Match vs {opponentName}
                        </div>
                        <div className="text-xs text-[#C8BFA8]">
                          Tap Resume to play
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinMatch(m.id)}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#F4EFE6] text-[#111114] font-bold text-xs hover:bg-[#EAE1D0] whitespace-nowrap shrink-0"
                      >
                        Resume
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Incoming Friend Requests (Accept / Reject / Block) */}
            {incomingRequests.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#C8BFA8]">
                  Incoming Requests ({incomingRequests.length})
                </div>
                {incomingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-2xl border border-[#EAE1D0]/35 bg-[#0E0E12]/95 p-3.5 space-y-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F4EFE6] truncate">
                        {req.fromName}
                      </div>
                      <div className="text-xs text-[#B8B0A2]">
                        Aapke saath RajanTigri khelna chahte hain
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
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
                        className="min-h-[38px] px-2 rounded-xl bg-[#F4EFE6] text-[#111114] font-bold text-xs hover:bg-[#EAE1D0] flex items-center justify-center gap-1 whitespace-nowrap"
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
                        className="min-h-[38px] px-2 rounded-xl bg-[#1E1E24] text-[#EAE1D0] text-xs font-semibold border border-[#EAE1D0]/18 hover:bg-[#282830] flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyAction === `block_${req.fromUid}`}
                        onClick={async () => {
                          setErrorMsg(null);
                          setBusyAction(`block_${req.fromUid}`);
                          try {
                            await onBlockSender(req.fromUid, req.fromName);
                            setInfoMsg(`${req.fromName} ko block kar diya gaya.`);
                          } catch (err) {
                            setErrorMsg(
                              err instanceof Error
                                ? err.message
                                : 'Block nahi ho paya.'
                            );
                          } finally {
                            setBusyAction(null);
                          }
                        }}
                        className="min-h-[38px] px-2 rounded-xl bg-red-500/15 text-red-200 text-xs font-semibold border border-red-400/35 hover:bg-red-500/25 flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Block</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Saved Phone Contacts Directory ONLY */}
            <div className="rounded-2xl border border-[#EAE1D0]/15 bg-[#0E0E12]/90 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-bold text-[#F4EFE6] flex items-center gap-1.5 whitespace-nowrap">
                  <BookUser className="w-4 h-4 text-[#EAE1D0] shrink-0" />
                  <span>
                    Saved Contacts ({visibleContactPlayers.length})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {pickerSupported && storedContacts.synced && (
                    <button
                      type="button"
                      disabled={busyAction === 'sync_contacts'}
                      onClick={() => void handleSyncPhoneContacts()}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#1A1A20] border border-[#EAE1D0]/20 text-[#F4EFE6] text-xs font-semibold hover:bg-[#24242D] flex items-center gap-1 whitespace-nowrap"
                      title="Phone Contacts Sync Karein"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${busyAction === 'sync_contacts' ? 'animate-spin' : ''}`}
                      />
                      <span>Sync</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleShareLink()}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#F4EFE6]/12 border border-[#EAE1D0]/25 text-[#F4EFE6] text-xs font-semibold hover:bg-[#F4EFE6]/20 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>
                </div>
              </div>

              {/* Contacts Onboarding Prompt if not synced yet */}
              {!storedContacts.synced && (
                <div className="rounded-xl border border-[#EAE1D0]/20 bg-[#141419] p-3.5 space-y-3 text-center">
                  <p className="text-xs text-[#D6CFC2] leading-relaxed">
                    Online list me sirf aapke phone ki contact list me save
                    dost hi dikhenge. Shuru karne ke liye apne phone contacts
                    select karein:
                  </p>

                  {pickerSupported ? (
                    <button
                      type="button"
                      disabled={busyAction === 'sync_contacts'}
                      onClick={() => void handleSyncPhoneContacts()}
                      className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#F6F1E7] to-[#E5DAC5] text-[#111114] font-bold text-xs sm:text-sm hover:from-[#FAF7F0] hover:to-[#EDE4D2] disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      <BookUser className="w-4 h-4" />
                      <span>
                        {busyAction === 'sync_contacts'
                          ? 'Contacts Open Ho Raha Hai...'
                          : 'Phone Contacts Sync Karein'}
                      </span>
                    </button>
                  ) : (
                    <p className="text-[11px] text-[#9E9689]">
                      Contact Picker Android phone par chalta hai. Neeche apne
                      saved friend ka naam add karein:
                    </p>
                  )}

                  {(!pickerSupported || showManualAdd) && (
                    <form
                      onSubmit={handleAddManualContact}
                      className="flex gap-1.5 pt-1"
                    >
                      <input
                        type="text"
                        maxLength={50}
                        value={manualNameInput}
                        onChange={(e) => setManualNameInput(e.target.value)}
                        placeholder="Saved contact ka naam..."
                        className="flex-1 min-w-0 min-h-[38px] rounded-xl bg-[#0D0D10] border border-[#EAE1D0]/20 px-3 text-xs text-[#F4EFE6] placeholder-[#8C8476] focus:outline-none focus:border-[#F4EFE6]"
                      />
                      <button
                        type="submit"
                        className="min-h-[38px] px-3 rounded-xl bg-[#F4EFE6] text-[#111114] font-bold text-xs hover:bg-[#FAF7F0] whitespace-nowrap"
                      >
                        Add
                      </button>
                    </form>
                  )}

                  {pickerSupported && !showManualAdd && (
                    <button
                      type="button"
                      onClick={() => setShowManualAdd(true)}
                      className="text-[11px] text-[#B8B0A2] hover:text-[#F4EFE6] underline"
                    >
                      + Ya friend ka naam manually add karein
                    </button>
                  )}
                </div>
              )}

              {/* Synced Status Strip + Manual Quick Add */}
              {storedContacts.synced && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#9E9689] px-0.5">
                    <span>
                      {storedContacts.names.length} phone contact
                      {storedContacts.names.length === 1 ? '' : 's'} linked
                    </span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowManualAdd((prev) => !prev)}
                        className="text-[#EAE1D0] hover:underline flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Name</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleClearContacts}
                        className="text-[#9E9689] hover:text-red-300 flex items-center gap-0.5"
                        title="Reset saved contacts"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>

                  {showManualAdd && (
                    <form
                      onSubmit={handleAddManualContact}
                      className="flex gap-1.5"
                    >
                      <input
                        type="text"
                        maxLength={50}
                        value={manualNameInput}
                        onChange={(e) => setManualNameInput(e.target.value)}
                        placeholder="Saved contact ka naam add karein..."
                        className="flex-1 min-w-0 min-h-[38px] rounded-xl bg-[#16161B] border border-[#EAE1D0]/20 px-3 text-xs text-[#F4EFE6] placeholder-[#8C8476] focus:outline-none focus:border-[#F4EFE6]"
                      />
                      <button
                        type="submit"
                        className="min-h-[38px] px-3 rounded-xl bg-[#F4EFE6] text-[#111114] font-bold text-xs hover:bg-[#FAF7F0] whitespace-nowrap"
                      >
                        Add
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* Search Bar (only when contacts synced or invited friend present) */}
              {(storedContacts.synced || visibleContactPlayers.length > 0) && (
                <div className="relative">
                  <Search className="w-4 h-4 text-[#8C8476] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Contact naam search karein..."
                    className="w-full min-h-[42px] rounded-xl bg-[#16161B] border border-[#EAE1D0]/18 pl-9 pr-8 text-sm text-[#F4EFE6] placeholder-[#8C8476] focus:outline-none focus:border-[#F4EFE6]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#B8B0A2] hover:text-[#F4EFE6]"
                      aria-label="Clear search"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}

              {/* Matched Contacts List (No Strangers) */}
              {storedContacts.synced && visibleContactPlayers.length === 0 && (
                <div className="rounded-xl border border-[#EAE1D0]/12 bg-[#141419] p-3.5 text-center space-y-2.5">
                  <p className="text-xs text-[#D6CFC2] leading-relaxed">
                    {searchQuery
                      ? 'Aapke saved contacts me is naam ka koi player abhi nahi mila.'
                      : 'Aapke synced phone contacts me se abhi koi is app par nahi mila. Dost ko link bhejein — jaise hi woh app khol kar apna naam dalega, yahin dikh jayega!'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleShareLink()}
                    className="w-full min-h-[42px] rounded-xl bg-gradient-to-r from-[#F6F1E7] to-[#E5DAC5] text-[#111114] font-bold text-xs hover:from-[#FAF7F0] hover:to-[#EDE4D2] flex items-center justify-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share Invite Link</span>
                  </button>
                </div>
              )}

              {visibleContactPlayers.length > 0 && (
                <ul className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                  {visibleContactPlayers.map(({ player, badge }) =>
                    renderPlayerRow(player, badge)
                  )}
                </ul>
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
                      className="rounded-xl border border-[#EAE1D0]/15 bg-[#121216] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-[#B8B0A2] truncate">
                        {req.toName} ne aapki request reject kar di.
                      </span>
                      <button
                        type="button"
                        onClick={() => void onDismissRequest(req.id)}
                        className="px-2 py-1 rounded-lg bg-[#1E1E24] text-[#EAE1D0] hover:bg-[#282830] shrink-0"
                      >
                        Clear
                      </button>
                    </div>
                  ))}
              </div>
            )}

            {/* Blocked Players Management */}
            {blockedPlayers.length > 0 && (
              <div className="rounded-2xl border border-[#EAE1D0]/15 bg-[#0E0E12]/90 p-3.5 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowBlockedList((prev) => !prev)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-[#B8B0A2] hover:text-[#F4EFE6]"
                >
                  <span className="flex items-center gap-1.5">
                    <Ban className="w-3.5 h-3.5 text-red-300" />
                    <span>Blocked Players ({blockedPlayers.length})</span>
                  </span>
                  <span className="underline">
                    {showBlockedList ? 'Hide' : 'Manage'}
                  </span>
                </button>

                {showBlockedList && (
                  <ul className="space-y-1.5 pt-1">
                    {blockedPlayers.map((b) => (
                      <li
                        key={b.blockedUid}
                        className="rounded-xl border border-[#EAE1D0]/12 bg-[#141419] px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-medium text-[#F4EFE6] truncate">
                          {b.blockedName}
                        </span>
                        <button
                          type="button"
                          disabled={busyAction === `unblock_${b.blockedUid}`}
                          onClick={async () => {
                            setBusyAction(`unblock_${b.blockedUid}`);
                            try {
                              await onUnblockPlayer(b.blockedUid);
                              setInfoMsg(
                                `${b.blockedName} ko unblock kar diya gaya.`
                              );
                            } finally {
                              setBusyAction(null);
                            }
                          }}
                          className="min-h-[30px] px-2.5 rounded-lg bg-[#F4EFE6]/12 border border-[#EAE1D0]/25 text-[11px] font-semibold text-[#F4EFE6] hover:bg-[#F4EFE6]/20 flex items-center gap-1 shrink-0"
                        >
                          <ShieldOff className="w-3 h-3" />
                          <span>Unblock</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
