import React, { useEffect, useRef, useState } from 'react';
import Peer, { DataConnection, MediaConnection } from 'peerjs';
import { SourceId, LayoutMode, LowerThirdConfig, Channel } from '../types';
import { CURATED_CHANNELS } from '../data/curatedChannels';
import { renderProgramCanvas } from '../utils/canvasRenderer';
import { CauchyWebGLProcessor } from '../utils/cauchyWebgl';
import { evaluateHelixVideoState } from '../services/helixMathRuntime';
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
  Sparkles,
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

interface SyncStateSnapshot {
  type?: string;
  pgmSourceId?: SourceId;
  pvwSourceId?: SourceId;
  pipSourceId?: SourceId;
  layoutMode?: LayoutMode;
  lowerThird?: LowerThirdConfig;
  tickerText?: string;
  showBugLogo?: boolean;
  isPanicMode?: boolean;
  currentChannel?: Channel;
  mediaUrl?: string;
  progUrl?: string;
  cauchyGpuEnabled?: boolean;
}

function readStoredMcrSnapshot(): SyncStateSnapshot | null {
  try {
    const raw = localStorage.getItem('segurosfly_mcr_live_state_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed as SyncStateSnapshot;
  } catch {
    // ignore
  }
  return null;
}

export const CleanBroadcastPopoutView: React.FC = () => {
  const initialSnapshotRef = useRef<SyncStateSnapshot | null>(null);
  if (initialSnapshotRef.current === null && typeof window !== 'undefined') {
    initialSnapshotRef.current = readStoredMcrSnapshot() || {};
  }
  const initialSnap = initialSnapshotRef.current || {};

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cauchyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cauchyGlRef = useRef<CauchyWebGLProcessor | null>(null);
  const [cauchyGpuEnabled, setCauchyGpuEnabled] = useState<boolean>(
    initialSnap.cauchyGpuEnabled !== undefined ? Boolean(initialSnap.cauchyGpuEnabled) : true
  );
  const [cauchyReady, setCauchyReady] = useState(false);

  const [isAudioUnmuted, setIsAudioUnmuted] = useState(true);
  const [showBugLogo, setShowBugLogo] = useState<boolean>(
    initialSnap.showBugLogo !== undefined ? initialSnap.showBugLogo : true
  );
  const [showTicker, setShowTicker] = useState(true);
  const [showSafeAreas, setShowSafeAreas] = useState(false);
  const [isPanicMode, setIsPanicMode] = useState<boolean>(Boolean(initialSnap.isPanicMode));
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

  const [pgmSourceId, setPgmSourceId] = useState<SourceId>(initialSnap.pgmSourceId || 'cam1');
  const [pvwSourceId, setPvwSourceId] = useState<SourceId>(initialSnap.pvwSourceId || 'external');
  const [pipSourceId, setPipSourceId] = useState<SourceId>(initialSnap.pipSourceId || 'cam2');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(initialSnap.layoutMode || 'full');
  const [activeMediaUrl, setActiveMediaUrl] = useState<string>(() => {
    if (typeof initialSnap.mediaUrl === 'string' && initialSnap.mediaUrl && !initialSnap.mediaUrl.includes('/media-segurosfly/viaje-')) {
      return initialSnap.mediaUrl;
    }
    return sanitizeStoredUrl('SEGUROSFLY_tv_active_media_url');
  });
  const [activeProgUrl, setActiveProgUrl] = useState<string>(() => {
    if (typeof initialSnap.progUrl === 'string' && initialSnap.progUrl && !initialSnap.progUrl.includes('/media-segurosfly/viaje-')) {
      return initialSnap.progUrl;
    }
    return sanitizeStoredUrl('SEGUROSFLY_tv_active_prog_url');
  });
  const [hasMasterLiveStream, setHasMasterLiveStream] = useState(false);
  const [masterVideoReady, setMasterVideoReady] = useState(false);
  const [reconnectTick, setReconnectTick] = useState(0);

  const [lowerThird, setLowerThird] = useState<LowerThirdConfig>(
    initialSnap.lowerThird || {
      enabled: true,
      title: 'SEGUROSFLY TV // ASISTENCIA AL VIAJERO +190 PAÍSES',
      subtitle: 'PLANES SMART, PLUS SCHENGEN Y MAX • WHATSAPP +1 936 548 6775',
      location: 'COBERTURA GLOBAL 24/7 • segurosfly.com',
      theme: 'SEGUROSFLY',
      maskHeight: 'tall_broadcast',
    }
  );

  const [tickerText, setTickerText] = useState<string>(
    initialSnap.tickerText ||
      'SEGUROSFLY TV // CANAL OFICIAL DE ASISTENCIA AL VIAJERO 24/7 EN +190 PAÍSES • WHATSAPP +1 936 548 6775'
  );
  const tickerOffset = 0;

  const masterLiveVideoRef = useRef<HTMLVideoElement | null>(null);
  const videoCam1Ref = useRef<HTMLVideoElement | null>(null);
  const videoCam2Ref = useRef<HTMLVideoElement | null>(null);
  const videoExtRef = useRef<HTMLVideoElement | null>(null);
  const videoMediaRef = useRef<HTMLVideoElement | null>(null);
  const sourcesMapRef = useRef<Map<SourceId, HTMLVideoElement | null>>(new Map());

  const [currentChannel, setCurrentChannel] = useState<Channel>(
    initialSnap.currentChannel || CURATED_CHANNELS[0]
  );
  const hlsInstanceRef = useRef<Hls | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const dataConnRef = useRef<DataConnection | null>(null);
  const callRef = useRef<MediaConnection | null>(null);

  const applySyncState = (data: SyncStateSnapshot) => {
    if (!data || typeof data !== 'object') return;
    if (data.pgmSourceId) setPgmSourceId(data.pgmSourceId);
    if (data.pvwSourceId) setPvwSourceId(data.pvwSourceId);
    if (data.pipSourceId) setPipSourceId(data.pipSourceId);
    if (data.layoutMode) setLayoutMode(data.layoutMode);
    if (data.lowerThird) setLowerThird(data.lowerThird);
    if (data.tickerText) setTickerText(data.tickerText);
    if (data.showBugLogo !== undefined) setShowBugLogo(data.showBugLogo);
    if (data.isPanicMode !== undefined) setIsPanicMode(Boolean(data.isPanicMode));
    if (data.currentChannel) setCurrentChannel(data.currentChannel);
    if (typeof data.mediaUrl === 'string' && !data.mediaUrl.includes('/media-segurosfly/viaje-')) {
      setActiveMediaUrl(data.mediaUrl);
    }
    if (typeof data.progUrl === 'string' && !data.progUrl.includes('/media-segurosfly/viaje-')) {
      setActiveProgUrl(data.progUrl);
    }
    if (data.cauchyGpuEnabled !== undefined) {
      setCauchyGpuEnabled(Boolean(data.cauchyGpuEnabled));
    }
  };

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

        conn.on('data', (raw: unknown) => {
          if (isCancelled || !raw || typeof raw !== 'object') return;
          const payload = raw as SyncStateSnapshot;
          if (payload.type === 'SYNC_STATE' || payload.type === 'VIEWER_STATE_SYNC') {
            applySyncState(payload);
          }
        });

        conn.on('close', () => {
          if (isCancelled) return;
          setHasMasterLiveStream(false);
          setMasterVideoReady(false);
          retryTimer = setTimeout(() => setReconnectTick((t) => t + 1), 3000);
        });

        conn.on('error', () => {
          if (isCancelled) return;
          setHasMasterLiveStream(false);
          setMasterVideoReady(false);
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
              setIsAudioUnmuted(false);
              masterEl.play().catch(() => {});
            });
          }
        });

        incomingCall.on('close', () => {
          if (isCancelled) return;
          setHasMasterLiveStream(false);
          setMasterVideoReady(false);
        });
      });

      peer.on('error', () => {
        if (isCancelled) return;
        setHasMasterLiveStream(false);
        setMasterVideoReady(false);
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

  // BroadcastChannel + localStorage storage event state sync for instant updates across tabs
  useEffect(() => {
    let bc: BroadcastChannel | null = null;
    const latestStored = readStoredMcrSnapshot();
    if (latestStored) {
      applySyncState(latestStored);
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'segurosfly_mcr_live_state_v1' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as SyncStateSnapshot;
          applySyncState(parsed);
        } catch {
          // ignore
        }
      }
    };

    try {
      window.addEventListener('storage', handleStorage);
      bc = new BroadcastChannel('SEGUROSFLY_mcr_sync_channel');
      bc.onmessage = (event) => {
        const data = event.data as SyncStateSnapshot | undefined;
        if (!data) return;
        if (data.type === 'SYNC_STATE') {
          applySyncState(data);
        }
      };
      bc.postMessage({ type: 'REQUEST_INITIAL_STATE' });
    } catch {
      // ignore
    }

    return () => {
      window.removeEventListener('storage', handleStorage);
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

  // Pause duplicate fallback decoders when live Master stream is active, and sync mute state
  useEffect(() => {
    if (masterLiveVideoRef.current) {
      masterLiveVideoRef.current.muted = !isAudioUnmuted;
    }
    const isMediaActive = !hasMasterLiveStream && (pgmSourceId === 'media' || (layoutMode !== 'full' && pipSourceId === 'media'));
    const isExtActive = !hasMasterLiveStream && (pgmSourceId === 'external' || (layoutMode !== 'full' && pipSourceId === 'external'));
    if (videoMediaRef.current) {
      videoMediaRef.current.muted = hasMasterLiveStream || !isAudioUnmuted || !isMediaActive;
      if (!isMediaActive && !videoMediaRef.current.paused) {
        videoMediaRef.current.pause();
      } else if (isMediaActive && videoMediaRef.current.paused && videoMediaRef.current.getAttribute('src')) {
        playPopoutVideoSafely(videoMediaRef.current, isAudioUnmuted);
      }
    }
    if (videoExtRef.current) {
      videoExtRef.current.muted = hasMasterLiveStream || !isAudioUnmuted || !isExtActive;
      if (!isExtActive && !videoExtRef.current.paused) {
        videoExtRef.current.pause();
      } else if (isExtActive && videoExtRef.current.paused && videoExtRef.current.getAttribute('src')) {
        playPopoutVideoSafely(videoExtRef.current, isAudioUnmuted);
      }
    }
  }, [isAudioUnmuted, hasMasterLiveStream, pgmSourceId, pipSourceId, layoutMode]);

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
    const isMediaActive = pgmSourceId === 'media' || (layoutMode !== 'full' && pipSourceId === 'media');
    playPopoutVideoSafely(video, isAudioUnmuted && isMediaActive);
  }, [activeMediaUrl, hasMasterLiveStream, pgmSourceId, pipSourceId, layoutMode]);

  useEffect(() => {
    const video = videoExtRef.current;
    if (!video || hasMasterLiveStream) return;

    const streamUrl = activeProgUrl || currentChannel?.streamUrl || currentChannel?.url || '';
    if (hlsInstanceRef.current) {
      hlsInstanceRef.current.destroy();
      hlsInstanceRef.current = null;
    }

    const isExtActive = pgmSourceId === 'external' || (layoutMode !== 'full' && pipSourceId === 'external');

    if (Hls.isSupported() && streamUrl.includes('.m3u8')) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        playPopoutVideoSafely(video, isAudioUnmuted && isExtActive);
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
        playPopoutVideoSafely(video, isAudioUnmuted && isExtActive);
      }
    }

    return () => {
      if (hlsInstanceRef.current) {
        hlsInstanceRef.current.destroy();
        hlsInstanceRef.current = null;
      }
    };
  }, [currentChannel, activeProgUrl, hasMasterLiveStream, pgmSourceId, pipSourceId, layoutMode]);

  // Only open local webcam fallback if Master live WebRTC stream isn't active AND cam1 is actually on PGM/PiP
  useEffect(() => {
    if (hasMasterLiveStream) return;
    const cam1Visible =
      pgmSourceId === 'cam1' || (layoutMode !== 'full' && (pipSourceId === 'cam1' || pvwSourceId === 'cam1'));
    if (!cam1Visible) return;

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
  }, [pgmSourceId, pvwSourceId, pipSourceId, layoutMode, hasMasterLiveStream]);

  useEffect(() => {
    if (cauchyGpuEnabled && cauchyCanvasRef.current) {
      if (!cauchyGlRef.current) {
        cauchyGlRef.current = new CauchyWebGLProcessor();
      }
      setCauchyReady(cauchyGlRef.current.init(cauchyCanvasRef.current, true));
    } else {
      setCauchyReady(false);
    }
  }, [cauchyGpuEnabled]);

  useEffect(() => {
    return () => {
      cauchyGlRef.current?.dispose();
      cauchyGlRef.current = null;
    };
  }, []);

  const useDirectGpuVideo =
    hasMasterLiveStream &&
    masterVideoReady &&
    !showSafeAreas &&
    !isRecording &&
    !(cauchyGpuEnabled && cauchyReady);

  useEffect(() => {
    // Zero-Copy optimization only when Optical GPU shader is explicitly turned off
    if (useDirectGpuVideo) return;

    let animId: number;
    const render = () => {
      const helix = evaluateHelixVideoState();
      const masterEl = masterLiveVideoRef.current;
      const canUseMasterEl =
        hasMasterLiveStream && masterEl && masterEl.readyState >= 2 && masterEl.videoWidth > 0;

      if (
        canUseMasterEl &&
        cauchyGpuEnabled &&
        cauchyReady &&
        cauchyGlRef.current &&
        !showSafeAreas &&
        !isRecording
      ) {
        cauchyGlRef.current.renderFrame(
          masterEl,
          helix.cauchyA,
          helix.cauchyB,
          0.30,
          {
            timeSec: helix.timeSec,
            blochPhase: helix.blochPhase,
            curlEnergy: helix.curlEnergy,
            weberGain: helix.weberContrastGain,
          }
        );
      } else if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          if (canUseMasterEl) {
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
              isPanicMode,
              stationName: 'SEGUROSFLY TV',
              showSafeAreas,
            });
          }

          if (cauchyGpuEnabled && cauchyReady && cauchyGlRef.current) {
            cauchyGlRef.current.renderFrame(
              canvasRef.current,
              helix.cauchyA,
              helix.cauchyB,
              0.30,
              {
                timeSec: helix.timeSec,
                blochPhase: helix.blochPhase,
                curlEnergy: helix.curlEnergy,
                weberGain: helix.weberContrastGain,
              }
            );
          }
        }
      }
      animId = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animId);
  }, [
    useDirectGpuVideo,
    hasMasterLiveStream,
    pgmSourceId,
    pvwSourceId,
    layoutMode,
    pipSourceId,
    lowerThird,
    tickerText,
    showBugLogo,
    showTicker,
    showSafeAreas,
    isPanicMode,
    cauchyGpuEnabled,
    cauchyReady,
    isRecording,
  ]);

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
    const activeCanvas =
      cauchyGpuEnabled && cauchyReady && cauchyCanvasRef.current
        ? cauchyCanvasRef.current
        : canvasRef.current;
    if (!activeCanvas) return;
    try {
      const stream = activeCanvas.captureStream(60);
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
      <video ref={videoCam1Ref} className="fixed w-px h-px opacity-0 pointer-events-none" preload="metadata" playsInline muted />
      <video ref={videoCam2Ref} className="fixed w-px h-px opacity-0 pointer-events-none" preload="metadata" playsInline muted />
      <video
        ref={videoExtRef}
        className="fixed w-px h-px opacity-0 pointer-events-none"
        preload="metadata"
        playsInline
        muted={hasMasterLiveStream || !isAudioUnmuted}
        autoPlay
      />
      <video ref={videoMediaRef} className="fixed w-px h-px opacity-0 pointer-events-none" preload="metadata" playsInline muted />

      <div className="relative w-full h-full max-w-[177.78vh] max-h-[56.25vw] aspect-video flex items-center justify-center overflow-hidden">
        <video
          ref={masterLiveVideoRef}
          onLoadedData={() => {
            if (masterLiveVideoRef.current && masterLiveVideoRef.current.videoWidth > 0) {
              setMasterVideoReady(true);
            }
          }}
          onPlaying={() => {
            if (masterLiveVideoRef.current && masterLiveVideoRef.current.videoWidth > 0) {
              setMasterVideoReady(true);
            }
          }}
          className={
            useDirectGpuVideo
              ? 'w-full h-full object-contain cursor-none'
              : 'fixed w-px h-px opacity-0 pointer-events-none'
          }
          playsInline
          autoPlay
          muted={!isAudioUnmuted}
        />
        <canvas
          ref={canvasRef}
          width={1920}
          height={1080}
          className={
            useDirectGpuVideo || (cauchyGpuEnabled && cauchyReady)
              ? 'hidden'
              : 'w-full h-full object-cover cursor-none'
          }
        />
        <canvas
          ref={cauchyCanvasRef}
          width={1920}
          height={1080}
          className={
            !useDirectGpuVideo && cauchyGpuEnabled && cauchyReady
              ? 'w-full h-full object-cover cursor-none'
              : 'hidden'
          }
        />
      </div>

      {/* Barra minimalista auto-ocultable de señal limpia */}
      <div className="absolute top-3 right-3 opacity-0 hover:opacity-100 transition-opacity duration-300 flex flex-wrap items-center gap-2 cauchy-glass p-2.5 rounded-2xl border-2 border-[#F8B133] z-50">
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
          onClick={() => setCauchyGpuEnabled((prev) => !prev)}
          className={`px-3 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
            cauchyGpuEnabled
              ? 'bg-emerald-600 text-white border-emerald-400'
              : 'bg-[#0b2236] text-slate-200 border-[#35648c]'
          }`}
          title="Activar óptica analítica Cauchy y leyes HELIX en GPU"
        >
          <Sparkles className="w-4 h-4" />
          <span>{cauchyGpuEnabled ? 'Óptica GPU ON' : 'Óptica GPU OFF'}</span>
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
