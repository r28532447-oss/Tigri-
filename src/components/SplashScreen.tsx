import React from 'react';

export const SplashScreen: React.FC = () => {
  return (
    <div
      className="fixed inset-0 z-50 min-h-dvh w-full flex flex-col items-center justify-center bg-[#12100e] px-6 select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 48%, rgba(245, 180, 65, 0.16) 0%, rgba(120, 72, 32, 0.08) 42%, transparent 72%)',
      }}
    >
      <div className="animate-splash-intro flex flex-col items-center text-center">
        <div className="w-14 h-0.5 rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent mb-5" />
        <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-[0.18em] text-[#F5F2EB] uppercase">
          RAJAN KUMAR
        </h1>
        <div className="w-24 h-0.5 rounded-full bg-gradient-to-r from-transparent via-amber-400/80 to-transparent mt-5" />
      </div>
    </div>
  );
};
