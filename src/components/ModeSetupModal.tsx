import React from 'react';
import { Bot, Play, Users, Wifi, X } from 'lucide-react';
import { AIDifficulty, GameMode } from '../types/game';
import { PWAInstallButton } from './PWAInstallButton';

interface ModeSetupModalProps {
  open: boolean;
  selectedMode: GameMode;
  selectedDifficulty: AIDifficulty;
  canClose: boolean;
  onSelectMode: (mode: GameMode) => void;
  onSelectDifficulty: (difficulty: AIDifficulty) => void;
  onStartGame: () => void;
  onOpenOnlineFriends: () => void;
  onClose: () => void;
}

const DIFFICULTIES: {
  value: AIDifficulty;
  label: string;
  hint: string;
}[] = [
  { value: 'EASY', label: 'Easy', hint: 'Relaxed' },
  { value: 'MEDIUM', label: 'Medium', hint: 'Balanced' },
  { value: 'HARD', label: 'Hard', hint: 'Smart' },
];

export const ModeSetupModal: React.FC<ModeSetupModalProps> = ({
  open,
  selectedMode,
  selectedDifficulty,
  canClose,
  onSelectMode,
  onSelectDifficulty,
  onStartGame,
  onOpenOnlineFriends,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mode-setup-title"
    >
      {/* Futuristic backdrop with subtle game visual */}
      <div
        className="fixed inset-0 -z-10 overflow-hidden futuristic-arena-bg pointer-events-none"
        aria-hidden="true"
      >
        <img
          src="./assets/aistudio/image_search_1796637193396_c0581327.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-25 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060B16]/80 via-[#070E1E]/70 to-[#040710]/92" />
      </div>

      <div className="relative w-full max-w-md rounded-3xl futuristic-surface border border-sky-300/25 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              RajanTigri · Nine Men&apos;s Morris
            </div>
            <h2
              id="mode-setup-title"
              className="mt-1 font-display text-2xl font-extrabold text-[#F8FAFC]"
            >
              Choose How to Play
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
              Play vs Computer, pass &amp; play locally, or invite a friend online.
            </p>
          </div>
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] -mr-1 -mt-1 flex items-center justify-center rounded-xl text-[#94A3B8] hover:text-white hover:bg-sky-400/10 transition-colors"
              aria-label="Close mode settings"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Mode Options */}
        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={() => onSelectMode('VS_COMPUTER')}
            className={`w-full text-left rounded-2xl border p-3.5 sm:p-4 transition-all flex items-center gap-3.5 min-h-[68px] ${
              selectedMode === 'VS_COMPUTER'
                ? 'border-sky-400/80 bg-sky-400/14 shadow-[0_0_20px_rgba(56,189,248,0.14),inset_0_1px_0_rgba(186,230,253,0.2)]'
                : 'border-sky-300/15 bg-[#070E1D]/80 hover:bg-sky-400/8'
            }`}
          >
            <div
              className={`w-11 h-11 rounded-xl shrink-0 flex items-center justify-center border ${
                selectedMode === 'VS_COMPUTER'
                  ? 'bg-gradient-to-br from-sky-400 to-cyan-300 text-[#050C18] border-sky-300'
                  : 'bg-white/5 text-[#CBD5E1] border-white/10'
              }`}
            >
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-base text-[#F1F5F9]">
                  1 Player · vs Computer
                </span>
                <span
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selectedMode === 'VS_COMPUTER'
                      ? 'border-sky-400'
                      : 'border-white/30'
                  }`}
                >
                  {selectedMode === 'VS_COMPUTER' && (
                    <span className="w-2 h-2 rounded-full bg-sky-400" />
                  )}
                </span>
              </div>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Play solo — you (Ruby) vs Computer (Sapphire).
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectMode('TWO_PLAYER')}
            className={`w-full text-left rounded-2xl border p-3.5 sm:p-4 transition-all flex items-center gap-3.5 min-h-[68px] ${
              selectedMode === 'TWO_PLAYER'
                ? 'border-sky-400/80 bg-sky-400/14 shadow-[0_0_20px_rgba(56,189,248,0.14),inset_0_1px_0_rgba(186,230,253,0.2)]'
                : 'border-sky-300/15 bg-[#070E1D]/80 hover:bg-sky-400/8'
            }`}
          >
            <div
              className={`w-11 h-11 rounded-xl shrink-0 flex items-center justify-center border ${
                selectedMode === 'TWO_PLAYER'
                  ? 'bg-gradient-to-br from-sky-400 to-cyan-300 text-[#050C18] border-sky-300'
                  : 'bg-white/5 text-[#CBD5E1] border-white/10'
              }`}
            >
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-base text-[#F1F5F9]">
                  2 Players · Pass &amp; Play
                </span>
                <span
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selectedMode === 'TWO_PLAYER'
                      ? 'border-sky-400'
                      : 'border-white/30'
                  }`}
                >
                  {selectedMode === 'TWO_PLAYER' && (
                    <span className="w-2 h-2 rounded-full bg-sky-400" />
                  )}
                </span>
              </div>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Take turns with a friend on the same phone.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenOnlineFriends}
            className={`w-full text-left rounded-2xl border p-3.5 sm:p-4 transition-all flex items-center gap-3.5 min-h-[68px] ${
              selectedMode === 'ONLINE_FRIENDS'
                ? 'border-sky-400/80 bg-sky-400/14 shadow-[0_0_20px_rgba(56,189,248,0.14),inset_0_1px_0_rgba(186,230,253,0.2)]'
                : 'border-sky-300/15 bg-[#070E1D]/80 hover:bg-sky-400/10 hover:border-sky-400/50'
            }`}
          >
            <div
              className={`w-11 h-11 rounded-xl shrink-0 flex items-center justify-center border ${
                selectedMode === 'ONLINE_FRIENDS'
                  ? 'bg-gradient-to-br from-sky-400 to-cyan-300 text-[#050C18] border-sky-300'
                  : 'bg-sky-400/15 text-sky-300 border-sky-400/35'
              }`}
            >
              <Wifi className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-base text-[#F1F5F9]">
                  Play with Your Friends Online
                </span>
                <span className="text-[11px] font-bold text-sky-300 whitespace-nowrap shrink-0">
                  Open →
                </span>
              </div>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Seedhe doston ko dekhein, request bhejein aur mic par baat karein.
              </p>
            </div>
          </button>
        </div>

        {/* Computer Difficulty Selector */}
        {selectedMode === 'VS_COMPUTER' && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <div className="text-xs font-semibold text-[#CBD5E1] mb-2">
              Computer Difficulty
            </div>
            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTIES.map((diff) => {
                const active = selectedDifficulty === diff.value;
                return (
                  <button
                    key={diff.value}
                    type="button"
                    onClick={() => onSelectDifficulty(diff.value)}
                    className={`min-h-[48px] rounded-xl border px-2 py-1.5 text-center transition-all ${
                      active
                        ? 'border-sky-400 bg-sky-400/20 text-sky-200 shadow-[inset_0_1px_0_rgba(186,230,253,0.2)]'
                        : 'border-sky-300/15 bg-[#070E1D]/80 text-[#94A3B8] hover:text-white hover:bg-sky-400/10'
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-bold leading-tight">
                      {diff.label}
                    </div>
                    <div className="text-[11px] opacity-75 leading-tight mt-0.5">
                      {diff.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onStartGame}
            className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-[#050D1A] font-bold text-sm sm:text-base hover:from-sky-300 hover:to-cyan-200 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-[0_6px_22px_rgba(56,189,248,0.28)]"
          >
            {selectedMode === 'ONLINE_FRIENDS' ? (
              <>
                <Wifi className="w-4 h-4" />
                <span>Open Friends Lobby</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Start Match</span>
              </>
            )}
          </button>

          <PWAInstallButton variant="card" />
        </div>
      </div>
    </div>
  );
};
