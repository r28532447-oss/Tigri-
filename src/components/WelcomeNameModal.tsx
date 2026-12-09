import React, { useEffect, useState } from 'react';
import { ArrowRight, Loader2, ShieldCheck, UserCheck } from 'lucide-react';

interface WelcomeNameModalProps {
  open: boolean;
  defaultName?: string;
  onSubmitName: (name: string) => Promise<void>;
  onSignInWithGoogle: (preferredName: string) => Promise<void>;
}

export const WelcomeNameModal: React.FC<WelcomeNameModalProps> = ({
  open,
  defaultName = '',
  onSubmitName,
  onSignInWithGoogle,
}) => {
  const [name, setName] = useState(defaultName);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsGoogleVerify, setNeedsGoogleVerify] = useState(false);

  useEffect(() => {
    if (open && defaultName && !name) {
      setName(defaultName);
    }
  }, [open, defaultName, name]);

  if (!open) return null;

  const trimmed = name.trim();
  const isValid = trimmed.length >= 2 && trimmed.length <= 40;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || submitting || googleBusy) {
      if (!isValid) {
        setError('Kam se kam 2 letters ka naam likhein.');
      }
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmitName(trimmed);
      setNeedsGoogleVerify(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('operation-not-allowed') ||
        msg.includes('admin-restricted-operation') ||
        msg.includes('ANONYMOUS_DISABLED')
      ) {
        setNeedsGoogleVerify(true);
        setError(
          'Online login ke liye neeche Google verify par tap karein (aapka likha hua naam hi use hoga).'
        );
      } else {
        setError(msg || 'Login karne me dikkat aayi — dobara try karein.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleContinue = async () => {
    if (!isValid || submitting || googleBusy) {
      if (!isValid) {
        setError('Pehle kam se kam 2 letters ka apna naam likhein.');
      }
      return;
    }

    setError(null);
    setGoogleBusy(true);
    try {
      await onSignInWithGoogle(trimmed);
      setNeedsGoogleVerify(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg || 'Google login complete nahi hua — dobara try karein.');
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-name-title"
    >
      {/* Matte Black & Warm Cream Backdrop */}
      <div
        className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(244, 239, 230, 0.08) 0%, rgba(244, 239, 230, 0.02) 45%, transparent 72%), linear-gradient(180deg, #121215 0%, #0A0A0D 60%, #060608 100%)',
        }}
        aria-hidden="true"
      >
        <img
          src="./assets/aistudio/image_search_1796637193396_c0581327.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-15 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-[#08080A]/75" />
      </div>

      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl futuristic-surface border border-[#EAE1D0]/25 p-5 sm:p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center gap-3.5">
          <img
            src="./pwa-192x192.png"
            alt="RajanTigri"
            className="w-14 h-14 rounded-2xl border border-[#EAE1D0]/30 shadow-lg shrink-0"
          />
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#C8BFA8]">
              Player Login Required
            </div>
            <h2
              id="welcome-name-title"
              className="font-display text-2xl font-extrabold text-[#F4EFE6] leading-tight"
            >
              RajanTigri
            </h2>
            <p className="text-xs text-[#B8B0A2] mt-0.5">
              Khelne ke liye apna naam daal kar login karein
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="compulsory-player-name"
            className="block text-xs font-semibold text-[#EAE1D0]"
          >
            Your Name (Compulsory)
          </label>
          <div className="relative">
            <UserCheck className="w-4 h-4 text-[#B8B0A2] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="compulsory-player-name"
              type="text"
              required
              autoFocus
              maxLength={40}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Apna naam likhein (e.g. Rajan)"
              className="w-full min-h-[48px] pl-10 pr-4 rounded-xl border border-[#EAE1D0]/25 bg-[#0D0D10] text-sm font-medium text-[#F4EFE6] placeholder:text-[#787166] focus:outline-none focus:border-[#EAE1D0]/60"
            />
          </div>
          <p className="text-[11px] text-[#9E9689]">
            Yahi naam aapke doston ko online lobby me dikhai dega.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 leading-relaxed">
            {error}
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="submit"
            disabled={submitting || googleBusy}
            className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#F6F1E7] to-[#E5DAC5] text-[#111114] font-bold text-sm hover:from-[#FAF7F0] hover:to-[#EDE4D2] active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Logging in...</span>
              </>
            ) : (
              <>
                <span>Login &amp; Play</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          {needsGoogleVerify && (
            <button
              type="button"
              onClick={handleGoogleContinue}
              disabled={submitting || googleBusy}
              className="w-full min-h-[46px] rounded-xl border border-[#EAE1D0]/30 bg-[#1B1B20] text-[#F4EFE6] font-semibold text-sm hover:bg-[#24242B] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {googleBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span>Continue with Google (Name: {trimmed || 'Player'})</span>
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
