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
    <div className="rounded-xl border border-cyan-300/25 bg-[#0E1629]/92 px-3 py-2 flex items-center justify-between gap-2.5 shadow-sm">

      <div className="flex items-center gap-2 min-w-0">
        <div
          className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center border ${
            remoteMicOn
              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
              : 'bg-white/5 border-white/10 text-[#94A3B8]'
          }`}
        >
          <Volume2 className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300/85 leading-tight">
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
            ? 'bg-emerald-400 text-[#051812] hover:bg-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.35)]'
            : 'bg-cyan-400 text-[#07101F] hover:bg-cyan-300'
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
