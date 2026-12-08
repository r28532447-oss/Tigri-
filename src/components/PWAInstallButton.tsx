import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { trackEvent } from '../utils/analytics';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    trackEvent('download_app_clicked', { source: variant });
    if (isInstallable) {
      await install();
    } else {
      setShowInstallGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-[44px] rounded-xl border border-cyan-400/40 bg-cyan-400/12 text-cyan-200 font-semibold text-xs sm:text-sm hover:bg-cyan-400/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 px-3"
        >
          <Download className="w-4 h-4" />
          <span>Install RajanTigri App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="min-h-[44px] px-2.5 sm:px-3 rounded-xl text-xs sm:text-sm font-semibold text-cyan-200 bg-cyan-400/15 border border-cyan-400/40 hover:bg-cyan-400/25 active:scale-[0.98] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
          aria-label="Install RajanTigri App"
        >
          <Download className="w-4 h-4" />
          <span>
            Install<span className="hidden sm:inline"> App</span>
          </span>
        </button>
      )}

      {showInstallGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowInstallGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#0E1629] border border-cyan-300/20 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-[#F1F5F9]">
              Install RajanTigri App
            </h3>
            {isIOS ? (
              <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">
                1. Tap the <strong>Share</strong> icon in Safari.
                <br />
                2. Tap <strong>Add to Home Screen</strong>.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                <a
                  href="https://github.com/r28532447-oss/Tigri-/releases/latest/download/RajanTigri.apk"
                  download="RajanTigri.apk"
                  onClick={() =>
                    trackEvent('download_apk_clicked', { source: variant })
                  }
                  className="w-full min-h-[46px] rounded-xl bg-cyan-400 text-[#07101F] font-bold text-sm hover:bg-cyan-300 transition-colors flex items-center justify-center gap-2 px-4"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Android APK</span>
                </a>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Ya browser ke upar <strong>⋮ (3 dots menu)</strong> →{' '}
                  <strong>Install app / Add to Home screen</strong> chunein.
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-white/10 text-[#F1F5F9] font-semibold text-sm hover:bg-white/15 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
