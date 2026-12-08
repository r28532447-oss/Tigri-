import React from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { OnlineVoiceControls } from '../hooks/useOnlineVoice';

interface OnlineVoiceBarProps {
  friendName: string;
  voice: OnlineVoiceControls;
}

export const OnlineVoiceBar: React.FC<OnlineVoiceBarProps> = ({
  friendName,
  voice,
}) => {
  const {
    micOn,
    micBusy,
    remoteMicOn,
    connectionStatus,
    voiceError,
    toggleMic,
  } = voice;

  const statusText = voiceError
    ? voiceError
    : micOn && remoteMicOn
      ? connectionStatus === 'connected'
        ? `Live voice on with ${friendName}`
        : `Connecting voice with ${friendName}...`
      : micOn
        ? `Your mic is ON — ${friendName} can hear you`
        : remoteMicOn
          ? `${friendName}'s mic is ON — tap Mic to talk`
          : `Tap Mic to talk live with ${friendName}`;

  return (
    <div className="rounded-xl border border-sky-300/25 futuristic-surface px-3 py-2 flex items-center justify-between gap-2.5">

      <div className="flex items-center gap-2 min-w-0">
        <div
          className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center border ${
            remoteMicOn
              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
              : 'bg-white/5 border-sky-300/15 text-[#94A3B8]'
          }`}
        >
          <Volume2 className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300/90 leading-tight">
            Live Match Mic
          </div>
          <p
            className={`text-xs truncate leading-tight mt-0.5 ${
              voiceError ? 'text-red-300' : 'text-[#E2E8F0]'
            }`}
          >
            {statusText}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={micBusy}
        onClick={() => void toggleMic()}
        className={`min-h-[40px] px-3 rounded-xl font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
          micOn
            ? 'bg-emerald-400 text-[#051812] hover:bg-emerald-300 shadow-[0_0_14px_rgba(52,211,153,0.35)]'
            : 'bg-gradient-to-r from-sky-400 to-cyan-300 text-[#050D1A] hover:from-sky-300 hover:to-cyan-200'
        } disabled:opacity-60`}
        aria-pressed={micOn}
      >
        {micOn ? (
          <>
            <Mic className="w-4 h-4" />
            <span>Mic ON</span>
          </>
        ) : (
          <>
            <MicOff className="w-4 h-4" />
            <span>Mic OFF</span>
          </>
        )}
      </button>
    </div>
  );
}
