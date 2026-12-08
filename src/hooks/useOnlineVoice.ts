import { useCallback, useEffect, useRef, useState } from 'react';
import {
  OnlineMatchDoc,
  VoiceSessionState,
  sendIceCandidate,
  subscribeIceCandidates,
  subscribeVoiceState,
  upsertVoiceState,
} from '../services/onlineFriends';

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export interface OnlineVoiceControls {
  micOn: boolean;
  micBusy: boolean;
  remoteMicOn: boolean;
  connectionStatus: 'idle' | 'connecting' | 'connected' | 'error';
  voiceError: string | null;
  remoteAudioRef: React.RefObject<HTMLAudioElement | null>;
  toggleMic: () => Promise<void>;
}

export function useOnlineVoice(
  match: OnlineMatchDoc | null,
  myUid: string | null
): OnlineVoiceControls {
  const [micOn, setMicOn] = useState(false);
  const [micBusy, setMicBusy] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceSessionState | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<
    'idle' | 'connecting' | 'connected' | 'error'
  >('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const audioTransceiverRef = useRef<RTCRtpTransceiver | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const lastOfferAppliedRef = useRef<string>('');
  const lastAnswerAppliedRef = useRef<string>('');
  const micOnRef = useRef(false);

  const matchId = match?.id ?? null;
  const isPlayer1 = Boolean(match && myUid && match.player1Uid === myUid);
  const isOfferer = isPlayer1;
  const remoteMicOn = Boolean(
    voiceState && (isPlayer1 ? voiceState.p2MicOn : voiceState.p1MicOn)
  );

  const cleanupPeer = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    audioTransceiverRef.current = null;
    pendingIceRef.current = [];
    lastOfferAppliedRef.current = '';
    lastAnswerAppliedRef.current = '';
    micOnRef.current = false;
    setMicOn(false);
    setConnectionStatus('idle');
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }
  }, []);

  const ensurePeerConnection = useCallback(
    (activeMatchId: string, uid: string): RTCPeerConnection => {
      if (pcRef.current) return pcRef.current;

      const pc = new RTCPeerConnection(RTC_CONFIG);

      if (isOfferer) {
        audioTransceiverRef.current = pc.addTransceiver('audio', {
          direction: 'sendrecv',
        });
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          void sendIceCandidate(activeMatchId, uid, event.candidate.toJSON());
        }
      };

      pc.ontrack = (event) => {
        const stream = event.streams[0] || new MediaStream([event.track]);
        const audioEl = remoteAudioRef.current;
        if (audioEl) {
          audioEl.srcObject = stream;
          void audioEl.play().catch(() => {
            // Browser may wait for user tap if autoplay blocked
          });
        }
      };

      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        if (state === 'connected') {
          setConnectionStatus('connected');
          setVoiceError(null);
        } else if (state === 'connecting' || state === 'new') {
          setConnectionStatus('connecting');
        } else if (state === 'failed') {
          setConnectionStatus('error');
        }
      };

      pcRef.current = pc;
      return pc;
    },
    [isOfferer]
  );

  const flushPendingIce = useCallback(async (pc: RTCPeerConnection) => {
    if (!pc.remoteDescription) return;
    const queued = [...pendingIceRef.current];
    pendingIceRef.current = [];
    for (const c of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(c));
      } catch {
        // Ignore stale candidate
      }
    }
  }, []);

  // Subscribe to voice state & ICE candidates whenever inside an online match
  useEffect(() => {
    if (!matchId || !myUid) {
      cleanupPeer();
      setVoiceState(null);
      return;
    }

    const unsubVoice = subscribeVoiceState(matchId, (state) => {
      setVoiceState(state);
    });

    const unsubIce = subscribeIceCandidates(matchId, myUid, (docData) => {
      const pc = pcRef.current;
      const init: RTCIceCandidateInit = {
        candidate: docData.candidate,
        sdpMid: docData.sdpMid || undefined,
        sdpMLineIndex: docData.sdpMLineIndex,
      };
      if (pc && pc.remoteDescription) {
        void pc.addIceCandidate(new RTCIceCandidate(init)).catch(() => {});
      } else {
        pendingIceRef.current.push(init);
      }
    });

    return () => {
      unsubVoice();
      unsubIce();
      cleanupPeer();
    };
  }, [matchId, myUid, cleanupPeer]);

  // Coordinate WebRTC offer/answer handshake reactively when voiceState updates
  useEffect(() => {
    if (!matchId || !myUid || !voiceState) return;

    const anyMicActive = voiceState.p1MicOn || voiceState.p2MicOn || micOn;
    if (!anyMicActive && !voiceState.offerSdp) return;

    const runSignaling = async () => {
      try {
        if (isOfferer) {
          // Player 1 creates offer once either participant turns mic on and no offer exists yet
          if (
            (micOn || voiceState.p2MicOn) &&
            !voiceState.offerSdp &&
            pcRef.current?.signalingState !== 'have-local-offer'
          ) {
            setConnectionStatus('connecting');
            const pc = ensurePeerConnection(matchId, myUid);
            const localTrack = localStreamRef.current?.getAudioTracks()[0] ?? null;
            if (audioTransceiverRef.current && localTrack) {
              await audioTransceiverRef.current.sender.replaceTrack(localTrack);
            }
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            lastOfferAppliedRef.current = offer.sdp || '';
            await upsertVoiceState(matchId, {
              offerBy: myUid,
              offerSdp: offer.sdp || '',
            });
          }

          // Player 1 applies incoming answer from Player 2
          if (
            voiceState.answerSdp &&
            voiceState.answerBy !== myUid &&
            voiceState.answerSdp !== lastAnswerAppliedRef.current &&
            pcRef.current
          ) {
            lastAnswerAppliedRef.current = voiceState.answerSdp;
            await pcRef.current.setRemoteDescription({
              type: 'answer',
              sdp: voiceState.answerSdp,
            });
            await flushPendingIce(pcRef.current);
          }
        } else {
          // Player 2 applies offer from Player 1 and posts answer
          if (
            voiceState.offerSdp &&
            voiceState.offerBy !== myUid &&
            voiceState.offerSdp !== lastOfferAppliedRef.current
          ) {
            setConnectionStatus('connecting');
            lastOfferAppliedRef.current = voiceState.offerSdp;
            const pc = ensurePeerConnection(matchId, myUid);
            await pc.setRemoteDescription({
              type: 'offer',
              sdp: voiceState.offerSdp,
            });

            const transceiver = pc.getTransceivers()[0];
            if (transceiver) {
              transceiver.direction = 'sendrecv';
              audioTransceiverRef.current = transceiver;
              const localTrack =
                localStreamRef.current?.getAudioTracks()[0] ?? null;
              if (localTrack) {
                await transceiver.sender.replaceTrack(localTrack);
              }
            }

            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await flushPendingIce(pc);
            await upsertVoiceState(matchId, {
              answerBy: myUid,
              answerSdp: answer.sdp || '',
            });
          }
        }
      } catch (err) {
        console.error('Voice signaling error:', err);
        setVoiceError('Mic connect karne me samasya aayi. Dobara try karein.');
        setConnectionStatus('error');
      }
    };

    void runSignaling();
  }, [
    matchId,
    myUid,
    voiceState,
    micOn,
    isOfferer,
    ensurePeerConnection,
    flushPendingIce,
  ]);

  const toggleMic = useCallback(async () => {
    if (!matchId || !myUid || micBusy) return;
    setVoiceError(null);
    setMicBusy(true);

    try {
      // Unlock remote playback element on direct user tap
      if (remoteAudioRef.current && remoteAudioRef.current.srcObject) {
        void remoteAudioRef.current.play().catch(() => {});
      }

      if (micOnRef.current) {
        // Turn Mic OFF cleanly and release hardware microphone
        if (audioTransceiverRef.current) {
          await audioTransceiverRef.current.sender.replaceTrack(null);
        }
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach((t) => t.stop());
          localStreamRef.current = null;
        }
        micOnRef.current = false;
        setMicOn(false);
        await upsertVoiceState(
          matchId,
          isPlayer1 ? { p1MicOn: false } : { p2MicOn: false }
        );
      } else {
        // Turn Mic ON with echo cancellation for clean speakerphone play
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Aapka browser microphone support nahi karta.');
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });

        localStreamRef.current = stream;
        const audioTrack = stream.getAudioTracks()[0];
        const pc = ensurePeerConnection(matchId, myUid);
        const transceiver =
          audioTransceiverRef.current || pc.getTransceivers()[0] || null;

        if (transceiver && audioTrack) {
          transceiver.direction = 'sendrecv';
          audioTransceiverRef.current = transceiver;
          await transceiver.sender.replaceTrack(audioTrack);
        }

        micOnRef.current = true;
        setMicOn(true);
        if (connectionStatus === 'idle') {
          setConnectionStatus('connecting');
        }

        await upsertVoiceState(
          matchId,
          isPlayer1 ? { p1MicOn: true } : { p2MicOn: true }
        );
      }
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setVoiceError('Microphone permission allow karein tabhi baat ho payegi.');
      } else {
        setVoiceError(
          err instanceof Error
            ? err.message
            : 'Microphone start nahi ho paya.'
        );
      }
    } finally {
      setMicBusy(false);
    }
  }, [matchId, myUid, micBusy, isPlayer1, ensurePeerConnection, connectionStatus]);

  return {
    micOn,
    micBusy,
    remoteMicOn,
    connectionStatus,
    voiceError,
    remoteAudioRef,
    toggleMic,
  };
}
