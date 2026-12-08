import React, { useState } from 'react';
import { Download, Globe, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { trackEvent } from '../utils/analytics';

interface EntryChoiceModalProps {
  open: boolean;
  onPlayOnline: () => void;
}

export const EntryChoiceModal: React.FC<EntryChoiceModalProps> = ({
  open,
  onPlayOnline,
}) => {
  const { isInstallable, isIOS, isGoogleApp, canShowDownload, install } =
    usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  if (!open) return null;

  const handleDownloadApp = async () => {
    trackEvent('download_app_clicked', { source: 'entry_modal' });
    if (isInstallable) {
      await install();
    } else {
      setShowInstallGuide(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-choice-title"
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
          className="w-full h-full object-cover object-center opacity-30 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060B16]/75 via-[#070E1E]/65 to-[#040710]/90" />
      </div>

      <div className="relative w-full max-w-md rounded-3xl futuristic-surface border border-sky-300/25 p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <img
            src="./pwa-192x192.png"
            alt="RajanTigri"
            className="w-14 h-14 rounded-2xl border border-sky-300/35 shadow-[0_0_20px_rgba(56,189,248,0.2)] shrink-0"
          />
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Nine Men&apos;s Morris
            </div>
            <h2
              id="entry-choice-title"
              className="font-display text-2xl font-extrabold text-[#F8FAFC] leading-tight"
            >
              RajanTigri
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              By Rajan Kumar · Free Strategy Board Game
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {/* Option 1: Download App (shown only on Google & Chrome) */}
          {canShowDownload && (
            <button
              type="button"
              onClick={handleDownloadApp}
              className="w-full text-left rounded-2xl border border-sky-400/60 bg-sky-400/14 hover:bg-sky-400/22 active:scale-[0.99] p-4 transition-all flex items-center gap-3.5 min-h-[76px] shadow-[inset_0_1px_0_rgba(186,230,253,0.2)]"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-sky-400 to-cyan-300 text-[#050C18] flex items-center justify-center shrink-0 shadow-[0_4px_14px_rgba(56,189,248,0.3)]">
                <Download className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display font-bold text-base sm:text-lg text-[#F1F5F9]">
                  1. Download App
                </div>
                <p className="text-xs sm:text-sm text-[#CBD5E1]/85 mt-0.5">
                  Install RajanTigri on your phone home screen
                </p>
              </div>
            </button>
          )}

          {/* Option 2 / Only Option: Play Online */}
          <button
            type="button"
            onClick={onPlayOnline}
            className={`w-full text-left rounded-2xl border p-4 transition-all flex items-center gap-3.5 min-h-[76px] active:scale-[0.99] ${
              canShowDownload
                ? 'border-sky-300/20 bg-[#081021]/85 hover:bg-sky-400/10 hover:border-sky-300/40'
                : 'border-sky-400/60 bg-sky-400/14 hover:bg-sky-400/22 shadow-[inset_0_1px_0_rgba(186,230,253,0.2)]'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                canShowDownload
                  ? 'bg-sky-400/12 text-sky-300 border border-sky-300/25'
                  : 'bg-gradient-to-br from-sky-400 to-cyan-300 text-[#050C18] shadow-[0_4px_14px_rgba(56,189,248,0.3)]'
              }`}
            >
              <Globe className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display font-bold text-base sm:text-lg text-[#F1F5F9]">
                {canShowDownload ? '2. Play Online' : 'Play Online'}
              </div>
              <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5">
                Play vs Computer, 2 Players, or Friends Online
              </p>
            </div>
          </button>
        </div>
      </div>

      {showInstallGuide && canShowDownload && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowInstallGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl futuristic-surface border border-sky-300/25 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[#F1F5F9]">
                Install RajanTigri App
              </h3>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#94A3B8] hover:text-white hover:bg-white/10"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {isIOS ? (
              <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
                1. Safari/Chrome me <strong>Share</strong> icon dabayein.
                <br />
                2. <strong>Add to Home Screen</strong> chunein.
              </p>
            ) : isGoogleApp ? (
              <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
                1. Browser me <strong>⋮ (3 dots)</strong> →{' '}
                <strong>Open in Chrome</strong> par tap karein.
                <br />
                2. Chrome me <strong>⋮</strong> → <strong>Install app</strong>{' '}
                ya <strong>Add to Home screen</strong> chunein.
              </p>
            ) : (
              <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
                1. Chrome ke upar right side me <strong>⋮ (3 dots menu)</strong>{' '}
                par tap karein.
                <br />
                2. <strong>Install app</strong> ya{' '}
                <strong>Add to Home screen</strong> chunein.
              </p>
            )}
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-cyan-400 text-[#07101F] font-bold text-sm hover:bg-cyan-300"
              >
                Got it
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowInstallGuide(false);
                  onPlayOnline();
                }}
                className="w-full min-h-[44px] rounded-xl bg-white/5 text-[#CBD5E1] font-medium text-sm border border-white/10 hover:bg-white/10"
              >
                Play Online Instead
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
