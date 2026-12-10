import { useEffect } from 'react';
import { PowerOff } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from './firebase';

export default function App() {
  useEffect(() => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      // Ignore storage clear failures
    }

    void signOut(auth).catch(() => {});

    if (typeof window !== 'undefined' && 'caches' in window) {
      void window.caches
        .keys()
        .then((keys) =>
          Promise.all(keys.map((key) => window.caches.delete(key)))
        )
        .catch(() => {});
    }

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const timer = window.setTimeout(() => {
        void navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => {});
      }, 2500);
      return () => window.clearTimeout(timer);
    }
  }, []);

  return (
    <div className="min-h-dvh w-full bg-[#09090B] text-[#F4EFE6] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-md rounded-3xl border border-[#EAE1D0]/20 bg-[#121216] p-6 sm:p-8 text-center space-y-4 shadow-2xl">
        <div className="w-14 h-14 mx-auto rounded-2xl border border-red-400/30 bg-red-500/12 text-red-300 flex items-center justify-center">
          <PowerOff className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-2xl font-extrabold text-[#F4EFE6]">
            App Band Ho Chuka Hai
          </h1>
          <p className="text-sm text-[#B8B0A2] leading-relaxed">
            RajanTigri app ko owner ke dwara permanently band aur delete kar
            diya gaya hai. Ab yeh game online ya offline nahi chalega.
          </p>
        </div>

        <div className="rounded-2xl border border-[#EAE1D0]/12 bg-[#0B0B0E] px-4 py-3 text-xs text-[#C8BFA8] leading-relaxed">
          Agar aapke phone me iska icon install hai, to app icon ko press
          karke <strong className="text-[#F4EFE6]">Uninstall</strong> /{' '}
          <strong className="text-[#F4EFE6]">Remove</strong> kar dein.
        </div>
      </div>
    </div>
  );
}
