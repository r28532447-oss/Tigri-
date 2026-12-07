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
import { SplashScreen } from './components/SplashScreen';
import { VictoryModal } from './components/VictoryModal';
import { usePWAInstall } from './hooks/usePWAInstall';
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
import { AIDifficulty, GameMode, GameState } from './types/game';
import { trackEvent } from './utils/analytics';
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
  const [victoryDismissed, setVictoryDismissed] = useState(false);

  const pendingAIMoveRef = useRef<AIMovePair | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, 2000);
    return () => window.clearTimeout(timer);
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

  const handleStartMatch = useCallback(() => {
    soundEngine.unlock();
    pendingAIMoveRef.current = null;
    setMode(draftMode);
    setDifficulty(draftDifficulty);
    setGameState(createInitialState());
    setVictoryDismissed(false);
    setHasStartedOnce(true);
    setSetupOpen(false);
    soundEngine.play('select');
    trackEvent('match_started', {
      mode: draftMode,
      difficulty: draftMode === 'VS_COMPUTER' ? draftDifficulty : 'none',
    });
  }, [draftMode, draftDifficulty]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  // Build concise, crystal-clear instruction prompt for the current turn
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

  if (showSplash) {
    return <SplashScreen />;
  }

  return (
    <div className="relative min-h-dvh flex flex-col text-[#F1F5F9] selection:bg-cyan-400/30">
      {/* Custom Background Image + Contrast Scrim */}
      <div
        className="fixed inset-0 -z-10 overflow-hidden bg-[#0B1120] pointer-events-none"
        aria-hidden="true"
      >
        <img
          src="./assets/aistudio/image_search_1796593395064_a3ac4666.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070D1D]/70 via-[#091226]/50 to-[#060B18]/75" />
      </div>

      {/* Compact Header Bar */}
      <header className="w-full border-b border-cyan-300/15 bg-[#0E1629]/82 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-13 sm:h-15 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h1 className="font-display font-extrabold text-lg sm:text-xl tracking-tight text-cyan-300 whitespace-nowrap shrink-0">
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
              className="min-h-[44px] min-w-[44px] px-2 rounded-xl text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-colors flex items-center justify-center"
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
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
              className="min-h-[44px] px-2.5 sm:px-3 rounded-xl text-xs sm:text-sm font-medium text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              <span>Rules</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="min-h-[44px] px-2.5 sm:px-3.5 rounded-xl bg-cyan-400 text-[#07101F] font-bold text-xs sm:text-sm hover:bg-cyan-300 active:scale-[0.98] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                Restart<span className="hidden sm:inline"> Game</span>
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Playable Arena */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 py-2.5 sm:px-6 sm:py-6 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,540px)_minmax(300px,360px)] gap-2.5 sm:gap-5 lg:gap-8 items-center lg:items-start justify-center">
          {/* Mobile Top HUD (Player 2 / Computer) */}
          <div className="lg:hidden">
            <PlayerHud
              player={2}
              playerName={mode === 'VS_COMPUTER' ? 'Computer' : 'Player 2'}
              subtitleLabel={
                mode === 'VS_COMPUTER'
                  ? DIFFICULTY_LABELS[difficulty]
                  : 'Cobalt'
              }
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
          <div className="lg:hidden px-3 py-2 rounded-xl bg-[#10192D]/90 border border-cyan-300/15 flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#E2E8F0] truncate">
              {turnGuidance}
            </p>
            <span className="text-[11px] font-mono-num text-cyan-300/80 whitespace-nowrap shrink-0">
              {phaseLabel}
            </span>
          </div>

          {/* Central Nine Men's Morris Board */}
          <div className="w-full max-w-[min(94vw,470px)] sm:max-w-[500px] lg:max-w-[540px] mx-auto">
            <Board state={gameState} onNodeClick={handleNodeClick} />
          </div>

          {/* Mobile Bottom HUD (Player 1 / You) + Quick Actions */}
          <div className="lg:hidden space-y-2.5">
            <PlayerHud
              player={1}
              playerName={mode === 'VS_COMPUTER' ? 'You' : 'Player 1'}
              subtitleLabel="Crimson"
              isCurrentTurn={gameState.currentTurn === 1}
              phase={gameState.phase}
              piecesInHand={gameState.piecesInHand[1]}
              piecesOnBoard={p1OnBoard}
              captures={gameState.captures[1]}
              isWinner={gameState.winner === 1}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleOpenModeSetup}
                className="min-h-[44px] rounded-xl border border-cyan-300/20 bg-[#10192D]/90 text-xs font-semibold text-[#E2E8F0] hover:bg-white/10 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap px-3"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>
                  {mode === 'VS_COMPUTER' ? 'vs Computer' : '2 Players'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="min-h-[44px] rounded-xl border border-cyan-400/40 bg-cyan-400/15 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/25 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap px-3"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Game</span>
              </button>
            </div>
          </div>

          {/* Desktop Right Control Column */}
          <aside className="hidden lg:flex flex-col gap-4">
            <PlayerHud
              player={2}
              playerName={mode === 'VS_COMPUTER' ? 'Computer' : 'Player 2'}
              subtitleLabel={
                mode === 'VS_COMPUTER'
                  ? DIFFICULTY_LABELS[difficulty]
                  : 'Cobalt'
              }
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
            <div className="rounded-2xl border border-cyan-300/15 bg-[#10192D]/90 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-cyan-300/80">
                <span>{phaseLabel}</span>
                <span className="font-mono-num">
                  Move {gameState.moveCount}
                </span>
              </div>
              <p className="text-sm font-medium text-[#F1F5F9] leading-snug">
                {turnGuidance}
              </p>
            </div>

            <PlayerHud
              player={1}
              playerName={mode === 'VS_COMPUTER' ? 'You' : 'Player 1'}
              subtitleLabel="Crimson"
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
                className="min-h-[44px] rounded-xl border border-cyan-300/20 bg-[#10192D]/90 text-sm font-semibold text-[#E2E8F0] hover:bg-white/10 transition-colors flex items-center justify-center gap-2 whitespace-nowrap px-3"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Mode</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="min-h-[44px] rounded-xl border border-cyan-400/40 bg-cyan-400/15 text-sm font-semibold text-cyan-200 hover:bg-cyan-400/25 transition-colors flex items-center justify-center gap-2 whitespace-nowrap px-3"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart</span>
              </button>
            </div>

            {/* Recent Moves Log */}
            <div className="rounded-2xl border border-cyan-300/15 bg-[#10192D]/90 p-4">
              <div className="flex items-center justify-between text-xs text-[#94A3B8] mb-2">
                <span className="font-semibold text-[#CBD5E1]">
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
                              ? 'text-[#FCA59A]'
                              : 'text-[#93B8FF]'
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
                        <span className="text-[11px] font-medium text-cyan-300 whitespace-nowrap">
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
        onStartGame={handleStartMatch}
        onClose={() => setSetupOpen(false)}
      />

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <VictoryModal
        state={gameState}
        mode={mode}
        visible={!victoryDismissed}
        onInspectBoard={() => setVictoryDismissed(true)}
        onRestart={handleRestart}
        onChangeMode={handleOpenModeSetup}
      />
    </div>
  );
}
