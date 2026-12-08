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
  const displaySub = subtitleLabel ?? (isP1 ? 'Ruby' : 'Sapphire');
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
    ? 'border-sky-400/75 bg-gradient-to-br from-[#0F233D] to-[#0A1428] shadow-[0_0_24px_rgba(56,189,248,0.18),inset_0_1px_0_rgba(186,230,253,0.22)]'
    : isCurrentTurn
      ? isP1
        ? 'border-rose-400/70 bg-gradient-to-br from-[#241322] to-[#111326] shadow-[0_0_22px_rgba(244,63,94,0.16),inset_0_1px_0_rgba(253,164,175,0.2)]'
        : 'border-sky-400/70 bg-gradient-to-br from-[#10203A] to-[#0B1325] shadow-[0_0_22px_rgba(56,189,248,0.16),inset_0_1px_0_rgba(186,230,253,0.2)]'
      : 'border-slate-400/15 bg-[#0A1324]/90 opacity-85';

  return (
    <div
      className={`rounded-2xl border px-3.5 py-2.5 sm:px-4 sm:py-3 transition-all duration-150 ${activeSurface}`}
      aria-label={`${displayName} status`}
    >
      <div className="flex items-center justify-between gap-3">
        {/* Left: Futuristic piece token emblem + name + counts */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
            {isP1 ? (
              <svg viewBox="0 0 40 40" className="w-full h-full">
                <defs>
                  <radialGradient id="hudP1Alloy" cx="32%" cy="28%" r="74%">
                    <stop offset="0%" stopColor="#FDA4AF" />
                    <stop offset="35%" stopColor="#F43F5E" />
                    <stop offset="100%" stopColor="#881337" />
                  </radialGradient>
                </defs>
                <circle cx="20" cy="20" r="18" fill="#09101E" stroke="#FDA4AF" strokeOpacity="0.4" strokeWidth="1" />
                <circle cx="20" cy="20" r="15.5" fill="url(#hudP1Alloy)" />
                <circle cx="20" cy="20" r="12" fill="none" stroke="#FFE4E6" strokeWidth="1" strokeDasharray="5 3" opacity="0.7" />
                <circle cx="20" cy="20" r="8.5" fill="#1A050B" stroke="#FB7185" strokeWidth="1" />
                <polygon points="20,14 26,20 20,26 14,20" fill="#FFF1F2" />
              </svg>
            ) : (
              <svg viewBox="0 0 40 40" className="w-full h-full">
                <defs>
                  <radialGradient id="hudP2Alloy" cx="32%" cy="28%" r="74%">
                    <stop offset="0%" stopColor="#BAE6FD" />
                    <stop offset="35%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#0C4A6E" />
                  </radialGradient>
                </defs>
                <circle cx="20" cy="20" r="18" fill="#09101E" stroke="#BAE6FD" strokeOpacity="0.4" strokeWidth="1" />
                <circle cx="20" cy="20" r="15.5" fill="url(#hudP2Alloy)" />
                <circle cx="20" cy="20" r="12" fill="none" stroke="#E0F2FE" strokeWidth="1" strokeDasharray="5 3" opacity="0.7" />
                <circle cx="20" cy="20" r="8.5" fill="#041326" stroke="#38BDF8" strokeWidth="1" />
                <polygon
                  points="20,14.5 24.8,17.2 24.8,22.8 20,25.5 15.2,22.8 15.2,17.2"
                  fill="none"
                  stroke="#E0F2FE"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <circle cx="20" cy="20" r="2" fill="#7DD3FC" />
              </svg>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-sm sm:text-base text-[#F1F5F9] whitespace-nowrap truncate">
                {displayName}
              </span>
              {isComputer && (
                <Bot
                  className="w-3.5 h-3.5 text-sky-300 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="text-xs text-[#94A3B8] whitespace-nowrap shrink-0">
                {displaySub}
              </span>
            </div>
            <div className="text-xs text-[#CBD5E1]/85 flex items-center gap-1.5 whitespace-nowrap">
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

        {/* Right: Explicit non-hue turn text & reserve count */}
        <div className="text-right shrink-0">
          <div
            className={`text-xs sm:text-sm font-semibold whitespace-nowrap ${
              isWinner
                ? 'text-sky-300'
                : isCurrentTurn
                  ? isP1
                    ? 'text-rose-300'
                    : 'text-sky-300'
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
                  ? isP1
                    ? 'bg-gradient-to-r from-rose-500 to-rose-400 shadow-[0_0_6px_rgba(244,63,94,0.45)]'
                    : 'bg-gradient-to-r from-sky-500 to-cyan-400 shadow-[0_0_6px_rgba(56,189,248,0.45)]'
                  : isOnBoard
                    ? isP1
                      ? 'bg-rose-500/35 border border-rose-400/55'
                      : 'bg-sky-500/35 border border-sky-400/55'
                    : 'bg-slate-800/70 border border-white/5'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};
