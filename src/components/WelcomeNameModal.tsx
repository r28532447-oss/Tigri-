import React, { useEffect, useState } from 'react';
import { UserCheck } from 'lucide-react';

interface WelcomeNameModalProps {
  open: boolean;
  defaultName: string;
  onSubmitName: (name: string) => Promise<void>;
}

export const WelcomeNameModal: React.FC<WelcomeNameModalProps> = ({
  open,
  defaultName,
  onSubmitName,
}) => {
  const [name, setName] = useState(defaultName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (defaultName && !name) {
      setName(defaultName);
    }
  }, [defaultName, name]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Aage badhne ke liye apna naam dalein.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSubmitName(trimmed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Naam save nahi ho paya.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-name-title"
    >
      <div
        className="fixed inset-0 bg-[#060B18]/88 backdrop-blur-md"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-md rounded-3xl bg-[#0E1629] border border-cyan-300/25 shadow-2xl p-6 space-y-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            RajanTigri · Welcome
          </div>
          <h2
            id="welcome-name-title"
            className="mt-1 font-display text-2xl font-extrabold text-[#F1F5F9]"
          >
            Apna Naam Dalein
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
            App kholne ke liye pehle apna naam dalein. Aapka naam friends ki
            online list me dikhega taki dost aapko khelne ki request bhej sakein.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="welcome-player-name"
              className="block text-xs font-semibold text-[#CBD5E1] mb-1.5"
            >
              Your Name
            </label>
            <input
              id="welcome-player-name"
              type="text"
              maxLength={40}
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Apna naam likhein (e.g. Rajan)"
              className="w-full min-h-[48px] rounded-xl bg-[#091020] border border-white/15 px-4 text-base text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-cyan-400"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-xl bg-cyan-400 text-[#07101F] font-bold text-sm sm:text-base hover:bg-cyan-300 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
          >
            <UserCheck className="w-4 h-4" />
            <span>{busy ? 'Saving...' : 'Continue to RajanTigri'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
