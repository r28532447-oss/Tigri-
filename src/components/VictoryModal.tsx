import React from 'react';
import { RotateCcw, SlidersHorizontal, Trophy } from 'lucide-react';
import { GameMode, GameState } from '../types/game';

interface VictoryModalProps {
  state: GameState;
  mode: GameMode;
  visible: boolean;
  player1Label?: string;
  player2Label?: string;
  localOnlinePlayer?: 1 | 2 | null;
  onInspectBoard: () => void;
  onRestart: () => void;
  onChangeMode: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  state,
  mode,
  visible,
  player1Label = 'Player 1',
  player2Label = 'Player 2',
  localOnlinePlayer = null,
  onInspectBoard,
  onRestart,
  onChangeMode,
}) => {
  if (!visible || state.phase !== 'GAME_OVER' || state.winner === null) {
    return null;
  }

  const winner = state.winner;
  const loser = winner === 1 ? 2 : 1;
  const isP1 = winner === 1;

  const winnerName = winner === 1 ? player1Label : player2Label;
  const loserDisplay = loser === 1 ? player1Label : player2Label;

  let winnerHeading = `Player ${winner} Wins`;
  if (mode === 'VS_COMPUTER') {
    winnerHeading = winner === 1 ? 'You Win!' : 'Computer Wins';
  } else if (mode === 'ONLINE_FRIENDS') {
    if (localOnlinePlayer) {
      winnerHeading =
        winner === localOnlinePlayer ? 'You Win!' : `${winnerName} Wins`;
    } else {
      winnerHeading = `${winnerName} Wins`;
    }
  }

  const loserName =
    mode === 'VS_COMPUTER'
      ? loser === 1
        ? 'You have'
        : 'Computer has'
      : mode === 'ONLINE_FRIENDS'
        ? `${loserDisplay} has`
        : `Player ${loser} has`;

  const reasonText =
    state.winReason === 'OPPONENT_LEFT'
      ? `${loserDisplay} left the online match.`
      : state.winReason === 'ZERO_PIECES'
        ? `${loserName} zero pieces remaining on the board.`
        : state.winReason === 'FEWER_THAN_THREE'
          ? `${loserName} 2 or fewer pieces remaining.`
          : `${loserName} no legal moves available.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-modal-title"
    >
      <div className="w-full max-w-sm rounded-3xl futuristic-surface border border-sky-300/25 p-6 text-center">
        <div
          className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center border shadow-lg ${
            isP1
              ? 'bg-gradient-to-br from-rose-500 to-rose-900 border-rose-300/50 shadow-[0_0_26px_rgba(244,63,94,0.35)]'
              : 'bg-gradient-to-br from-sky-400 to-sky-900 border-sky-300/50 shadow-[0_0_26px_rgba(56,189,248,0.35)]'
          }`}
        >
          <Trophy className="w-7 h-7 text-[#FFF8EB]" />
        </div>

        <h2
          id="victory-modal-title"
          className="mt-4 font-display text-2xl font-extrabold text-[#F8FAFC] text-balance"
        >
          {winnerHeading}
        </h2>
        <p className="mt-1.5 text-sm text-[#94A3B8]">{reasonText}</p>

        {/* Match stats */}
        <div className="mt-5 grid grid-cols-3 gap-2 py-3 px-2 rounded-2xl bg-[#070E1D]/85 border border-sky-300/15">
          <div>
            <div className="text-lg font-bold font-mono-num text-[#F1F5F9]">
              {state.moveCount}
            </div>
            <div className="text-[11px] text-[#94A3B8]">Moves</div>
          </div>
          <div className="border-x border-sky-300/10">
            <div className="text-lg font-bold font-mono-num text-[#F1F5F9]">
              {state.millsFormed[winner]}
            </div>
            <div className="text-[11px] text-[#94A3B8]">Mills</div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono-num text-[#F1F5F9]">
              {state.captures[winner]}
            </div>
            <div className="text-[11px] text-[#94A3B8]">Removed</div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-[#050D1A] font-bold text-sm hover:from-sky-300 hover:to-cyan-200 active:scale-[0.99] transition-all flex items-center justify-center gap-2 whitespace-nowrap shadow-[0_6px_22px_rgba(56,189,248,0.28)]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{mode === 'ONLINE_FRIENDS' ? 'Rematch' : 'Play Again'}</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onChangeMode}
              className="min-h-[44px] rounded-xl bg-white/5 text-[#CBD5E1] font-medium text-xs sm:text-sm border border-sky-300/15 hover:bg-sky-400/10 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap px-2"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Change Mode</span>
            </button>
            <button
              type="button"
              onClick={onInspectBoard}
              className="min-h-[44px] rounded-xl bg-white/5 text-[#CBD5E1] font-medium text-xs sm:text-sm border border-sky-300/15 hover:bg-sky-400/10 transition-colors whitespace-nowrap px-2"
            >
              View Board
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
