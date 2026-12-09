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
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isGoogleApp,
    canShowDownload,
    install,
  } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  if (isInstalled || !canShowDownload) {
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
          className="w-full min-h-[44px] rounded-xl border border-[#EAE1D0]/35 bg-[#F4EFE6]/12 text-[#F4EFE6] font-semibold text-xs sm:text-sm hover:bg-[#F4EFE6]/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 px-3"
        >
          <Download className="w-4 h-4" />
          <span>Install RajanTigri App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="min-h-[40px] sm:min-h-[42px] px-2 sm:px-3 rounded-xl text-xs sm:text-sm font-semibold text-[#F4EFE6] bg-[#F4EFE6]/12 border border-[#EAE1D0]/30 hover:bg-[#F4EFE6]/20 active:scale-[0.98] transition-all flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
          aria-label="Install RajanTigri App"
        >
          <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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
            className="w-full max-w-sm rounded-2xl futuristic-surface border border-[#EAE1D0]/25 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-[#F4EFE6]">
              Install RajanTigri App
            </h3>
            {isIOS ? (
              <p className="mt-2 text-sm text-[#B8B0A2] leading-relaxed">
                1. Tap the <strong>Share</strong> icon.
                <br />
                2. Tap <strong>Add to Home Screen</strong>.
              </p>
            ) : isGoogleApp ? (
              <p className="mt-2 text-sm text-[#B8B0A2] leading-relaxed">
                1. Browser me <strong>⋮ (3 dots)</strong> →{' '}
                <strong>Open in Chrome</strong> par tap karein.
                <br />
                2. Chrome me <strong>⋮</strong> → <strong>Install app</strong>{' '}
                ya <strong>Add to Home screen</strong> chunein.
              </p>
            ) : (
              <p className="mt-2 text-sm text-[#B8B0A2] leading-relaxed">
                1. Chrome ke upar right side me{' '}
                <strong>⋮ (3 dots menu)</strong> par tap karein.
                <br />
                2. <strong>Install app</strong> ya{' '}
                <strong>Add to Home screen</strong> chunein.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#F6F1E7] to-[#E5DAC5] text-[#111114] font-bold text-sm hover:from-[#FAF7F0] hover:to-[#EDE4D2] transition-all"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
