import React from 'react';
import { RotateCcw, SlidersHorizontal, Trophy } from 'lucide-react';
import { GameMode, GameState } from '../types/game';

interface VictoryModalProps {
  state: GameState;
  mode: GameMode;
  visible: boolean;
  onInspectBoard: () => void;
  onRestart: () => void;
  onChangeMode: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  state,
  mode,
  visible,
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

  const winnerHeading =
    mode === 'VS_COMPUTER'
      ? winner === 1
        ? 'You Win!'
        : 'Computer Wins'
      : `Player ${winner} Wins`;

  const loserName =
    mode === 'VS_COMPUTER'
      ? loser === 1
        ? 'You have'
        : 'Computer has'
      : `Player ${loser} has`;

  const reasonText =
    state.winReason === 'ZERO_PIECES'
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
      <div className="w-full max-w-sm rounded-3xl bg-[#1D1B18] border border-white/15 shadow-2xl p-6 text-center">
        <div
          className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center border shadow-lg ${
            isP1
              ? 'bg-gradient-to-br from-[#EE5B48] to-[#A6291A] border-[#FCA5A5]/40'
              : 'bg-gradient-to-br from-[#4F86EE] to-[#1A3F91] border-[#93C5FD]/40'
          }`}
        >
          <Trophy className="w-7 h-7 text-[#FFF8EB]" />
        </div>

        <h2
          id="victory-modal-title"
          className="mt-4 font-display text-2xl font-extrabold text-[#F5F2EB] text-balance"
        >
          {winnerHeading}
        </h2>
        <p className="mt-1.5 text-sm text-[#B6AEA2]">{reasonText}</p>

        {/* Match stats */}
        <div className="mt-5 grid grid-cols-3 gap-2 py-3 px-2 rounded-2xl bg-black/25 border border-white/10">
          <div>
            <div className="text-lg font-bold font-mono-num text-[#F5F2EB]">
              {state.moveCount}
            </div>
            <div className="text-[11px] text-[#9E968B]">Moves</div>
          </div>
          <div className="border-x border-white/10">
            <div className="text-lg font-bold font-mono-num text-[#F5F2EB]">
              {state.millsFormed[winner]}
            </div>
            <div className="text-[11px] text-[#9E968B]">Mills</div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono-num text-[#F5F2EB]">
              {state.captures[winner]}
            </div>
            <div className="text-[11px] text-[#9E968B]">Removed</div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[48px] rounded-xl bg-amber-400 text-[#141312] font-bold text-sm hover:bg-amber-300 active:scale-[0.99] transition-all flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onChangeMode}
              className="min-h-[44px] rounded-xl bg-white/5 text-[#D6CFC3] font-medium text-xs sm:text-sm border border-white/10 hover:bg-white/10 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap px-2"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Change Mode</span>
            </button>
            <button
              type="button"
              onClick={onInspectBoard}
              className="min-h-[44px] rounded-xl bg-white/5 text-[#D6CFC3] font-medium text-xs sm:text-sm border border-white/10 hover:bg-white/10 transition-colors whitespace-nowrap px-2"
            >
              View Board
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
