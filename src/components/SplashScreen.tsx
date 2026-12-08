import React from 'react';

export const SplashScreen: React.FC = () => {
  return (
    <div
      className="fixed inset-0 z-[100] min-h-dvh w-full flex flex-col items-center justify-center bg-[#0B1120] px-6 select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 48%, rgba(34, 211, 238, 0.2) 0%, rgba(30, 58, 138, 0.14) 44%, transparent 74%)',
      }}
    >
      <div className="animate-splash-intro flex flex-col items-center text-center">
        <div className="w-16 h-0.5 rounded-full bg-gradient-to-r from-transparent via-cyan-400 to-transparent mb-5" />
        <p className="font-display font-extrabold text-3xl sm:text-5xl tracking-[0.18em] text-[#F1F5F9] uppercase">
          RAJAN KUMAR
        </p>
        <div className="w-24 h-0.5 rounded-full bg-gradient-to-r from-transparent via-cyan-400/80 to-transparent mt-5" />
      </div>
    </div>
  );
};
