import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  Ban,
  BookOpen,
  Check,
  RotateCcw,
  SlidersHorizontal,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import { Board } from './components/Board';
import { EntryChoiceModal } from './components/EntryChoiceModal';
import { ModeSetupModal } from './components/ModeSetupModal';
import { OnlineFriendsModal } from './components/OnlineFriendsModal';
import { PlayerHud } from './components/PlayerHud';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RulesModal } from './components/RulesModal';
import { SettingsModal } from './components/SettingsModal';
import { SplashScreen } from './components/SplashScreen';
import { VictoryModal } from './components/VictoryModal';
import { WelcomeNameModal } from './components/WelcomeNameModal';
import {
  AIMovePair,
  chooseAIMove,
  chooseAIPlacement,
  chooseAIRemoval,
} from './engine/ai';
import {
  BOARD_NODES,
  applyNodeClick,
  countPiecesOnBoard,
  createInitialState,
  isThreePieceCompletedLineState,
} from './engine/morris';
import { auth, googleProvider } from './firebase';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  BlockedUser,
  MatchRequest,
  MatchRequestStatus,
  OnlineMatchDoc,
  PublicPlayer,
  UserProfile,
  acceptFriendInvite,
  applyOnlineMove,
  blockPlayer,
  cancelFriendInvite,
  createOnlineRematch,
  declineFriendInvite,
  deleteOnlineMatch,
  dismissFriendRequest,
  ensureUserAndPlayerProfile,
  leaveOnlineMatch,
  onlineMatchToGameState,
  sendFriendInvite,
  setPlayerOnlineStatus,
  subscribeActiveMatches,
  subscribeBlockedPlayers,
  subscribeIncomingRequests,
  subscribeOnlineMatch,
  subscribeOutgoingRequests,
  subscribePublicPlayers,
  unblockPlayer,
} from './services/onlineFriends';
import { AIDifficulty, GameMode, GamePhase, GameState } from './types/game';
import { trackEvent } from './utils/analytics';
import {
  APP_THEMES,
  AppearanceSettings,
  PIECE_COLORS,
  loadAppearanceSettings,
  saveAppearanceSettings,
} from './utils/appearance';
import { soundEngine } from './utils/sound';

