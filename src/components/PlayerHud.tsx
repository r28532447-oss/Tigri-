import React from 'react';
import { Bot } from 'lucide-react';
import { GamePhase, Player } from '../types/game';

interface PlayerHudProps {
  player: Player;
  playerName?: string;
  subtitleLabel?: string;
  isComputer?: boolean;
  isThinking?: boolean;
  isCurrentTurn: boolean;
  phase: GamePhase;
  piecesInHand: number;
  piecesOnBoard: number;
  captures: number;
  isWinner: boolean;
}

export const PlayerHud: React.FC<PlayerHudProps> = ({
  player,
  playerName,
  subtitleLabel,
  isComputer = false,
  isThinking = false,
  isCurrentTurn,
  phase,
  piecesInHand,
  piecesOnBoard,
  captures,
  isWinner,
}) => {
  const isP1 = player === 1;
  const displayName = playerName ?? `Player ${player}`;
  const displaySub = subtitleLabel ?? (isP1 ? 'Crimson' : 'Cobalt');
  const totalRemaining = piecesInHand + piecesOnBoard;
  const eliminatedCount = Math.max(0, 9 - totalRemaining);

  let turnLabel = 'Waiting';
  if (phase === 'GAME_OVER') {
    turnLabel = isWinner ? 'Winner' : 'Finished';
  } else if (isCurrentTurn) {
    if (isThinking) {
      turnLabel = 'Thinking...';
    } else if (phase === 'REMOVING') {
      turnLabel = 'Remove Piece';
    } else if (phase === 'PLACING') {
      turnLabel = 'Place Piece';
    } else {
      turnLabel = 'Move Piece';
    }
  }

  const activeBorder = isWinner
    ? 'border-cyan-400/80 bg-[#132238]'
    : isCurrentTurn
      ? isP1
        ? 'border-[#E05240]/80 bg-[#1D1626]'
        : 'border-[#4C82EB]/80 bg-[#121D35]'
      : 'border-cyan-300/15 bg-[#10192D]/90 opacity-85';

  return (
    <div
      className={`rounded-2xl border px-3.5 py-2.5 sm:px-4 sm:py-3 transition-colors duration-150 ${activeBorder}`}
      aria-label={`${displayName} status`}
    >
      <div className="flex items-center justify-between gap-3">
        {/* Left: Player piece emblem + name + turn state */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full shrink-0 flex items-center justify-center border shadow-sm ${
              isP1
                ? 'bg-gradient-to-br from-[#EE5B48] to-[#A6291A] border-[#FCA5A5]/40'
                : 'bg-gradient-to-br from-[#4F86EE] to-[#1A3F91] border-[#93C5FD]/40'
            }`}
            aria-hidden="true"
          >
            {isP1 ? (
              <svg viewBox="0 0 20 20" className="w-4 h-4">
                <polygon
                  points="10,4 16,10 10,16 4,10"
                  fill="#FFF5F3"
                  opacity="0.95"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 20 20" className="w-4 h-4">
                <circle
                  cx="10"
                  cy="10"
                  r="4.5"
                  fill="none"
                  stroke="#EFF5FF"
                  strokeWidth="2.4"
                />
              </svg>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-sm sm:text-base text-[#F1F5F9] whitespace-nowrap">
                {displayName}
              </span>
              {isComputer && (
                <Bot
                  className="w-3.5 h-3.5 text-cyan-300 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="text-xs text-[#94A3B8] whitespace-nowrap">
                {displaySub}
              </span>
            </div>
            <div className="text-xs text-[#CBD5E1]/80 flex items-center gap-1.5 whitespace-nowrap">
              <span className="font-mono-num">
                {totalRemaining} {totalRemaining === 1 ? 'piece' : 'pieces'} left
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{piecesOnBoard} on board</span>
              {eliminatedCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{eliminatedCount} lost</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Clear non-hue-only turn text & reserve counter */}
        <div className="text-right shrink-0">
          <div
            className={`text-xs sm:text-sm font-semibold whitespace-nowrap ${
              isWinner
                ? 'text-cyan-300'
                : isCurrentTurn
                  ? isP1
                    ? 'text-[#FCA59A]'
                    : 'text-[#93B8FF]'
                  : 'text-[#64748B]'
            }`}
          >
            {turnLabel}
          </div>
          <div className="text-[11px] text-[#94A3B8] font-mono-num whitespace-nowrap">
            {piecesInHand > 0
              ? `To place: ${piecesInHand}`
              : `Removed: ${captures}`}
          </div>
        </div>
      </div>

      {/* Visual 9-piece lifecycle bar (in hand -> on board -> permanently eliminated) */}
      <div
        className="mt-2 flex items-center gap-1.5"
        aria-label={`${totalRemaining} active pieces (${piecesInHand} to place, ${piecesOnBoard} on board)`}
      >
        {Array.from({ length: 9 }).map((_, idx) => {
          const isInHand = idx < piecesInHand;
          const isOnBoard = !isInHand && idx < totalRemaining;
          return (
            <span
              key={idx}
              className={`h-2 flex-1 rounded-full transition-colors duration-150 ${
                isInHand
                  ? isP1
                    ? 'bg-[#E55340]'
                    : 'bg-[#467BE3]'
                  : isOnBoard
                    ? isP1
                      ? 'bg-[#D94735]/40 border border-[#E55340]/50'
                      : 'bg-[#3A70D6]/40 border border-[#467BE3]/50'
                    : 'bg-white/10'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};
