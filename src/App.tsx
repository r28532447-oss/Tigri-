import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Board } from './components/Board';
import { EntryChoiceModal } from './components/EntryChoiceModal';
import { ModeSetupModal } from './components/ModeSetupModal';
import { PlayerHud } from './components/PlayerHud';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RulesModal } from './components/RulesModal';
import { SettingsModal } from './components/SettingsModal';
import { SplashScreen } from './components/SplashScreen';
import { VictoryModal } from './components/VictoryModal';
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
import { usePWAInstall } from './hooks/usePWAInstall';
import { AIDifficulty, GameMode, GameState } from './types/game';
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

  const pendingAIMoveRef = useRef<AIMovePair | null>(null);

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

  const isComputerTurn =
    !showSplash &&
    !entryChoiceOpen &&
    !setupOpen &&
    mode === 'VS_COMPUTER' &&
    gameState.currentTurn === 2 &&
    gameState.phase !== 'GAME_OVER';

  const p1OnBoard = useMemo(
    () => countPiecesOnBoard(gameState.board, 1),
    [gameState.board]
  );
  const p2OnBoard = useMemo(
    () => countPiecesOnBoard(gameState.board, 2),
    [gameState.board]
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
      if (entryChoiceOpen || setupOpen) return;
      if (mode === 'VS_COMPUTER' && gameState.currentTurn === 2) return;
      soundEngine.unlock();
      applyAndTrackMove(gameState, nodeId);
    },
    [entryChoiceOpen, setupOpen, mode, gameState, applyAndTrackMove]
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
    pendingAIMoveRef.current = null;
    setGameState(createInitialState());
    setVictoryDismissed(false);
    soundEngine.play('select');
  }, []);

  const handleOpenModeSetup = useCallback(() => {
    soundEngine.unlock();
    setDraftMode(mode);
    setDraftDifficulty(difficulty);
    setSetupOpen(true);
    soundEngine.play('select');
  }, [mode, difficulty]);

  const startLocalMode = useCallback(
    (nextMode: GameMode, nextDifficulty: AIDifficulty) => {
      soundEngine.unlock();
      soundEngine.play('select');
      pendingAIMoveRef.current = null;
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

  const player1Label = mode === 'VS_COMPUTER' ? 'You' : 'Player 1';
  const player2Label = mode === 'VS_COMPUTER' ? 'Computer' : 'Player 2';

  // Concise instruction prompt for the current turn
  const turnGuidance = useMemo(() => {
    const isSolo = mode === 'VS_COMPUTER';

    if (gameState.phase === 'GAME_OVER' && gameState.winner !== null) {
      if (isSolo) {
        return gameState.winner === 1
          ? 'You win the match!'
          : 'Computer wins the match.';
      }
      return `Player ${gameState.winner} wins the match.`;
    }

    if (isSolo && gameState.currentTurn === 2) {
      if (gameState.phase === 'REMOVING') {
        return 'Computer formed 3 in a row — removing a piece...';
      }
      return 'Computer is thinking...';
    }

    if (gameState.statusMessage) {
      if (!isSolo) return gameState.statusMessage;
      return gameState.statusMessage
        .replace("Player 2's", "Computer's")
        .replace("Player 1's", 'your')
        .replace('Player 2', 'Computer')
        .replace('Player 1', 'You');
    }

    const p = gameState.currentTurn;
    const actor = isSolo ? 'Your turn' : `Player ${p}`;

    if (gameState.phase === 'PLACING') {
      return `${actor}: Tap any empty point to place a piece.`;
    }
    if (gameState.phase === 'REMOVING') {
      return isSolo
        ? '3 in a row! Tap a Computer piece to remove.'
        : '3 in a row! Tap an opponent piece to remove.';
    }
    if (gameState.selectedNode !== null) {
      return `${actor}: Tap a green adjacent point along a board line.`;
    }
    if (
      isThreePieceCompletedLineState(
        gameState.board,
        p,
        gameState.piecesInHand
      )
    ) {
      return `${actor}: All 3 pieces form a line — move one piece to an adjacent empty point.`;
    }
    return `${actor}: Select one of your pieces to move.`;
  }, [gameState, mode]);

  const phaseLabel =
    gameState.phase === 'PLACING'
      ? 'Phase 1 · Placement'
      : gameState.phase === 'REMOVING'
        ? 'Mill · Capture'
        : gameState.phase === 'MOVING'
          ? 'Phase 2 · Movement'
          : 'Match Complete';

  const modeSubtitle =
    mode === 'VS_COMPUTER'
      ? `vs Computer · ${DIFFICULTY_LABELS[difficulty]}`
      : 'Nine Men\u2019s Morris · Pass & Play';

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
          className="w-full h-full object-cover object-center opacity-15 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/70 via-[#0C0C0F]/60 to-[#060608]/85" />
      </div>

      {/* Sleek Matte Black & Cream Header Bar */}
      <header className="w-full border-b border-[#EAE1D0]/15 bg-[#0D0D10]/90 backdrop-blur-md shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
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

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              className="min-h-[40px] min-w-[38px] sm:min-h-[42px] sm:min-w-[42px] px-1 rounded-xl text-[#D6CFC2] hover:text-[#F4EFE6] hover:bg-[#EAE1D0]/10 transition-colors flex items-center justify-center"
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

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="min-h-[40px] min-w-[38px] sm:min-h-[42px] sm:px-3 rounded-xl text-xs sm:text-sm font-medium text-[#D6CFC2] hover:text-[#F4EFE6] hover:bg-[#EAE1D0]/10 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              aria-label="Rules"
              title="Rules"
            >
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Rules</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className={`min-h-[40px] sm:min-h-[42px] px-2.5 sm:px-3.5 rounded-xl bg-gradient-to-r font-bold text-xs sm:text-sm active:scale-[0.98] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${activeTheme.ctaButtonClass}`}
              aria-label="Restart Match"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Restart</span>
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

      {/* Main Playable Arena */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 py-2.5 sm:px-6 sm:py-6 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,540px)_minmax(300px,360px)] gap-2.5 sm:gap-5 lg:gap-8 items-center lg:items-start justify-center">
          {/* Mobile Top HUD (Player 2 / Computer) */}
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
              isCurrentTurn={gameState.currentTurn === 2}
              phase={gameState.phase}
              piecesInHand={gameState.piecesInHand[2]}
              piecesOnBoard={p2OnBoard}
              captures={gameState.captures[2]}
              isWinner={gameState.winner === 2}
            />
          </div>

          {/* Mobile Turn Prompt Strip */}
          <div className="lg:hidden px-3.5 py-2.5 rounded-xl futuristic-surface border border-[#EAE1D0]/18 flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#F4EFE6] truncate">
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
              state={gameState}
              onNodeClick={handleNodeClick}
              appearance={appearance}
            />
          </div>

          {/* Mobile Bottom HUD (Player 1 / You) + Change Mode Button */}
          <div className="lg:hidden space-y-2.5">
            <PlayerHud
              player={1}
              playerName={player1Label}
              subtitleLabel={p1PieceSpec.label}
              pieceColor={p1PieceSpec}
              isCurrentTurn={gameState.currentTurn === 1}
              phase={gameState.phase}
              piecesInHand={gameState.piecesInHand[1]}
              piecesOnBoard={p1OnBoard}
              captures={gameState.captures[1]}
              isWinner={gameState.winner === 1}
            />

            <button
              type="button"
              onClick={handleOpenModeSetup}
              className="w-full min-h-[44px] rounded-xl border border-[#EAE1D0]/20 futuristic-surface text-xs font-semibold text-[#F4EFE6] hover:border-[#EAE1D0]/40 transition-colors flex items-center justify-center gap-2 whitespace-nowrap px-3"
            >
              <SlidersHorizontal
                className={`w-4 h-4 ${activeTheme.accentTextClass}`}
              />
              <span>
                {mode === 'VS_COMPUTER'
                  ? `Play with Computer (${DIFFICULTY_LABELS[difficulty]}) · Change Mode`
                  : 'Normal (2 Players) · Change Mode'}
              </span>
            </button>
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
              isCurrentTurn={gameState.currentTurn === 2}
              phase={gameState.phase}
              piecesInHand={gameState.piecesInHand[2]}
              piecesOnBoard={p2OnBoard}
              captures={gameState.captures[2]}
              isWinner={gameState.winner === 2}
            />

            {/* Turn & Phase Prompt Card */}
            <div className="rounded-2xl border border-[#EAE1D0]/18 futuristic-surface p-4 space-y-2">
              <div
                className={`flex items-center justify-between text-xs ${activeTheme.accentTextClass}`}
              >
                <span>{phaseLabel}</span>
                <span className="font-mono-num">
                  Move {gameState.moveCount}
                </span>
              </div>
              <p className="text-sm font-medium text-[#F4EFE6] leading-snug">
                {turnGuidance}
              </p>
            </div>

            <PlayerHud
              player={1}
              playerName={player1Label}
              subtitleLabel={p1PieceSpec.label}
              pieceColor={p1PieceSpec}
              isCurrentTurn={gameState.currentTurn === 1}
              phase={gameState.phase}
              piecesInHand={gameState.piecesInHand[1]}
              piecesOnBoard={p1OnBoard}
              captures={gameState.captures[1]}
              isWinner={gameState.winner === 1}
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
                <span>Restart</span>
              </button>
            </div>

            {/* Recent Moves Log */}
            <div className="rounded-2xl border border-[#EAE1D0]/18 futuristic-surface p-4">
              <div className="flex items-center justify-between text-xs text-[#B8B0A2] mb-2">
                <span className="font-semibold text-[#F4EFE6]">
                  Recent Moves
                </span>
                <span className="font-mono-num">
                  {gameState.history.length} logged
                </span>
              </div>
              {gameState.history.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  {mode === 'VS_COMPUTER'
                    ? 'No moves yet. Place your first piece to start.'
                    : 'No moves yet. Player 1 starts by placing a piece.'}
                </p>
              ) : (
                <ul className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {gameState.history.slice(0, 8).map((item) => (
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

      <EntryChoiceModal
        open={entryChoiceOpen}
        onPlayOnline={() => {
          soundEngine.unlock();
          soundEngine.play('select');
          trackEvent('play_online_clicked');
          setEntryChoiceOpen(false);
          setSetupOpen(true);
        }}
      />

      <ModeSetupModal
        open={!entryChoiceOpen && setupOpen}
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
        onOpenSettings={() => {
          soundEngine.unlock();
          soundEngine.play('select');
          setSettingsOpen(true);
        }}
        onClose={() => setSetupOpen(false)}
      />

      <SettingsModal
        open={settingsOpen}
        appearance={appearance}
        onChangeAppearance={handleChangeAppearance}
        onClose={() => setSettingsOpen(false)}
      />

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <VictoryModal
        state={gameState}
        mode={mode}
        visible={!victoryDismissed}
        appearance={appearance}
        onInspectBoard={() => setVictoryDismissed(true)}
        onRestart={handleRestart}
        onChangeMode={handleOpenModeSetup}
      />
    </div>
  );
}
