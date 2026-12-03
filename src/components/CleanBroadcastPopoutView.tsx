import React, { useEffect, useRef, useState } from 'react';
import Peer, { DataConnection, MediaConnection } from 'peerjs';
import { SourceId, LayoutMode, LowerThirdConfig, Channel } from '../types';
import { CURATED_CHANNELS } from '../data/curatedChannels';
import { renderProgramCanvas } from '../utils/canvasRenderer';
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Disc,
  Download,
  Eye,
  EyeOff,
  Bell,
  BellOff,
  Grid,
} from 'lucide-react';
import Hls from 'hls.js';
import {
  getAcousticAudioEnabled,
  toggleAcousticAudio,
  subscribeAcousticAudioState,
} from '../utils/segurosFlyAudioPulse';

function sanitizeStoredUrl(key: string): string {
  try {
    const val = localStorage.getItem(key) || '';
    if (!val || val.includes('/media-segurosfly/viaje-')) {
      if (val.includes('/media-segurosfly/viaje-')) {
        localStorage.removeItem(key);
      }
      return '';
    }
    return val;
  } catch {
    return '';
  }
}

export const CleanBroadcastPopoutView: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isAudioUnmuted, setIsAudioUnmuted] = useState(true);
  const [showBugLogo, setShowBugLogo] = useState(true);
  const [showTicker, setShowTicker] = useState(true);
  const [showSafeAreas, setShowSafeAreas] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isAcousticOn, setIsAcousticOn] = useState(getAcousticAudioEnabled());
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [roomId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const urlRoom = p.get('room');
      if (urlRoom) return urlRoom;
      return localStorage.getItem('segurosfly_studio_room_id') || 'segurosfly-tv-live';
    }
    return 'segurosfly-tv-live';
  });

  useEffect(() => {
    return subscribeAcousticAudioState((enabled) => setIsAcousticOn(enabled));
  }, []);

  const [pgmSourceId, setPgmSourceId] = useState<SourceId>('cam1');
  const [pvwSourceId, setPvwSourceId] = useState<SourceId>('external');
  const [pipSourceId, setPipSourceId] = useState<SourceId>('cam2');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('full');
  const [activeMediaUrl, setActiveMediaUrl] = useState<string>(() =>
    sanitizeStoredUrl('SEGUROSFLY_tv_active_media_url')
  );
  const [activeProgUrl, setActiveProgUrl] = useState<string>(() =>
    sanitizeStoredUrl('SEGUROSFLY_tv_active_prog_url')
  );
  const [hasMasterLiveStream, setHasMasterLiveStream] = useState(false);
  const [reconnectTick, setReconnectTick] = useState(0);

  const [lowerThird, setLowerThird] = useState<LowerThirdConfig>({
    enabled: true,
    title: 'SEGUROSFLY TV // ASISTENCIA AL VIAJERO +190 PAÍSES',
    subtitle: 'PLANES SMART, PLUS SCHENGEN Y MAX • WHATSAPP +1 936 548 6775',
    location: 'COBERTURA GLOBAL 24/7 • segurosfly.com',
    theme: 'SEGUROSFLY',
    maskHeight: 'tall_broadcast',
  });

  const [tickerText, setTickerText] = useState(
    'SEGUROSFLY TV // CANAL OFICIAL DE ASISTENCIA AL VIAJERO 24/7 EN +190 PAÍSES • WHATSAPP +1 936 548 6775'
  );
  const [tickerOffset, setTickerOffset] = useState(0);

  const masterLiveVideoRef = useRef<HTMLVideoElement | null>(null);
  const videoCam1Ref = useRef<HTMLVideoElement | null>(null);
  const videoCam2Ref = useRef<HTMLVideoElement | null>(null);
  const videoExtRef = useRef<HTMLVideoElement | null>(null);
  const videoMediaRef = useRef<HTMLVideoElement | null>(null);
  const sourcesMapRef = useRef<Map<SourceId, HTMLVideoElement | null>>(new Map());

  const [currentChannel, setCurrentChannel] = useState<Channel>(CURATED_CHANNELS[0]);
  const hlsInstanceRef = useRef<Hls | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const dataConnRef = useRef<DataConnection | null>(null);
  const callRef = useRef<MediaConnection | null>(null);

  // Connect directly to Master Studio PeerJS node to receive the exact live PGM composite stream
  useEffect(() => {
    let isCancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const connectToMasterStream = async () => {
      let masterId = `SEGUROSFLY-master-${roomId}`;
      try {
        const res = await fetch(`/api/webrtc/room/${encodeURIComponent(roomId)}`);
        const roomData = await res.json();
        if (roomData?.masterPeerId) {
          masterId = roomData.masterPeerId;
        }
      } catch {
        // fallback to deterministic ID
      }

      if (isCancelled) return;

      const broadcastPeerId = `SEGUROSFLY-output-${roomId}-${Math.floor(1000 + Math.random() * 9000)}`;
      const peer = new Peer(broadcastPeerId, {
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
          metadata: { role: 'broadcast', viewerPeerId: myId },
        });
        dataConnRef.current = conn;

        conn.on('open', () => {
          if (isCancelled) return;
          conn.send({ type: 'VIEWER_SUBSCRIBE', viewerPeerId: myId });
        });

        conn.on('close', () => {
          if (isCancelled) return;
          setHasMasterLiveStream(false);
          retryTimer = setTimeout(() => setReconnectTick((t) => t + 1), 3000);
        });

        conn.on('error', () => {
          if (isCancelled) return;
          setHasMasterLiveStream(false);
          retryTimer = setTimeout(() => setReconnectTick((t) => t + 1), 3500);
        });
      });

      peer.on('call', (incomingCall) => {
        if (isCancelled) return;
        callRef.current = incomingCall;
        incomingCall.answer();

        incomingCall.on('stream', (remoteStream) => {
          if (isCancelled) return;
          setHasMasterLiveStream(true);
          const masterEl = masterLiveVideoRef.current;
          if (masterEl) {
            masterEl.srcObject = remoteStream;
            masterEl.muted = !isAudioUnmuted;
            masterEl.play().catch(() => {
              masterEl.muted = true;
              masterEl.play().catch(() => {});
            });
          }
        });

        incomingCall.on('close', () => {
          if (isCancelled) return;
          setHasMasterLiveStream(false);
        });
      });

      peer.on('error', () => {
        if (isCancelled) return;
        setHasMasterLiveStream(false);
        retryTimer = setTimeout(() => setReconnectTick((t) => t + 1), 3500);
      });
    };

    connectToMasterStream();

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

  // BroadcastChannel state sync for instant same-browser updates and local audio/fallback sync
  useEffect(() => {
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('SEGUROSFLY_mcr_sync_channel');
      bc.onmessage = (event) => {
        const data = event.data;
        if (!data) return;
        if (data.type === 'SYNC_STATE') {
          if (data.pgmSourceId) setPgmSourceId(data.pgmSourceId);
          if (data.pvwSourceId) setPvwSourceId(data.pvwSourceId);
          if (data.pipSourceId) setPipSourceId(data.pipSourceId);
          if (data.layoutMode) setLayoutMode(data.layoutMode);
          if (data.lowerThird) setLowerThird(data.lowerThird);
          if (data.tickerText) setTickerText(data.tickerText);
          if (data.showBugLogo !== undefined) setShowBugLogo(data.showBugLogo);
          if (data.currentChannel) setCurrentChannel(data.currentChannel);
          if (typeof data.mediaUrl === 'string' && !data.mediaUrl.includes('/media-segurosfly/viaje-')) {
            setActiveMediaUrl(data.mediaUrl);
          }
          if (typeof data.progUrl === 'string' && !data.progUrl.includes('/media-segurosfly/viaje-')) {
            setActiveProgUrl(data.progUrl);
          }
        }
      };
      bc.postMessage({ type: 'REQUEST_INITIAL_STATE' });
    } catch {
      // ignore
    }

    return () => {
      if (bc) bc.close();
    };
  }, []);

  useEffect(() => {
    sourcesMapRef.current.set('cam1', videoCam1Ref.current);
    sourcesMapRef.current.set('cam2', videoCam2Ref.current);
    sourcesMapRef.current.set('external', videoExtRef.current);
    sourcesMapRef.current.set('media', videoMediaRef.current);
  }, []);

  const playPopoutVideoSafely = (video: HTMLVideoElement, wantUnmuted: boolean) => {
    video.muted = !wantUnmuted;
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(() => {});
    });
  };

  // Keep mute state synchronized across master live stream and fallback videos
  useEffect(() => {
    if (masterLiveVideoRef.current) {
      masterLiveVideoRef.current.muted = !isAudioUnmuted;
    }
    if (videoMediaRef.current) {
      videoMediaRef.current.muted = hasMasterLiveStream || !isAudioUnmuted;
    }
    if (videoExtRef.current) {
      videoExtRef.current.muted = hasMasterLiveStream || !isAudioUnmuted;
    }
  }, [isAudioUnmuted, hasMasterLiveStream]);

  useEffect(() => {
    const video = videoMediaRef.current;
    if (!video || hasMasterLiveStream) return;
    if (!activeMediaUrl) {
      video.removeAttribute('src');
      video.removeAttribute('data-src');
      video.load();
      return;
    }
    if (video.getAttribute('data-src') !== activeMediaUrl) {
      video.setAttribute('data-src', activeMediaUrl);
      video.src = activeMediaUrl;
      video.load();
    }
    video.loop = true;
    playPopoutVideoSafely(video, isAudioUnmuted);
  }, [activeMediaUrl, hasMasterLiveStream]);

  useEffect(() => {
    const video = videoExtRef.current;
    if (!video || hasMasterLiveStream) return;

    const streamUrl = activeProgUrl || currentChannel?.streamUrl || currentChannel?.url || '';
    if (hlsInstanceRef.current) {
      hlsInstanceRef.current.destroy();
      hlsInstanceRef.current = null;
    }

    if (Hls.isSupported() && streamUrl.includes('.m3u8')) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        playPopoutVideoSafely(video, isAudioUnmuted);
      });
      hlsInstanceRef.current = hls;
    } else {
      const resolvedUrl = streamUrl || currentChannel?.fallbackUrl || '';
      if (!resolvedUrl) {
        video.removeAttribute('src');
        video.removeAttribute('data-src');
        video.load();
      } else {
        if (video.getAttribute('data-src') !== resolvedUrl) {
          video.setAttribute('data-src', resolvedUrl);
          video.src = resolvedUrl;
          video.load();
        }
        video.loop = true;
        video.onended = null;
        playPopoutVideoSafely(video, isAudioUnmuted);
      }
    }

    return () => {
      if (hlsInstanceRef.current) {
        hlsInstanceRef.current.destroy();
        hlsInstanceRef.current = null;
      }
    };
  }, [currentChannel, activeProgUrl, hasMasterLiveStream]);

  // Only open local webcam fallback if Master live WebRTC stream isn't active
  useEffect(() => {
    if (hasMasterLiveStream) return;
    if (pgmSourceId !== 'cam1' && pvwSourceId !== 'cam1' && pipSourceId !== 'cam1') return;

    let activeStream: MediaStream | null = null;
    const timer = setTimeout(() => {
      navigator.mediaDevices
        ?.getUserMedia({ video: { width: 1280, height: 720 }, audio: true })
        .then((stream) => {
          activeStream = stream;
          if (videoCam1Ref.current) {
            videoCam1Ref.current.srcObject = stream;
            videoCam1Ref.current.play().catch(() => {});
          }
        })
        .catch(() => {});
    }, 900);

    return () => {
      clearTimeout(timer);
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [pgmSourceId, pvwSourceId, pipSourceId, hasMasterLiveStream]);

  useEffect(() => {
    let animId: number;
    const render = () => {
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          const masterEl = masterLiveVideoRef.current;
          if (hasMasterLiveStream && masterEl && masterEl.readyState >= 2) {
            const w = canvasRef.current.width;
            const h = canvasRef.current.height;
            ctx.fillStyle = '#071624';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(masterEl, 0, 0, w, h);

            if (showSafeAreas) {
              ctx.save();
              ctx.strokeStyle = 'rgba(248, 177, 51, 0.8)';
              ctx.lineWidth = 2;
              ctx.setLineDash([8, 6]);
              ctx.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9);
              ctx.strokeStyle = 'rgba(16, 185, 129, 0.85)';
              ctx.setLineDash([6, 4]);
              ctx.strokeRect(w * 0.1, h * 0.1, w * 0.8, h * 0.8);
              ctx.restore();
            }
          } else {
            renderProgramCanvas({
              canvas: canvasRef.current,
              ctx,
              pgmSourceId,
              pvwSourceId,
              layoutMode,
              pipSourceId,
              sourcesMap: sourcesMapRef.current,
              lowerThird: showTicker ? lowerThird : { ...lowerThird, enabled: false },
              tickerText: showTicker ? tickerText : '',
              tickerOffset,
              showBugLogo,
              stationName: 'SEGUROSFLY TV',
              showSafeAreas,
            });
          }
        }
      }
      animId = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animId);
  }, [
    hasMasterLiveStream,
    pgmSourceId,
    pvwSourceId,
    layoutMode,
    pipSourceId,
    lowerThird,
    tickerText,
    tickerOffset,
    showBugLogo,
    showTicker,
    showSafeAreas,
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTickerOffset((prev) => (prev > 4500 ? 0 : prev + 2.5));
    }, 16);
    return () => clearInterval(interval);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const startRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const stream = canvas.captureStream(60);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `SEGUROSFLY_TV_BROADCAST_PGM_${Date.now()}.webm`;
        a.click();
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      // ignore
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden select-none flex items-center justify-center">
      <video ref={masterLiveVideoRef} className="hidden" playsInline autoPlay muted={!isAudioUnmuted} />
      <video ref={videoCam1Ref} className="hidden" preload="metadata" playsInline muted />
      <video ref={videoCam2Ref} className="hidden" preload="metadata" playsInline muted />
      <video
        ref={videoExtRef}
        className="hidden"
        preload="metadata"
        playsInline
        muted={hasMasterLiveStream || !isAudioUnmuted}
        autoPlay
      />
      <video ref={videoMediaRef} className="hidden" preload="metadata" playsInline muted />

      <div className="relative w-full h-full max-w-[177.78vh] max-h-[56.25vw] aspect-video flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={1920}
          height={1080}
          className="w-full h-full object-cover cursor-none"
        />
      </div>

      {/* Barra minimalista auto-ocultable de señal limpia */}
      <div className="absolute top-3 right-3 opacity-0 hover:opacity-100 transition-opacity duration-300 flex flex-wrap items-center gap-2 bg-[#123550]/95 backdrop-blur-md p-2.5 rounded-2xl border-2 border-[#F8B133] shadow-2xl z-50">
        <div className="inline-flex items-center gap-2 px-2.5 text-[13px] text-white font-extrabold">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
          <span>Señal Limpia · PGM 1080p</span>
        </div>

        <button
          type="button"
          onClick={() => setIsAudioUnmuted(!isAudioUnmuted)}
          className={`px-3 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
            isAudioUnmuted
              ? 'bg-emerald-600 text-white border-emerald-400'
              : 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold'
          }`}
        >
          {isAudioUnmuted ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          <span>{isAudioUnmuted ? 'Audio ON' : 'Activar Audio'}</span>
        </button>

        <button
          type="button"
          onClick={() => toggleAcousticAudio()}
          className={`px-3 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
            isAcousticOn
              ? 'bg-[#1b4a70] text-white border-[#F8B133]'
              : 'bg-[#0b2236] text-slate-200 border-[#35648c]'
          }`}
        >
          {isAcousticOn ? <Bell className="w-4 h-4 text-[#F8B133]" /> : <BellOff className="w-4 h-4" />}
          <span>{isAcousticOn ? 'Jingle ON' : 'Jingle OFF'}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowBugLogo(!showBugLogo)}
          className={`px-3 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
            showBugLogo
              ? 'bg-[#1b4a70] text-white border-[#F8B133]'
              : 'bg-[#0b2236] text-slate-200 border-[#35648c]'
          }`}
        >
          {showBugLogo ? <Eye className="w-4 h-4 text-[#F8B133]" /> : <EyeOff className="w-4 h-4" />}
          <span>Logo Mosca</span>
        </button>

        <button
          type="button"
          onClick={() => setShowTicker(!showTicker)}
          className={`px-3 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
            showTicker
              ? 'bg-[#1b4a70] text-white border-[#F8B133]'
              : 'bg-[#0b2236] text-slate-200 border-[#35648c]'
          }`}
        >
          {showTicker ? <Eye className="w-4 h-4 text-[#F8B133]" /> : <EyeOff className="w-4 h-4" />}
          <span>Cinta Inferior</span>
        </button>

        <button
          type="button"
          onClick={() => setShowSafeAreas(!showSafeAreas)}
          className={`px-3 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
            showSafeAreas
              ? 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold'
              : 'bg-[#0b2236] text-white border-[#35648c]'
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>Safe Area (90/80)</span>
        </button>

        {!isRecording ? (
          <button
            type="button"
            onClick={startRecording}
            className="bg-red-600 hover:bg-red-500 text-white font-extrabold text-[13px] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Disc className="w-4 h-4" />
            <span>Grabar</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold text-[13px] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 animate-pulse cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Descargar</span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleFullscreen}
          className="bg-[#0b2236] hover:bg-[#1a496d] text-white font-bold p-2 rounded-xl border border-[#35648c] cursor-pointer"
          title="Pantalla Completa"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
