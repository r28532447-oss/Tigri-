import React from 'react';
import { Check, Palette, Sparkles, X } from 'lucide-react';
import {
  APP_THEMES,
  AppearanceSettings,
  AppThemeId,
  PIECE_COLORS,
  PieceColorId,
} from '../utils/appearance';

interface SettingsModalProps {
  open: boolean;
  appearance: AppearanceSettings;
  onChangeAppearance: (next: AppearanceSettings) => void;
  onClose: () => void;
}

const PIECE_COLOR_LIST = Object.values(PIECE_COLORS);
const THEME_LIST = Object.values(APP_THEMES);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  appearance,
  onChangeAppearance,
  onClose,
}) => {
  if (!open) return null;

  const activeTheme = APP_THEMES[appearance.themeId];

  const handleSelectP1Color = (colorId: PieceColorId) => {
    if (colorId === appearance.p2Color) {
      onChangeAppearance({
        ...appearance,
        p1Color: colorId,
        p2Color: appearance.p1Color,
      });
    } else {
      onChangeAppearance({
        ...appearance,
        p1Color: colorId,
      });
    }
  };

  const handleSelectP2Color = (colorId: PieceColorId) => {
    if (colorId === appearance.p1Color) {
      onChangeAppearance({
        ...appearance,
        p2Color: colorId,
        p1Color: appearance.p2Color,
      });
    } else {
      onChangeAppearance({
        ...appearance,
        p2Color: colorId,
      });
    }
  };

  const handleSelectTheme = (themeId: AppThemeId) => {
    onChangeAppearance({
      ...appearance,
      themeId,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#040812]/80 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className="relative w-full max-w-md rounded-3xl futuristic-surface border border-sky-300/25 p-5 sm:p-6 max-h-[90dvh] overflow-y-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div
              className={`text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 ${activeTheme.accentTextClass}`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Customize Arena</span>
            </div>
            <h2
              id="settings-modal-title"
              className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-[#F8FAFC]"
            >
              Gotti Colour &amp; Themes
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-1 -mt-1 flex items-center justify-center rounded-xl text-[#94A3B8] hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section 1: Player 1 Gotti Colour */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#E2E8F0]">
              Player 1 Gotti Colour (Diamond)
            </span>
            <span className="text-xs text-[#94A3B8]">
              {PIECE_COLORS[appearance.p1Color].label}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {PIECE_COLOR_LIST.map((c) => {
              const selected = appearance.p1Color === c.id;
              return (
                <button
                  key={`p1-${c.id}`}
                  type="button"
                  onClick={() => handleSelectP1Color(c.id)}
                  className={`min-h-[46px] rounded-xl border px-2.5 py-2 flex items-center gap-2 transition-all ${
                    selected
                      ? 'border-white/75 bg-white/12 text-white shadow-[0_0_14px_rgba(255,255,255,0.12)]'
                      : 'border-white/10 bg-[#070E1D]/80 text-[#CBD5E1] hover:bg-white/8'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full shrink-0 border border-white/40 flex items-center justify-center"
                    style={{
                      background: `radial-gradient(circle at 35% 30%, ${c.stopLight}, ${c.stopMid} 55%, ${c.stopDark})`,
                    }}
                  >
                    {selected && <Check className="w-3 h-3 text-white stroke-[3]" />}
                  </span>
                  <span className="text-xs font-semibold truncate">
                    {c.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 2: Player 2 / Computer Gotti Colour */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#E2E8F0]">
              Player 2 / CPU Gotti Colour (Hexagon)
            </span>
            <span className="text-xs text-[#94A3B8]">
              {PIECE_COLORS[appearance.p2Color].label}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {PIECE_COLOR_LIST.map((c) => {
              const selected = appearance.p2Color === c.id;
              return (
                <button
                  key={`p2-${c.id}`}
                  type="button"
                  onClick={() => handleSelectP2Color(c.id)}
                  className={`min-h-[46px] rounded-xl border px-2.5 py-2 flex items-center gap-2 transition-all ${
                    selected
                      ? 'border-white/75 bg-white/12 text-white shadow-[0_0_14px_rgba(255,255,255,0.12)]'
                      : 'border-white/10 bg-[#070E1D]/80 text-[#CBD5E1] hover:bg-white/8'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full shrink-0 border border-white/40 flex items-center justify-center"
                    style={{
                      background: `radial-gradient(circle at 35% 30%, ${c.stopLight}, ${c.stopMid} 55%, ${c.stopDark})`,
                    }}
                  >
                    {selected && <Check className="w-3 h-3 text-white stroke-[3]" />}
                  </span>
                  <span className="text-xs font-semibold truncate">
                    {c.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 3: Board & App Themes */}
        <div className="space-y-2.5 pt-2 border-t border-white/10">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E2E8F0]">
            <Sparkles className="w-3.5 h-3.5 text-sky-300" />
            <span>Board &amp; App Theme</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {THEME_LIST.map((theme) => {
              const selected = appearance.themeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => handleSelectTheme(theme.id)}
                  className={`min-h-[54px] rounded-xl border px-3 py-2.5 text-left flex items-center justify-between gap-2.5 transition-all ${
                    selected
                      ? 'border-white/75 bg-white/12'
                      : 'border-white/10 bg-[#070E1D]/80 hover:bg-white/8'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-7 h-7 rounded-lg shrink-0 border border-white/25 flex items-center justify-center"
                      style={{ backgroundColor: theme.previewBg }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: theme.previewAccent }}
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#F8FAFC] truncate">
                        {theme.name}
                      </div>
                      <div className="text-[11px] text-[#94A3B8] truncate">
                        {theme.subtitle}
                      </div>
                    </div>
                  </div>
                  {selected && (
                    <Check className="w-4 h-4 text-white shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className={`w-full min-h-[48px] rounded-xl bg-gradient-to-r font-bold text-sm transition-all ${activeTheme.ctaButtonClass}`}
        >
          Done
        </button>
      </div>
    </div>
  );
};
