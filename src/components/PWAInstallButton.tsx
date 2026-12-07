import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[44px] px-2.5 sm:px-3 rounded-xl text-xs sm:text-sm font-semibold text-[#F5F2EB] bg-white/10 border border-white/15 hover:bg-white/15 active:scale-[0.98] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4" />
        <span>
          Install<span className="hidden sm:inline"> App</span>
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-semibold text-[#F5F2EB] bg-white/10 border border-white/15 hover:bg-white/15 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[#0E1629] border border-cyan-300/20 p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-lg font-bold text-[#F1F5F9]">
                Install RajanTigri
              </h3>
              <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">
                1. Tap the <strong>Share</strong> icon in Safari.<br />
                2. Tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full min-h-[44px] rounded-xl bg-cyan-400 text-[#07101F] font-semibold text-sm hover:bg-cyan-300 transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
