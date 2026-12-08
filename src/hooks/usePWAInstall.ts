import { useEffect, useState } from 'react';
import { trackEvent } from '../utils/analytics';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface NavigatorUABrand {
  brand: string;
  version: string;
}

interface NavigatorWithUAData extends Navigator {
  userAgentData?: {
    brands?: NavigatorUABrand[];
  };
}

function detectGoogleOrChrome(): {
  isGoogleOrChrome: boolean;
  isGoogleApp: boolean;
  isIOS: boolean;
} {
  if (typeof window === 'undefined') {
    return { isGoogleOrChrome: false, isGoogleApp: false, isIOS: false };
  }

  const nav = window.navigator as NavigatorWithUAData;
  const ua = nav.userAgent || '';
  const uaLower = ua.toLowerCase();

  const isIOS = /iphone|ipad|ipod/.test(uaLower);
  const isGoogleApp = /\bgsa\//i.test(ua) || /googleapp/i.test(uaLower);

  // Exclude known third-party / OEM / in-app browsers even if they embed Chrome tokens
  const isOtherBrowser =
    /edg\/|edga|edgios|opr\/|opera|samsungbrowser|ucbrowser|yabrowser|duckduckgo|brave|vivaldi|miuibrowser|heytapbrowser|vivobrowser|oppobrowser|realmebrowser|huaweibrowser|honor|phoenix|phx\/|qihoo|qqbrowser|mqqbrowser|baidu|sogou|aloha|puffin|kiwi|firefox|fxios|coc_coc|whale|petal|fbav|fban|instagram|micromessenger|line\/|snapchat/i.test(
      uaLower
    );

  if (isGoogleApp) {
    return { isGoogleOrChrome: true, isGoogleApp: true, isIOS };
  }

  if (isOtherBrowser) {
    return { isGoogleOrChrome: false, isGoogleApp: false, isIOS };
  }

  // Chrome on iOS
  if (/crios\//i.test(ua)) {
    return { isGoogleOrChrome: true, isGoogleApp: false, isIOS };
  }

  // Modern Chromium UA Client Hints accurately distinguish official Google Chrome
  const brands = nav.userAgentData?.brands;
  if (brands && brands.length > 0) {
    const hasGoogleChromeBrand = brands.some((b) =>
      /google chrome/i.test(b.brand)
    );
    return {
      isGoogleOrChrome: hasGoogleChromeBrand,
      isGoogleApp: false,
      isIOS,
    };
  }

  // Fallback for browsers without userAgentData: standard Chrome excluding WebView (; wv)
  const isWebView = /;\s*wv\)/i.test(ua);
  const isChromeToken = /chrome\//i.test(ua) && !isWebView;

  return {
    isGoogleOrChrome: isChromeToken,
    isGoogleApp: false,
    isIOS,
  };
}

// Capture beforeinstallprompt globally at module load so it is never missed during SplashScreen
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalIsInstalled = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  globalIsInstalled =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone ===
      true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    globalIsInstalled = true;
    globalDeferredPrompt = null;
    trackEvent('app_installed', { method: 'browser_event' });
    notifyListeners();
  });
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(globalDeferredPrompt);
  const [isInstalled, setIsInstalled] = useState(globalIsInstalled);
  const [browserInfo, setBrowserInfo] = useState(() => detectGoogleOrChrome());

  useEffect(() => {
    const sync = () => {
      setDeferredPrompt(globalDeferredPrompt);
      setIsInstalled(globalIsInstalled);
    };

    listeners.add(sync);
    sync();
    setBrowserInfo(detectGoogleOrChrome());

    return () => {
      listeners.delete(sync);
    };
  }, []);

  const install = async () => {
    if (!globalDeferredPrompt) return false;
    await globalDeferredPrompt.prompt();
    const { outcome } = await globalDeferredPrompt.userChoice;
    if (outcome === 'accepted') {
      globalIsInstalled = true;
      globalDeferredPrompt = null;
      trackEvent('app_installed', { method: 'user_accepted' });
      notifyListeners();
      return true;
    }
    return false;
  };

  const isInstallable = !!deferredPrompt;
  const canShowDownload = isInstallable || browserInfo.isGoogleOrChrome;

  return {
    isInstallable,
    isInstalled,
    isIOS: browserInfo.isIOS,
    isGoogleApp: browserInfo.isGoogleApp,
    canShowDownload,
    install,
  };
}
