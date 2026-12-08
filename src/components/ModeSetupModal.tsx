import React from 'react';
import { Bot, Play, Users, Wifi, X } from 'lucide-react';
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
  onClose: () => void;
}

const DIFFICULTIES: {
  value: AIDifficulty;
  label: string;
}[] = [
  { value: 'EASY', label: 'Easy' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HARD', label: 'Hard' },
];

export const ModeSetupModal: React.FC<ModeSetupModalProps> = ({
  open,
  selectedMode,
  selectedDifficulty,
  canClose,
  themeId = 'obsidian',
  onSelectMode,
  onSelectDifficulty,
  onStartComputerMatch,
  onStartTwoPlayerMatch,
  onOpenOnlineFriends,
  onClose,
}) => {
  if (!open) return null;

  const theme = APP_THEMES[themeId];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mode-setup-title"
    >
      {/* Clean open backdrop */}
      <div
        className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
        style={{ background: theme.arenaBgStyle }}
        aria-hidden="true"
      >
        <img
          src="./assets/aistudio/image_search_1796637193396_c0581327.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-20 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-[#050A14]/65" />
      </div>

      {/* Minimal Header — leaving remaining screen space clean & open */}
      <div className="w-full max-w-3xl flex items-center justify-between gap-3 mb-5 sm:mb-7 px-1">
        <div>
          <div
            className={`text-xs font-semibold uppercase tracking-wider ${theme.accentTextClass}`}
          >
            RajanTigri
          </div>
          <h2
            id="mode-setup-title"
            className="font-display text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] mt-0.5"
          >
            Choose How to Play
          </h2>
        </div>

        {canClose && (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl futuristic-surface border border-white/15 text-[#94A3B8] hover:text-white transition-colors"
            aria-label="Close mode settings"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* 3 Completely Separate Standalone Mode Boxes */}
      <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        {/* Box 1: vs Computer */}
        <div
          className={`rounded-3xl futuristic-surface border p-5 flex flex-col justify-between gap-4 transition-all ${
            selectedMode === 'VS_COMPUTER'
              ? `${theme.accentBorderClass} shadow-[0_0_28px_rgba(56,189,248,0.16)]`
              : 'border-white/15'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${theme.accentBgClass} ${theme.accentBorderClass} ${theme.accentTextClass}`}
              >
                <Bot className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-[#94A3B8]">
                1 Player
              </span>
            </div>

            <div>
              <h3 className="font-display text-lg font-extrabold text-[#F8FAFC]">
                vs Computer
              </h3>
              <p className="text-xs text-[#94A3B8] mt-1">
                Solo match against smart AI
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-1">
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
                    className={`min-h-[38px] rounded-xl border text-xs font-bold transition-all ${
                      active
                        ? `${theme.accentBorderClass} ${theme.accentBgClass} text-white`
                        : 'border-white/10 bg-[#070E1D]/80 text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {diff.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onStartComputerMatch(selectedDifficulty)}
            className={`w-full min-h-[46px] rounded-xl bg-gradient-to-r font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] ${theme.ctaButtonClass}`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Play</span>
          </button>
        </div>

        {/* Box 2: 2 Players Pass & Play */}
        <button
          type="button"
          onClick={onStartTwoPlayerMatch}
          className={`text-left rounded-3xl futuristic-surface border p-5 flex flex-col justify-between gap-4 transition-all hover:border-white/35 active:scale-[0.99] ${
            selectedMode === 'TWO_PLAYER'
              ? `${theme.accentBorderClass} shadow-[0_0_28px_rgba(56,189,248,0.16)]`
              : 'border-white/15'
          }`}
        >
          <div className="space-y-3 w-full">
            <div className="flex items-center justify-between gap-2">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${theme.accentBgClass} ${theme.accentBorderClass} ${theme.accentTextClass}`}
              >
                <Users className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-[#94A3B8]">
                Local
              </span>
            </div>

            <div>
              <h3 className="font-display text-lg font-extrabold text-[#F8FAFC]">
                2 Players
              </h3>
              <p className="text-xs text-[#94A3B8] mt-1">
                Pass &amp; Play on one phone
              </p>
            </div>
          </div>

          <div
            className={`w-full min-h-[46px] rounded-xl bg-gradient-to-r font-bold text-sm flex items-center justify-center gap-2 ${theme.ctaButtonClass}`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Play</span>
          </div>
        </button>

        {/* Box 3: Play with Your Friends Online */}
        <button
          type="button"
          onClick={onOpenOnlineFriends}
          className={`text-left rounded-3xl futuristic-surface border p-5 flex flex-col justify-between gap-4 transition-all hover:border-white/35 active:scale-[0.99] ${
            selectedMode === 'ONLINE_FRIENDS'
              ? `${theme.accentBorderClass} shadow-[0_0_28px_rgba(56,189,248,0.16)]`
              : 'border-white/15'
          }`}
        >
          <div className="space-y-3 w-full">
            <div className="flex items-center justify-between gap-2">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${theme.accentBgClass} ${theme.accentBorderClass} ${theme.accentTextClass}`}
              >
                <Wifi className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-[#94A3B8]">
                Online + Mic
              </span>
            </div>

            <div>
              <h3 className="font-display text-lg font-extrabold text-[#F8FAFC]">
                Friends Online
              </h3>
              <p className="text-xs text-[#94A3B8] mt-1">
                Request friends &amp; live voice chat
              </p>
            </div>
          </div>

          <div
            className={`w-full min-h-[46px] rounded-xl bg-gradient-to-r font-bold text-sm flex items-center justify-center gap-2 ${theme.ctaButtonClass}`}
          >
            <Wifi className="w-4 h-4" />
            <span>Open</span>
          </div>
        </button>
      </div>
    </div>
  );
};
