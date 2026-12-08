import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  BookOpen,
  Check,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Users,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { Board } from './components/Board';
import { EntryChoiceModal } from './components/EntryChoiceModal';
import { ModeSetupModal } from './components/ModeSetupModal';
import { OnlineFriendsModal } from './components/OnlineFriendsModal';
import { OnlineVoiceBar } from './components/OnlineVoiceBar';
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
  applyNodeClick,
  countPiecesOnBoard,
  createInitialState,
  isThreePieceCompletedLineState,
} from './engine/morris';
import { auth, googleProvider } from './firebase';
import { useOnlineVoice } from './hooks/useOnlineVoice';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  MatchRequest,
  OnlineMatchDoc,
  PublicPlayer,
  UserProfile,
  acceptFriendInvite,
  applyOnlineMove,
  cancelFriendInvite,
  createOnlineRematch,
  declineFriendInvite,
  dismissFriendRequest,
  ensureUserAndPlayerProfile,
  fetchPublicPlayer,
  isValidFirebaseId,
  leaveOnlineMatch,
  onlineMatchToGameState,
  sendFriendInvite,
  setPlayerOnlineStatus,
  subscribeActiveMatches,
  subscribeIncomingRequests,
  subscribeOnlineMatch,
  subscribeOutgoingRequests,
  subscribePublicPlayers,
  updateMyDisplayName,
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
  const [invitedFriendUid] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('friend');
    return raw && isValidFirebaseId(raw) ? raw : null;
  });

  const { isInstalled } = usePWAInstall();
  const [showSplash, setShowSplash] = useState(true);
  const [entryChoiceOpen, setEntryChoiceOpen] = useState(
    () => !isInstalled && !invitedFriendUid
  );
  const [setupOpen, setSetupOpen] = useState(
    () => isInstalled && !invitedFriendUid
  );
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
  const [highlightedFriend, setHighlightedFriend] =
    useState<PublicPlayer | null>(null);
  const [incomingRequests, setIncomingRequests] = useState<MatchRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<MatchRequest[]>([]);
  const [activeMatches, setActiveMatches] = useState<OnlineMatchDoc[]>([]);
  const [onlineFriendsOpen, setOnlineFriendsOpen] = useState(() =>
    Boolean(invitedFriendUid)
  );

  const [activeOnlineMatchId, setActiveOnlineMatchId] = useState<string | null>(
    null
  );
  const [activeOnlineMatch, setActiveOnlineMatch] =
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
  const pendingOutgoingIdsRef = useRef<Set<string>>(new Set());
  const prevOnlineSyncRef = useRef<{
    matchId: string;
    moveCount: number;
    phase: GamePhase;
    status: string;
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

  // Auth Readiness Gate & Auto-Profile Sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      setProfileError(null);

      if (!user) {
        setUserProfile(null);
        setProfileLoading(false);
        setPublicPlayers([]);
        setHighlightedFriend(null);
        setIncomingRequests([]);
        setOutgoingRequests([]);
        setActiveMatches([]);
        setActiveOnlineMatchId(null);
        setActiveOnlineMatch(null);
        return;
      }

      setProfileLoading(true);
      const preferred = pendingNameRef.current;
      pendingNameRef.current = undefined;
      try {
        const profile = await ensureUserAndPlayerProfile(user, preferred);
        setUserProfile(profile);

        if (invitedFriendUid && invitedFriendUid !== user.uid) {
          const friendDoc = await fetchPublicPlayer(invitedFriendUid);
          setHighlightedFriend(friendDoc);
        }
      } catch (err) {
        console.error('Failed to ensure user profile:', err);
        setProfileError('Profile load karne me dikkat aayi — apna naam daal kar dobara try karein.');
      } finally {
        setProfileLoading(false);
      }
    });

    return unsubscribe;
  }, [invitedFriendUid]);

  const enterOnlineMatch = useCallback((matchId: string) => {
    soundEngine.unlock();
    pendingAIMoveRef.current = null;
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

  // Subscribe to players lobby, incoming/outgoing requests & active matches when authenticated
  useEffect(() => {
    if (!authReady || !authUser) return;
    const uid = authUser.uid;

    const unsubPlayers = subscribePublicPlayers(uid, setPublicPlayers);
    const unsubIncoming = subscribeIncomingRequests(uid, setIncomingRequests);
    const unsubOutgoing = subscribeOutgoingRequests(uid, (reqs) => {
      setOutgoingRequests(reqs);

      for (const req of reqs) {
        if (req.status === 'PENDING') {
          pendingOutgoingIdsRef.current.add(req.id);
        } else if (
          req.status === 'ACCEPTED' &&
          req.matchId &&
          pendingOutgoingIdsRef.current.has(req.id)
        ) {
          pendingOutgoingIdsRef.current.delete(req.id);
          enterOnlineMatch(req.matchId);
        }
      }
    });
    const unsubActive = subscribeActiveMatches(uid, setActiveMatches);

    const handleVisibility = () => {
      void setPlayerOnlineStatus(uid, !document.hidden);
    };
    const handleBeforeUnload = () => {
      void setPlayerOnlineStatus(uid, false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      unsubPlayers();
      unsubIncoming();
      unsubOutgoing();
      unsubActive();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleBeforeUnload);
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

      // Auto-follow rematch if friend started one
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
        }
      }

      prevOnlineSyncRef.current = {
        matchId: match.id,
        moveCount: match.moveCount,
        phase: match.phase,
        status: match.status,
      };

      setActiveOnlineMatch(match);
    });

    return unsubMatch;
  }, [authReady, authUser, activeOnlineMatchId, enterOnlineMatch]);

  const isOnlineMatchActive =
    mode === 'ONLINE_FRIENDS' && activeOnlineMatch !== null;

  const displayState = useMemo(() => {
    if (isOnlineMatchActive && activeOnlineMatch) {
      const converted = onlineMatchToGameState(
        activeOnlineMatch,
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
    activeOnlineMatch,
    onlineLocalSelectedNode,
    onlineLocalStatusMsg,
    gameState,
  ]);

  const localOnlinePlayer: 1 | 2 | null = useMemo(() => {
    if (!isOnlineMatchActive || !activeOnlineMatch || !authUser) return null;
    if (activeOnlineMatch.player1Uid === authUser.uid) return 1;
    if (activeOnlineMatch.player2Uid === authUser.uid) return 2;
    return null;
  }, [isOnlineMatchActive, activeOnlineMatch, authUser]);

  const onlineFriendName = useMemo(() => {
    if (!isOnlineMatchActive || !activeOnlineMatch || !localOnlinePlayer) {
      return 'Friend';
    }
    return localOnlinePlayer === 1
      ? activeOnlineMatch.player2Name
      : activeOnlineMatch.player1Name;
  }, [isOnlineMatchActive, activeOnlineMatch, localOnlinePlayer]);

  const onlineVoice = useOnlineVoice(
    isOnlineMatchActive ? activeOnlineMatch : null,
    authUser?.uid ?? null
  );

  const welcomeNameOpen = !showSplash && !hasEnteredNameV2;

  const isComputerTurn =
    !showSplash &&
    !welcomeNameOpen &&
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
      if (welcomeNameOpen || entryChoiceOpen || setupOpen || onlineFriendsOpen) {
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
      applyAndTrackMove(gameState, nodeId);
    },
    [
      welcomeNameOpen,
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

    if (mode === 'ONLINE_FRIENDS' && activeOnlineMatch) {
      if (activeOnlineMatch.status === 'ACTIVE') {
        setLeaveConfirmOpen(true);
      } else {
        void createOnlineRematch(activeOnlineMatch).then((newId) => {
          enterOnlineMatch(newId);
        });
      }
      return;
    }

    pendingAIMoveRef.current = null;
    setGameState(createInitialState());
    setVictoryDismissed(false);
    soundEngine.play('select');
  }, [mode, activeOnlineMatch, enterOnlineMatch]);

  const handleOpenModeSetup = useCallback(() => {
    soundEngine.unlock();
    setDraftMode(mode);
    setDraftDifficulty(difficulty);
    setSetupOpen(true);
    soundEngine.play('select');
  }, [mode, difficulty]);

  const startLocalMode = useCallback(
    (nextMode: 'VS_COMPUTER' | 'TWO_PLAYER', nextDifficulty: AIDifficulty) => {
      soundEngine.unlock();
      soundEngine.play('select');
      pendingAIMoveRef.current = null;
      setActiveOnlineMatchId(null);
      setActiveOnlineMatch(null);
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
    []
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
    if (!cleanName) {
      throw new Error('Please enter your name.');
    }
    try {
      localStorage.setItem('rajantigri_player_name_v2', cleanName);
    } catch {
      // Ignore storage error
    }
    setSavedLocalName(cleanName);
    setHasEnteredNameV2(true);
    setProfileError(null);
    pendingNameRef.current = cleanName;

    if (auth.currentUser) {
      await updateProfile(auth.currentUser, { displayName: cleanName }).catch(
        () => {}
      );
      const profile = await ensureUserAndPlayerProfile(
        auth.currentUser,
        cleanName
      );
      setUserProfile(profile);
      return;
    }

    const cred = await signInAnonymously(auth);
    await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
  }, []);

  const handleSignInWithGoogle = useCallback(async () => {
    setProfileError(null);
    try {
      await signInWithPopup(auth, googleProvider);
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
        throw new Error('Browser ne login popup block kiya — please allow karein.');
      }
      throw err;
    }
  }, []);

  const player1Label = useMemo(() => {
    if (isOnlineMatchActive && activeOnlineMatch) {
      return localOnlinePlayer === 1
        ? `${activeOnlineMatch.player1Name} (You)`
        : activeOnlineMatch.player1Name;
    }
    return mode === 'VS_COMPUTER' ? 'You' : 'Player 1';
  }, [isOnlineMatchActive, activeOnlineMatch, localOnlinePlayer, mode]);

  const player2Label = useMemo(() => {
    if (isOnlineMatchActive && activeOnlineMatch) {
      return localOnlinePlayer === 2
        ? `${activeOnlineMatch.player2Name} (You)`
        : activeOnlineMatch.player2Name;
    }
    return mode === 'VS_COMPUTER' ? 'Computer' : 'Player 2';
  }, [isOnlineMatchActive, activeOnlineMatch, localOnlinePlayer, mode]);

  // Build concise, crystal-clear instruction prompt for the current turn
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

    if (isOnlineMatchActive && activeOnlineMatch && localOnlinePlayer) {
      const oppName =
        localOnlinePlayer === 1
          ? activeOnlineMatch.player2Name
          : activeOnlineMatch.player1Name;
      if (displayState.currentTurn !== localOnlinePlayer) {
        if (displayState.phase === 'REMOVING') {
          return `${oppName} formed 3 in a row — choosing a piece to remove...`;
        }
        return `Waiting for ${oppName}'s move...`;
      }
    }

    if (displayState.statusMessage) {
      if (isOnlineMatchActive && activeOnlineMatch) {
        return displayState.statusMessage
          .replace("Player 1's", `${activeOnlineMatch.player1Name}'s`)
          .replace("Player 2's", `${activeOnlineMatch.player2Name}'s`)
          .replace('Player 1', activeOnlineMatch.player1Name)
          .replace('Player 2', activeOnlineMatch.player2Name);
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
      return `${actor}: Tap a green adjacent point along a board line.`;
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
    activeOnlineMatch,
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

  const showFloatingInviteBanner =
    incomingRequests.length > 0 &&
    !onlineFriendsOpen &&
    !showSplash &&
    !welcomeNameOpen &&
    !entryChoiceOpen;

  const activeTheme = APP_THEMES[appearance.themeId];
  const p1PieceSpec = PIECE_COLORS[appearance.p1Color];
  const p2PieceSpec = PIECE_COLORS[appearance.p2Color];

  return (
    <div className="relative min-h-dvh flex flex-col text-[#F1F5F9] selection:bg-cyan-400/30">
      {showSplash && <SplashScreen />}

      {/* Futuristic Tactical Arena Backdrop + Theme Overlay */}
      <div
        className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
        style={{ background: activeTheme.arenaBgStyle }}
        aria-hidden="true"
      >
        <img
          src="./assets/aistudio/image_search_1796593395064_a3ac4666.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-20 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060B16]/75 via-[#070E1E]/65 to-[#040710]/85" />
      </div>

      {/* Sleek Obsidian-Titanium Header Bar */}
      <header className="w-full border-b border-white/15 bg-[#080F1E]/88 backdrop-blur-md shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
        <div className="max-w-5xl mx-auto px-2.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-3">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h1
              className={`font-display font-extrabold text-base sm:text-xl tracking-tight whitespace-nowrap shrink-0 ${activeTheme.accentTextClass}`}
            >
              RajanTigri
            </h1>
            <span className="hidden sm:inline text-xs text-[#94A3B8] whitespace-nowrap">
              {modeSubtitle}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              className="min-h-[40px] min-w-[36px] sm:min-h-[42px] sm:min-w-[42px] px-1 rounded-xl text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-colors flex items-center justify-center"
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
              {incomingRequests.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-sky-400 text-[#050C18] font-mono-num">
                  {incomingRequests.length}
                </span>
              )}
            </button>

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="min-h-[40px] min-w-[36px] sm:min-h-[42px] sm:px-3 rounded-xl text-xs sm:text-sm font-medium text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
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

            {/* Top-right Corner Settings Button (Gotti Colours & Themes) */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('select');
                setSettingsOpen(true);
              }}
              className="min-h-[40px] min-w-[40px] sm:min-h-[42px] sm:min-w-[42px] rounded-xl text-[#CBD5E1] hover:text-white bg-white/5 hover:bg-white/12 border border-white/15 transition-colors flex items-center justify-center shrink-0"
              aria-label="Settings: Gotti Colour & Themes"
              title="Settings"
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* New App Update Banner for Already-Installed PWAs */}
      {swUpdateReady && !showSplash && (
        <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 pt-2.5">
          <div className="rounded-2xl border border-emerald-400/50 bg-[#0E1629]/95 px-3.5 py-2.5 shadow-lg flex items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-semibold text-emerald-200 truncate">
              Naya update available hai — latest features ke liye update karein.
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[36px] px-3.5 rounded-xl bg-emerald-400 text-[#051812] font-bold text-xs hover:bg-emerald-300 whitespace-nowrap shrink-0"
            >
              Update Now
            </button>
          </div>
        </div>
      )}

      {/* Incoming Online Game Request Banner */}
      {showFloatingInviteBanner && (
        <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 pt-2.5">
          <div className="rounded-2xl border border-cyan-400/50 bg-[#0E1629]/95 px-3.5 py-2.5 shadow-lg flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-[#F1F5F9] truncate">
                {incomingRequests[0].fromName} wants to play RajanTigri with you!
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  const matchId = await acceptFriendInvite(incomingRequests[0]);
                  enterOnlineMatch(matchId);
                }}
                className="min-h-[36px] px-3 rounded-xl bg-cyan-400 text-[#07101F] font-bold text-xs hover:bg-cyan-300 flex items-center gap-1 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Accept</span>
              </button>
              <button
                type="button"
                onClick={() => void declineFriendInvite(incomingRequests[0].id)}
                className="min-h-[36px] px-2.5 rounded-xl bg-white/5 text-xs text-[#CBD5E1] border border-white/10 hover:bg-white/10 whitespace-nowrap"
              >
                Decline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Playable Arena */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 py-2.5 sm:px-6 sm:py-6 flex flex-col justify-center">
        {isOnlineMatchActive && (
          <audio
            ref={onlineVoice.remoteAudioRef}
            autoPlay
            playsInline
            className="hidden"
          />
        )}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,540px)_minmax(300px,360px)] gap-2.5 sm:gap-5 lg:gap-8 items-center lg:items-start justify-center">
          {/* Mobile Top HUD (Player 2 / Computer / Remote P2) */}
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
          <div className="lg:hidden px-3.5 py-2.5 rounded-xl futuristic-surface border border-white/15 flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#E2E8F0] truncate">
              {turnGuidance}
            </p>
            <span
              className={`text-[11px] font-mono-num whitespace-nowrap shrink-0 ${activeTheme.accentTextClass}`}
            >
              {phaseLabel}
            </span>
          </div>

          {/* Central Nine Men's Morris Board */}
          <div className="w-full max-w-[min(94vw,470px)] sm:max-w-[500px] lg:max-w-[540px] mx-auto">
            <Board
              state={displayState}
              onNodeClick={handleNodeClick}
              appearance={appearance}
            />
          </div>

          {/* Mobile Bottom HUD (Player 1 / You) + Quick Actions */}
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

            {isOnlineMatchActive && (
              <OnlineVoiceBar
                friendName={onlineFriendName}
                voice={onlineVoice}
              />
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleOpenModeSetup}
                className="min-h-[44px] rounded-xl border border-white/15 futuristic-surface text-xs font-semibold text-[#E2E8F0] hover:border-white/30 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap px-3"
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
                <span>Friends Lobby</span>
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
            <div className="rounded-2xl border border-white/15 futuristic-surface p-4 space-y-2">
              <div
                className={`flex items-center justify-between text-xs ${activeTheme.accentTextClass}`}
              >
                <span>{phaseLabel}</span>
                <span className="font-mono-num">
                  Move {displayState.moveCount}
                </span>
              </div>
              <p className="text-sm font-medium text-[#F1F5F9] leading-snug">
                {turnGuidance}
              </p>
            </div>

            {isOnlineMatchActive && (
              <OnlineVoiceBar
                friendName={onlineFriendName}
                voice={onlineVoice}
              />
            )}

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
                className="min-h-[44px] rounded-xl border border-sky-300/20 futuristic-surface text-sm font-semibold text-[#E2E8F0] hover:border-sky-300/40 transition-colors flex items-center justify-center gap-2 whitespace-nowrap px-3"
              >
                <SlidersHorizontal className="w-4 h-4 text-sky-300" />
                <span>Mode</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="min-h-[44px] rounded-xl border border-sky-400/45 bg-sky-400/15 text-sm font-semibold text-sky-200 hover:bg-sky-400/25 transition-colors flex items-center justify-center gap-2 whitespace-nowrap px-3 shadow-[inset_0_1px_0_rgba(186,230,253,0.18)]"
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
            <div className="rounded-2xl border border-sky-400/20 futuristic-surface p-4">
              <div className="flex items-center justify-between text-xs text-[#94A3B8] mb-2">
                <span className="font-semibold text-[#CBD5E1]">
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

      <WelcomeNameModal
        open={welcomeNameOpen}
        defaultName={
          savedLocalName ||
          userProfile?.displayName ||
          authUser?.displayName ||
          ''
        }
        onSubmitName={async (enteredName) => {
          const cleanName = enteredName.trim().slice(0, 40);
          try {
            localStorage.setItem('rajantigri_player_name_v2', cleanName);
          } catch {
            // Ignore storage error
          }
          setSavedLocalName(cleanName);
          setHasEnteredNameV2(true);
          try {
            await handleSignInWithName(cleanName);
          } catch (err) {
            // Do not block offline play if Anonymous Auth is not yet enabled
            console.warn('Background name sync skipped:', err);
          }
        }}
      />

      <EntryChoiceModal
        open={!welcomeNameOpen && entryChoiceOpen}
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
          !welcomeNameOpen &&
          !entryChoiceOpen &&
          setupOpen &&
          !onlineFriendsOpen
        }
        selectedMode={draftMode}
        selectedDifficulty={draftDifficulty}
        canClose={hasStartedOnce}
        themeId={appearance.themeId}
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
        onClose={() => setSetupOpen(false)}
      />

      <OnlineFriendsModal
        open={!welcomeNameOpen && onlineFriendsOpen}
        authReady={authReady}
        authUser={authUser}
        profileLoading={profileLoading}
        profileError={profileError}
        userProfile={userProfile}
        publicPlayers={publicPlayers}
        highlightedFriend={highlightedFriend}
        incomingRequests={incomingRequests}
        outgoingRequests={outgoingRequests}
        activeMatches={activeMatches}
        onSignInWithName={handleSignInWithName}
        onSignInWithGoogle={handleSignInWithGoogle}
        onSignOut={async () => {
          if (authUser) {
            await setPlayerOnlineStatus(authUser.uid, false);
          }
          await signOut(auth);
        }}
        onUpdateName={async (name) => {
          if (!authUser) return;
          const updated = await updateMyDisplayName(
            authUser.uid,
            name,
            userProfile?.photoUrl || authUser.photoURL || ''
          );
          try {
            localStorage.setItem(
              'rajantigri_player_name_v2',
              updated.displayName
            );
          } catch {
            // Ignore storage error
          }
          setSavedLocalName(updated.displayName);
          setUserProfile(updated);
        }}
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
        onCancelInvite={cancelFriendInvite}
        onDismissRequest={dismissFriendRequest}
        onJoinMatch={enterOnlineMatch}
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
            className="w-full max-w-sm rounded-2xl futuristic-surface border border-sky-300/25 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-[#F1F5F9]">
              Leave Online Match?
            </h3>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Agar aap abhi match chhodenge, to aapka dost jeet jayega.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLeaveConfirmOpen(false)}
                className="min-h-[44px] rounded-xl bg-white/10 text-[#F1F5F9] text-sm font-semibold hover:bg-white/15"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={async () => {
                  setLeaveConfirmOpen(false);
                  await leaveOnlineMatch(activeOnlineMatch, authUser.uid);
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
          isOnlineMatchActive && activeOnlineMatch
            ? activeOnlineMatch.player1Name
            : 'Player 1'
        }
        player2Label={
          isOnlineMatchActive && activeOnlineMatch
            ? activeOnlineMatch.player2Name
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
