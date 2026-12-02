import React, { useEffect, useRef, useState } from 'react';
import Peer, { DataConnection, MediaConnection } from 'peerjs';
import {
  Tv,
  Volume2,
  VolumeX,
  Maximize2,
  RefreshCw,
  MessageCircle,
  Radio,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { SegurosFlyLogo } from './SegurosFlyLogo';
import { LowerThirdConfig } from '../types';
import { ActiveTravelSlotInfo } from '../utils/canvasRenderer';

interface LiveViewerViewProps {
  roomId: string;
  onSwitchToStudio?: () => void;
}

interface ViewerSyncPayload {
  type: 'VIEWER_STATE_SYNC';
  isStartupCover: boolean;
  isPanicMode?: boolean;
  pgmSourceId?: string;
  lowerThird?: LowerThirdConfig;
  tickerText?: string;
  activeTravelSlot?: ActiveTravelSlotInfo | null;
}

export const LiveViewerView: React.FC<LiveViewerViewProps> = ({
  roomId,
  onSwitchToStudio,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const dataConnRef = useRef<DataConnection | null>(null);
  const callRef = useRef<MediaConnection | null>(null);

  const [status, setStatus] = useState<'connecting' | 'waiting_master' | 'live' | 'reconnecting'>('connecting');
  const [hasStream, setHasStream] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [reconnectTick, setReconnectTick] = useState(0);
  const [syncState, setSyncState] = useState<ViewerSyncPayload>({
    type: 'VIEWER_STATE_SYNC',
    isStartupCover: true,
  });

  useEffect(() => {
    let isCancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const connectViewer = async () => {
      setStatus('connecting');
      let masterId = `SEGUROSFLY-master-${roomId}`;

      try {
        const res = await fetch(`/api/webrtc/room/${encodeURIComponent(roomId)}`);
        const roomData = await res.json();
        if (roomData?.masterPeerId) {
          masterId = roomData.masterPeerId;
        }
        if (roomData && roomData.exists && roomData.masterOnline === false) {
          setStatus('waiting_master');
        }
      } catch {
        // fallback to deterministic master ID
      }

      if (isCancelled) return;

      const viewerId = `SEGUROSFLY-viewer-${roomId}-${Math.floor(1000 + Math.random() * 9000)}`;
      const peer = new Peer(viewerId, {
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

      peer.on('open', (myId) => {
        if (isCancelled) return;
        const conn = peer.connect(masterId, {
          reliable: true,
          metadata: { role: 'viewer', viewerPeerId: myId },
        });
        dataConnRef.current = conn;

        conn.on('open', () => {
          if (isCancelled) return;
          conn.send({ type: 'VIEWER_SUBSCRIBE', viewerPeerId: myId });
        });

        conn.on('data', (raw: unknown) => {
          if (isCancelled || !raw || typeof raw !== 'object') return;
          const payload = raw as ViewerSyncPayload;
          if (payload.type === 'VIEWER_STATE_SYNC') {
            setSyncState(payload);
          }
        });

        conn.on('close', () => {
          if (isCancelled) return;
          setHasStream(false);
          setStatus('reconnecting');
          retryTimer = setTimeout(() => setReconnectTick((t) => t + 1), 3500);
        });

        conn.on('error', () => {
          if (isCancelled) return;
          setStatus('waiting_master');
          retryTimer = setTimeout(() => setReconnectTick((t) => t + 1), 4000);
        });
      });

      peer.on('call', (incomingCall) => {
        if (isCancelled) return;
        callRef.current = incomingCall;
        incomingCall.answer();

        incomingCall.on('stream', (remoteStream) => {
          if (isCancelled) return;
          setHasStream(true);
          setStatus('live');
          if (videoRef.current) {
            videoRef.current.srcObject = remoteStream;
            videoRef.current.muted = true;
            videoRef.current.play().catch(() => {});
          }
        });

        incomingCall.on('close', () => {
          if (isCancelled) return;
          setHasStream(false);
          setStatus('reconnecting');
        });
      });

      peer.on('error', () => {
        if (isCancelled) return;
        setStatus('waiting_master');
        retryTimer = setTimeout(() => setReconnectTick((t) => t + 1), 4000);
      });
    };

    connectViewer();

    return () => {
      isCancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      try {
        callRef.current?.close();
      } catch {}
      try {
        dataConnRef.current?.close();
      } catch {}
      try {
        peerRef.current?.destroy();
      } catch {}
    };
  }, [roomId, reconnectTick]);

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      videoRef.current.volume = 1;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleFullscreen = () => {
    const el = playerContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <div className="min-h-screen bg-[#071624] text-white flex flex-col justify-between select-none">
      {/* Corporate Header */}
      <header className="bg-white border-b-2 border-[#F8B133] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <SegurosFlyLogo size="sm" showText={true} />

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[13px] font-extrabold ${
              status === 'live'
                ? syncState.isStartupCover
                  ? 'bg-[#123550] text-[#F8B133]'
                  : 'bg-red-600 text-white'
                : 'bg-slate-200 text-[#123550]'
            }`}
          >
            <Radio className="w-4 h-4 animate-pulse" />
            <span>
              {status === 'live'
                ? syncState.isStartupCover
                  ? 'MASTER EN CARÁTULA DE INICIO'
                  : 'SEÑAL EN VIVO • AL AIRE'
                : 'CONECTANDO CON MASTER...'}
            </span>
          </span>

          {onSwitchToStudio && (
            <button
              type="button"
              onClick={onSwitchToStudio}
              className="px-3 py-1.5 rounded-xl bg-[#123550] text-white text-[13px] font-bold hover:bg-[#1a496d] cursor-pointer"
            >
              Ir a Consola
            </button>
          )}
        </div>
      </header>

      {/* Main 16:9 Live Player */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 py-4 flex flex-col gap-4 justify-center">
        <div
          ref={playerContainerRef}
          className="relative w-full aspect-video bg-black rounded-2xl border-2 border-[#F8B133] overflow-hidden shadow-2xl flex items-center justify-center"
        >
          <video
            ref={videoRef}
            playsInline
            autoPlay
            muted={isMuted}
            className={`w-full h-full object-contain ${hasStream ? 'block' : 'hidden'}`}
          />

          {!hasStream && (
            <div className="absolute inset-0 bg-gradient-to-b from-black via-[#081828] to-[#123550] flex flex-col items-center justify-center p-6 text-center gap-4">
              <div className="w-3/4 h-2 rounded-full bg-gradient-to-r from-[#F8B133] via-white to-[#F8B133] shadow-[0_0_24px_rgba(248,177,51,0.85)]" />
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#123550] border border-[#F8B133] text-[#F8B133] text-sm font-extrabold">
                <Wifi className="w-4 h-4 animate-pulse" />
                <span>SINTONIZANDO SEÑAL MASTER ({roomId.toUpperCase()})</span>
              </div>
              <h1 className="text-xl sm:text-3xl font-extrabold text-white tracking-wide">
                SEGUROSFLY TV · TRANSMISIÓN DIGITAL
              </h1>
              <p className="text-sm sm:text-base text-slate-200 max-w-xl">
                {status === 'waiting_master'
                  ? 'Asegúrate de tener abierta la Consola Master en la pantalla principal. En cuanto reciba señal, el video aparecerá aquí automáticamente.'
                  : 'Sincronizando imagen y sonido 1080p en tiempo real desde la consola Master...'}
              </p>
              <button
                type="button"
                onClick={() => setReconnectTick((t) => t + 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold text-sm cursor-pointer shadow"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reconectar Señal</span>
              </button>
            </div>
          )}

          {/* Bottom-right overlay audio/fullscreen bar inside player */}
          {hasStream && (
            <div className="absolute bottom-3 right-3 flex items-center gap-2 z-20">
              <button
                type="button"
                onClick={handleToggleMute}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[13px] font-extrabold shadow-lg border cursor-pointer transition ${
                  isMuted
                    ? 'bg-[#F8B133] text-[#123550] border-white animate-pulse'
                    : 'bg-[#123550]/90 text-white border-[#F8B133]'
                }`}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#F8B133]" />}
                <span>{isMuted ? 'Activar Audio' : 'Sonido ON'}</span>
              </button>

              <button
                type="button"
                onClick={handleFullscreen}
                className="p-2 rounded-xl bg-[#123550]/90 hover:bg-[#1a496d] text-white border border-[#35648c] shadow-lg cursor-pointer"
                title="Pantalla Completa"
              >
                <Maximize2 className="w-4 h-4 text-[#F8B133]" />
              </button>
            </div>
          )}
        </div>

        {/* Live Companion Card for Audience on Phone */}
        <div className="bg-[#123550] border-2 border-[#2a547a] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[#F8B133] text-[13px] font-extrabold uppercase">
              <Tv className="w-4 h-4" />
              <span>
                {syncState.isStartupCover
                  ? 'Señal en Carátula Oficial SegurosFly'
                  : syncState.activeTravelSlot
                  ? `Emisión Activa · Cápsula ${syncState.activeTravelSlot.index}/${syncState.activeTravelSlot.total}`
                  : 'Emisión Activa al Aire'}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-white">
              {syncState.lowerThird?.title || 'SegurosFly — Más que un Seguro de Viaje'}
            </h2>
            <p className="text-sm text-slate-200">
              {syncState.lowerThird?.subtitle || 'Asistencia médica internacional 24/7 en +190 países desde USD $0.99/día'}
            </p>
          </div>

          <a
            href="https://wa.me/19365486775"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold text-sm shadow-lg shrink-0 transition"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Cotizar por WhatsApp</span>
          </a>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#0b2236] border-t border-[#254e73] px-4 py-3 text-center text-[13px] text-slate-200 flex flex-wrap items-center justify-center gap-3">
        <span className="inline-flex items-center gap-1.5 font-bold text-white">
          <ShieldCheck className="w-4 h-4 text-[#F8B133]" />
          <span>Respaldo Koris General Insurance &amp; Lloyd&apos;s of London</span>
        </span>
        <span className="text-[#F8B133] font-extrabold">+190 Países • WhatsApp +1 936 548 6775</span>
      </footer>
    </div>
  );
};
