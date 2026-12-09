import React from 'react';
import { Bot } from 'lucide-react';
import { GamePhase, Player } from '../types/game';
import { PIECE_COLORS, PieceColorSpec } from '../utils/appearance';

interface PlayerHudProps {
  player: Player;
  playerName?: string;
  subtitleLabel?: string;
  pieceColor?: PieceColorSpec;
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
  pieceColor,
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
  const spec =
    pieceColor ?? (isP1 ? PIECE_COLORS.ruby : PIECE_COLORS.sapphire);
  const displayName = playerName ?? `Player ${player}`;
  const displaySub = subtitleLabel ?? spec.label;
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

  const activeSurface = isWinner
    ? 'border-[#EAE1D0]/75 bg-gradient-to-br from-[#232220] to-[#111114] shadow-[0_0_24px_rgba(244,239,230,0.16),inset_0_1px_0_rgba(244,239,230,0.2)]'
    : isCurrentTurn
      ? `${spec.hudBorderActive} bg-gradient-to-br ${spec.hudBgActive} shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]`
      : 'border-[#EAE1D0]/15 bg-[#121216]/90 opacity-85';

  const gradId = `hudPieceGrad-${player}-${spec.id}`;

  return (
    <div
      className={`rounded-2xl border px-3.5 py-2.5 sm:px-4 sm:py-3 transition-all duration-150 ${activeSurface}`}
      aria-label={`${displayName} status`}
    >
      <div className="flex items-center justify-between gap-2.5">
        {/* Left: Futuristic piece token emblem + name + counts */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
          <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
            <svg viewBox="0 0 40 40" className="w-full h-full">
              <defs>
                <radialGradient id={gradId} cx="32%" cy="28%" r="74%">
                  <stop offset="0%" stopColor={spec.stopLight} />
                  <stop offset="35%" stopColor={spec.stopMid} />
                  <stop offset="100%" stopColor={spec.stopDark} />
                </radialGradient>
              </defs>
              <circle
                cx="20"
                cy="20"
                r="18"
                fill="#09101E"
                stroke={spec.stopLight}
                strokeOpacity="0.4"
                strokeWidth="1"
              />
              <circle cx="20" cy="20" r="15.5" fill={`url(#${gradId})`} />
              <circle
                cx="20"
                cy="20"
                r="12"
                fill="none"
                stroke={spec.emblemLight}
                strokeWidth="1"
                strokeDasharray="5 3"
                opacity="0.7"
              />
              <circle
                cx="20"
                cy="20"
                r="8.5"
                fill={spec.wellBottom}
                stroke={spec.rimStroke}
                strokeWidth="1"
              />
              {isP1 ? (
                <polygon
                  points="20,14 26,20 20,26 14,20"
                  fill={spec.emblemLight}
                />
              ) : (
                <>
                  <polygon
                    points="20,14.5 24.8,17.2 24.8,22.8 20,25.5 15.2,22.8 15.2,17.2"
                    fill="none"
                    stroke={spec.emblemLight}
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  <circle cx="20" cy="20" r="2" fill={spec.emblemMid} />
                </>
              )}
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display font-bold text-sm sm:text-base text-[#F4EFE6] truncate">
                {displayName}
              </span>
              {isComputer && (
                <Bot
                  className="w-3.5 h-3.5 text-[#D6CFC2] shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="text-[11px] sm:text-xs text-[#B8B0A2] whitespace-nowrap shrink-0">
                {displaySub}
              </span>
            </div>
            <div className="text-[11px] sm:text-xs text-[#D6CFC2]/85 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-tight">
              <span className="font-mono-num whitespace-nowrap">
                {totalRemaining} left
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num whitespace-nowrap">
                {piecesOnBoard} board
              </span>
              {eliminatedCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num whitespace-nowrap">
                    {eliminatedCount} lost
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Explicit non-hue turn text & reserve count */}
        <div className="text-right shrink-0">
          <div
            className={`text-xs sm:text-sm font-semibold whitespace-nowrap ${
              isWinner
                ? 'text-[#F4EFE6]'
                : isCurrentTurn
                  ? spec.hudTextActive
                  : 'text-[#8C8476]'
            }`}
          >
            {turnLabel}
          </div>
          <div className="text-[11px] text-[#B8B0A2] font-mono-num whitespace-nowrap">
            {piecesInHand > 0
              ? `To place: ${piecesInHand}`
              : `Removed: ${captures}`}
          </div>
        </div>
      </div>

      {/* Precision 9-cell alloy energy bar */}
      <div
        className="mt-2.5 flex items-center gap-1"
        aria-label={`${totalRemaining} active pieces (${piecesInHand} to place, ${piecesOnBoard} on board)`}
      >
        {Array.from({ length: 9 }).map((_, idx) => {
          const isInHand = idx < piecesInHand;
          const isOnBoard = !isInHand && idx < totalRemaining;
          return (
            <span
              key={idx}
              className={`h-2 flex-1 rounded-[3px] transition-colors duration-150 ${
                isInHand
                  ? `bg-gradient-to-r ${spec.barGradient}`
                  : isOnBoard
                    ? `${spec.barBoardClass} border`
                    : 'bg-[#1D1D22] border border-[#EAE1D0]/10'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};
