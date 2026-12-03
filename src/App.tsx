import React, { useState, useEffect, useRef } from 'react';
import Peer, { MediaConnection, DataConnection } from 'peerjs';
import { StatusBar } from './components/StatusBar';
import { Multiviewer } from './components/Multiviewer';
import { TBarSwitcher } from './components/TBarSwitcher';
import { AudioConsole } from './components/AudioConsole';
import { CharacterGenerator } from './components/CharacterGenerator';
import { MediaPoolManager } from './components/MediaPoolManager';
import { UnifiedBroadcastScheduleManager } from './components/UnifiedBroadcastScheduleManager';
import { MobileCameraModal } from './components/MobileCameraModal';
import { MobileReporterView } from './components/MobileReporterView';
import { ProgramOutputModal } from './components/ProgramOutputModal';
import { PublicViewerModal } from './components/PublicViewerModal';
import { LiveViewerView } from './components/LiveViewerView';
import { CleanBroadcastPopoutView } from './components/CleanBroadcastPopoutView';
import { SegurosFlyLivingOverlay } from './components/SegurosFlyOverlayView';
import { StudioCamNarrationBar } from './components/StudioCamNarrationBar';
import { DiagnosticPanel } from './components/DiagnosticPanel';

import { MasterControlBar } from './components/MasterControlBar';
import { LiveRealityShoppingBar } from './components/LiveRealityShoppingBar';
import { FloatingMcrDock } from './components/FloatingMcrDock';
import SEGUROSFLYTvPC from './components/SegurosFlyTvBackground';
import { CURATED_CHANNELS } from './data/curatedChannels';
import {
  DEFAULT_TRAVEL_PLAYLIST,
  buildDefaultTravelScheduleItems,
} from './data/defaultTravelPlaylist';

import {
  SourceId,
  ExternalChannelId,
  LayoutMode,
  PlayoutMode,
  LowerThirdConfig,
  TickerItem,
  MediaClip,
  AudioChannelState,
  ScheduleItem,
  ScheduleClipItem,
  Channel,
} from './types';
import Hls from 'hls.js';

const INITIAL_MEDIA_CLIPS: MediaClip[] = [
  {
    id: 'clip-1',
    title: 'SEGUROSFLY // PLAN SMART — ASISTENCIA MÉDICA INTERNACIONAL',
    duration: '00:30',
    url: '/media-segurosfly/viaje-1.mp4',
    category: 'COMERCIAL',
  },
  {
    id: 'clip-2',
    title: 'SEGUROSFLY // PLAN PLUS SCHENGEN & COBERTURA EUROPA',
    duration: '00:25',
    url: '/media-segurosfly/viaje-2.mp4',
    category: 'COMERCIAL',
  },
  {
    id: 'clip-3',
    title: 'SEGUROSFLY // EXPERIENCIA VIP PRIORITY PASS & eSIM GLOBAL',
    duration: '00:20',
    url: '/media-segurosfly/viaje-4.mp4',
    category: 'INTRO',
  },
];

function sanitizeMediaUrl(url?: string, fallbackIndex = 1, stripBlob = false): string {
  const safeFallback = `/media-segurosfly/viaje-${((fallbackIndex - 1) % 5) + 1}.mp4`;
  if (!url || typeof url !== 'string') return safeFallback;
  if (url.startsWith('/media-segurosfly/') && !/^\/media-segurosfly\/viaje-[1-5]\.mp4$/.test(url)) {
    return safeFallback;
  }
  if (stripBlob && url.startsWith('blob:')) return safeFallback;
  return url;
}

const INITIAL_TICKER_ITEMS: TickerItem[] = [
  {
    id: 't-1',
    text: 'SEGUROSFLY TV // ASISTENCIA MÉDICA INTERNACIONAL 24/7 & REQUISITO VISA SCHENGEN',
    category: 'NOTICIA',
    active: true,
  },
  {
    id: 't-2',
    text: 'VIAJA PROTEGIDO EN +190 PAÍSES DESDE USD 0.99/DÍA CON RESPALDO KORIS GENERAL INSURANCE & LLOYD’S OF LONDON',
    category: 'COMUNICADO',
    active: true,
  },
  {
    id: 't-3',
    text: 'PLANES SMART, PLUS Y MAX: TELEMEDICINA 24/7, CANCELACIÓN DE VUELO, EQUIPAJE Y CONECTIVIDAD eSIM',
    category: 'NOTICIA',
    active: true,
  },
  {
    id: 't-4',
    text: 'ATENCIÓN INMEDIATA Y COTIZACIÓN EN VIVO POR WHATSAPP +1 936 548 6775 • SEGUROSFLY.COM',
    category: 'COMUNICADO',
    active: true,
  },
];

