import React from 'react';
import { RotateCcw, SlidersHorizontal, Trophy } from 'lucide-react';
import { GameMode, GameState } from '../types/game';
import {
  APP_THEMES,
  AppearanceSettings,
  DEFAULT_APPEARANCE,
  PIECE_COLORS,
} from '../utils/appearance';

interface VictoryModalProps {
  state: GameState;
  mode: GameMode;
  visible: boolean;
  player1Label?: string;
  player2Label?: string;
  localOnlinePlayer?: 1 | 2 | null;
  appearance?: AppearanceSettings;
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
  appearance = DEFAULT_APPEARANCE,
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
  const winnerSpec =
    PIECE_COLORS[isP1 ? appearance.p1Color : appearance.p2Color];
  const theme = APP_THEMES[appearance.themeId];

  const winnerName = winner === 1 ? player1Label : player2Label;
  const loserDisplay = loser === 1 ? player1Label : player2Label;

  const winnerHeading =
    mode === 'VS_COMPUTER'
      ? winner === 1
        ? 'You Win!'
        : 'Computer Wins'
      : mode === 'ONLINE_FRIENDS' && localOnlinePlayer
        ? winner === localOnlinePlayer
          ? 'You Win!'
          : `${winnerName} Wins`
        : `Player ${winner} Wins`;

  const loserName =
    mode === 'VS_COMPUTER'
      ? loser === 1
        ? 'You have'
        : 'Computer has'
      : mode === 'ONLINE_FRIENDS'
        ? loser === localOnlinePlayer
          ? 'You have'
          : `${loserDisplay} has`
        : `Player ${loser} has`;

  const reasonText =
    state.winReason === 'OPPONENT_LEFT'
      ? `${loserDisplay} left the match.`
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
      <div className="w-full max-w-sm rounded-3xl futuristic-surface border border-[#EAE1D0]/25 p-6 text-center">
        <div
          className="w-16 h-16 mx-auto rounded-full flex items-center justify-center border border-white/40 shadow-lg"
          style={{
            background: `radial-gradient(circle at 35% 30%, ${winnerSpec.stopLight}, ${winnerSpec.stopMid} 55%, ${winnerSpec.stopDark})`,
          }}
        >
          <Trophy className="w-7 h-7 text-[#FFF8EB]" />
        </div>

        <h2
          id="victory-modal-title"
          className="mt-4 font-display text-2xl font-extrabold text-[#F4EFE6] text-balance"
        >
          {winnerHeading}
        </h2>
        <p className="mt-1.5 text-sm text-[#B8B0A2]">{reasonText}</p>

        {/* Match stats */}
        <div className="mt-5 grid grid-cols-3 gap-2 py-3 px-2 rounded-2xl bg-[#0C0C0F]/90 border border-[#EAE1D0]/15">
          <div>
            <div className="text-lg font-bold font-mono-num text-[#F4EFE6]">
              {state.moveCount}
            </div>
            <div className="text-[11px] text-[#B8B0A2]">Moves</div>
          </div>
          <div className="border-x border-[#EAE1D0]/12">
            <div className="text-lg font-bold font-mono-num text-[#F4EFE6]">
              {state.millsFormed[winner]}
            </div>
            <div className="text-[11px] text-[#B8B0A2]">Mills</div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono-num text-[#F4EFE6]">
              {state.captures[winner]}
            </div>
            <div className="text-[11px] text-[#B8B0A2]">Removed</div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className={`w-full min-h-[48px] rounded-xl bg-gradient-to-r font-bold text-sm active:scale-[0.99] transition-all flex items-center justify-center gap-2 whitespace-nowrap ${theme.ctaButtonClass}`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>
              {mode === 'ONLINE_FRIENDS' ? 'Rematch' : 'Play Again'}
            </span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onChangeMode}
              className="min-h-[44px] rounded-xl bg-[#1A1A20] text-[#F4EFE6] font-medium text-xs sm:text-sm border border-[#EAE1D0]/18 hover:bg-[#24242C] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap px-2"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Change Mode</span>
            </button>
            <button
              type="button"
              onClick={onInspectBoard}
              className="min-h-[44px] rounded-xl bg-[#1A1A20] text-[#F4EFE6] font-medium text-xs sm:text-sm border border-[#EAE1D0]/18 hover:bg-[#24242C] transition-colors whitespace-nowrap px-2"
            >
              View Board
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
