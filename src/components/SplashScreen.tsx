import React from 'react';

export const SplashScreen: React.FC = () => {
  return (
    <div
      className="fixed inset-0 z-[100] min-h-dvh w-full flex flex-col items-center justify-center bg-[#060B16] px-6 select-none overflow-hidden"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 48%, rgba(56, 189, 248, 0.22) 0%, rgba(14, 116, 144, 0.1) 40%, transparent 72%), linear-gradient(rgba(148, 163, 184, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.04) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 40px 40px, 40px 40px',
      }}
    >
      <div className="animate-splash-intro relative flex flex-col items-center text-center px-8 py-7 rounded-3xl border border-sky-400/20 bg-[#0B1324]/70 backdrop-blur-md shadow-[0_24px_60px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(186,230,253,0.2)]">
        <div className="w-20 h-[2px] rounded-full bg-gradient-to-r from-transparent via-sky-400 to-transparent mb-5" />
        <p className="font-display font-extrabold text-3xl sm:text-5xl tracking-[0.2em] text-[#F8FAFC] uppercase">
          RAJAN KUMAR
        </p>
        <div className="mt-3 text-xs sm:text-sm font-medium tracking-[0.24em] text-sky-300/85 uppercase">
          RajanTigri Arena
        </div>
        <div className="w-28 h-[2px] rounded-full bg-gradient-to-r from-transparent via-sky-400/80 to-transparent mt-5" />
      </div>
    </div>
  );
};
