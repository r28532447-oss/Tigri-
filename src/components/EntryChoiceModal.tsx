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
  const { isInstallable, isIOS, install } = usePWAInstall();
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
      {/* Controller background photo */}
      <div
        className="fixed inset-0 -z-10 overflow-hidden bg-[#0B1120] pointer-events-none"
        aria-hidden="true"
      >
        <img
          src="./assets/aistudio/image_search_1796637193396_c0581327.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/35 to-black/55" />
      </div>

      <div className="relative w-full max-w-md rounded-3xl bg-[#0E1629]/88 backdrop-blur-md border border-cyan-300/20 shadow-2xl p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <img
            src="./pwa-192x192.png"
            alt="RajanTigri"
            className="w-14 h-14 rounded-2xl border border-cyan-300/30 shadow-md shrink-0"
          />
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Nine Men&apos;s Morris
            </div>
            <h2
              id="entry-choice-title"
              className="font-display text-2xl font-extrabold text-[#F1F5F9] leading-tight"
            >
              RajanTigri
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              By Rajan Kumar · Free Strategy Board Game
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {/* Option 1: Download App */}
          <button
            type="button"
            onClick={handleDownloadApp}
            className="w-full text-left rounded-2xl border border-cyan-400/60 bg-cyan-400/15 hover:bg-cyan-400/22 active:scale-[0.99] p-4 transition-all flex items-center gap-3.5 min-h-[76px]"
          >
            <div className="w-12 h-12 rounded-xl bg-cyan-400 text-[#07101F] flex items-center justify-center shrink-0 shadow-sm">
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

          {/* Option 2: Play Online */}
          <button
            type="button"
            onClick={onPlayOnline}
            className="w-full text-left rounded-2xl border border-white/15 bg-[#091020]/80 hover:bg-white/10 active:scale-[0.99] p-4 transition-all flex items-center gap-3.5 min-h-[76px]"
          >
            <div className="w-12 h-12 rounded-xl bg-white/10 text-cyan-300 border border-cyan-300/25 flex items-center justify-center shrink-0">
              <Globe className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display font-bold text-base sm:text-lg text-[#F1F5F9]">
                2. Play Online
              </div>
              <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5">
                Play right now in browser (vs Computer or 2 Players)
              </p>
            </div>
          </button>
        </div>
      </div>

      {showInstallGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowInstallGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#0E1629] border border-cyan-300/25 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[#F1F5F9]">
                Download / Install RajanTigri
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
                1. Safari me neeche <strong>Share</strong> icon dabayein.
                <br />
                2. <strong>Add to Home Screen</strong> chunein.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                <a
                  href="https://github.com/r28532447-oss/Tigri-/releases/latest/download/RajanTigri.apk"
                  download="RajanTigri.apk"
                  onClick={() =>
                    trackEvent('download_apk_clicked', {
                      source: 'entry_modal',
                    })
                  }
                  className="w-full min-h-[48px] rounded-xl bg-cyan-400 text-[#07101F] font-bold text-sm hover:bg-cyan-300 transition-colors flex items-center justify-center gap-2 px-4"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Android APK</span>
                </a>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Ya browser ke upar <strong>⋮ (3 dots)</strong> →{' '}
                  <strong>Install app / Add to Home screen</strong> dabayein.
                </p>
              </div>
            )}
            <div className="mt-4 flex flex-col gap-2">
              {isIOS && (
                <button
                  type="button"
                  onClick={() => setShowInstallGuide(false)}
                  className="w-full min-h-[44px] rounded-xl bg-cyan-400 text-[#07101F] font-bold text-sm hover:bg-cyan-300"
                >
                  OK
                </button>
              )}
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
