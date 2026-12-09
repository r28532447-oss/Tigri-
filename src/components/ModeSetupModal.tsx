import React from 'react';
import { ArrowLeft, Bot, Play, Settings, Users, Wifi } from 'lucide-react';
import { AIDifficulty, GameMode } from '../types/game';
import { APP_THEMES, AppThemeId } from '../utils/appearance';

interface ModeSetupModalProps {
  open: boolean;
  selectedMode: GameMode;
  selectedDifficulty: AIDifficulty;
  canClose: boolean;
  themeId?: AppThemeId;
  onSelectMode: (mode: GameMode) => void;
  onSelectDifficulty: (difficulty: AIDifficulty) => void;
  onStartComputerMatch: (difficulty: AIDifficulty) => void;
  onStartTwoPlayerMatch: () => void;
  onOpenOnlineFriends: () => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

const DIFFICULTIES: {
  value: AIDifficulty;
  shortLabel: string;
}[] = [
  { value: 'EASY', shortLabel: 'Easy' },
  { value: 'MEDIUM', shortLabel: 'Med' },
  { value: 'HARD', shortLabel: 'Hard' },
];

export const ModeSetupModal: React.FC<ModeSetupModalProps> = ({
  open,
  selectedMode,
  selectedDifficulty,
  canClose,
  themeId = 'classic',
  onSelectMode,
  onSelectDifficulty,
  onStartComputerMatch,
  onStartTwoPlayerMatch,
  onOpenOnlineFriends,
  onOpenSettings,
  onClose,
}) => {
  if (!open) return null;

  const theme = APP_THEMES[themeId];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mode-setup-title"
    >
      {/* Clean Black & Cream / Theme Open Arena Backdrop */}
      <div
        className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
        style={{ background: theme.arenaBgStyle }}
        aria-hidden="true"
      >
        <img
          src="./assets/aistudio/image_search_1796637193396_c0581327.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-15 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-[#08080A]/65" />
      </div>

      {/* Top Row: Optional Back on left, Setting exclusively in Top-Right Corner */}
      <div className="w-full max-w-xl mx-auto flex items-center justify-between pt-1">
        <div>
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-3 rounded-xl border border-[#EAE1D0]/20 bg-[#141418]/90 text-xs font-semibold text-[#F4EFE6] hover:bg-[#1E1E24] transition-colors flex items-center gap-1.5"
              aria-label="Back to match"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="min-h-[48px] px-3.5 py-2 rounded-2xl border border-[#EAE1D0]/25 bg-[#141418]/92 text-[#F4EFE6] hover:bg-[#1E1E24] transition-colors flex flex-col items-center justify-center gap-0.5 shadow-lg"
          aria-label="Setting"
        >
          <Settings className="w-5 h-5" />
          <span className="text-[11px] font-semibold tracking-wide leading-none">
            Setting
          </span>
        </button>
      </div>

      {/* Centered Content Area with generous empty space around it */}
      <div className="flex-1 w-full max-w-lg mx-auto flex flex-col items-center justify-center py-6">
        <h2
          id="mode-setup-title"
          className="font-display text-2xl sm:text-3xl font-extrabold text-[#F4EFE6] text-center tracking-tight mb-7 sm:mb-9"
        >
          Choose How to Play
        </h2>

        {/* Row 1: Two Separate Side-by-Side Boxes (Com | Normal) */}
        <div className="w-full grid grid-cols-2 gap-3.5 sm:gap-5">
          {/* Box 1: Com (vs Computer) */}
          <div
            className={`rounded-2xl futuristic-surface border p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-all ${
              selectedMode === 'VS_COMPUTER'
                ? 'border-[#EAE1D0]/55 shadow-[0_12px_32px_rgba(0,0,0,0.5)]'
                : 'border-[#EAE1D0]/22'
            }`}
          >
            <div className="flex flex-col items-center text-center gap-2">
              <div className="w-11 h-11 rounded-xl border border-[#EAE1D0]/25 bg-[#1D1D22] text-[#F4EFE6] flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div className="font-display text-sm sm:text-lg font-extrabold text-[#F4EFE6] leading-snug">
                Play with Computer
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {DIFFICULTIES.map((diff) => {
                const active = selectedDifficulty === diff.value;
                return (
                  <button
                    key={diff.value}
                    type="button"
                    onClick={() => {
                      onSelectMode('VS_COMPUTER');
                      onSelectDifficulty(diff.value);
                    }}
                    className={`min-h-[32px] rounded-lg border text-[11px] font-bold transition-all ${
                      active
                        ? 'border-[#EAE1D0] bg-[#F4EFE6] text-[#111114]'
                        : 'border-[#EAE1D0]/15 bg-[#0D0D10] text-[#B8B0A2] hover:text-[#F4EFE6]'
                    }`}
                  >
                    {diff.shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onStartComputerMatch(selectedDifficulty)}
              className={`w-full min-h-[42px] rounded-xl bg-gradient-to-r font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${theme.ctaButtonClass}`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play</span>
            </button>
          </div>

          {/* Box 2: Normal (2 Players Pass & Play) */}
          <button
            type="button"
            onClick={onStartTwoPlayerMatch}
            className={`rounded-2xl futuristic-surface border p-4 sm:p-5 flex flex-col justify-between items-center text-center gap-3.5 transition-all hover:border-[#EAE1D0]/55 active:scale-[0.98] ${
              selectedMode === 'TWO_PLAYER'
                ? 'border-[#EAE1D0]/55 shadow-[0_12px_32px_rgba(0,0,0,0.5)]'
                : 'border-[#EAE1D0]/22'
            }`}
          >
            <div className="flex flex-col items-center text-center gap-2 pt-1">
              <div className="w-11 h-11 rounded-xl border border-[#EAE1D0]/25 bg-[#1D1D22] text-[#F4EFE6] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div className="font-display text-lg sm:text-xl font-extrabold text-[#F4EFE6]">
                Normal
              </div>
              <span className="text-[11px] text-[#B8B0A2]">2 Players</span>
            </div>

            <div
              className={`w-full min-h-[42px] rounded-xl bg-gradient-to-r font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 ${theme.ctaButtonClass}`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play</span>
            </div>
          </button>
        </div>

        {/* Row 2: One Centered Standalone Box (Online) */}
        <div className="w-full flex justify-center mt-4 sm:mt-5">
          <button
            type="button"
            onClick={onOpenOnlineFriends}
            className={`w-[78%] sm:w-[56%] rounded-2xl futuristic-surface border p-4 sm:p-5 flex flex-col items-center text-center gap-3 transition-all hover:border-[#EAE1D0]/55 active:scale-[0.98] ${
              selectedMode === 'ONLINE_FRIENDS'
                ? 'border-[#EAE1D0]/55 shadow-[0_12px_32px_rgba(0,0,0,0.5)]'
                : 'border-[#EAE1D0]/22'
            }`}
          >
            <div className="w-11 h-11 rounded-xl border border-[#EAE1D0]/25 bg-[#1D1D22] text-[#F4EFE6] flex items-center justify-center">
              <Wifi className="w-5 h-5" />
            </div>
            <div className="font-display text-sm sm:text-lg font-extrabold text-[#F4EFE6] leading-snug">
              Play with Your Friends Online
            </div>
            <div
              className={`w-full min-h-[40px] rounded-xl bg-gradient-to-r font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 ${theme.ctaButtonClass}`}
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>Play</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
