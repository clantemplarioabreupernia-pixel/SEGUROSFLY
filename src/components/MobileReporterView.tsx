import React, { useState, useEffect, useRef } from 'react';
import Peer, { MediaConnection, DataConnection } from 'peerjs';
import {
  Camera,
  Mic,
  MicOff,
  Video,
  VideoOff,
  RotateCcw,
  Zap,
  Radio,
  Volume2,
  VolumeX,
  Tv,
  RefreshCw,
  Sliders,
  Film,
  ShoppingBag,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { SegurosFlyLogo as SEGUROSFLYLogo } from './SegurosFlyLogo';
import { LowerThirdConfig } from '../types';

interface MobileReporterViewProps {
  roomId?: string;
  authToken?: string | null;
  onSwitchToStudio?: () => void;
}

export const MobileReporterView: React.FC<MobileReporterViewProps> = ({
  roomId: propRoomId,
  authToken,
  onSwitchToStudio,
}) => {
  const [reporterToken] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('rt') || '';
    }
    return '';
  });
  const [currentRoomId, setCurrentRoomId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const urlRoom = p.get('room');
      if (urlRoom) return urlRoom;
    }
    return (
      propRoomId ||
      (typeof window !== 'undefined'
        ? localStorage.getItem('segurosfly_studio_room_id') || 'segurosfly-tv-live'
        : 'segurosfly-tv-live')
    );
  });

  const [mobileMode, setMobileMode] = useState<'reporter' | 'pocket_master'>('reporter');

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('user');
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoDisabled, setIsVideoDisabled] = useState(false);
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [cameraPermissionError, setCameraPermissionError] = useState<string | null>(null);

  const [connectionStatus, setConnectionStatus] = useState<
    'connecting' | 'connected' | 'disconnected' | 'error'
  >('connecting');
  const [tallyState, setTallyState] = useState<'pgm' | 'pvw' | 'standby'>('pgm');
  const [studioMessage, setStudioMessage] = useState<string>('');
  const [masterOnline, setMasterOnline] = useState<boolean>(false);

  const [returnStream, setReturnStream] = useState<MediaStream | null>(null);
  const [showReturnPip, setShowReturnPip] = useState(true);
  const [returnAudioMuted, setReturnAudioMuted] = useState(false);

  const [reporterName, setReporterName] = useState('CORRESPONSAL SEGUROSFLY EN DESTINO');
  const [reporterLocation, setReporterLocation] = useState('COBERTURA +190 PAÍSES • segurosfly.com');
  const [isEditingMeta, setIsEditingMeta] = useState(false);
  const [isEditingRoom, setIsEditingRoom] = useState(false);
  const [tempRoomInput, setTempRoomInput] = useState(currentRoomId);

  const [pocketActiveSource, setPocketActiveSource] = useState<
    'live_cam' | 'programming' | 'commercial' | 'pc_studio'
  >('live_cam');
  const [pocketLowerThird, setPocketLowerThird] = useState<LowerThirdConfig>({
    enabled: true,
    title: 'SEGUROSFLY TV // ASISTENCIA AL VIAJERO +190 PAÍSES',
    subtitle: 'PLANES SMART, PLUS SCHENGEN Y MAX • WHATSAPP +1 936 548 6775',
    location: 'COBERTURA GLOBAL 24/7 • segurosfly.com',
    theme: 'SEGUROSFLY',
    maskHeight: 'tall_broadcast',
  });
  const [pocketLogoActive] = useState(true);
  const [pocketProgramUrl, setPocketProgramUrl] = useState('');
  const [pocketCommercialUrl, setPocketCommercialUrl] = useState('');
  const [spotCountdown, setSpotCountdown] = useState(0);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const programVideoRef = useRef<HTMLVideoElement | null>(null);
  const returnVideoRef = useRef<HTMLVideoElement | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const callRef = useRef<MediaConnection | null>(null);
  const dataConnRef = useRef<DataConnection | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const startCamera = async (facing: 'environment' | 'user') => {
    try {
      setCameraPermissionError(null);
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: facing,
          width: { ideal: 1280, max: 1920 },
          height: { ideal: 720, max: 1080 },
          frameRate: { ideal: 30, max: 60 },
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      };

      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(newStream);

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = newStream;
        localVideoRef.current.play().catch(() => {});
      }

      const videoTrack = newStream.getVideoTracks()[0];
      if (videoTrack) {
        const capabilities = videoTrack.getCapabilities
          ? (videoTrack.getCapabilities() as MediaTrackCapabilities & { torch?: boolean })
          : {};
        setHasTorch(Boolean(capabilities.torch));
      }

      setupAudioMeter(newStream);

      if (callRef.current && callRef.current.peerConnection) {
        const senders = callRef.current.peerConnection.getSenders();
        const videoSender = senders.find((s) => s.track && s.track.kind === 'video');
        const audioSender = senders.find((s) => s.track && s.track.kind === 'audio');

        if (videoSender && newStream.getVideoTracks()[0]) {
          videoSender.replaceTrack(newStream.getVideoTracks()[0]);
        }
        if (audioSender && newStream.getAudioTracks()[0]) {
          audioSender.replaceTrack(newStream.getAudioTracks()[0]);
        }
      }

      return newStream;
    } catch (err: unknown) {
      console.warn('Error al acceder a la cámara del celular:', err);
      const errName = err instanceof Error ? err.name : '';
      setCameraPermissionError(
        errName === 'NotAllowedError'
          ? 'Permiso de cámara o micrófono denegado en el navegador. Permite el acceso en la barra de direcciones.'
          : 'No se pudo iniciar la cámara en este dispositivo. Recarga la página o presiona Activar Cámara.'
      );
      return null;
    }
  };

  const setupAudioMeter = (mediaStream: MediaStream) => {
    try {
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(mediaStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateMeter = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avg = sum / bufferLength;
        const normalized = Math.min(100, Math.round((avg / 128) * 100));
        setAudioLevel(normalized);
        animFrameRef.current = requestAnimationFrame(updateMeter);
      };

      updateMeter();
    } catch (e) {
      console.warn('VU meter skipped:', e);
    }
  };

  useEffect(() => {
    let currentStream: MediaStream | null = null;
    let peer: Peer | null = null;
    let heartbeatInterval: ReturnType<typeof setInterval> | null = null;
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;
    let isCancelled = false;

    const initReporter = async () => {
      currentStream = await startCamera(facingMode);

      try {
        const res = await fetch(`/api/webrtc/room/${encodeURIComponent(currentRoomId)}`);
        const roomData = await res.json();
        if (roomData && roomData.masterPeerId) {
          setMasterOnline(Boolean(roomData.masterOnline));
        }
      } catch {
        // ignore
      }

      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const myReporterId = `SEGUROSFLY-reporter-${currentRoomId}-${randomSuffix}`;

      peer = new Peer(myReporterId, {
        debug: 0,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
            { urls: 'stun:global.stun.twilio.com:3478' },
          ],
        },
      });

      peerRef.current = peer;

      peer.on('open', () => {
        if (isCancelled) return;
        setConnectionStatus('connecting');
        if (currentStream && peer) {
          connectToStudio(peer, currentStream);
        }
      });

      peer.on('error', (err: { type?: string }) => {
        if (isCancelled) return;
        if (err?.type === 'peer-unavailable') {
          setConnectionStatus('connecting');
        } else {
          setConnectionStatus('error');
        }

        if (retryTimeout) clearTimeout(retryTimeout);
        retryTimeout = setTimeout(() => {
          if (!isCancelled && peer && currentStream && !peer.destroyed) {
            connectToStudio(peer, currentStream);
          }
        }, 3500);
      });

      peer.on('disconnected', () => {
        if (isCancelled) return;
        setConnectionStatus('disconnected');
        if (retryTimeout) clearTimeout(retryTimeout);
        retryTimeout = setTimeout(() => {
          if (!isCancelled && peer && !peer.destroyed) {
            peer.reconnect();
          }
        }, 2000);
      });

      heartbeatInterval = setInterval(async () => {
        try {
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (authToken) {
            headers.Authorization = `Bearer ${authToken}`;
          }
          const res = await fetch('/api/webrtc/reporter-heartbeat', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              roomId: currentRoomId,
              reporterPeerId: myReporterId,
              reporterName,
              reporterLocation,
              isTransmitting: !!currentStream,
              reporterToken: reporterToken || undefined,
            }),
          });
          const data = await res.json();
          if (data && data.masterOnline !== undefined) {
            setMasterOnline(Boolean(data.masterOnline));
          }
        } catch {
          // ignore
        }

        if (dataConnRef.current && dataConnRef.current.open) {
          try {
            dataConnRef.current.send({ type: 'PING' });
          } catch {
            // ignore
          }
        }
      }, 5000);
    };

    initReporter();

    return () => {
      isCancelled = true;
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      if (retryTimeout) clearTimeout(retryTimeout);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close().catch(() => {});
      if (currentStream) currentStream.getTracks().forEach((t) => t.stop());
      if (peer) {
        try {
          peer.destroy();
        } catch {
          // ignore
        }
      }
    };
  }, [currentRoomId]);

  const connectToStudio = (peerInstance: Peer, localStream: MediaStream) => {
    try {
      const masterTargetId = `SEGUROSFLY-master-${currentRoomId}`;
      setConnectionStatus('connecting');

      const outgoingCall = peerInstance.call(masterTargetId, localStream, {
        metadata: {
          name: reporterName,
          location: reporterLocation,
          type: 'reporter_cam',
        },
      });

      callRef.current = outgoingCall;

      outgoingCall.on('stream', (remoteStudioStream) => {
        setReturnStream(remoteStudioStream);
        if (returnVideoRef.current) {
          returnVideoRef.current.srcObject = remoteStudioStream;
          returnVideoRef.current.muted = returnAudioMuted;
          returnVideoRef.current.play().catch(() => {});
        }
      });

      outgoingCall.on('close', () => {
        setConnectionStatus('disconnected');
      });

      outgoingCall.on('error', () => {
        setConnectionStatus('error');
      });

      const dataConn = peerInstance.connect(masterTargetId, {
        metadata: { name: reporterName, location: reporterLocation },
        reliable: true,
      });

      dataConnRef.current = dataConn;

      dataConn.on('open', () => {
        setConnectionStatus('connected');
        dataConn.send({
          type: 'IDENTITY_UPDATE',
          name: reporterName,
          location: reporterLocation,
        });
        dataConn.send({ type: 'REQUEST_STATE_SYNC' });
      });

      dataConn.on('data', (data: unknown) => {
        if (typeof data === 'object' && data !== null) {
          const msg = data as {
            type?: string;
            state?: 'pgm' | 'pvw' | 'standby';
            tallyState?: 'pgm' | 'pvw' | 'standby';
            lowerThird?: LowerThirdConfig;
            programUrl?: string;
            commercialUrl?: string;
            text?: string;
          };
          if (msg.type === 'TALLY_UPDATE' && msg.state) {
            setTallyState(msg.state);
          } else if (msg.type === 'MASTER_STATE_SYNC') {
            if (msg.tallyState) setTallyState(msg.tallyState);
            if (msg.lowerThird) setPocketLowerThird(msg.lowerThird);
            if (msg.programUrl && !msg.programUrl.includes('/media-segurosfly/viaje-')) {
              setPocketProgramUrl(msg.programUrl);
            }
            if (msg.commercialUrl && !msg.commercialUrl.includes('/media-segurosfly/viaje-')) {
              setPocketCommercialUrl(msg.commercialUrl);
            }
          } else if (msg.type === 'STUDIO_MESSAGE' && msg.text) {
            setStudioMessage(msg.text);
            setTimeout(() => setStudioMessage(''), 8000);
          }
        }
      });

      dataConn.on('close', () => {
        setConnectionStatus('disconnected');
      });
    } catch {
      setConnectionStatus('error');
    }
  };

  const sendCommandToMaster = (payload: Record<string, unknown>) => {
    if (dataConnRef.current && dataConnRef.current.open) {
      try {
        dataConnRef.current.send(payload);
      } catch {
        // ignore
      }
    } else {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      fetch('/api/webrtc/relay', {
        method: 'POST',
        headers,
        body: JSON.stringify({ roomId: currentRoomId, reporterToken, payload }),
      }).catch(() => {});
    }
  };

  const handleReconnect = () => {
    if (peerRef.current && stream) {
      connectToStudio(peerRef.current, stream);
    } else {
      startCamera(facingMode);
    }
  };

  const handleToggleFacingMode = async () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    await startCamera(nextMode);
  };

  const handleToggleTorch = async () => {
    if (!stream) return;
    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) {
      try {
        const nextTorch = !isTorchOn;
        await videoTrack.applyConstraints({
          advanced: [{ torch: nextTorch } as unknown as MediaTrackConstraintSet],
        });
        setIsTorchOn(nextTorch);
      } catch (err) {
        console.warn('Linterna no soportada en esta cámara:', err);
      }
    }
  };

  const handleToggleAudioMute = () => {
    if (!stream) return;
    const audioTrack = stream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setIsAudioMuted(!audioTrack.enabled);
    }
  };

  const handleToggleVideoDisable = () => {
    if (!stream) return;
    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      setIsVideoDisabled(!videoTrack.enabled);
    }
  };

  const handleApplyNewRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempRoomInput.trim()) {
      const cleanRoom = tempRoomInput.trim().toLowerCase().replace(/\s+/g, '-');
      setCurrentRoomId(cleanRoom);
      setIsEditingRoom(false);
      try {
        const u = new URL(window.location.href);
        u.searchParams.set('room', cleanRoom);
        window.history.pushState({}, '', u.toString());
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-[#071624] text-white flex flex-col justify-between overflow-hidden select-none z-50">
      {/* 1. TALLY BORDER GLOW */}
      <div
        className={`absolute inset-0 pointer-events-none transition-all duration-300 z-30 border-[6px] ${
          connectionStatus !== 'connected'
            ? 'border-[#F8B133]/70'
            : tallyState === 'pgm'
            ? 'border-red-600'
            : tallyState === 'pvw'
            ? 'border-emerald-500'
            : 'border-[#F8B133]/50'
        }`}
      />

      {/* 2. MAIN VIDEO VIEWFINDER */}
      <div className="absolute inset-0 z-0 bg-[#071624] flex items-center justify-center">
        {mobileMode === 'pocket_master' &&
        pocketActiveSource !== 'live_cam' &&
        (pocketActiveSource === 'commercial' ? pocketCommercialUrl : pocketProgramUrl) ? (
          <video
            ref={programVideoRef}
            src={pocketActiveSource === 'commercial' ? pocketCommercialUrl : pocketProgramUrl}
            preload="metadata"
            autoPlay
            playsInline
            loop={pocketActiveSource === 'programming'}
            className="w-full h-full object-cover"
          />
        ) : (
          <video
            ref={localVideoRef}
            preload="metadata"
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
          />
        )}

        {cameraPermissionError && (
          <div className="absolute inset-0 bg-[#123550]/95 z-20 flex flex-col items-center justify-center p-6 text-center">
            <AlertTriangle className="w-12 h-12 text-[#F8B133] mb-3 animate-bounce" />
            <h3 className="text-white font-extrabold text-base sm:text-lg uppercase mb-2">
              Acceso a Cámara y Micrófono Requerido
            </h3>
            <p className="text-sm text-slate-100 leading-relaxed mb-5 max-w-sm">
              {cameraPermissionError}
            </p>
            <button
              type="button"
              onClick={() => startCamera(facingMode)}
              className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold px-6 py-3 rounded-xl text-sm shadow-xl inline-flex items-center gap-2 uppercase cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span>Activar Cámara Ahora</span>
            </button>
          </div>
        )}

        {isVideoDisabled && !cameraPermissionError && (
          <div className="absolute inset-0 bg-[#123550]/95 flex flex-col items-center justify-center gap-3">
            <VideoOff className="w-12 h-12 text-[#F8B133]" />
            <span className="text-white text-sm font-extrabold uppercase tracking-wider">
              Video Pausado (Solo Audio Activo)
            </span>
          </div>
        )}

        {pocketLogoActive && (
          <div className="absolute top-20 left-3 z-20 pointer-events-none">
            <SEGUROSFLYLogo size="sm" showText={true} />
          </div>
        )}

        {pocketLowerThird.enabled && (
          <div className="absolute bottom-44 left-3 right-3 z-20 pointer-events-none">
            <div className="bg-[#123550]/95 border-l-4 border-[#F8B133] p-3 rounded-xl shadow-2xl backdrop-blur-md">
              <div className="flex items-center gap-2 text-[#F8B133] font-extrabold text-[13px] uppercase">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F8B133] animate-ping" />
                <span>{pocketLowerThird.location || 'SEGUROSFLY TV EN VIVO'}</span>
                {pocketLowerThird.priceTag && (
                  <span className="ml-auto bg-[#F8B133] text-[#123550] font-extrabold px-2.5 py-0.5 rounded-lg text-[13px]">
                    {pocketLowerThird.priceTag}
                  </span>
                )}
              </div>
              <div className="font-extrabold text-sm sm:text-base text-white leading-tight uppercase mt-1">
                {pocketLowerThird.title}
              </div>
              {pocketLowerThird.subtitle && (
                <div className="text-[13px] text-slate-200 font-semibold leading-snug mt-0.5">
                  {pocketLowerThird.subtitle}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. TOP DOCK */}
      <header className="relative z-40 bg-[#123550]/95 border-b border-[#2a547a] p-3 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center bg-[#0b2236] p-1 rounded-xl border border-[#2a547a] gap-1">
            <button
              type="button"
              onClick={() => setMobileMode('reporter')}
              className={`px-3 py-2 rounded-xl text-[13px] font-extrabold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                mobileMode === 'reporter'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <Radio className="w-4 h-4 shrink-0" />
              <span>1. Enlace a PC (CAM 2)</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMode('pocket_master')}
              className={`px-3 py-2 rounded-xl text-[13px] font-extrabold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                mobileMode === 'pocket_master'
                  ? 'bg-[#F8B133] text-[#123550] shadow'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <Tv className="w-4 h-4 shrink-0" />
              <span>2. Máster Bolsillo</span>
            </button>
          </div>

          {onSwitchToStudio && (
            <button
              type="button"
              onClick={onSwitchToStudio}
              className="bg-[#0b2236] hover:bg-[#1a496d] text-white text-[13px] px-3.5 py-2 rounded-xl border border-[#35648c] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Tv className="w-4 h-4 text-[#F8B133]" />
              <span>PC Máster</span>
            </button>
          )}
        </div>

        {/* Room PIN & Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] px-1">
          <div className="flex flex-wrap items-center gap-2">
            {connectionStatus === 'connected' ? (
              tallyState === 'pgm' ? (
                <span className="bg-red-600 text-white px-3 py-1 rounded-xl font-extrabold inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                  <span>Al Aire en PC</span>
                </span>
              ) : (
                <span className="bg-emerald-600 text-white px-3 py-1 rounded-xl font-bold inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Enlace Activo (Previa)</span>
                </span>
              )
            ) : (
              <button
                type="button"
                onClick={handleReconnect}
                className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] px-3 py-1 rounded-xl font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Conectando a PC...</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsEditingRoom(!isEditingRoom)}
              className="text-white bg-[#0b2236] border border-[#35648c] px-3 py-1 rounded-xl font-bold cursor-pointer"
            >
              PIN: <span className="text-[#F8B133]">{currentRoomId}</span>
            </button>
          </div>

          <span
            className={`text-[13px] font-extrabold ${
              masterOnline ? 'text-emerald-300' : 'text-[#F8B133]'
            }`}
          >
            {masterOnline ? 'PC Máster Lista' : 'Buscando PC...'}
          </span>
        </div>

        {isEditingRoom && (
          <form
            onSubmit={handleApplyNewRoom}
            className="bg-[#0b2236] border border-[#F8B133] p-2.5 rounded-xl flex gap-2"
          >
            <input
              type="text"
              value={tempRoomInput}
              onChange={(e) => setTempRoomInput(e.target.value)}
              placeholder="Código PIN (ej: segurosfly-tv-live)"
              className="flex-1 bg-white border border-slate-300 text-[#123550] font-bold text-sm px-3 py-2 rounded-xl outline-none"
            />
            <button
              type="submit"
              className="bg-[#F8B133] text-[#123550] font-extrabold text-[13px] px-4 py-2 rounded-xl uppercase cursor-pointer"
            >
              Enlazar
            </button>
          </form>
        )}
      </header>

      {/* 4. PROMPTER MESSAGE */}
      {studioMessage && (
        <div className="relative z-40 mx-3 bg-[#F8B133] text-[#123550] font-extrabold text-sm p-3 rounded-xl shadow-2xl flex items-center gap-2.5">
          <Radio className="w-5 h-5 shrink-0" />
          <div className="flex-1">
            <span className="text-[13px] uppercase block font-bold">Mensaje del Control Máster:</span>
            <span className="text-base">{studioMessage}</span>
          </div>
        </div>
      )}

      {/* 5. RETURN STUDIO VIDEO PIP */}
      {showReturnPip && (
        <div className="absolute top-32 right-3 z-40 w-40 aspect-video bg-[#123550] rounded-xl overflow-hidden border-2 border-[#F8B133] shadow-2xl">
          {returnStream ? (
            <video
              ref={returnVideoRef}
              preload="metadata"
              autoPlay
              playsInline
              muted={returnAudioMuted}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#0b2236] text-center p-2">
              <Tv className="w-5 h-5 text-[#F8B133] mb-1 animate-pulse" />
              <span className="text-[13px] text-white font-bold">Esperando Retorno</span>
            </div>
          )}
          <div className="absolute top-1 left-1 bg-[#F8B133] text-[#123550] font-extrabold text-[13px] px-2 py-0.5 rounded-lg inline-flex items-center gap-1">
            <span>Retorno</span>
          </div>
          <button
            type="button"
            onClick={() => setReturnAudioMuted(!returnAudioMuted)}
            className="absolute bottom-1 right-1 bg-[#123550] text-white p-1.5 rounded-xl border border-[#F8B133] cursor-pointer"
          >
            {returnAudioMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-red-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            )}
          </button>
        </div>
      )}

      {/* 6. BOTTOM CONTROL DECK */}
      <div className="relative z-40 bg-[#123550]/95 border-t border-[#2a547a] p-3 flex flex-col gap-3">
        {mobileMode === 'reporter' && (
          <div className="flex flex-col gap-2.5 bg-[#0b2236] border border-[#2a547a] p-3 rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between gap-3 bg-[#123550] p-2.5 rounded-xl border border-[#35648c]">
              <div className="flex-1 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleAudioMute}
                  className={`p-2 rounded-xl text-[13px] font-bold transition-all inline-flex items-center gap-1 cursor-pointer ${
                    isAudioMuted
                      ? 'bg-red-600 text-white'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {isAudioMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <div className="flex-1 bg-[#0b2236] h-3.5 rounded-xl overflow-hidden border border-[#2a547a] flex p-0.5">
                  <div
                    className={`h-full rounded-lg transition-all duration-75 ${
                      audioLevel > 80
                        ? 'bg-red-500'
                        : audioLevel > 50
                        ? 'bg-[#F8B133]'
                        : 'bg-emerald-400'
                    }`}
                    style={{ width: `${isAudioMuted ? 0 : audioLevel}%` }}
                  />
                </div>
                <span className="text-[13px] text-white font-bold w-12 text-right">
                  {isAudioMuted ? 'MUTE' : `${audioLevel}%`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsEditingMeta(!isEditingMeta)}
                className="px-3 py-2 bg-[#0b2236] hover:bg-[#1a496d] text-white rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border border-[#35648c] cursor-pointer"
              >
                <Sliders className="w-4 h-4 text-[#F8B133]" />
                <span>Nombre</span>
              </button>
            </div>

            {isEditingMeta && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setIsEditingMeta(false);
                  sendCommandToMaster({
                    type: 'IDENTITY_UPDATE',
                    name: reporterName,
                    location: reporterLocation,
                  });
                }}
                className="bg-[#123550] border border-[#F8B133] p-3 rounded-xl flex flex-col gap-2"
              >
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Nombre del corresponsal"
                  className="bg-white border border-slate-300 text-[#123550] font-bold text-sm px-3 py-2 rounded-xl outline-none"
                />
                <input
                  type="text"
                  value={reporterLocation}
                  onChange={(e) => setReporterLocation(e.target.value)}
                  placeholder="Ubicación (ej: Aeropuerto Internacional · Terminal 1)"
                  className="bg-white border border-slate-300 text-[#123550] font-semibold text-sm px-3 py-2 rounded-xl outline-none"
                />
                <button
                  type="submit"
                  className="py-2 bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold text-[13px] rounded-xl uppercase cursor-pointer"
                >
                  Actualizar en PC Máster
                </button>
              </form>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sendCommandToMaster({ type: 'SWITCH_PGM', sourceId: 'cam2' });
                  sendCommandToMaster({
                    type: 'SET_LOWER_THIRD',
                    lowerThird: {
                      enabled: true,
                      title: reporterName.toUpperCase(),
                      subtitle: 'CORRESPONSAL EN RUTA • COBERTURA +190 PAÍSES',
                      location: reporterLocation.toUpperCase(),
                      theme: 'SEGUROSFLY',
                      maskHeight: 'tall_broadcast',
                    },
                  });
                }}
                className="py-3 px-3 bg-red-600 hover:bg-red-500 text-white rounded-xl text-[13px] font-extrabold inline-flex items-center justify-center gap-2 shadow cursor-pointer uppercase"
              >
                <Radio className="w-4 h-4 shrink-0" />
                <span>Salir al Aire</span>
              </button>

              <button
                type="button"
                onClick={() => sendCommandToMaster({ type: 'TRIGGER_SPOT' })}
                className="py-3 px-3 bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] rounded-xl text-[13px] font-extrabold inline-flex items-center justify-center gap-2 shadow cursor-pointer uppercase"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>Lanzar Spot (30s)</span>
              </button>
            </div>

            <div className="flex items-center justify-around gap-2 pt-1">
              <button
                type="button"
                onClick={handleToggleFacingMode}
                className="flex flex-col items-center gap-1 p-2.5 rounded-xl bg-[#123550] border border-[#35648c] text-white font-bold flex-1 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#F8B133]" />
                <span className="text-[13px] uppercase">Girar</span>
              </button>

              {hasTorch && (
                <button
                  type="button"
                  onClick={handleToggleTorch}
                  className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border flex-1 cursor-pointer ${
                    isTorchOn
                      ? 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold'
                      : 'bg-[#123550] border-[#35648c] text-white font-bold'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  <span className="text-[13px] uppercase">{isTorchOn ? 'Luz ON' : 'Linterna'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleVideoDisable}
                className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border flex-1 cursor-pointer ${
                  isVideoDisabled
                    ? 'bg-red-600 text-white border-red-400 font-bold'
                    : 'bg-[#123550] border-[#35648c] text-emerald-300 font-bold'
                }`}
              >
                {isVideoDisabled ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                <span className="text-[13px] uppercase">{isVideoDisabled ? 'Video OFF' : 'Video ON'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowReturnPip(!showReturnPip)}
                className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border flex-1 cursor-pointer ${
                  showReturnPip
                    ? 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold'
                    : 'bg-[#123550] border-[#35648c] text-white font-bold'
                }`}
              >
                <Tv className="w-4 h-4" />
                <span className="text-[13px] uppercase">
                  {showReturnPip ? 'Retorno' : 'Sin Ret'}
                </span>
              </button>
            </div>
          </div>
        )}

        {mobileMode === 'pocket_master' && (
          <div className="flex flex-col gap-2 bg-[#0b2236] border border-[#2a547a] p-3 rounded-2xl shadow-2xl">
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setPocketActiveSource('live_cam')}
                className={`py-2.5 px-2 rounded-xl text-[13px] font-extrabold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  pocketActiveSource === 'live_cam'
                    ? 'bg-red-600 text-white shadow'
                    : 'bg-[#123550] text-white border border-[#35648c]'
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>1. Móvil</span>
              </button>

              <button
                type="button"
                onClick={() => setPocketActiveSource('programming')}
                className={`py-2.5 px-2 rounded-xl text-[13px] font-extrabold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  pocketActiveSource === 'programming'
                    ? 'bg-[#F8B133] text-[#123550] shadow'
                    : 'bg-[#123550] text-white border border-[#35648c]'
                }`}
              >
                <Film className="w-4 h-4" />
                <span>2. Media</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPocketActiveSource('commercial');
                  setSpotCountdown(30);
                  const timer = setInterval(() => {
                    setSpotCountdown((prev) => {
                      if (prev <= 1) {
                        clearInterval(timer);
                        setPocketActiveSource('live_cam');
                        return 0;
                      }
                      return prev - 1;
                    });
                  }, 1000);
                }}
                className={`py-2.5 px-2 rounded-xl text-[13px] font-extrabold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  pocketActiveSource === 'commercial'
                    ? 'bg-[#F8B133] text-[#123550] shadow'
                    : 'bg-[#123550] text-white border border-[#35648c]'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{spotCountdown > 0 ? `${spotCountdown}s` : '3. Spot'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPocketActiveSource('pc_studio');
                  sendCommandToMaster({ type: 'SWITCH_PGM', sourceId: 'cam1' });
                }}
                className={`py-2.5 px-2 rounded-xl text-[13px] font-extrabold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  pocketActiveSource === 'pc_studio'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'bg-[#123550] text-white border border-[#35648c]'
                }`}
              >
                <Tv className="w-4 h-4" />
                <span>4. Estudio</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