export default function App() {
  // Mode detection: Reporter Phone vs Clean Broadcast Output vs Studio Master
  const [isReporterMode, setIsReporterMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      return p.get('mode') === 'reporter';
    }
    return false;
  });

  const [isBroadcastPopout, setIsBroadcastPopout] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      return p.get('mode') === 'broadcast';
    }
    return false;
  });

  const [isLiveOverlay, setIsLiveOverlay] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      return p.get('mode') === 'overlay';
    }
    return false;
  });

  const [isViewerMode, setIsViewerMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      return p.get('mode') === 'viewer';
    }
    return false;
  });

  const [roomId, setRoomId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const urlRoom = p.get('room');
      if (urlRoom) return urlRoom;
      
      let storedRoom = localStorage.getItem('segurosfly_studio_room_id') || sessionStorage.getItem('segurosfly_studio_room_id');
      if (!storedRoom) {
        storedRoom = 'segurosfly-tv-live';
        localStorage.setItem('segurosfly_studio_room_id', storedRoom);
      }
      return storedRoom;
    }
    return 'segurosfly-tv-live';
  });

  // Master Video Switcher state: Red Review Screen (PGM) boots directly on 5-video continuous travel loop; Carátula toggles SegurosFly cover on demand
  const [isStartupCover, setIsStartupCover] = useState<boolean>(false);
  const [pgmSourceId, setPgmSourceId] = useState<SourceId>('external');
  const [pvwSourceId, setPvwSourceId] = useState<SourceId>('cam1');
  const [pipSourceId, setPipSourceId] = useState<SourceId>('cam2');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('full');
  const [activeTravelSlotIndex, setActiveTravelSlotIndex] = useState<number>(0);

  // External free channel streams & Curated Grid
  const [channelList, setChannelList] = useState<Channel[]>(CURATED_CHANNELS);
  const [currentChannel, setCurrentChannel] = useState<Channel>(CURATED_CHANNELS[0]);
  const [externalChannel, setExternalChannel] = useState<ExternalChannelId>(CURATED_CHANNELS[0].id);

  // Mobile WebRTC Reporter & Public Viewer Connections on Master Studio
  const [isPhoneConnected, setIsPhoneConnected] = useState<boolean>(false);
  const [mobileReporterName, setMobileReporterName] = useState<string>('REPORTERO MÓVIL (EXTERIORES)');
  const [mobileReporterLocation, setMobileReporterLocation] = useState<string>('COBERTURA MUNDIAL 24/7');
  const [viewerCount, setViewerCount] = useState<number>(0);
  const [isViewerModalOpen, setIsViewerModalOpen] = useState<boolean>(false);
  const masterPeerRef = useRef<Peer | null>(null);
  const activeCallRef = useRef<MediaConnection | null>(null);
  const activeDataConnRef = useRef<DataConnection | null>(null);
  const viewerConnsRef = useRef<Map<string, DataConnection>>(new Map());
  const pgmCanvasElRef = useRef<HTMLCanvasElement | null>(null);

  // Video Elements Map for Canvas Engine (cam1: PC Studio, cam2: Mobile, external: Programación, media: Comerciales)
  const sourcesMapRef = useRef<Map<SourceId, HTMLVideoElement | null>>(new Map());

  // Character Generator state (loads saved state if available)
  const [lowerThird, setLowerThird] = useState<LowerThirdConfig>(() => {
    try {
      const saved = localStorage.getItem('segurosfly_current_lower_third');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return {
      enabled: true,
      title: 'ESPACIO PUBLICITARIO // SEGUROSFLY LIVE — MÁS QUE UN SEGURO DE VIAJE', subtitle: 'ASISTENCIA MÉDICA 24/7 • REQUISITO SCHENGEN • eSIM + SALAS VIP • DESDE USD 0.99/DÍA', location: 'COBERTURA +190 PAÍSES • segurosfly.com',
      theme: 'SEGUROSFLY',
      priceTag: 'DESDE USD $0.99/DIA', whatsapp: '+1 936 548 6775', maskHeight: 'tall_broadcast',
    };
  });

  const [tickerItems, setTickerItems] = useState<TickerItem[]>(() => {
    try {
      const saved = localStorage.getItem('segurosfly_current_ticker_items');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return INITIAL_TICKER_ITEMS;
  });
  const [tickerOffset, setTickerOffset] = useState(0);

  // 15-Day TV Grid Schedule state with localStorage persistence (seeded with 5-video travel loop)
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>(() => {
    try {
      const saved = localStorage.getItem('segurosfly_tv_schedule_v1');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((it: ScheduleItem, idx: number) => ({
            ...it,
            mediaUrl: sanitizeMediaUrl(it.mediaUrl, idx + 1, true),
            items: Array.isArray(it.items)
              ? it.items.map((c: ScheduleClipItem) => ({
                  ...c,
                  mediaUrl: sanitizeMediaUrl(c.mediaUrl, idx + 1, true),
                }))
              : it.items,
          }));
        }
      }
    } catch (_) {}
    return buildDefaultTravelScheduleItems();
  });

  const [playoutMode, setPlayoutMode] = useState<PlayoutMode | 'loop'>('loop');
  const [lastTriggeredItemId, setLastTriggeredItemId] = useState<string | null>(null);
  const [currentlyPlayingItemId, setCurrentlyPlayingItemId] = useState<string | null>(null);
  const [currentlyPlayingClipId, setCurrentlyPlayingClipId] = useState<string | null>(null);

  // Save schedule items persistently whenever updated
  useEffect(() => {
    try {
      localStorage.setItem('segurosfly_tv_schedule_v1', JSON.stringify(scheduleItems));
    } catch (_) {}
  }, [scheduleItems]);

  // Media Pool state (COMERCIALES, SPOTS, PAUTA LOCAL) with localStorage persistence
  const [mediaClips, setMediaClips] = useState<MediaClip[]>(() => {
    try {
      const saved = localStorage.getItem('segurosfly_tv_media_clips_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((c: MediaClip, idx: number) => ({
            ...c,
            url: sanitizeMediaUrl(c.url, idx + 1, true),
            isLocal: false,
          }));
        }
      }
    } catch (_) {}
    return INITIAL_MEDIA_CLIPS;
  });
  const [activeClipId, setActiveClipId] = useState<string | null>(null);
  const [autoReturnToStudio, setAutoReturnToStudio] = useState(true);

  // Save commercial clips persistently whenever updated
  useEffect(() => {
    try {
      localStorage.setItem('segurosfly_tv_media_clips_v1', JSON.stringify(mediaClips));
    } catch (_) {}
  }, [mediaClips]);

  // Save lower third persistently
  useEffect(() => {
    try {
      localStorage.setItem('segurosfly_current_lower_third', JSON.stringify(lowerThird));
    } catch (_) {}
  }, [lowerThird]);

  // Save ticker persistently
  useEffect(() => {
    try {
      localStorage.setItem('segurosfly_current_ticker_items', JSON.stringify(tickerItems));
    } catch (_) {}
  }, [tickerItems]);

  // Audio Console state (Cam 1: PC, Cam 2: Móvil, External: Programación, Media: Comerciales, Master)
  const [audioChannels, setAudioChannels] = useState<AudioChannelState[]>([
    { id: 'cam1', label: 'CAM 1 // ESTUDIO PC', volume: 0.9, muted: false, solo: false },
    { id: 'cam2', label: 'CAM 2 // REPORTERO MÓVIL', volume: 0.9, muted: false, solo: false },
    { id: 'external', label: 'SEÑAL 3 // PROGRAMACIÓN TV', volume: 0.85, muted: false, solo: false },
    { id: 'media', label: 'SEÑAL 4 // COMERCIALES / SPOTS', volume: 0.9, muted: true, solo: false },
    { id: 'master', label: 'MASTER MIXER // SALA PGM', volume: 1.0, muted: false, solo: false },
  ]);

  // Audio Monitor selector (Red Review Screen PGM vs Cue vs Solo Source)
  const [audioMonitorSource, setAudioMonitorSource] = useState<'pgm' | 'pvw' | SourceId>('pgm');

  // Diagnostic panel & Modals state
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false);
  const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false);

  // Global Audio Unlock state (browser autoplay compliance)
  const [isAudioUnmuted, setIsAudioUnmuted] = useState(false);

  // PC Camera & Mic Hardware State for Studio Cam Bar
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);
  const [isGraphicsActive, setIsGraphicsActive] = useState(true);

  // Hls.js instance reference for cleanup
  const hlsExtRef = useRef<Hls | null>(null);
  const standbyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const onProgEndedRef = useRef<() => void>(() => {});
  const onMediaEndedRef = useRef<() => void>(() => {});

  // Safe video starter: never stalls if browser autoplay rejects unmuted playback
  const playVideoSafely = (video: HTMLVideoElement | null | undefined, wantUnmuted: boolean) => {
    if (!video) return;
    video.muted = !wantUnmuted;
    if (wantUnmuted) {
      video.volume = 1;
    }
    const attempt = video.play();
    if (attempt && typeof attempt.catch === 'function') {
      attempt.catch(() => {
        video.muted = true;
        video.play().catch(() => {});
      });
    }
  };

  // Handler to unpause/unlock HTML5 audio
  const handleToggleAudioUnmute = () => {
    const nextState = !isAudioUnmuted;
    setIsAudioUnmuted(nextState);

    sourcesMapRef.current.forEach((video) => {
      if (video) {
        if (nextState) {
          playVideoSafely(video, true);
        } else {
          video.muted = true;
        }
      }
    });
  };

  // Helper to generate animated broadcast standby feed for CAM 2
  const resetCam2ToStandby = () => {
    let canvas = standbyCanvasRef.current;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      standbyCanvasRef.current = canvas;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    const drawStandby = () => {
      if (!ctx || !canvas) return;
      frame++;

      // Background gradient (SegurosFly Navy)
      const grad = ctx.createLinearGradient(0, 0, 1280, 720);
      grad.addColorStop(0, '#071624');
      grad.addColorStop(1, '#123550');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);

      // Grid lines
      ctx.strokeStyle = '#1e4a73';
      ctx.lineWidth = 1;
      for (let x = 0; x < 1280; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 720);
        ctx.stroke();
      }
      for (let y = 0; y < 720; y += 80) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1280, y);
        ctx.stroke();
      }

      // Radar Circle
      const cx = 640;
      const cy = 340;
      ctx.strokeStyle = '#F8B133';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 140, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.stroke();

      // Sweeping radar hand
      const angle = (frame * 0.04) % (Math.PI * 2);
      ctx.strokeStyle = '#F8B133';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * 140, cy + Math.sin(angle) * 140);
      ctx.stroke();

      // Center Icon/Text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CAM 2 // REPORTERO MÓVIL', 640, 520);

      ctx.fillStyle = '#F8B133';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('ESPERANDO CONEXIÓN WEBRTC (ESCANEA EL QR CON EL TELÉFONO)', 640, 560);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '18px sans-serif';
      ctx.fillText('SEGUROSFLY TV • ASISTENCIA AL VIAJERO 24/7 (+190 PAÍSES)', 640, 600);

      // Pulse badge
      ctx.fillStyle = frame % 40 < 20 ? '#F8B133' : '#b45309';
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();

      // Request next frame only if standby is active
      if (!isPhoneConnected) {
        requestAnimationFrame(drawStandby);
      }
    };

    drawStandby();

    try {
      const stream = canvas.captureStream(15);
      const videoCam2 = sourcesMapRef.current.get('cam2');
      if (videoCam2) {
        videoCam2.srcObject = stream;
        videoCam2.play().catch(() => {});
      }
    } catch (e) {
      console.warn('Canvas captureStream not supported in this browser context:', e);
    }
  };

  // Helper to load HLS streams safely into the external video element
  const loadExternalStream = (channelId: string) => {
    const video = sourcesMapRef.current.get('external');
    if (!video) return;

    const matchedChannel = channelList.find((c) => c.id === channelId) || CURATED_CHANNELS[0];
    setCurrentChannel(matchedChannel);
    setExternalChannel(matchedChannel.id);

    const streamUrl = matchedChannel.streamUrl || matchedChannel.url || '';

    if (hlsExtRef.current) {
      hlsExtRef.current.destroy();
      hlsExtRef.current = null;
    }

    if (Hls.isSupported() && streamUrl.includes('.m3u8')) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
      });

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch((e) => {
          console.warn('Autoplay prevented on external channel:', e);
        });
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.warn('Network error loading HLS, recovering...', data);
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.warn('Media error in HLS, recovering...', data);
              hls.recoverMediaError();
              break;
            default:
              console.warn('Unrecoverable HLS error, switching to fallback:', data);
              hls.destroy();
              video.src = matchedChannel.fallbackUrl || '/media-segurosfly/viaje-1.mp4';
              video.play().catch(() => {});
              break;
          }
        }
      });

      hlsExtRef.current = hls;
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = streamUrl;
      video.play().catch(() => {});
    } else {
      video.src = matchedChannel.fallbackUrl || streamUrl;
      video.play().catch(() => {});
    }
  };

  // Connect custom external URL from user input or IPTV browser
  const handleConnectCustomExternalUrl = (url: string, name?: string) => {
    const customId = `custom-${Date.now()}`;
    const newChan: Channel = {
      id: customId,
      name: name || `Stream Personalizado`,
      category: 'GLOBAL',
      streamUrl: url,
      fallbackUrl: '/media-segurosfly/viaje-1.mp4',
      badge: 'IPTV',
      country: 'GLOBAL',
      description: 'Canal en vivo sintonizado manualmente',
    };

    setChannelList((prev) => [newChan, ...prev]);
    setCurrentChannel(newChan);
    setExternalChannel(newChan.id);
    loadExternalStream(newChan.id);
  };

  // Add custom channel from ChannelSelector modal
  const handleAddCustomChannel = (newChan: Channel) => {
    setChannelList((prev) => [newChan, ...prev]);
    setCurrentChannel(newChan);
    setExternalChannel(newChan.id);
    loadExternalStream(newChan.id);
  };

  // Remove channel
  const handleRemoveCustomChannel = (id: string) => {
    setChannelList((prev) => prev.filter((c) => c.id !== id));
  };

  // Select channel from list
  const handleSelectChannel = (channel: Channel) => {
    setCurrentChannel(channel);
    setExternalChannel(channel.id);
    loadExternalStream(channel.id);
  };

  // Refresh all signals (Webcam, external streams)
  const handleRefreshAllSignals = () => {
    const videoCam1 = sourcesMapRef.current.get('cam1');
    if (videoCam1) {
      navigator.mediaDevices
        ?.getUserMedia({ video: true, audio: true })
        .then((stream) => {
          videoCam1.srcObject = stream;
          videoCam1.play().catch(() => {});
          setIsCameraActive(true);
          setIsMicActive(true);
        })
        .catch(() => {
          videoCam1.src = '/media-segurosfly/viaje-1.mp4';
          videoCam1.loop = true;
          videoCam1.play().catch(() => {});
        });
    }
    loadExternalStream(externalChannel);
  };

  // Attach local PC camera/mic to Cam 1
  const handleAttachStreamToCam1 = (stream: MediaStream | null) => {
    const videoCam1 = sourcesMapRef.current.get('cam1');
    if (!videoCam1) return;

    if (stream) {
      videoCam1.srcObject = stream;
      videoCam1.muted = !isAudioUnmuted;
      videoCam1.play().catch(() => {});
      setIsCameraActive(stream.getVideoTracks().some((t) => t.enabled));
      setIsMicActive(stream.getAudioTracks().some((t) => t.enabled));
    } else {
      videoCam1.srcObject = null;
      videoCam1.src = '/media-segurosfly/viaje-1.mp4';
      videoCam1.loop = true;
      videoCam1.play().catch(() => {});
      setIsCameraActive(false);
      setIsMicActive(false);
    }
  };

  // Setup Video Elements on Startup (skipped on remote mobile / viewer modes)
  useEffect(() => {
    if (isReporterMode || isViewerMode || isBroadcastPopout || isLiveOverlay) return;

    // 1. Setup Cam 1 (Webcam or Studio Local)
    const videoCam1 = document.createElement('video');
    videoCam1.preload = 'metadata';
    videoCam1.autoplay = true;
    videoCam1.muted = true;
    videoCam1.playsInline = true;

    navigator.mediaDevices
      ?.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        videoCam1.srcObject = stream;
        videoCam1.play().catch(() => {});
        setIsCameraActive(true);
        setIsMicActive(true);
      })
      .catch((err) => {
        console.warn('Cámara/Micrófono de PC no detectados en inicio:', err);
        videoCam1.src = '/media-segurosfly/viaje-1.mp4';
        videoCam1.loop = true;
        videoCam1.play().catch(() => {});
      });

    sourcesMapRef.current.set('cam1', videoCam1);

    // 2. Setup Cam 2 (Mobile Reporter / Street WebRTC Node)
    const videoCam2 = document.createElement('video');
    videoCam2.preload = 'metadata';
    videoCam2.autoplay = true;
    videoCam2.muted = true;
    videoCam2.playsInline = true;
    sourcesMapRef.current.set('cam2', videoCam2);
    resetCam2ToStandby();

    // 3. Setup SEÑAL 3 Video (PROGRAMACIÓN TV 24/7 — BUCLE DE 5 VIDEOS EN PVW)
    const videoExt = document.createElement('video');
    videoExt.preload = 'metadata';
    videoExt.autoplay = true;
    videoExt.muted = true;
    videoExt.playsInline = true;
    const initialProgUrl = sanitizeMediaUrl(
      scheduleItems[0]?.mediaUrl || scheduleItems[0]?.items?.[0]?.mediaUrl,
      1
    );
    videoExt.src = initialProgUrl;
    videoExt.onended = () => {
      onProgEndedRef.current();
    };
    videoExt.onerror = () => {
      onProgEndedRef.current();
    };
    playVideoSafely(videoExt, false);
    sourcesMapRef.current.set('external', videoExt);

    // 4. Setup SEÑAL 4 Video (COMERCIALES, SPOTS 15-30s, PAUTA CORPORATIVA)
    const videoMedia = document.createElement('video');
    videoMedia.preload = 'metadata';
    videoMedia.autoplay = true;
    videoMedia.muted = true;
    videoMedia.loop = false;
    videoMedia.playsInline = true;
    videoMedia.src = INITIAL_MEDIA_CLIPS[0].url;
    videoMedia.onended = () => {
      onMediaEndedRef.current();
    };
    playVideoSafely(videoMedia, false);
    sourcesMapRef.current.set('media', videoMedia);

    return () => {
      if (hlsExtRef.current) {
        hlsExtRef.current.destroy();
        hlsExtRef.current = null;
      }
      sourcesMapRef.current.forEach((v) => {
        if (v) {
          v.pause();
          v.src = '';
          v.srcObject = null;
        }
      });
    };
  }, [isReporterMode, isViewerMode, isBroadcastPopout, isLiveOverlay]);

  // Helper to send complete master state to connected phone
  const sendMasterSyncState = (conn?: DataConnection | null) => {
    const targetConn = conn || activeDataConnRef.current;
    if (targetConn && targetConn.open) {
      const isPgm = pgmSourceId === 'cam2' || (layoutMode !== 'full' && pipSourceId === 'cam2');
      const isPvw = pvwSourceId === 'cam2';
      const extVideo = sourcesMapRef.current.get('external');
      const mediaVideo = sourcesMapRef.current.get('media');

      targetConn.send({
        type: 'MASTER_STATE_SYNC',
        pgmSourceId,
        pvwSourceId,
        pipSourceId,
        layoutMode,
        tallyState: isPgm ? 'pgm' : isPvw ? 'pvw' : 'standby',
        lowerThird,
        tickerText: fullTickerText,
        currentlyPlayingItemId,
        currentlyPlayingClipId,
        activeClipId,
        programUrl: extVideo?.src || '',
        commercialUrl: mediaVideo?.src || '',
        isPhoneConnected: true,
      });
    }
  };

  // Active travel slot derived from the 5 packaged historical travel capsules
  const activeTravelSlot = {
    ...DEFAULT_TRAVEL_PLAYLIST[activeTravelSlotIndex % DEFAULT_TRAVEL_PLAYLIST.length],
    total: DEFAULT_TRAVEL_PLAYLIST.length,
  };

  // Continuous loop watchdog for the 5-video travel playlist (ensures 1->2->3->4->5->1 never stalls)
  useEffect(() => {
    if (isReporterMode || isViewerMode || isBroadcastPopout || isLiveOverlay) return;
    if (playoutMode !== 'loop') return;

    const timer = setInterval(() => {
      const extVideo = sourcesMapRef.current.get('external');
      if (!extVideo || extVideo.ended) {
        onProgEndedRef.current();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [playoutMode, isReporterMode, isViewerMode, isBroadcastPopout, isLiveOverlay]);

  // Helper to build live canvas MediaStream for WebRTC Public Viewers
  const buildLiveMasterStream = (): MediaStream | null => {
    const canvas = pgmCanvasElRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function') return null;
    try {
      const stream = canvas.captureStream(30);
      return stream;
    } catch {
      return null;
    }
  };

  // Master WebRTC Studio Node for Mobile Reporter & Public Viewer Connections
  useEffect(() => {
    if (isReporterMode || isViewerMode || isBroadcastPopout || isLiveOverlay) return;

    let isSubscribed = true;
    let peerInstance: Peer | null = null;
    let heartbeatInterval: any = null;
    let retryTimeout: any = null;

    const registerWithServer = async (masterId: string) => {
      try {
        await fetch('/api/webrtc/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomId, masterPeerId: masterId }),
        });
      } catch (_) {}
    };

    const initMasterPeer = () => {
      if (!isSubscribed) return;

      const masterPeerId = `SEGUROSFLY-master-${roomId}`;
      try {
        peerInstance = new Peer(masterPeerId, {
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

        peerInstance.on('open', (id) => {
          if (!isSubscribed) return;
          console.log('[Master Studio] WebRTC Master Node listo con ID:', id);
          registerWithServer(id);
        });

        peerInstance.on('call', (incomingCall) => {
          if (!isSubscribed) return;
          console.log('[Master Studio] Llamada entrante de celular reportero:', incomingCall);
          activeCallRef.current = incomingCall;

          // Provide return video/audio stream from Master PC (IFB)
          const videoCam1 = sourcesMapRef.current.get('cam1');
          let returnStream: MediaStream | undefined = undefined;

          if (videoCam1 && videoCam1.srcObject instanceof MediaStream) {
            returnStream = videoCam1.srcObject;
          }

          incomingCall.answer(returnStream);

          incomingCall.on('stream', (remoteStream) => {
            if (!isSubscribed) return;
            console.log('[Master Studio] Stream WebRTC en vivo recibido del celular:', remoteStream);
            const videoCam2 = sourcesMapRef.current.get('cam2');
            if (videoCam2) {
              videoCam2.srcObject = remoteStream;
              videoCam2.muted = true; // prevent autoplay blocking on browsers
              videoCam2.setAttribute('playsinline', 'true');
              videoCam2.setAttribute('autoplay', 'true');
              videoCam2.play().catch((e) => console.warn('Error al reproducir CAM 2:', e));
            }

            setIsPhoneConnected(true);
            const metaName = (incomingCall.metadata && incomingCall.metadata.name) || 'REPORTERO MÓVIL (EXTERIORES)';
            const metaLoc = (incomingCall.metadata && incomingCall.metadata.location) || 'ASISTENCIA INTERNACIONAL +190 PAÍSES';
            setMobileReporterName(metaName);
            setMobileReporterLocation(metaLoc);

            // Update lower third if CAM 2 is currently active
            setLowerThird((prev) => ({
              ...prev,
              title: metaName.toUpperCase(),
              subtitle: 'REPORTERO DE EXTERIORES EN VIVO // ENLACE MÓVIL',
              location: metaLoc.toUpperCase(),
            }));

            // Unmute Cam 2 on the mixer
            setAudioChannels((prev) =>
              prev.map((c) => (c.id === 'cam2' ? { ...c, muted: false, volume: 1 } : c))
            );
          });

          incomingCall.on('close', () => {
            if (!isSubscribed) return;
            console.log('[Master Studio] Celular reportero desconectado');
            setIsPhoneConnected(false);
            resetCam2ToStandby();
          });

          incomingCall.on('error', (err) => {
            console.warn('[Master Studio] Error en stream de celular:', err);
            if (!isSubscribed) return;
            setIsPhoneConnected(false);
            resetCam2ToStandby();
          });
        });

        peerInstance.on('connection', (conn) => {
          if (!isSubscribed) return;
          const isViewer = conn.metadata && conn.metadata.role === 'viewer';

          if (isViewer) {
            viewerConnsRef.current.set(conn.peer, conn);
            setViewerCount(viewerConnsRef.current.size);

            conn.on('open', () => {
              conn.send({
                type: 'VIEWER_STATE_SYNC',
                isStartupCover,
                pgmSourceId,
                lowerThird,
                tickerText: fullTickerText,
                activeTravelSlot,
              });
              const liveStream = buildLiveMasterStream();
              if (liveStream && peerInstance) {
                try {
                  peerInstance.call(conn.peer, liveStream, { metadata: { role: 'master-broadcast' } });
                } catch {}
              }
            });

            conn.on('data', (raw: any) => {
              if (raw && raw.type === 'VIEWER_SUBSCRIBE') {
                const liveStream = buildLiveMasterStream();
                if (liveStream && peerInstance) {
                  try {
                    peerInstance.call(raw.viewerPeerId || conn.peer, liveStream, {
                      metadata: { role: 'master-broadcast' },
                    });
                  } catch {}
                }
              }
            });

            conn.on('close', () => {
              viewerConnsRef.current.delete(conn.peer);
              setViewerCount(viewerConnsRef.current.size);
            });

            return;
          }

          console.log('[Master Studio] Canal de datos bidireccional abierto con el teléfono');
          activeDataConnRef.current = conn;
          setIsPhoneConnected(true);

          conn.on('open', () => {
            sendMasterSyncState(conn);
          });

          conn.on('data', (data: any) => {
            if (!isSubscribed) return;
            if (!data || typeof data !== 'object') return;

            if (data.type === 'VIEWER_SUBSCRIBE') {
              viewerConnsRef.current.set(conn.peer, conn);
              setViewerCount(viewerConnsRef.current.size);
              const liveStream = buildLiveMasterStream();
              if (liveStream && peerInstance) {
                try {
                  peerInstance.call(data.viewerPeerId || conn.peer, liveStream, {
                    metadata: { role: 'master-broadcast' },
                  });
                } catch {}
              }
              return;
            }

            if (data.type === 'IDENTITY_UPDATE') {
              if (data.name) setMobileReporterName(data.name);
              if (data.location) setMobileReporterLocation(data.location);
            } else if (data.type === 'SWITCH_PGM') {
              if (data.sourceId) {
                setIsStartupCover(false);
                setPgmSourceId(data.sourceId);
                if (data.sourceId === 'external') {
                  const extVid = sourcesMapRef.current.get('external');
                  if (extVid) {
                    extVid.muted = !isAudioUnmuted;
                    extVid.play().catch(() => {});
                  }
                }
              }
            } else if (data.type === 'SWITCH_PVW') {
              if (data.sourceId) setPvwSourceId(data.sourceId);
            } else if (data.type === 'TRIGGER_SPOT') {
              const spot = mediaClips.find((c) => c.id === data.clipId) || mediaClips[0] || INITIAL_MEDIA_CLIPS[0];
              if (spot) handlePlayClipOnAir(spot);
            } else if (data.type === 'PLAY_PROGRAM') {
              const item = scheduleItems.find((i) => i.id === data.itemId) || scheduleItems[0];
              if (item) handleDirectPlayScheduleItem(item);
            } else if (data.type === 'SET_LOWER_THIRD') {
              if (data.lowerThird) setLowerThird(data.lowerThird);
            } else if (data.type === 'TOGGLE_LOWER_THIRD') {
              setLowerThird((prev) => ({ ...prev, enabled: !prev.enabled }));
            } else if (data.type === 'REQUEST_STATE_SYNC') {
              sendMasterSyncState(conn);
            }
          });
        });

        peerInstance.on('error', (err: any) => {
          if (!isSubscribed) return;
          if (err?.type === 'unavailable-id') {
            console.warn('[Master Studio] ID ocupado en PeerJS.');
            return;
          }
          console.warn('[Master Studio] Error en PeerJS Master:', err?.message || err);
        });

        masterPeerRef.current = peerInstance;
      } catch (e) {
        console.error('[Master Studio] Error al inicializar Peer:', e);
      }
    };

    initMasterPeer();

    // Heartbeat to server
    heartbeatInterval = setInterval(async () => {
      if (!isSubscribed) return;
      registerWithServer(`SEGUROSFLY-master-${roomId}`);
      try {
        const res = await fetch(`/api/webrtc/room/${encodeURIComponent(roomId)}`);
        const roomData = await res.json();
        if (roomData && roomData.reporterOnline && !isPhoneConnected) {
          setIsPhoneConnected(true);
          if (roomData.reporterName) setMobileReporterName(roomData.reporterName);
        }
      } catch (_) {}
    }, 6000);

    return () => {
      isSubscribed = false;
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      if (retryTimeout) clearTimeout(retryTimeout);
      if (activeCallRef.current) {
        try {
          activeCallRef.current.close();
        } catch (_) {}
      }
      viewerConnsRef.current.forEach((vc) => {
        try {
          vc.close();
        } catch {}
      });
      viewerConnsRef.current.clear();
      if (peerInstance) {
        try {
          peerInstance.destroy();
        } catch (_) {}
      }
    };
  }, [isReporterMode, isViewerMode, isBroadcastPopout, isLiveOverlay, roomId, isAudioUnmuted, mediaClips, scheduleItems, isPhoneConnected]);

  // Ticker text concatenation
  const fullTickerText = tickerItems
    .filter((t) => t.active)
    .map((t) => `[${t.category}] ${t.text}`)
    .join('  ///  ');

  // Broadcast Tally and Master State to connected mobile phones (reporters & public viewers)
  useEffect(() => {
    sendMasterSyncState();
    viewerConnsRef.current.forEach((conn) => {
      if (conn.open) {
        conn.send({
          type: 'VIEWER_STATE_SYNC',
          isStartupCover,
          pgmSourceId,
          lowerThird,
          tickerText: fullTickerText,
          activeTravelSlot,
        });
      }
    });
  }, [pgmSourceId, pvwSourceId, pipSourceId, layoutMode, lowerThird, fullTickerText, currentlyPlayingItemId, activeClipId, isStartupCover, activeTravelSlot]);

  // Continuous Ticker text scrolling tick
  useEffect(() => {
    const interval = setInterval(() => {
      setTickerOffset((prev) => (prev > 2800 ? -200 : prev + 1.8));
    }, 30);
    return () => clearInterval(interval);
  }, []);

  // Select a specific capsule in the 5-video travel loop (updates PVW or immediately goes Live on PGM)
  const handleSelectTravelLoopSlot = (slotIndex: number, goLiveOnPgm: boolean = false) => {
    const safeIdx = ((slotIndex % DEFAULT_TRAVEL_PLAYLIST.length) + DEFAULT_TRAVEL_PLAYLIST.length) % DEFAULT_TRAVEL_PLAYLIST.length;
    const slot = DEFAULT_TRAVEL_PLAYLIST[safeIdx];
    if (!slot) return;

    setActiveTravelSlotIndex(safeIdx);
    setCurrentlyPlayingItemId(null);
    setCurrentlyPlayingClipId(null);

    try {
      localStorage.setItem('SEGUROSFLY_tv_active_prog_url', slot.mediaUrl);
    } catch (_) {}

    const extVideo = sourcesMapRef.current.get('external');
    const shouldPlayAudio = isAudioUnmuted && (goLiveOnPgm || (!isStartupCover && pgmSourceId === 'external') || audioMonitorSource === 'pvw' || audioMonitorSource === 'external');
    if (extVideo) {
      extVideo.src = slot.mediaUrl;
      extVideo.loop = false;
      extVideo.load();
      try {
        extVideo.currentTime = 0;
      } catch (_) {}
      playVideoSafely(extVideo, shouldPlayAudio);
    }

    if (goLiveOnPgm) {
      setIsStartupCover(false);
      setPgmSourceId('external');
      setLayoutMode('full');
      setAudioChannels((prev) =>
        prev.map((c) => (c.id === 'external' ? { ...c, muted: false, volume: 0.9 } : { ...c, muted: true }))
      );
      setLowerThird({
        enabled: true,
        title: slot.title,
        subtitle: `AUSPICIA: ${slot.sponsor} • BUCLE ${slot.index}/5 EN VIVO`,
        location: `${slot.destination} • +190 PAÍSES`,
        theme: 'SEGUROSFLY',
        priceTag: 'DESDE USD $0.99/DIA',
        whatsapp: '+1 936 548 6775',
        maskHeight: 'tall_broadcast',
      });
    } else {
      setPvwSourceId('external');
    }
  };

  // Switcher Cut / Take Execution (lifts Startup Cover when transitioning PVW -> PGM)
  const handleExecuteCut = () => {
    const targetToStart = pvwSourceId;
    const targetVideo = sourcesMapRef.current.get(targetToStart);
    if (targetVideo) {
      if (!targetVideo.src && !targetVideo.srcObject) {
        targetVideo.src =
          targetToStart === 'media'
            ? mediaClips[0]?.url || INITIAL_MEDIA_CLIPS[0].url
            : DEFAULT_TRAVEL_PLAYLIST[activeTravelSlotIndex % DEFAULT_TRAVEL_PLAYLIST.length]?.mediaUrl ||
              '/media-segurosfly/viaje-1.mp4';
        targetVideo.load();
      } else if (targetVideo.ended) {
        try {
          targetVideo.currentTime = 0;
        } catch (_) {}
      }
      playVideoSafely(targetVideo, isAudioUnmuted);
    }

    if (targetToStart === 'external') {
      const slot = DEFAULT_TRAVEL_PLAYLIST[activeTravelSlotIndex % DEFAULT_TRAVEL_PLAYLIST.length];
      if (slot) {
        setLowerThird({
          enabled: true,
          title: slot.title,
          subtitle: `AUSPICIA: ${slot.sponsor} • BUCLE ${slot.index}/5 EN VIVO`,
          location: `${slot.destination} • +190 PAÍSES`,
          theme: 'SEGUROSFLY',
          priceTag: 'DESDE USD $0.99/DIA',
          whatsapp: '+1 936 548 6775',
          maskHeight: 'tall_broadcast',
        });
      }
      setAudioChannels((prev) =>
        prev.map((c) => (c.id === 'external' ? { ...c, muted: false, volume: 0.9 } : c))
      );
    }

    if (isStartupCover) {
      setIsStartupCover(false);
      const prevPgm = pgmSourceId;
      setPgmSourceId(targetToStart);
      setPvwSourceId(prevPgm === targetToStart ? 'cam1' : prevPgm);
      return;
    }
    const prevPgm = pgmSourceId;
    setPgmSourceId(targetToStart);
    setPvwSourceId(prevPgm);
  };

  const handleSelectPgmAndGoLive = (src: SourceId) => {
    setIsStartupCover(false);
    setPgmSourceId(src);
    const targetVideo = sourcesMapRef.current.get(src);
    if (targetVideo) {
      if (!targetVideo.src && !targetVideo.srcObject) {
        targetVideo.src =
          src === 'media'
            ? mediaClips[0]?.url || INITIAL_MEDIA_CLIPS[0].url
            : DEFAULT_TRAVEL_PLAYLIST[activeTravelSlotIndex % DEFAULT_TRAVEL_PLAYLIST.length]?.mediaUrl ||
              '/media-segurosfly/viaje-1.mp4';
        targetVideo.load();
      } else if (targetVideo.ended) {
        try {
          targetVideo.currentTime = 0;
        } catch (_) {}
      }
      playVideoSafely(targetVideo, isAudioUnmuted);
    }
    if (src === 'external') {
      const slot = DEFAULT_TRAVEL_PLAYLIST[activeTravelSlotIndex % DEFAULT_TRAVEL_PLAYLIST.length];
      if (slot) {
        setLowerThird({
          enabled: true,
          title: slot.title,
          subtitle: `AUSPICIA: ${slot.sponsor} • BUCLE ${slot.index}/5 EN VIVO`,
          location: `${slot.destination} • +190 PAÍSES`,
          theme: 'SEGUROSFLY',
          priceTag: 'DESDE USD $0.99/DIA',
          whatsapp: '+1 936 548 6775',
          maskHeight: 'tall_broadcast',
        });
      }
    }
  };

  // Play clip on air from COMERCIALES (SEÑAL 4) with clean audio and safe playback
  const handlePlayClipOnAir = (clip: MediaClip) => {
    const resolvedUrl = sanitizeMediaUrl(clip.url, 1);
    setActiveClipId(clip.id);
    setCurrentlyPlayingClipId(clip.id);

    try {
      localStorage.setItem('SEGUROSFLY_tv_active_media_url', resolvedUrl);
    } catch (_) {}

    const mediaVideo = sourcesMapRef.current.get('media');
    if (mediaVideo) {
      mediaVideo.src = resolvedUrl;
      mediaVideo.loop = false;
      mediaVideo.load();
      try {
        mediaVideo.currentTime = 0;
      } catch (_) {}
      playVideoSafely(mediaVideo, true);
    }

    // Mute background programming video during commercial break
    const extVideo = sourcesMapRef.current.get('external');
    if (extVideo) {
      extVideo.muted = true;
    }

    setIsStartupCover(false);
    setPgmSourceId('media');
    setLayoutMode('full');

    // AFV Audio Follows Video: Unmute Media (SEÑAL 4), Mute others
    setAudioChannels((prev) =>
      prev.map((c) => {
        if (c.id === 'media') return { ...c, muted: false, volume: 1 };
        return { ...c, muted: true };
      })
    );

    setLowerThird({
      enabled: true,
      title: clip.title,
      subtitle: clip.sponsor ? `PAUTA COMERCIAL // ${clip.sponsor}` : `ESPACIO PUBLICITARIO // ${clip.category}`,
      location: 'SEGUROSFLY TV • ASISTENCIA INTERNACIONAL +190 PAÍSES',
      theme: 'SEGUROSFLY',
      priceTag: 'DESDE USD $0.99/DIA',
      whatsapp: '+1 936 548 6775',
      maskHeight: 'tall_broadcast',
    });
  };

  // Direct Playout of Scheduled Program from PROGRAMACIÓN (SEÑAL 3)
  const handleDirectPlayScheduleItem = (item: ScheduleItem, specificClip?: ScheduleClipItem) => {
    const progVideo = sourcesMapRef.current.get('external');
    const targetClip = specificClip || item.items?.[0];
    const targetUrl = sanitizeMediaUrl(targetClip?.mediaUrl || item.mediaUrl, 1);
    const targetTitle = targetClip?.title || item.title;
    const targetSponsor = targetClip?.sponsor || item.sponsor || 'SEGUROSFLY TV';

    setActiveClipId(null);
    setCurrentlyPlayingItemId(item.id);
    setCurrentlyPlayingClipId(targetClip ? targetClip.id : null);

    const matchedIdx = DEFAULT_TRAVEL_PLAYLIST.findIndex((s) => s.mediaUrl === targetUrl || s.id === item.id);
    if (matchedIdx !== -1) {
      setActiveTravelSlotIndex(matchedIdx);
    }

    try {
      localStorage.setItem('SEGUROSFLY_tv_active_prog_url', targetUrl);
    } catch (_) {}

    if (progVideo) {
      progVideo.src = targetUrl;
      progVideo.loop = false;
      progVideo.load();
      try {
        progVideo.currentTime = 0;
      } catch (_) {}
      playVideoSafely(progVideo, true);
    }

    // Silence commercial video
    const mediaVideo = sourcesMapRef.current.get('media');
    if (mediaVideo) {
      mediaVideo.muted = true;
    }

    setIsStartupCover(false);
    setPgmSourceId('external');
    setLayoutMode('full');

    // AFV Audio Follows Video: Unmute External (SEÑAL 3 - Programación), Mute other channels
    setAudioChannels((prev) =>
      prev.map((c) => {
        if (c.id === 'external') return { ...c, muted: false, volume: 0.9 };
        return { ...c, muted: true };
      })
    );

    setLowerThird({
      enabled: true,
      title: targetTitle,
      subtitle: targetSponsor ? `AUSPICIA: ${targetSponsor} // EN VIVO` : (item.description || 'PROGRAMACIÓN CONTINUA 24/7'),
      location: 'SEGUROSFLY TV • ASISTENCIA INTERNACIONAL +190 PAÍSES',
      theme: 'SEGUROSFLY',
      priceTag: 'DESDE USD $0.99/DIA',
      whatsapp: '+1 936 548 6775',
      maskHeight: 'tall_broadcast',
    });
  };

  // Play next clip in current block, or move to next block (or loop around) on SEÑAL 3
  const handlePlayNextInSequence = (currentItemId: string, currentClipId?: string) => {
    if (scheduleItems.length === 0) return;

    const currentItemIndex = scheduleItems.findIndex((i) => i.id === currentItemId);
    if (currentItemIndex === -1) {
      handleDirectPlayScheduleItem(scheduleItems[0]);
      return;
    }

    const currentItem = scheduleItems[currentItemIndex];
    if (currentItem && currentItem.items && currentItem.items.length > 0) {
      const currentClipIndex = currentItem.items.findIndex((c) => c.id === currentClipId);
      if (currentClipIndex !== -1 && currentClipIndex + 1 < currentItem.items.length) {
        const nextClip = currentItem.items[currentClipIndex + 1];
        handleDirectPlayScheduleItem(currentItem, nextClip);
        return;
      }
    }

    const nextBlockIndex = (currentItemIndex + 1) % scheduleItems.length;
    const nextBlock = scheduleItems[nextBlockIndex];
    if (nextBlock) {
      handleDirectPlayScheduleItem(nextBlock);
    }
  };

  // Keep video onended handlers bound to fresh state via refs (prevents stale closures)
  useEffect(() => {
    onProgEndedRef.current = () => {
      if (playoutMode === 'loop' || (playoutMode as string) === 'autopilot') {
        if (currentlyPlayingItemId) {
          handlePlayNextInSequence(currentlyPlayingItemId, currentlyPlayingClipId || undefined);
        } else {
          const nextIdx = (activeTravelSlotIndex + 1) % DEFAULT_TRAVEL_PLAYLIST.length;
          setActiveTravelSlotIndex(nextIdx);
          const nextSlot = DEFAULT_TRAVEL_PLAYLIST[nextIdx];
          const extVideo = sourcesMapRef.current.get('external');
          if (extVideo && nextSlot) {
            try {
              localStorage.setItem('SEGUROSFLY_tv_active_prog_url', nextSlot.mediaUrl);
            } catch (_) {}
            extVideo.src = nextSlot.mediaUrl;
            extVideo.loop = false;
            extVideo.load();
            const wantSound =
              isAudioUnmuted &&
              ((!isStartupCover && pgmSourceId === 'external') ||
                audioMonitorSource === 'pvw' ||
                audioMonitorSource === 'external');
            playVideoSafely(extVideo, wantSound);

            if (!isStartupCover && pgmSourceId === 'external') {
              setLowerThird({
                enabled: true,
                title: nextSlot.title,
                subtitle: `AUSPICIA: ${nextSlot.sponsor} • BUCLE ${nextSlot.index}/5 EN VIVO`,
                location: `${nextSlot.destination} • +190 PAÍSES`,
                theme: 'SEGUROSFLY',
                priceTag: 'DESDE USD $0.99/DIA',
                whatsapp: '+1 936 548 6775',
                maskHeight: 'tall_broadcast',
              });
            }
          }
        }
      } else if (autoReturnToStudio) {
        setPgmSourceId('cam1');
      }
    };

    onMediaEndedRef.current = () => {
      setActiveClipId(null);
      if (autoReturnToStudio) {
        setPgmSourceId(currentlyPlayingItemId ? 'external' : 'cam1');
        const extVideo = sourcesMapRef.current.get('external');
        if (extVideo) {
          playVideoSafely(extVideo, isAudioUnmuted);
        }
      }
    };
  });

  // Update schedule item (e.g. video attached from PC or clip added)
  const handleUpdateScheduleItem = (updatedItem: ScheduleItem) => {
    setScheduleItems((prev) =>
      prev.map((item) => (item.id === updatedItem.id ? updatedItem : item))
    );
  };

  // Automated Playout Engine (Triggers scheduled program on-air when system clock hits scheduled time)
  useEffect(() => {
    if ((playoutMode as string) !== 'autopilot') return;

    const timer = setInterval(() => {
      const d = new Date();
      const currentHHMM = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

      // Today's schedule items (dayOffset === 0)
      const match = scheduleItems.find(
        (item) => item.dayOffset === 0 && item.time === currentHHMM && item.id !== lastTriggeredItemId
      );

      if (match) {
        setLastTriggeredItemId(match.id);
        handleDirectPlayScheduleItem(match);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [playoutMode, scheduleItems, lastTriggeredItemId]);

  // Audio Console Handlers
  const handleVolumeChange = (id: SourceId | 'master', vol: number) => {
    setAudioChannels((prev) =>
      prev.map((c) => (c.id === id ? { ...c, volume: vol } : c))
    );
  };

  const handleToggleMute = (id: SourceId | 'master') => {
    setAudioChannels((prev) =>
      prev.map((c) => (c.id === id ? { ...c, muted: !c.muted } : c))
    );
  };

  const handleToggleSolo = (id: SourceId) => {
    setAudioChannels((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, solo: !c.solo }
          : { ...c, solo: false }
      )
    );
  };

  const [showBugLogo, setShowBugLogo] = useState<boolean>(true);

  // Synchronize MCR states with Popout Clean Broadcast Window via BroadcastChannel
  useEffect(() => {
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('SEGUROSFLY_mcr_sync_channel');
      const mediaVideo = sourcesMapRef.current.get('media');
      const extVideo = sourcesMapRef.current.get('external');
      const currentMediaUrl = mediaVideo?.src || '';
      const currentProgUrl = extVideo?.src || '';

      const sendSync = () => {
        bc?.postMessage({
          type: 'SYNC_STATE',
          pgmSourceId,
          pvwSourceId,
          pipSourceId,
          layoutMode,
          lowerThird,
          tickerText: fullTickerText,
          showBugLogo,
          isStartupCover,
          activeTravelSlot,
          currentChannel,
          mediaUrl: currentMediaUrl,
          progUrl: currentProgUrl,
        });
      };

      bc.onmessage = (e) => {
        if (e.data && e.data.type === 'REQUEST_INITIAL_STATE') {
          sendSync();
        }
      };

      sendSync();
    } catch (_) {}

    return () => {
      if (bc) bc.close();
    };
  }, [pgmSourceId, pvwSourceId, pipSourceId, layoutMode, lowerThird, fullTickerText, showBugLogo, isStartupCover, activeTravelSlot, currentChannel, currentlyPlayingItemId, activeClipId]);

  // If in live public viewer mode (opened on phone or web to watch what the world sees)
  if (isViewerMode) {
    return (
      <LiveViewerView
        roomId={roomId}
        onSwitchToStudio={() => {
          setIsViewerMode(false);
          const u = new URL(window.location.href);
          u.searchParams.delete('mode');
          window.history.pushState({}, '', u.toString());
        }}
      />
    );
  }

  // If in reporter mode (opened from QR or URL parameter on phone)
  if (isReporterMode) {
    return (
      <MobileReporterView
        roomId={roomId}
        onSwitchToStudio={() => {
          setIsReporterMode(false);
          const u = new URL(window.location.href);
          u.searchParams.delete('mode');
          window.history.pushState({}, '', u.toString());
        }}
      />
    );
  }

  // If in clean broadcast output mode (independent 16:9 TV screen)
  if (isBroadcastPopout) {
    return <CleanBroadcastPopoutView />;
  }

  // If in independent live graphic overlay mode
  if (isLiveOverlay) {
    return <SegurosFlyLivingOverlay />;
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-[#123550] font-sans flex flex-col pb-12 selection:bg-[#F8B133] selection:text-[#123550] relative z-0">
      <div className="absolute inset-0 z-[-1]">
        <SEGUROSFLYTvPC />
      </div>
      {/* Top Header Status Bar */}
      <StatusBar
        nodeName="CENTRAL GLOBAL 24/7 • +190 PAÍSES"
        isLive={true}
        isAudioUnmuted={isAudioUnmuted}
        onToggleAudioUnmute={handleToggleAudioUnmute}
      />

      <main className="flex-1 max-w-[1720px] w-full mx-auto px-3 sm:px-5 py-3">
        {/* Global Audio Helper Banner if Muted */}
        {!isAudioUnmuted && (
          <div className="mb-3 flex justify-end">
            <div className="inline-flex flex-wrap items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#123550] border-2 border-[#F8B133] text-white text-[13px] sm:text-sm shadow-lg">
              <span className="font-extrabold text-[#F8B133]">
                Audio silenciado por el navegador:
              </span>
              <span className="hidden sm:inline text-white/90 font-medium">
                Haz clic para escuchar la pantalla roja de revisión y la emisión en vivo.
              </span>
              <button
                onClick={handleToggleAudioUnmute}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#F8B133] hover:bg-[#e5a12e] text-[#123550] font-extrabold text-[13px] uppercase tracking-wider transition cursor-pointer shadow-sm"
              >
                Activar Sonido
              </button>
            </div>
          </div>
        )}

        {/* 50% / 50% SPLIT LAYOUT: LEFT SIDE (CONTROLS & MODULES) + RIGHT SIDE (PERSISTENT STICKY DOCK) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start my-2">
          
          {/* ========================================================================= */}
          {/* LADO IZQUIERDO (50% / 6 COLS): MATRIZ Y PANELES OPERATIVOS                */}
          {/* ========================================================================= */}
          <div className="lg:col-span-6 flex flex-col gap-4 text-center">
            
            {/* 1. MASTER MULTIVIEWER (MATRIZ DE FUENTES CAM 1, CAM 2, SEÑAL 3, MEDIA 4) */}
            <Multiviewer
              pgmSourceId={pgmSourceId}
              pvwSourceId={pvwSourceId}
              layoutMode={layoutMode}
              pipSourceId={pipSourceId}
              sourcesMap={sourcesMapRef.current}
              lowerThird={lowerThird}
              tickerText={fullTickerText}
              tickerOffset={tickerOffset}
              showBugLogo={isGraphicsActive}
              selectedExternalChannel={externalChannel}
              currentChannelName={currentChannel.name}
              onChangeExternalChannel={loadExternalStream}
              onConnectCustomExternalUrl={handleConnectCustomExternalUrl}
              onSelectPvw={setPvwSourceId}
              onSelectPgm={handleSelectPgmAndGoLive}
              onOpenMobileModal={() => setIsMobileModalOpen(true)}
              isPhoneConnected={isPhoneConnected}
              reporterName={mobileReporterName}
            />

            {/* 1.2 T-BAR SWITCHER & TRANSITION CONTROLS */}
            <TBarSwitcher
              pgmSourceId={pgmSourceId}
              pvwSourceId={pvwSourceId}
              layoutMode={layoutMode}
              pipSourceId={pipSourceId}
              isPhoneConnected={isPhoneConnected}
              reporterName={mobileReporterName}
              onOpenMobileModal={() => setIsMobileModalOpen(true)}
              onSelectPvw={setPvwSourceId}
              onSelectPgm={handleSelectPgmAndGoLive}
              onSelectPip={setPipSourceId}
              onSetLayoutMode={setLayoutMode}
              onExecuteCut={handleExecuteCut}
              onExecuteAuto={handleExecuteCut}
              onTriggerCommercialBreak={() => {
                const clip = mediaClips[0] || INITIAL_MEDIA_CLIPS[0];
                if (clip) handlePlayClipOnAir(clip);
              }}
            />

            {/* OPERATIONAL CONTROL BAR */}
            <MasterControlBar
              isPhoneConnected={isPhoneConnected}
              onOpenMobileModal={() => setIsMobileModalOpen(true)}
              isDiagnosticOpen={isDiagnosticOpen}
              onToggleDiagnostic={() => setIsDiagnosticOpen(!isDiagnosticOpen)}
              onOpenProgramModal={() => setIsProgramModalOpen(true)}
              isAudioUnmuted={isAudioUnmuted}
              onToggleAudioUnmute={handleToggleAudioUnmute}
              isCameraActive={isCameraActive}
              onToggleCamera={() => {
                const videoCam1 = sourcesMapRef.current.get('cam1');
                if (videoCam1 && videoCam1.srcObject instanceof MediaStream) {
                  const tracks = videoCam1.srcObject.getVideoTracks();
                  tracks.forEach((t) => (t.enabled = !t.enabled));
                  setIsCameraActive(tracks.some((t) => t.enabled));
                }
              }}
              isMicActive={isMicActive}
              onToggleMic={() => {
                const videoCam1 = sourcesMapRef.current.get('cam1');
                if (videoCam1 && videoCam1.srcObject instanceof MediaStream) {
                  const tracks = videoCam1.srcObject.getAudioTracks();
                  tracks.forEach((t) => (t.enabled = !t.enabled));
                  setIsMicActive(tracks.some((t) => t.enabled));
                }
              }}
              onRefreshSignals={handleRefreshAllSignals}
              onSwitchToReporter={() => setIsReporterMode(true)}
              isGraphicsActive={isGraphicsActive}
              onToggleGraphics={() => setIsGraphicsActive(!isGraphicsActive)}
            />

            {/* 1.5 VITRINA COMERCIAL DE ASISTENCIA AL VIAJERO */}
            <LiveRealityShoppingBar
              lowerThird={lowerThird}
              onPutProductOnAir={(title, subtitle, location, extra) => {
                setLowerThird({
                  enabled: true,
                  title,
                  subtitle,
                  location,
                  theme: 'gold',
                  maskHeight: 'tall_broadcast',
                  imageUrl: extra?.imageUrl,
                  priceTag: extra?.priceTag ?? 'DESDE USD $0.99/DIA',
                  whatsapp: extra?.whatsapp ?? '+1 936 548 6775',
                  catalogUrl: extra?.catalogUrl,
                  productBadge: extra?.productBadge,
                });
              }}
              onSetSoldOutOnAir={(productName) => {
                setLowerThird({
                  enabled: true,
                  title: `ÚLTIMOS CUPOS DISPONIBLES — ${productName}`,
                  subtitle: 'COTIZA POR WHATSAPP +1 936 548 6775 • COBERTURA +190 PAÍSES',
                  location: 'COBERTURA +190 PAÍSES • segurosfly.com',
                  theme: 'gold',
                  priceTag: 'DESDE USD $0.99/DIA',
                  whatsapp: '+1 936 548 6775',
                  maskHeight: 'tall_broadcast',
                  productBadge: 'DESTACADO',
                });
              }}
              onSendCustomLiveMessage={(msg) => {
                setLowerThird({
                  enabled: true,
                  title: msg,
                  subtitle: 'ASISTENCIA AL VIAJERO EN VIVO • WHATSAPP +1 936 548 6775',
                  location: 'COBERTURA +190 PAÍSES • segurosfly.com',
                  theme: 'SEGUROSFLY',
                  priceTag: 'DESDE USD $0.99/DIA',
                  whatsapp: '+1 936 548 6775',
                  maskHeight: 'tall_broadcast',
                });
              }}
            />

            {/* Diagnostic Telemetry Panel (Collapsible) */}
            {isDiagnosticOpen && (
              <div className="my-2">
                <DiagnosticPanel
                  stats={{
                    resolution: '1920x1080 Full HD',
                    bitrate: 4500,
                    buffer: 4,
                    bufferLength: 4,
                    fps: 60,
                    audioLevels: [45, 60, 75, 50, 90, 65, 80, 40],
                    status: 'playing',
                  }}
                  currentChannel={currentChannel}
                />
              </div>
            )}

            {/* 3. CONSOLA DE NARRACIÓN EN VIVO // CÁMARA Y MICRÓFONO DE PC */}
            <StudioCamNarrationBar
              onAttachStreamToCam1={handleAttachStreamToCam1}
              pvwSourceId={pvwSourceId}
              pgmSourceId={pgmSourceId}
              pipSourceId={pipSourceId}
              layoutMode={layoutMode}
              onSelectPvw={setPvwSourceId}
              onSelectPgm={handleSelectPgmAndGoLive}
              onSelectPip={setPipSourceId}
              onSetLayoutMode={setLayoutMode}
              onExecuteCut={handleExecuteCut}
              isAudioUnmuted={isAudioUnmuted}
              onToggleAudioUnmute={handleToggleAudioUnmute}
            />

            {/* 5. MÓDULO ÚNICO: PARRILLA & VIDEOTECA MAESTRA CON GESTIÓN LIBRE DÍA A DÍA */}
            <UnifiedBroadcastScheduleManager
              onScheduleUpdated={(items) => setScheduleItems(items)}
              onPlayDirectVideo={(url, title, sponsor, category, itemId) => {
                const extVideo = sourcesMapRef.current.get('external');
                const mediaVideo = sourcesMapRef.current.get('media');
                if (mediaVideo) mediaVideo.muted = true;

                setActiveClipId(null);
                setCurrentlyPlayingItemId(itemId || null);
                setCurrentlyPlayingClipId(null);

                try {
                  localStorage.setItem('SEGUROSFLY_tv_active_prog_url', url);
                } catch (_) {}

                if (extVideo) {
                  extVideo.src = url;
                  extVideo.loop = false;
                  extVideo.load();
                  try {
                    extVideo.currentTime = 0;
                  } catch (_) {}
                  playVideoSafely(extVideo, true);
                }
                const matchedIdx = DEFAULT_TRAVEL_PLAYLIST.findIndex((s) => s.mediaUrl === url || s.id === itemId);
                if (matchedIdx !== -1) setActiveTravelSlotIndex(matchedIdx);
                setIsStartupCover(false);
                setPgmSourceId('external');
                setLayoutMode('full');
                setAudioChannels((prev) =>
                  prev.map((c) => (c.id === 'external' ? { ...c, muted: false, volume: 0.9 } : { ...c, muted: true }))
                );
                setLowerThird({
                  enabled: true,
                  title: title,
                  subtitle: sponsor ? `AUSPICIA: ${sponsor}` : (category ? `CATEGORÍA: ${category}` : 'SEGUROSFLY TV • EN VIVO'),
                  location: 'COBERTURA +190 PAÍSES • segurosfly.com',
                  theme: 'SEGUROSFLY',
                  priceTag: 'DESDE USD $0.99/DIA',
                  whatsapp: '+1 936 548 6775',
                  maskHeight: 'tall_broadcast',
                });
              }}
              currentlyPlayingVideoId={currentlyPlayingItemId}
              activeLoopSlotId={activeTravelSlot.id}
              onStartFullLoopOnAir={() => handleSelectTravelLoopSlot(0, true)}
              playoutMode={playoutMode}
              onTogglePlayoutMode={() =>
                setPlayoutMode((prev) => (prev === 'loop' ? 'manual' : 'loop'))
              }
            />

            {/* 6. PRECISION AUDIO CONSOLE */}
            <AudioConsole
              channels={audioChannels}
              audioMonitorSource={audioMonitorSource}
              onChangeMonitorSource={setAudioMonitorSource}
              onVolumeChange={handleVolumeChange}
              onToggleMute={handleToggleMute}
              onToggleSolo={handleToggleSolo}
            />

            {/* 7. CHARACTER GENERATOR & TICKER EDITOR */}
            <CharacterGenerator
              lowerThird={lowerThird}
              tickerItems={tickerItems}
              onUpdateLowerThird={setLowerThird}
              onAddTickerItem={(item) => setTickerItems([...tickerItems, item])}
              onToggleTickerItem={(id) =>
                setTickerItems(
                  tickerItems.map((t) => (t.id === id ? { ...t, active: !t.active } : t))
                )
              }
              onRemoveTickerItem={(id) =>
                setTickerItems(tickerItems.filter((t) => t.id !== id))
              }
              onSetAllTickerItems={setTickerItems}
            />

            {/* 8. MEDIA POOL & COMMERCIAL SPOTS MANAGER */}
            <MediaPoolManager
              clips={mediaClips}
              activeClipId={activeClipId ?? undefined}
              autoReturnToStudio={autoReturnToStudio}
              onToggleAutoReturn={() => setAutoReturnToStudio(!autoReturnToStudio)}
              onAddClip={(clip) => setMediaClips([...mediaClips, clip])}
              onRemoveClip={(id) => setMediaClips(mediaClips.filter((c) => c.id !== id))}
              onPlayClipOnAir={handlePlayClipOnAir}
            />
          </div>

          {/* ========================================================================= */}
          {/* LADO DERECHO (50% / 6 COLS): MONITORES FLOTANTES STICKY                   */}
          {/* QUE ACOMPAÑAN TODO EL SCROLL DE OPERACIÓN                                 */}
          {/* ========================================================================= */}
          <div className="lg:col-span-6 sticky top-2 self-start flex flex-col gap-3 z-30">
            <FloatingMcrDock
              pgmSourceId={pgmSourceId}
              pvwSourceId={pvwSourceId}
              layoutMode={layoutMode}
              pipSourceId={pipSourceId}
              sourcesMap={sourcesMapRef.current}
              lowerThird={lowerThird}
              tickerText={fullTickerText}
              tickerOffset={tickerOffset}
              showBugLogo={isGraphicsActive}
              isStartupCover={isStartupCover}
              onToggleStartupCover={() => setIsStartupCover((prev) => !prev)}
              activeTravelSlot={activeTravelSlot}
              playoutMode={playoutMode}
              onTogglePlayoutMode={() =>
                setPlayoutMode((prev) => (prev === 'loop' ? 'manual' : 'loop'))
              }
              onSelectTravelLoopSlot={handleSelectTravelLoopSlot}
              audioMonitorSource={audioMonitorSource}
              onSelectAudioMonitorSource={setAudioMonitorSource}
              isAudioUnmuted={isAudioUnmuted}
              onToggleAudioUnmute={handleToggleAudioUnmute}
              onExecuteCut={handleExecuteCut}
              onOpenViewerModal={() => setIsViewerModalOpen(true)}
              viewerCount={viewerCount}
              onPgmCanvasMount={(el) => {
                pgmCanvasElRef.current = el;
              }}
            />
          </div>

        </div>

        {/* STATIC BROADCAST METADATA FOOTER */}
        <footer className="mt-8 mb-4 p-4 rounded-2xl bg-[#123550] border border-[#254e73] text-white text-[13px] sm:text-sm shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-left">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F8B133] animate-pulse shrink-0"></span>
            <span className="font-semibold">
              <strong className="text-[#F8B133] font-extrabold">SEGUROSFLY TV</strong> — Asistencia al Viajero +190 Países
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-3 gap-y-2">
            <span className="text-white/90 font-medium">
              Respaldo <strong className="text-white font-bold">Koris General Insurance &amp; Lloyd&apos;s of London</strong>
            </span>
            <span className="text-white/40 hidden sm:inline">|</span>
            <span className="text-[#F8B133] font-extrabold">1080p 60FPS</span>
            <a
              href="https://wa.me/19365486775"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#F8B133] hover:bg-[#e5a12e] text-[#123550] font-extrabold text-[13px] transition shadow-sm"
            >
              WhatsApp +1 936 548 6775
            </a>
          </div>
        </footer>
      </main>

      {/* Street Reporter Phone Link Modal */}
      <MobileCameraModal
        isOpen={isMobileModalOpen}
        onClose={() => setIsMobileModalOpen(false)}
        onConnectCustomStream={(url) => {
          const videoCam2 = sourcesMapRef.current.get('cam2');
          if (videoCam2) {
            videoCam2.src = url;
            videoCam2.play().catch(() => {});
          }
          setPipSourceId('cam2');
        }}
        isPhoneConnected={isPhoneConnected}
        reporterName={mobileReporterName}
        roomId={roomId}
        onChangeRoomId={(newRoom) => {
          setRoomId(newRoom);
          try {
            localStorage.setItem('segurosfly_studio_room_id', newRoom);
          } catch (_) {}
        }}
      />

      {/* Public Phone Viewer QR Modal (Lo que ve el mundo al pulsar AL AIRE) */}
      <PublicViewerModal
        isOpen={isViewerModalOpen}
        onClose={() => setIsViewerModalOpen(false)}
        roomId={roomId}
        viewerCount={viewerCount}
        isStartupCover={isStartupCover}
        onGoLiveNow={() => {
          handleExecuteCut();
        }}
      />

      {/* Clean Broadcast Output Modal */}
      <ProgramOutputModal
        isOpen={isProgramModalOpen}
        onClose={() => setIsProgramModalOpen(false)}
        pgmSourceId={pgmSourceId}
        pvwSourceId={pvwSourceId}
        layoutMode={layoutMode}
        pipSourceId={pipSourceId}
        sourcesMap={sourcesMapRef.current}
        lowerThird={lowerThird}
        tickerText={fullTickerText}
        tickerOffset={tickerOffset}
        showBugLogo={true}
        isStartupCover={isStartupCover}
        activeTravelSlot={activeTravelSlot}
        isAudioUnmuted={isAudioUnmuted}
        onToggleAudioUnmute={handleToggleAudioUnmute}
        onOpenViewerModal={() => setIsViewerModalOpen(true)}
      />
    </div>
  );
}