const DIFFICULTY_LABELS: Record<AIDifficulty, string> = {
  EASY: 'Easy',
  MEDIUM: 'Medium',
  HARD: 'Hard',
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialState()
  );
  const [mode, setMode] = useState<GameMode>('VS_COMPUTER');
  const [difficulty, setDifficulty] = useState<AIDifficulty>('MEDIUM');
  const [draftMode, setDraftMode] = useState<GameMode>('VS_COMPUTER');
  const [draftDifficulty, setDraftDifficulty] =
    useState<AIDifficulty>('MEDIUM');

  const { isInstalled } = usePWAInstall();
  const [showSplash, setShowSplash] = useState(true);
  const [entryChoiceOpen, setEntryChoiceOpen] = useState(() => !isInstalled);
  const [setupOpen, setSetupOpen] = useState(() => isInstalled);
  const [hasStartedOnce, setHasStartedOnce] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [appearance, setAppearance] = useState<AppearanceSettings>(() =>
    loadAppearanceSettings()
  );
  const [victoryDismissed, setVictoryDismissed] = useState(false);
  const [swUpdateReady, setSwUpdateReady] = useState(false);

  const [savedLocalName, setSavedLocalName] = useState<string>(() => {
    try {
      return localStorage.getItem('rajantigri_player_name_v2')?.trim() || '';
    } catch {
      return '';
    }
  });
  const [hasEnteredNameV2, setHasEnteredNameV2] = useState<boolean>(() => {
    try {
      return Boolean(
        localStorage.getItem('rajantigri_player_name_v2')?.trim()
      );
    } catch {
      return false;
    }
  });

  // Firebase Auth & Online Friends state
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [publicPlayers, setPublicPlayers] = useState<PublicPlayer[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<MatchRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<MatchRequest[]>([]);
  const [activeMatches, setActiveMatches] = useState<OnlineMatchDoc[]>([]);
  const [blockedPlayers, setBlockedPlayers] = useState<BlockedUser[]>([]);
  const [onlineFriendsOpen, setOnlineFriendsOpen] = useState(false);

  const [activeOnlineMatchId, setActiveOnlineMatchId] = useState<string | null>(
    null
  );
  const [activeOnlineMatch, setActiveOnlineMatch] =
    useState<OnlineMatchDoc | null>(null);
  const [endedOnlineMatch, setEndedOnlineMatch] =
    useState<OnlineMatchDoc | null>(null);
  const [onlineLocalSelectedNode, setOnlineLocalSelectedNode] = useState<
    number | null
  >(null);
  const [onlineLocalStatusMsg, setOnlineLocalStatusMsg] = useState<
    string | null
  >(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  const pendingAIMoveRef = useRef<AIMovePair | null>(null);
  const pendingNameRef = useRef<string | undefined>(undefined);
  const autoDeleteTimerRef = useRef<number | null>(null);
  const pendingOutgoingIdsRef = useRef<Set<string>>(new Set());
  const prevOutgoingStatusRef = useRef<Map<string, MatchRequestStatus>>(
    new Map()
  );
  const seenIncomingReqIdsRef = useRef<Set<string>>(new Set());
  const prevOnlineSyncRef = useRef<{
    matchId: string;
    moveCount: number;
    phase: GamePhase;
    status: string;
    selectedNode: number;
  } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleSwUpdate = () => setSwUpdateReady(true);
    window.addEventListener('rajantigri-sw-update', handleSwUpdate);
    return () => {
      window.removeEventListener('rajantigri-sw-update', handleSwUpdate);
    };
  }, []);

  useEffect(() => {
    if (isInstalled && entryChoiceOpen) {
      setEntryChoiceOpen(false);
      setSetupOpen(true);
    }
  }, [isInstalled, entryChoiceOpen]);

  // Auth Readiness Gate & Profile Sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      setProfileError(null);

      if (!user) {
        setUserProfile(null);
        setProfileLoading(false);
        setPublicPlayers([]);
        setIncomingRequests([]);
        setOutgoingRequests([]);
        setActiveMatches([]);
        setBlockedPlayers([]);
        seenIncomingReqIdsRef.current.clear();
        setActiveOnlineMatchId(null);
        setActiveOnlineMatch(null);
        return;
      }

      setProfileLoading(true);
      const preferred =
        pendingNameRef.current ||
        (() => {
          try {
            return (
              localStorage.getItem('rajantigri_player_name_v2')?.trim() ||
              undefined
            );
          } catch {
            return undefined;
          }
        })();
      pendingNameRef.current = undefined;
      try {
        const profile = await ensureUserAndPlayerProfile(user, preferred);
        setUserProfile(profile);
      } catch (err) {
        console.error('Failed to ensure user profile:', err);
        setProfileError(
          'Profile load karne me dikkat aayi — apna naam daal kar dobara try karein.'
        );
      } finally {
        setProfileLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const enterOnlineMatch = useCallback((matchId: string) => {
    soundEngine.unlock();
    pendingAIMoveRef.current = null;
    if (autoDeleteTimerRef.current !== null) {
      window.clearTimeout(autoDeleteTimerRef.current);
      autoDeleteTimerRef.current = null;
    }
    setEndedOnlineMatch(null);
    setMode('ONLINE_FRIENDS');
    setDraftMode('ONLINE_FRIENDS');
    setActiveOnlineMatchId(matchId);
    setOnlineLocalSelectedNode(null);
    setOnlineLocalStatusMsg(null);
    setVictoryDismissed(false);
    setLeaveConfirmOpen(false);
    setHasStartedOnce(true);
    setEntryChoiceOpen(false);
    setSetupOpen(false);
    setOnlineFriendsOpen(false);
    soundEngine.play('select');
    trackEvent('match_started', {
      mode: 'ONLINE_FRIENDS',
      difficulty: 'none',
    });
  }, []);

  // Subscribe to other players, requests, blocked users & live app open/closed presence
  useEffect(() => {
    if (!authReady || !authUser) return;
    const uid = authUser.uid;

    const unsubPlayers = subscribePublicPlayers(uid, setPublicPlayers);
    const unsubIncoming = subscribeIncomingRequests(uid, setIncomingRequests);
    const unsubBlocked = subscribeBlockedPlayers(uid, setBlockedPlayers);
    const unsubOutgoing = subscribeOutgoingRequests(uid, (reqs) => {
      setOutgoingRequests(reqs);

      for (const req of reqs) {
        const prevStatus = prevOutgoingStatusRef.current.get(req.id);
        prevOutgoingStatusRef.current.set(req.id, req.status);

        if (req.status === 'PENDING') {
          pendingOutgoingIdsRef.current.add(req.id);
        } else if (
          req.status === 'ACCEPTED' &&
          req.matchId &&
          (pendingOutgoingIdsRef.current.has(req.id) ||
            prevStatus === 'PENDING')
        ) {
          pendingOutgoingIdsRef.current.delete(req.id);
          enterOnlineMatch(req.matchId);
        }
      }
    });
    const unsubActive = subscribeActiveMatches(uid, setActiveMatches);

    const syncOnlineNow = (online: boolean) => {
      void setPlayerOnlineStatus(uid, online);
    };

    if (!document.hidden) {
      syncOnlineNow(true);
    }

    const heartbeatId = window.setInterval(() => {
      if (!document.hidden && navigator.onLine !== false) {
        syncOnlineNow(true);
      }
    }, 25_000);

    const handleVisibility = () => {
      syncOnlineNow(!document.hidden);
    };
    const handleFocusOrShow = () => {
      if (!document.hidden) syncOnlineNow(true);
    };
    const handleHideOrClose = () => {
      syncOnlineNow(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocusOrShow);
    window.addEventListener('pageshow', handleFocusOrShow);
    window.addEventListener('online', handleFocusOrShow);
    window.addEventListener('pagehide', handleHideOrClose);
    window.addEventListener('beforeunload', handleHideOrClose);
    window.addEventListener('offline', handleHideOrClose);

    return () => {
      window.clearInterval(heartbeatId);
      unsubPlayers();
      unsubIncoming();
      unsubBlocked();
      unsubOutgoing();
      unsubActive();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocusOrShow);
      window.removeEventListener('pageshow', handleFocusOrShow);
      window.removeEventListener('online', handleFocusOrShow);
      window.removeEventListener('pagehide', handleHideOrClose);
      window.removeEventListener('beforeunload', handleHideOrClose);
      window.removeEventListener('offline', handleHideOrClose);
      syncOnlineNow(false);
    };
  }, [authReady, authUser, enterOnlineMatch]);

  // Subscribe to active online match document
  useEffect(() => {
    if (!authReady || !authUser || !activeOnlineMatchId) {
      setActiveOnlineMatch(null);
      return;
    }

    const unsubMatch = subscribeOnlineMatch(activeOnlineMatchId, (match) => {
      if (!match) {
        setActiveOnlineMatch(null);
        return;
      }

      if (
        match.rematchMatchId &&
        match.rematchMatchId !== activeOnlineMatchId
      ) {
        enterOnlineMatch(match.rematchMatchId);
        return;
      }

      const prev = prevOnlineSyncRef.current;
      if (prev && prev.matchId === match.id) {
        const progressed =
          match.moveCount !== prev.moveCount ||
          match.phase !== prev.phase ||
          match.status !== prev.status;
        const selectionChanged = match.selectedNode !== prev.selectedNode;

        if (progressed) {
          setOnlineLocalSelectedNode(null);
          setOnlineLocalStatusMsg(null);

          if (match.phase === 'GAME_OVER' && prev.phase !== 'GAME_OVER') {
            setVictoryDismissed(false);
            soundEngine.play('win');
            trackEvent('match_completed', {
              mode: 'ONLINE_FRIENDS',
              winner: match.winner,
            });
          } else if (match.phase === 'REMOVING' && prev.phase !== 'REMOVING') {
            soundEngine.play('mill');
          } else if (prev.phase === 'REMOVING' && match.phase !== 'REMOVING') {
            soundEngine.play('remove');
          } else if (match.moveCount > prev.moveCount) {
            soundEngine.play(match.phase === 'PLACING' ? 'place' : 'move');
          }
        } else if (selectionChanged) {
          setOnlineLocalSelectedNode(null);
          setOnlineLocalStatusMsg(null);
          if (match.selectedNode >= 0) {
            soundEngine.play('select');
          }
        }
      }

      prevOnlineSyncRef.current = {
        matchId: match.id,
        moveCount: match.moveCount,
        phase: match.phase,
        status: match.status,
        selectedNode: match.selectedNode,
      };

      if (match.phase === 'GAME_OVER' || match.status !== 'ACTIVE') {
        setEndedOnlineMatch(match);
        if (autoDeleteTimerRef.current === null) {
          const idToDelete = match.id;
          autoDeleteTimerRef.current = window.setTimeout(() => {
            autoDeleteTimerRef.current = null;
            void deleteOnlineMatch(idToDelete);
          }, 3500);
        }
      }

      setActiveOnlineMatch(match);
    });

    return () => {
      unsubMatch();
      if (autoDeleteTimerRef.current !== null) {
        window.clearTimeout(autoDeleteTimerRef.current);
        autoDeleteTimerRef.current = null;
      }
    };
  }, [authReady, authUser, activeOnlineMatchId, enterOnlineMatch]);

  const effectiveOnlineMatch = activeOnlineMatch ?? endedOnlineMatch;

  const isOnlineMatchActive =
    mode === 'ONLINE_FRIENDS' && effectiveOnlineMatch !== null;

  const displayState = useMemo(() => {
    if (isOnlineMatchActive && effectiveOnlineMatch) {
      const converted = onlineMatchToGameState(
        effectiveOnlineMatch,
        onlineLocalSelectedNode
      );
      if (onlineLocalStatusMsg) {
        return { ...converted, statusMessage: onlineLocalStatusMsg };
      }
      return converted;
    }
    return gameState;
  }, [
    isOnlineMatchActive,
    effectiveOnlineMatch,
    onlineLocalSelectedNode,
    onlineLocalStatusMsg,
    gameState,
  ]);

  const localOnlinePlayer: 1 | 2 | null = useMemo(() => {
    if (!isOnlineMatchActive || !effectiveOnlineMatch || !authUser) return null;
    if (effectiveOnlineMatch.player1Uid === authUser.uid) return 1;
    if (effectiveOnlineMatch.player2Uid === authUser.uid) return 2;
    return null;
  }, [isOnlineMatchActive, effectiveOnlineMatch, authUser]);

  // Compulsory name login gate: cannot proceed until name is saved AND Firebase auth user is signed in
  const welcomeNameOpen =
    !showSplash &&
    (!hasEnteredNameV2 ||
      savedLocalName.trim().length < 2 ||
      (authReady && !authUser));

  const isLoggedInReady =
    authReady && Boolean(authUser) && !welcomeNameOpen;

  const isComputerTurn =
    !showSplash &&
    isLoggedInReady &&
    !entryChoiceOpen &&
    !setupOpen &&
    !onlineFriendsOpen &&
    mode === 'VS_COMPUTER' &&
    gameState.currentTurn === 2 &&
    gameState.phase !== 'GAME_OVER';

  const p1OnBoard = useMemo(
    () => countPiecesOnBoard(displayState.board, 1),
    [displayState.board]
  );
  const p2OnBoard = useMemo(
    () => countPiecesOnBoard(displayState.board, 2),
    [displayState.board]
  );

  const applyAndTrackMove = useCallback(
    (current: GameState, nodeId: number) => {
      const { state: nextState, sound } = applyNodeClick(current, nodeId);

      if (nextState.phase === 'GAME_OVER' && current.phase !== 'GAME_OVER') {
        setVictoryDismissed(false);
        trackEvent('match_completed', {
          mode,
          winner: nextState.winner ?? 0,
        });
      }

      setGameState(nextState);
      soundEngine.play(sound);
    },
    [mode]
  );

  const handleNodeClick = useCallback(
    (nodeId: number) => {
      if (
        !isLoggedInReady ||
        entryChoiceOpen ||
        setupOpen ||
        onlineFriendsOpen
      ) {
        return;
      }

      if (mode === 'ONLINE_FRIENDS') {
        if (!activeOnlineMatch || !authUser) return;
        soundEngine.unlock();
        void applyOnlineMove(
          activeOnlineMatch,
          authUser.uid,
          onlineLocalSelectedNode,
          nodeId
        ).then((res) => {
          setOnlineLocalSelectedNode(res.localSelectedNode);
          setOnlineLocalStatusMsg(res.localStatusMessage);
          if (!res.committedToServer && res.sound) {
            soundEngine.play(res.sound);
          }
        });
        return;
      }

      if (mode === 'VS_COMPUTER' && gameState.currentTurn === 2) return;
      soundEngine.unlock();
      applyAndTrackMove(gameState, nodeId);
    },
    [
      isLoggedInReady,
      entryChoiceOpen,
      setupOpen,
      onlineFriendsOpen,
      mode,
      activeOnlineMatch,
      authUser,
      onlineLocalSelectedNode,
      gameState,
      applyAndTrackMove,
    ]
  );

  // Computer opponent turn loop
  useEffect(() => {
    if (!isComputerTurn) {
      pendingAIMoveRef.current = null;
      return;
    }

    let delay = 420;
    if (gameState.phase === 'MOVING') {
      delay = gameState.selectedNode === null ? 360 : 280;
    } else if (gameState.phase === 'REMOVING') {
      delay = 480;
    }

    const timer = window.setTimeout(() => {
      if (gameState.phase === 'PLACING') {
        const target = chooseAIPlacement(gameState, difficulty);
        if (target !== null) {
          applyAndTrackMove(gameState, target);
        }
        return;
      }

      if (gameState.phase === 'MOVING') {
        if (gameState.selectedNode === null) {
          const move = chooseAIMove(gameState, difficulty);
          if (move) {
            pendingAIMoveRef.current = move;
            applyAndTrackMove(gameState, move.from);
          }
        } else {
          const pending = pendingAIMoveRef.current;
          const dest =
            pending && pending.from === gameState.selectedNode
              ? pending.to
              : chooseAIMove(gameState, difficulty)?.to;
          pendingAIMoveRef.current = null;
          if (dest !== undefined) {
            applyAndTrackMove(gameState, dest);
          }
        }
        return;
      }

      if (gameState.phase === 'REMOVING') {
        const target = chooseAIRemoval(gameState, difficulty);
        if (target !== null) {
          applyAndTrackMove(gameState, target);
        }
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [isComputerTurn, gameState, difficulty, applyAndTrackMove]);

  const handleRestart = useCallback(() => {
    soundEngine.unlock();

    if (mode === 'ONLINE_FRIENDS' && effectiveOnlineMatch) {
      if (effectiveOnlineMatch.status === 'ACTIVE') {
        setLeaveConfirmOpen(true);
      } else {
        void deleteOnlineMatch(effectiveOnlineMatch.id);
        void createOnlineRematch(effectiveOnlineMatch).then((newId) => {
          enterOnlineMatch(newId);
        });
      }
      return;
    }

    pendingAIMoveRef.current = null;
    setGameState(createInitialState());
    setVictoryDismissed(false);
    soundEngine.play('select');
  }, [mode, effectiveOnlineMatch, enterOnlineMatch]);

  const handleOpenModeSetup = useCallback(() => {
    soundEngine.unlock();
    if (
      mode === 'ONLINE_FRIENDS' &&
      effectiveOnlineMatch &&
      effectiveOnlineMatch.status !== 'ACTIVE'
    ) {
      void deleteOnlineMatch(effectiveOnlineMatch.id);
    }
    setDraftMode(mode);
    setDraftDifficulty(difficulty);
    setSetupOpen(true);
    soundEngine.play('select');
  }, [mode, difficulty, effectiveOnlineMatch]);

  const startLocalMode = useCallback(
    (nextMode: 'VS_COMPUTER' | 'TWO_PLAYER', nextDifficulty: AIDifficulty) => {
      soundEngine.unlock();
      soundEngine.play('select');
      pendingAIMoveRef.current = null;
      if (
        effectiveOnlineMatch &&
        (effectiveOnlineMatch.status !== 'ACTIVE' ||
          effectiveOnlineMatch.moveCount === 0)
      ) {
        void deleteOnlineMatch(effectiveOnlineMatch.id);
      }
      setActiveOnlineMatchId(null);
      setActiveOnlineMatch(null);
      setEndedOnlineMatch(null);
      setMode(nextMode);
      setDraftMode(nextMode);
      setDifficulty(nextDifficulty);
      setDraftDifficulty(nextDifficulty);
      setGameState(createInitialState());
      setVictoryDismissed(false);
      setHasStartedOnce(true);
      setSetupOpen(false);
      trackEvent('match_started', {
        mode: nextMode,
        difficulty: nextMode === 'VS_COMPUTER' ? nextDifficulty : 'none',
      });
    },
    [effectiveOnlineMatch]
  );

  const handleChangeAppearance = useCallback((next: AppearanceSettings) => {
    setAppearance(next);
    saveAppearanceSettings(next);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  const handleSignInWithName = useCallback(async (rawName: string) => {
    const cleanName = rawName.trim().slice(0, 40);
    if (cleanName.length < 2) {
      throw new Error('Kam se kam 2 letters ka naam likhein.');
    }

    pendingNameRef.current = cleanName;

    if (auth.currentUser) {
      await updateProfile(auth.currentUser, { displayName: cleanName }).catch(
        () => {}
      );
      const profile = await ensureUserAndPlayerProfile(
        auth.currentUser,
        cleanName
      );
      try {
        localStorage.setItem('rajantigri_player_name_v2', profile.displayName);
      } catch {
        // Ignore storage error
      }
      setSavedLocalName(profile.displayName);
      setHasEnteredNameV2(true);
      setUserProfile(profile);
      setProfileError(null);
      return;
    }

    const cred = await signInAnonymously(auth);
    await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
    const profile = await ensureUserAndPlayerProfile(cred.user, cleanName);
    try {
      localStorage.setItem('rajantigri_player_name_v2', profile.displayName);
    } catch {
      // Ignore storage error
    }
    setSavedLocalName(profile.displayName);
    setHasEnteredNameV2(true);
    setUserProfile(profile);
    setProfileError(null);
  }, []);

  const handleSignInWithGoogle = useCallback(async (preferredName?: string) => {
    setProfileError(null);
    const cleanPreferred = preferredName?.trim().slice(0, 40);
    if (cleanPreferred) {
      pendingNameRef.current = cleanPreferred;
    }

    try {
      const res = await signInWithPopup(auth, googleProvider);
      const chosenName =
        cleanPreferred || res.user.displayName?.trim().slice(0, 40) || 'Player';
      const profile = await ensureUserAndPlayerProfile(res.user, chosenName);
      try {
        localStorage.setItem('rajantigri_player_name_v2', profile.displayName);
      } catch {
        // Ignore storage error
      }
      setSavedLocalName(profile.displayName);
      setHasEnteredNameV2(true);
      setUserProfile(profile);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: string }).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        throw new Error(
          'Is domain ko Firebase Console → Authentication → Authorized domains me add karein.'
        );
      }
      if (code === 'auth/popup-blocked') {
        throw new Error(
          'Browser ne login popup block kiya — please allow karein.'
        );
      }
      throw err;
    }
  }, []);

  const playerNumberByUid = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of publicPlayers) {
      if (p.playerNumber !== null) {
        map.set(p.uid, p.playerNumber);
      }
    }
    if (userProfile?.playerNumber) {
      map.set(userProfile.uid, userProfile.playerNumber);
    }
    return map;
  }, [publicPlayers, userProfile]);

  const player1Label = useMemo(() => {
    if (isOnlineMatchActive && effectiveOnlineMatch) {
      const p1Num = playerNumberByUid.get(effectiveOnlineMatch.player1Uid);
      const baseName = p1Num
        ? `${effectiveOnlineMatch.player1Name} #${p1Num}`
        : effectiveOnlineMatch.player1Name;
      return localOnlinePlayer === 1 ? `${baseName} (You)` : baseName;
    }
    return mode === 'VS_COMPUTER' ? 'You' : 'Player 1';
  }, [
    isOnlineMatchActive,
    effectiveOnlineMatch,
    localOnlinePlayer,
    mode,
    playerNumberByUid,
  ]);

  const player2Label = useMemo(() => {
    if (isOnlineMatchActive && effectiveOnlineMatch) {
      const p2Num = playerNumberByUid.get(effectiveOnlineMatch.player2Uid);
      const baseName = p2Num
        ? `${effectiveOnlineMatch.player2Name} #${p2Num}`
        : effectiveOnlineMatch.player2Name;
      return localOnlinePlayer === 2 ? `${baseName} (You)` : baseName;
    }
    return mode === 'VS_COMPUTER' ? 'Computer' : 'Player 2';
  }, [
    isOnlineMatchActive,
    effectiveOnlineMatch,
    localOnlinePlayer,
    mode,
    playerNumberByUid,
  ]);

  // Concise instruction prompt for the current turn
  const turnGuidance = useMemo(() => {
    const isSolo = mode === 'VS_COMPUTER';

    if (displayState.phase === 'GAME_OVER' && displayState.winner !== null) {
      if (isSolo) {
        return displayState.winner === 1
          ? 'You win the match!'
          : 'Computer wins the match.';
      }
      if (isOnlineMatchActive && activeOnlineMatch) {
        const wName =
          displayState.winner === 1
            ? activeOnlineMatch.player1Name
            : activeOnlineMatch.player2Name;
        return localOnlinePlayer === displayState.winner
          ? 'You win the match!'
          : `${wName} wins the match.`;
      }
      return `Player ${displayState.winner} wins the match.`;
    }

    if (isSolo && displayState.currentTurn === 2) {
      if (displayState.phase === 'REMOVING') {
        return 'Computer formed 3 in a row — removing a piece...';
      }
      return 'Computer is thinking...';
    }

    if (isOnlineMatchActive && effectiveOnlineMatch && localOnlinePlayer) {
      const oppName =
        localOnlinePlayer === 1
          ? effectiveOnlineMatch.player2Name
          : effectiveOnlineMatch.player1Name;
      if (displayState.currentTurn !== localOnlinePlayer) {
        if (displayState.phase === 'REMOVING') {
          return `${oppName} formed 3 in a row — choosing a piece to remove...`;
        }
        if (
          displayState.phase === 'MOVING' &&
          displayState.selectedNode !== null
        ) {
          const pickedLabel =
            BOARD_NODES[displayState.selectedNode]?.label ?? '';
          return `${oppName} picked goti at ${pickedLabel} — choosing destination...`;
        }
        return `Waiting for ${oppName}'s move...`;
      }
    }

    if (displayState.statusMessage) {
      if (isOnlineMatchActive && effectiveOnlineMatch) {
        return displayState.statusMessage
          .replace("Player 1's", `${effectiveOnlineMatch.player1Name}'s`)
          .replace("Player 2's", `${effectiveOnlineMatch.player2Name}'s`)
          .replace('Player 1', effectiveOnlineMatch.player1Name)
          .replace('Player 2', effectiveOnlineMatch.player2Name);
      }
      if (!isSolo) return displayState.statusMessage;
      return displayState.statusMessage
        .replace("Player 2's", "Computer's")
        .replace("Player 1's", 'your')
        .replace('Player 2', 'Computer')
        .replace('Player 1', 'You');
    }

    const p = displayState.currentTurn;
    const actor = isSolo
      ? 'Your turn'
      : isOnlineMatchActive
        ? 'Your turn'
        : `Player ${p}`;

    if (displayState.phase === 'PLACING') {
      return `${actor}: Tap any empty point to place a piece.`;
    }
    if (displayState.phase === 'REMOVING') {
      return isSolo
        ? '3 in a row! Tap a Computer piece to remove.'
        : '3 in a row! Tap an opponent piece to remove.';
    }
    if (displayState.selectedNode !== null) {
      const selectedLabel = BOARD_NODES[displayState.selectedNode]?.label ?? '';
      return `${actor}: Moving from ${selectedLabel} — tap a green point.`;
    }
    if (
      isThreePieceCompletedLineState(
        displayState.board,
        p,
        displayState.piecesInHand
      )
    ) {
      return `${actor}: All 3 pieces form a line — move one piece to an adjacent empty point.`;
    }
    return `${actor}: Select one of your pieces to move.`;
  }, [
    displayState,
    mode,
    isOnlineMatchActive,
    effectiveOnlineMatch,
    localOnlinePlayer,
  ]);

  const latestMoveSummary = useMemo(() => {
    const latest = displayState.history[0];
    if (!latest) return null;

    let actor = `Player ${latest.player}`;
    if (mode === 'VS_COMPUTER') {
      actor = latest.player === 1 ? 'You' : 'Computer';
    } else if (isOnlineMatchActive && effectiveOnlineMatch) {
      actor =
        localOnlinePlayer === latest.player
          ? 'You'
          : latest.player === 1
            ? effectiveOnlineMatch.player1Name
            : effectiveOnlineMatch.player2Name;
    }

    if (latest.action === 'MOVE' && latest.from) {
      return `${actor}: ${latest.from} → ${latest.to}`;
    }
    if (latest.action === 'PLACE') {
      return `${actor} placed at ${latest.to}`;
    }
    return `${actor} removed ${latest.to}`;
  }, [
    displayState.history,
    mode,
    isOnlineMatchActive,
    effectiveOnlineMatch,
    localOnlinePlayer,
  ]);

  const phaseLabel =
    displayState.phase === 'PLACING'
      ? 'Phase 1 · Placement'
      : displayState.phase === 'REMOVING'
        ? 'Mill · Capture'
        : displayState.phase === 'MOVING'
          ? 'Phase 2 · Movement'
          : 'Match Complete';

  const modeSubtitle =
    mode === 'ONLINE_FRIENDS'
      ? 'Online Friends Match'
      : mode === 'VS_COMPUTER'
        ? `vs Computer · ${DIFFICULTY_LABELS[difficulty]}`
        : 'Nine Men\u2019s Morris · Pass & Play';

  const blockedUidSet = useMemo(
    () => new Set(blockedPlayers.map((b) => b.blockedUid)),
    [blockedPlayers]
  );

  const visibleIncomingRequests = useMemo(
    () => incomingRequests.filter((r) => !blockedUidSet.has(r.fromUid)),
    [incomingRequests, blockedUidSet]
  );

  const handleBlockSender = useCallback(
    async (targetUid: string, targetName: string) => {
      if (!authUser) return;
      const pendingIds = incomingRequests
        .filter((r) => r.fromUid === targetUid && r.status === 'PENDING')
        .map((r) => r.id);
      await blockPlayer(authUser.uid, targetUid, targetName, pendingIds);
    },
    [authUser, incomingRequests]
  );

  useEffect(() => {
    let hasNew = false;
    for (const req of visibleIncomingRequests) {
      if (!seenIncomingReqIdsRef.current.has(req.id)) {
        seenIncomingReqIdsRef.current.add(req.id);
        hasNew = true;
      }
    }
    if (hasNew && !showSplash && isLoggedInReady) {
      soundEngine.play('mill');
    }
  }, [visibleIncomingRequests, showSplash, isLoggedInReady]);

  const showFloatingInviteBanner =
    visibleIncomingRequests.length > 0 &&
    !onlineFriendsOpen &&
    !showSplash &&
    isLoggedInReady &&
    !entryChoiceOpen;

  const activeTheme = APP_THEMES[appearance.themeId];
  const p1PieceSpec = PIECE_COLORS[appearance.p1Color];
  const p2PieceSpec = PIECE_COLORS[appearance.p2Color];

  return (
    <div className="relative min-h-dvh flex flex-col text-[#F4EFE6] selection:bg-[#EAE1D0]/30">
      {showSplash && <SplashScreen />}

      {/* Matte Black & Warm Cream Arena Backdrop + Theme Overlay */}
      <div
        className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
        style={{ background: activeTheme.arenaBgStyle }}
        aria-hidden="true"
      >
        <img
          src="./assets/aistudio/image_search_1796593395064_a3ac4666.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-10 grayscale"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/70 via-[#0C0C0F]/60 to-[#060608]/85" />
      </div>

      {/* Sleek Matte Black & Cream Header Bar */}
      <header className="w-full border-b border-[#EAE1D0]/15 bg-[#0D0D10]/90 backdrop-blur-md shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
        <div className="max-w-5xl mx-auto px-2.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-3">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h1
              className={`font-display font-extrabold text-base sm:text-xl tracking-tight whitespace-nowrap shrink-0 ${activeTheme.accentTextClass}`}
            >
              RajanTigri
            </h1>
            <span className="hidden sm:inline text-xs text-[#B8B0A2] whitespace-nowrap">
              {modeSubtitle}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              className="min-h-[40px] min-w-[36px] sm:min-h-[42px] sm:min-w-[42px] px-1 rounded-xl text-[#D6CFC2] hover:text-[#F4EFE6] hover:bg-[#EAE1D0]/10 transition-colors flex items-center justify-center"
              aria-label={
                soundEnabled ? 'Mute sound effects' : 'Enable sound effects'
              }
              title={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
              ) : (
                <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('select');
                setOnlineFriendsOpen(true);
              }}
              className={`min-h-[40px] sm:min-h-[42px] px-2 sm:px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 ${activeTheme.accentTextClass} ${activeTheme.accentBgClass} ${activeTheme.accentBorderClass}`}
            >
              <Wifi className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Friends Online</span>
              <span className="sm:hidden">Online</span>
              {visibleIncomingRequests.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#F4EFE6] text-[#111114] font-mono-num">
                  {visibleIncomingRequests.length}
                </span>
              )}
            </button>

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="min-h-[40px] min-w-[36px] sm:min-h-[42px] sm:px-3 rounded-xl text-xs sm:text-sm font-medium text-[#D6CFC2] hover:text-[#F4EFE6] hover:bg-[#EAE1D0]/10 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              aria-label="Rules"
              title="Rules"
            >
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Rules</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className={`min-h-[40px] sm:min-h-[42px] px-2 sm:px-3.5 rounded-xl bg-gradient-to-r font-bold text-xs sm:text-sm active:scale-[0.98] transition-all flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 ${activeTheme.ctaButtonClass}`}
              aria-label="Restart Match"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden min-[410px]:inline">
                {mode === 'ONLINE_FRIENDS' &&
                activeOnlineMatch?.status === 'ACTIVE'
                  ? 'Leave'
                  : mode === 'ONLINE_FRIENDS'
                    ? 'Rematch'
                    : 'Restart'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* New App Update Banner for Already-Installed PWAs */}
      {swUpdateReady && !showSplash && (
        <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 pt-2.5">
          <div className="rounded-2xl border border-[#EAE1D0]/35 bg-[#141418]/95 px-3.5 py-2.5 shadow-lg flex items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-semibold text-[#F4EFE6] truncate">
              Naya update available hai — latest features ke liye update karein.
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[36px] px-3.5 rounded-xl bg-[#F4EFE6] text-[#111114] font-bold text-xs hover:bg-[#FAF7F0] whitespace-nowrap shrink-0"
            >
              Update Now
            </button>
          </div>
        </div>
      )}

      {/* Floating Incoming Request Popup */}
      {showFloatingInviteBanner && (
        <div
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[55] w-[min(94vw,430px)]"
          role="alertdialog"
          aria-label="Incoming Match Request"
        >
          <div className="rounded-2xl border border-[#EAE1D0]/45 bg-[#121216]/98 px-4 py-3.5 shadow-[0_18px_45px_rgba(0,0,0,0.75)] backdrop-blur-md space-y-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
              <div className="text-xs sm:text-sm font-bold text-[#F4EFE6] truncate">
                {visibleIncomingRequests[0].fromName}
                {playerNumberByUid.get(visibleIncomingRequests[0].fromUid)
                  ? ` #${playerNumberByUid.get(visibleIncomingRequests[0].fromUid)}`
                  : ''}{' '}
                ne khelne ki request bheji hai!
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={async () => {
                  const matchId = await acceptFriendInvite(
                    visibleIncomingRequests[0]
                  );
                  enterOnlineMatch(matchId);
                }}
                className="min-h-[38px] px-2 rounded-xl bg-[#F4EFE6] text-[#111114] font-bold text-xs hover:bg-[#FAF7F0] flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Accept</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void declineFriendInvite(visibleIncomingRequests[0].id)
                }
                className="min-h-[38px] px-2 rounded-xl bg-[#1E1E24] text-xs font-semibold text-[#EAE1D0] border border-[#EAE1D0]/18 hover:bg-[#282830] flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reject</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void handleBlockSender(
                    visibleIncomingRequests[0].fromUid,
                    visibleIncomingRequests[0].fromName
                  )
                }
                className="min-h-[38px] px-2 rounded-xl bg-red-500/15 text-xs font-semibold text-red-200 border border-red-400/35 hover:bg-red-500/25 flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Block</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Playable Arena */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 py-2.5 sm:px-6 sm:py-6 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,540px)_minmax(300px,360px)] gap-2.5 sm:gap-5 lg:gap-8 items-center lg:items-start justify-center">
          {/* Mobile Top HUD */}
          <div className="lg:hidden">
            <PlayerHud
              player={2}
              playerName={player2Label}
              subtitleLabel={
                mode === 'VS_COMPUTER'
                  ? DIFFICULTY_LABELS[difficulty]
                  : p2PieceSpec.label
              }
              pieceColor={p2PieceSpec}
              isComputer={mode === 'VS_COMPUTER'}
              isThinking={isComputerTurn}
              isCurrentTurn={displayState.currentTurn === 2}
              phase={displayState.phase}
              piecesInHand={displayState.piecesInHand[2]}
              piecesOnBoard={p2OnBoard}
              captures={displayState.captures[2]}
              isWinner={displayState.winner === 2}
            />
          </div>

          {/* Mobile Turn Prompt Strip */}
          <div className="lg:hidden px-3.5 py-2 rounded-xl futuristic-surface border border-[#EAE1D0]/18 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#F4EFE6] truncate">
                {turnGuidance}
              </p>
              <span
                className={`text-[11px] font-mono-num whitespace-nowrap shrink-0 ${activeTheme.accentTextClass}`}
              >
                {phaseLabel}
              </span>
            </div>
            {latestMoveSummary && (
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 font-medium">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Last move: {latestMoveSummary}</span>
              </div>
            )}
          </div>

          {/* Central Nine Men's Morris Board */}
          <div className="w-full max-w-[min(94vw,470px)] sm:max-w-[500px] lg:max-w-[540px] mx-auto">
            <Board
              state={displayState}
              onNodeClick={handleNodeClick}
              appearance={appearance}
            />
          </div>

          {/* Mobile Bottom HUD + Quick Actions */}
          <div className="lg:hidden space-y-2.5">
            <PlayerHud
              player={1}
              playerName={player1Label}
              subtitleLabel={p1PieceSpec.label}
              pieceColor={p1PieceSpec}
              isCurrentTurn={displayState.currentTurn === 1}
              phase={displayState.phase}
              piecesInHand={displayState.piecesInHand[1]}
              piecesOnBoard={p1OnBoard}
              captures={displayState.captures[1]}
              isWinner={displayState.winner === 1}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleOpenModeSetup}
                className="min-h-[44px] rounded-xl border border-[#EAE1D0]/20 futuristic-surface text-xs font-semibold text-[#F4EFE6] hover:border-[#EAE1D0]/40 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap px-3"
              >
                <SlidersHorizontal
                  className={`w-4 h-4 ${activeTheme.accentTextClass}`}
                />
                <span>
                  {mode === 'ONLINE_FRIENDS'
                    ? 'Online Friends'
                    : mode === 'VS_COMPUTER'
                      ? 'vs Computer'
                      : '2 Players'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.play('select');
                  setOnlineFriendsOpen(true);
                }}
                className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap px-3 ${activeTheme.accentTextClass} ${activeTheme.accentBgClass} ${activeTheme.accentBorderClass}`}
              >
                <Users className="w-4 h-4" />
                <span>Friends Online</span>
              </button>
            </div>
          </div>

          {/* Desktop Right Control Column */}
          <aside className="hidden lg:flex flex-col gap-4">
            <PlayerHud
              player={2}
              playerName={player2Label}
              subtitleLabel={
                mode === 'VS_COMPUTER'
                  ? DIFFICULTY_LABELS[difficulty]
                  : p2PieceSpec.label
              }
              pieceColor={p2PieceSpec}
              isComputer={mode === 'VS_COMPUTER'}
              isThinking={isComputerTurn}
              isCurrentTurn={displayState.currentTurn === 2}
              phase={displayState.phase}
              piecesInHand={displayState.piecesInHand[2]}
              piecesOnBoard={p2OnBoard}
              captures={displayState.captures[2]}
              isWinner={displayState.winner === 2}
            />

            {/* Turn & Phase Prompt Card */}
            <div className="rounded-2xl border border-[#EAE1D0]/18 futuristic-surface p-4 space-y-2">
              <div
                className={`flex items-center justify-between text-xs ${activeTheme.accentTextClass}`}
              >
                <span>{phaseLabel}</span>
                <span className="font-mono-num">
                  Move {displayState.moveCount}
                </span>
              </div>
              <p className="text-sm font-medium text-[#F4EFE6] leading-snug">
                {turnGuidance}
              </p>
              {latestMoveSummary && (
                <div className="pt-1.5 border-t border-[#EAE1D0]/10 flex items-center gap-1.5 text-xs text-emerald-300 font-medium">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    Last move: {latestMoveSummary}
                  </span>
                </div>
              )}
            </div>

            <PlayerHud
              player={1}
              playerName={player1Label}
              subtitleLabel={p1PieceSpec.label}
              pieceColor={p1PieceSpec}
              isCurrentTurn={displayState.currentTurn === 1}
              phase={displayState.phase}
              piecesInHand={displayState.piecesInHand[1]}
              piecesOnBoard={p1OnBoard}
              captures={displayState.captures[1]}
              isWinner={displayState.winner === 1}
            />

            {/* Match Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleOpenModeSetup}
                className="min-h-[44px] rounded-xl border border-[#EAE1D0]/20 futuristic-surface text-sm font-semibold text-[#F4EFE6] hover:border-[#EAE1D0]/40 transition-colors flex items-center justify-center gap-2 whitespace-nowrap px-3"
              >
                <SlidersHorizontal
                  className={`w-4 h-4 ${activeTheme.accentTextClass}`}
                />
                <span>Mode</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap px-3 ${activeTheme.accentTextClass} ${activeTheme.accentBgClass} ${activeTheme.accentBorderClass}`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>
                  {mode === 'ONLINE_FRIENDS' &&
                  activeOnlineMatch?.status === 'ACTIVE'
                    ? 'Leave'
                    : mode === 'ONLINE_FRIENDS'
                      ? 'Rematch'
                      : 'Restart'}
                </span>
              </button>
            </div>

            {/* Recent Moves Log */}
            <div className="rounded-2xl border border-[#EAE1D0]/18 futuristic-surface p-4">
              <div className="flex items-center justify-between text-xs text-[#B8B0A2] mb-2">
                <span className="font-semibold text-[#F4EFE6]">
                  Recent Moves
                </span>
                <span className="font-mono-num">
                  {displayState.history.length} logged
                </span>
              </div>
              {displayState.history.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  {mode === 'VS_COMPUTER'
                    ? 'No moves yet. Place your first piece to start.'
                    : 'No moves yet. Player 1 starts by placing a piece.'}
                </p>
              ) : (
                <ul className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {displayState.history.slice(0, 8).map((item) => (
                    <li
                      key={item.id}
                      className="text-xs text-[#CBD5E1]/85 flex items-center justify-between gap-2 py-1 border-b border-white/5 last:border-none"
                    >
                      <span>
                        <strong
                          className={
                            item.player === 1
                              ? 'text-rose-300'
                              : 'text-sky-300'
                          }
                        >
                          {mode === 'VS_COMPUTER'
                            ? item.player === 1
                              ? 'You'
                              : 'CPU'
                            : isOnlineMatchActive && activeOnlineMatch
                              ? item.player === 1
                                ? activeOnlineMatch.player1Name.split(' ')[0]
                                : activeOnlineMatch.player2Name.split(' ')[0]
                              : `P${item.player}`}
                        </strong>{' '}
                        {item.action === 'PLACE' && `placed at ${item.to}`}
                        {item.action === 'MOVE' &&
                          `moved ${item.from} → ${item.to}`}
                        {item.action === 'REMOVE' && `removed ${item.to}`}
                      </span>
                      {item.formedMill && (
                        <span className="text-[11px] font-medium text-amber-300 whitespace-nowrap">
                          Mill
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </main>

      {/* Compulsory Name Login Gate */}
      <WelcomeNameModal
        open={welcomeNameOpen}
        defaultName={
          savedLocalName ||
          userProfile?.displayName ||
          authUser?.displayName ||
          ''
        }
        onSubmitName={handleSignInWithName}
        onSignInWithGoogle={handleSignInWithGoogle}
      />

      <EntryChoiceModal
        open={isLoggedInReady && entryChoiceOpen}
        onPlayOnline={() => {
          soundEngine.unlock();
          soundEngine.play('select');
          trackEvent('play_online_clicked');
          setEntryChoiceOpen(false);
          setSetupOpen(true);
        }}
      />

      <ModeSetupModal
        open={
          isLoggedInReady &&
          !entryChoiceOpen &&
          setupOpen &&
          !onlineFriendsOpen
        }
        selectedMode={draftMode}
        selectedDifficulty={draftDifficulty}
        canClose={hasStartedOnce}
        themeId={appearance.themeId}
        incomingRequestCount={visibleIncomingRequests.length}
        onSelectMode={(nextMode) => {
          soundEngine.unlock();
          setDraftMode(nextMode);
          soundEngine.play('select');
        }}
        onSelectDifficulty={(nextDiff) => {
          soundEngine.unlock();
          setDraftDifficulty(nextDiff);
          soundEngine.play('select');
        }}
        onStartComputerMatch={(diff) => startLocalMode('VS_COMPUTER', diff)}
        onStartTwoPlayerMatch={() =>
          startLocalMode('TWO_PLAYER', draftDifficulty)
        }
        onOpenOnlineFriends={() => {
          soundEngine.unlock();
          soundEngine.play('select');
          setDraftMode('ONLINE_FRIENDS');
          setSetupOpen(false);
          setOnlineFriendsOpen(true);
        }}
        onOpenSettings={() => {
          soundEngine.unlock();
          soundEngine.play('select');
          setSettingsOpen(true);
        }}
        onClose={() => setSetupOpen(false)}
      />

      <OnlineFriendsModal
        open={isLoggedInReady && onlineFriendsOpen}
        authReady={authReady}
        authUser={authUser}
        profileLoading={profileLoading}
        profileError={profileError}
        userProfile={userProfile}
        publicPlayers={publicPlayers}
        incomingRequests={visibleIncomingRequests}
        outgoingRequests={outgoingRequests}
        activeMatches={activeMatches}
        blockedPlayers={blockedPlayers}
        onSignInWithGoogle={() => handleSignInWithGoogle()}
        onSendInvite={async (target) => {
          if (!userProfile) return;
          const req = await sendFriendInvite(userProfile, target);
          pendingOutgoingIdsRef.current.add(req.id);
        }}
        onAcceptInvite={async (req) => {
          const matchId = await acceptFriendInvite(req);
          enterOnlineMatch(matchId);
        }}
        onDeclineInvite={declineFriendInvite}
        onBlockSender={handleBlockSender}
        onUnblockPlayer={async (targetUid) => {
          if (!authUser) return;
          await unblockPlayer(authUser.uid, targetUid);
        }}
        onCancelInvite={cancelFriendInvite}
        onDismissRequest={dismissFriendRequest}
        onJoinMatch={enterOnlineMatch}
        onDeleteMatch={deleteOnlineMatch}
        onClose={() => {
          setOnlineFriendsOpen(false);
          if (!hasStartedOnce) {
            setSetupOpen(true);
          }
        }}
      />

      {/* Leave Active Online Match Confirmation */}
      {leaveConfirmOpen && activeOnlineMatch && authUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLeaveConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl futuristic-surface border border-[#EAE1D0]/25 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-[#F4EFE6]">
              Leave Online Match?
            </h3>
            <p className="mt-2 text-sm text-[#B8B0A2]">
              {activeOnlineMatch.moveCount === 0
                ? 'Abhi koi chaal nahi chali hai — match band karke delete kar diya jayega.'
                : 'Agar aap abhi match chhodenge, to aapka dost jeet jayega.'}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLeaveConfirmOpen(false)}
                className="min-h-[44px] rounded-xl bg-[#1E1E24] text-[#F4EFE6] text-sm font-semibold hover:bg-[#282830]"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={async () => {
                  setLeaveConfirmOpen(false);
                  const wasZeroMoves = activeOnlineMatch.moveCount === 0;
                  await leaveOnlineMatch(activeOnlineMatch, authUser.uid);
                  if (wasZeroMoves) {
                    setActiveOnlineMatchId(null);
                    setActiveOnlineMatch(null);
                    setEndedOnlineMatch(null);
                    setSetupOpen(true);
                  }
                }}
                className="min-h-[44px] rounded-xl bg-red-500 text-white text-sm font-bold hover:bg-red-400"
              >
                Leave Match
              </button>
            </div>
          </div>
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        appearance={appearance}
        onChangeAppearance={handleChangeAppearance}
        onClose={() => setSettingsOpen(false)}
      />

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <VictoryModal
        state={displayState}
        mode={mode}
        visible={!victoryDismissed}
        player1Label={
          isOnlineMatchActive && effectiveOnlineMatch
            ? `${effectiveOnlineMatch.player1Name}${
                playerNumberByUid.get(effectiveOnlineMatch.player1Uid)
                  ? ` #${playerNumberByUid.get(effectiveOnlineMatch.player1Uid)}`
                  : ''
              }`
            : 'Player 1'
        }
        player2Label={
          isOnlineMatchActive && effectiveOnlineMatch
            ? `${effectiveOnlineMatch.player2Name}${
                playerNumberByUid.get(effectiveOnlineMatch.player2Uid)
                  ? ` #${playerNumberByUid.get(effectiveOnlineMatch.player2Uid)}`
                  : ''
              }`
            : 'Player 2'
        }
        localOnlinePlayer={localOnlinePlayer}
        appearance={appearance}
        onInspectBoard={() => setVictoryDismissed(true)}
        onRestart={handleRestart}
        onChangeMode={handleOpenModeSetup}
      />
    </div>
  );
}
