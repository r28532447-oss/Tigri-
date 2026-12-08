import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Edit3,
  LogOut,
  Phone,
  Send,
  Share2,
  UserPlus,
  Wifi,
  X,
} from 'lucide-react';
import {
  MatchRequest,
  OnlineMatchDoc,
  UserProfile,
} from '../services/onlineFriends';

interface OnlineFriendsModalProps {
  open: boolean;
  authReady: boolean;
  authUser: User | null;
  profileLoading: boolean;
  userProfile: UserProfile | null;
  incomingRequests: MatchRequest[];
  outgoingRequests: MatchRequest[];
  activeMatches: OnlineMatchDoc[];
  onSignInWithGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (name: string, phone: string) => Promise<void>;
  onSendInvite: (
    friendPhone: string
  ) => Promise<'SENT' | 'NOT_REGISTERED'>;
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
  incomingRequests,
  outgoingRequests,
  activeMatches,
  onSignInWithGoogle,
  onSignOut,
  onSaveProfile,
  onSendInvite,
  onAcceptInvite,
  onDeclineInvite,
  onCancelInvite,
  onDismissRequest,
  onJoinMatch,
  onClose,
}) => {
  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [friendPhoneInput, setFriendPhoneInput] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [notRegisteredPhone, setNotRegisteredPhone] = useState<string | null>(
    null
  );

  if (!open) return null;

  const showProfileForm = !userProfile || editingProfile;

  const openEditProfile = () => {
    setNameInput(
      userProfile?.displayName || authUser?.displayName || 'Player'
    );
    setPhoneInput(userProfile?.phoneNumber || '');
    setErrorMsg(null);
    setInfoMsg(null);
    setEditingProfile(true);
  };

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

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    const chosenName =
      nameInput.trim() || authUser?.displayName || 'RajanTigri Player';
    setBusyAction('profile');
    try {
      await onSaveProfile(chosenName, phoneInput);
      setEditingProfile(false);
      setInfoMsg('Profile saved! Ab aap dost ka contact number daal sakte hain.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setNotRegisteredPhone(null);
    setBusyAction('invite');
    try {
      const result = await onSendInvite(friendPhoneInput);
      if (result === 'SENT') {
        setFriendPhoneInput('');
        setInfoMsg(
          'Game request bhej di gayi! Jaise hi dost accept karega, game shuru ho jayega.'
        );
      } else {
        setNotRegisteredPhone(friendPhoneInput.trim());
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send invite.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleShareLink = async () => {
    const shareUrl = 'https://tigri-loyc.vercel.app';
    const shareText = `RajanTigri online game me mere saath khelne ke liye link kholo, "Play with Your Friends Online" chuno aur apna contact number save karke meri request accept karo: ${shareUrl}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Play RajanTigri with Me Online',
          text: shareText,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setInfoMsg('Invite link copy ho gaya! WhatsApp par dost ko bhej dein.');
      }
    } catch {
      // User cancelled share sheet
    }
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
              <span>Remote Multiplayer</span>
            </div>
            <h2
              id="online-friends-title"
              className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-[#F1F5F9]"
            >
              Play with Your Friends Online
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
              Contact number se request bhejein aur door baithe live saath khelein.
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
            Loading your online profile...
          </div>
        )}

        {/* Step 1: Google Sign-In */}
        {authReady && !authUser && (
          <div className="mt-5 rounded-2xl border border-white/10 bg-[#091020]/75 p-4 space-y-3">
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              Doston ko request bhejne aur live khelne ke liye pehle Google se
              sign in karein.
            </p>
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

        {/* Step 2: Register / Edit Name & Contact Number */}
        {authReady && authUser && !profileLoading && showProfileForm && (
          <form
            onSubmit={handleProfileSubmit}
            className="mt-5 rounded-2xl border border-white/10 bg-[#091020]/75 p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-bold text-[#F1F5F9]">
                {userProfile
                  ? 'Update Your Contact Number'
                  : 'Apna Naam aur Contact Number Dalein'}
              </div>
              {editingProfile && userProfile && (
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="text-xs text-[#94A3B8] hover:text-white"
                >
                  Cancel
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="online-player-name"
                className="block text-xs font-medium text-[#CBD5E1] mb-1"
              >
                Your Name
              </label>
              <input
                id="online-player-name"
                type="text"
                maxLength={40}
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={authUser.displayName || 'Enter your name'}
                className="w-full min-h-[44px] rounded-xl bg-[#0E1629] border border-white/15 px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label
                htmlFor="online-player-phone"
                className="block text-xs font-medium text-[#CBD5E1] mb-1"
              >
                Your Contact Number
              </label>
              <input
                id="online-player-phone"
                type="tel"
                inputMode="tel"
                maxLength={15}
                required
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full min-h-[44px] rounded-xl bg-[#0E1629] border border-white/15 px-3.5 text-sm font-mono-num text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-cyan-400"
              />
              <p className="mt-1 text-[11px] text-[#94A3B8]">
                Is number par aapke dost aapko game request bhej sakenge.
              </p>
            </div>

            <button
              type="submit"
              disabled={busyAction === 'profile'}
              className="w-full min-h-[46px] rounded-xl bg-cyan-400 text-[#07101F] font-bold text-sm hover:bg-cyan-300 disabled:opacity-60 transition-colors"
            >
              {busyAction === 'profile' ? 'Saving...' : 'Save & Continue'}
            </button>
          </form>
        )}

        {/* Step 3: Friends Online Lobby */}
        {authReady && authUser && !profileLoading && userProfile && !editingProfile && (
          <div className="mt-4 space-y-4">
            {/* My Registered Number Summary */}
            <div className="rounded-2xl border border-white/10 bg-[#091020]/75 px-3.5 py-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#F1F5F9] truncate">
                  {userProfile.displayName}
                </div>
                <div className="text-xs text-[#94A3B8] font-mono-num flex items-center gap-1 mt-0.5">
                  <Phone className="w-3 h-3 text-cyan-300 shrink-0" />
                  <span>{userProfile.phoneNumber}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={openEditProfile}
                  className="min-h-[38px] px-2.5 rounded-lg text-xs font-medium text-[#CBD5E1] hover:text-white hover:bg-white/10 flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="min-h-[38px] px-2.5 rounded-lg text-xs font-medium text-[#94A3B8] hover:text-white hover:bg-white/10 flex items-center gap-1"
                  aria-label="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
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
                          Tap Resume to continue live board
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

            {/* Send Invite by Contact Number */}
            <form
              onSubmit={handleInviteSubmit}
              className="rounded-2xl border border-white/10 bg-[#091020]/75 p-4 space-y-3"
            >
              <div className="text-sm font-bold text-[#F1F5F9]">
                Dost ko Contact Number se Request Bhejein
              </div>
              <div className="flex gap-2">
                <input
                  type="tel"
                  inputMode="tel"
                  maxLength={15}
                  required
                  value={friendPhoneInput}
                  onChange={(e) => setFriendPhoneInput(e.target.value)}
                  placeholder="Friend's contact number"
                  className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-[#0E1629] border border-white/15 px-3 text-sm font-mono-num text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  disabled={busyAction === 'invite'}
                  className="min-h-[44px] px-4 rounded-xl bg-cyan-400 text-[#07101F] font-bold text-xs sm:text-sm hover:bg-cyan-300 disabled:opacity-60 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{busyAction === 'invite' ? 'Sending...' : 'Send'}</span>
                </button>
              </div>

              {notRegisteredPhone && (
                <div className="rounded-xl border border-amber-400/35 bg-amber-400/10 p-3 space-y-2">
                  <p className="text-xs text-amber-100 leading-relaxed">
                    <strong>{notRegisteredPhone}</strong> abhi RajanTigri par
                    registered nahi hai. Dost ko link bhejein aur unhe{' '}
                    <strong>Play with Your Friends Online</strong> me apna
                    number save karne ko bolein.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleShareLink()}
                    className="w-full min-h-[40px] rounded-xl bg-white/10 text-[#F1F5F9] font-semibold text-xs hover:bg-white/15 flex items-center justify-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Share RajanTigri Link with Friend</span>
                  </button>
                </div>
              )}
            </form>

            {/* Outgoing Sent Requests */}
            {outgoingRequests.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Sent Requests
                </div>
                {outgoingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-2xl border border-white/10 bg-[#091020]/60 px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F1F5F9] truncate">
                        {req.toName}
                      </div>
                      <div className="text-xs text-[#94A3B8]">
                        {req.status === 'PENDING'
                          ? 'Waiting for friend to accept...'
                          : req.status === 'ACCEPTED'
                            ? 'Accepted! Match ready.'
                            : 'Request declined.'}
                      </div>
                    </div>
                    {req.status === 'PENDING' ? (
                      <button
                        type="button"
                        onClick={() => void onCancelInvite(req.id)}
                        className="min-h-[36px] px-2.5 rounded-lg bg-white/5 text-xs text-[#CBD5E1] hover:bg-white/10 whitespace-nowrap shrink-0"
                      >
                        Cancel
                      </button>
                    ) : req.status === 'ACCEPTED' && req.matchId ? (
                      <button
                        type="button"
                        onClick={() => onJoinMatch(req.matchId)}
                        className="min-h-[36px] px-3 rounded-lg bg-cyan-400 text-[#07101F] font-bold text-xs hover:bg-cyan-300 whitespace-nowrap shrink-0"
                      >
                        Play Now
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void onDismissRequest(req.id)}
                        className="min-h-[36px] px-2.5 rounded-lg bg-white/5 text-xs text-[#CBD5E1] hover:bg-white/10 whitespace-nowrap shrink-0"
                      >
                        Clear
                      </button>
                    )}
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
