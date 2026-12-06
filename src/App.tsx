import { useCallback, useMemo, useState } from 'react';
import {
  BookOpen,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Board } from './components/Board';
import { PlayerHud } from './components/PlayerHud';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RulesModal } from './components/RulesModal';
import { VictoryModal } from './components/VictoryModal';
import {
  applyNodeClick,
  countPiecesOnBoard,
  createInitialState,
  isThreePieceCompletedLineState,
} from './engine/morris';
import { GameState } from './types/game';
import { soundEngine } from './utils/sound';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialState()
  );
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [victoryDismissed, setVictoryDismissed] = useState(false);

  const p1OnBoard = useMemo(
    () => countPiecesOnBoard(gameState.board, 1),
    [gameState.board]
  );
  const p2OnBoard = useMemo(
    () => countPiecesOnBoard(gameState.board, 2),
    [gameState.board]
  );

  const handleNodeClick = useCallback(
    (nodeId: number) => {
      const { state: nextState, sound } = applyNodeClick(gameState, nodeId);

      if (nextState.phase === 'GAME_OVER' && gameState.phase !== 'GAME_OVER') {
        setVictoryDismissed(false);
      }

      setGameState(nextState);
      soundEngine.play(sound);
    },
    [gameState]
  );

  const handleRestart = useCallback(() => {
    setGameState(createInitialState());
    setVictoryDismissed(false);
    soundEngine.play('select');
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  // Build concise, crystal-clear instruction prompt for the current turn
  const turnGuidance = useMemo(() => {
    if (gameState.phase === 'GAME_OVER' && gameState.winner !== null) {
      return `Player ${gameState.winner} wins the match.`;
    }
    if (gameState.statusMessage) {
      return gameState.statusMessage;
    }
    const p = gameState.currentTurn;
    if (gameState.phase === 'PLACING') {
      return `Player ${p}: Tap any empty point to place a piece.`;
    }
    if (gameState.phase === 'REMOVING') {
      return `3 in a row! Tap an opponent piece to remove.`;
    }
    if (gameState.selectedNode !== null) {
      return `Player ${p}: Tap a green adjacent point along a board line.`;
    }
    if (
      isThreePieceCompletedLineState(
        gameState.board,
        p,
        gameState.piecesInHand
      )
    ) {
      return `Player ${p}: All 3 pieces form a line — move one piece to an adjacent empty point.`;
    }
    return `Player ${p}: Select one of your pieces to move.`;
  }, [gameState]);

  const phaseLabel =
    gameState.phase === 'PLACING'
      ? 'Phase 1 · Placement'
      : gameState.phase === 'REMOVING'
        ? 'Mill · Capture'
        : gameState.phase === 'MOVING'
          ? 'Phase 2 · Movement'
          : 'Match Complete';

  return (
    <div className="relative min-h-dvh flex flex-col text-[#F5F2EB] selection:bg-amber-400/30">
      {/* Custom Background Image + Contrast Scrim */}
      <div
        className="fixed inset-0 -z-10 overflow-hidden bg-[#12100e] pointer-events-none"
        aria-hidden="true"
      >
        <img
          src="./assets/aistudio/image_search_1796593395064_a3ac4666.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/40 to-black/65" />
      </div>

      {/* Compact Header Bar */}
      <header className="w-full border-b border-white/10 bg-[#161412]/75 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-13 sm:h-15 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h1 className="font-display font-extrabold text-lg sm:text-xl tracking-tight text-[#F5F2EB] whitespace-nowrap shrink-0">
              Tigri
            </h1>
            <span className="hidden sm:inline text-xs text-[#9E968B] whitespace-nowrap">
              Nine Men&apos;s Morris · Pass &amp; Play
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              className="min-h-[44px] min-w-[44px] px-2 rounded-xl text-[#C5BEB2] hover:text-white hover:bg-white/10 transition-colors flex items-center justify-center"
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
              className="min-h-[44px] px-2.5 sm:px-3 rounded-xl text-xs sm:text-sm font-medium text-[#D6CFC3] hover:text-white hover:bg-white/10 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              <span>Rules</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="min-h-[44px] px-2.5 sm:px-3.5 rounded-xl bg-amber-400 text-[#141312] font-semibold text-xs sm:text-sm hover:bg-amber-300 active:scale-[0.98] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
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
          {/* Mobile Top HUD (Player 2) */}
          <div className="lg:hidden">
            <PlayerHud
              player={2}
              isCurrentTurn={gameState.currentTurn === 2}
              phase={gameState.phase}
              piecesInHand={gameState.piecesInHand[2]}
              piecesOnBoard={p2OnBoard}
              captures={gameState.captures[2]}
              isWinner={gameState.winner === 2}
            />
          </div>

          {/* Mobile Turn Prompt Strip */}
          <div className="lg:hidden px-3 py-2 rounded-xl bg-[#1D1B18] border border-white/10 flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#EAE3D5] truncate">
              {turnGuidance}
            </p>
            <span className="text-[11px] font-mono-num text-[#9E968B] whitespace-nowrap shrink-0">
              {phaseLabel}
            </span>
          </div>

          {/* Central Nine Men's Morris Board */}
          <div className="w-full max-w-[min(94vw,470px)] sm:max-w-[500px] lg:max-w-[540px] mx-auto">
            <Board state={gameState} onNodeClick={handleNodeClick} />
          </div>

          {/* Mobile Bottom HUD (Player 1) + Quick Actions */}
          <div className="lg:hidden space-y-2.5">
            <PlayerHud
              player={1}
              isCurrentTurn={gameState.currentTurn === 1}
              phase={gameState.phase}
              piecesInHand={gameState.piecesInHand[1]}
              piecesOnBoard={p1OnBoard}
              captures={gameState.captures[1]}
              isWinner={gameState.winner === 1}
            />

            <button
              type="button"
              onClick={handleRestart}
              className="w-full min-h-[44px] rounded-xl border border-amber-400/40 bg-amber-400/15 text-xs font-semibold text-amber-200 hover:bg-amber-400/25 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart Game</span>
            </button>
          </div>

          {/* Desktop Right Control Column */}
          <aside className="hidden lg:flex flex-col gap-4">
            <PlayerHud
              player={2}
              isCurrentTurn={gameState.currentTurn === 2}
              phase={gameState.phase}
              piecesInHand={gameState.piecesInHand[2]}
              piecesOnBoard={p2OnBoard}
              captures={gameState.captures[2]}
              isWinner={gameState.winner === 2}
            />

            {/* Turn & Phase Prompt Card */}
            <div className="rounded-2xl border border-white/10 bg-[#1B1A18] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#9E968B]">
                <span>{phaseLabel}</span>
                <span className="font-mono-num">
                  Move {gameState.moveCount}
                </span>
              </div>
              <p className="text-sm font-medium text-[#F5F2EB] leading-snug">
                {turnGuidance}
              </p>
            </div>

            <PlayerHud
              player={1}
              isCurrentTurn={gameState.currentTurn === 1}
              phase={gameState.phase}
              piecesInHand={gameState.piecesInHand[1]}
              piecesOnBoard={p1OnBoard}
              captures={gameState.captures[1]}
              isWinner={gameState.winner === 1}
            />

            {/* Match Action Button */}
            <button
              type="button"
              onClick={handleRestart}
              className="w-full min-h-[44px] rounded-xl border border-amber-400/40 bg-amber-400/15 text-sm font-semibold text-amber-200 hover:bg-amber-400/25 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart Game</span>
            </button>

            {/* Recent Moves Log */}
            <div className="rounded-2xl border border-white/10 bg-[#1B1A18] p-4">
              <div className="flex items-center justify-between text-xs text-[#9E968B] mb-2">
                <span className="font-semibold text-[#D6CFC3]">
                  Recent Moves
                </span>
                <span className="font-mono-num">
                  {gameState.history.length} logged
                </span>
              </div>
              {gameState.history.length === 0 ? (
                <p className="text-xs text-[#7E776E]">
                  No moves yet. Player 1 starts by placing a piece.
                </p>
              ) : (
                <ul className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {gameState.history.slice(0, 8).map((item) => (
                    <li
                      key={item.id}
                      className="text-xs text-[#B6AEA2] flex items-center justify-between gap-2 py-1 border-b border-white/5 last:border-none"
                    >
                      <span>
                        <strong
                          className={
                            item.player === 1
                              ? 'text-[#FCA59A]'
                              : 'text-[#93B8FF]'
                          }
                        >
                          P{item.player}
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

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <VictoryModal
        state={gameState}
        visible={!victoryDismissed}
        onInspectBoard={() => setVictoryDismissed(true)}
        onRestart={handleRestart}
      />
    </div>
  );
}
