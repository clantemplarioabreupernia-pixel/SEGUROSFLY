import React, { useState, useEffect, useRef } from 'react';
import Peer, { MediaConnection, DataConnection } from 'peerjs';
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
import { AssetLedgerPanel } from './components/AssetLedgerPanel';
import { createSignedEmissionReceipt, loadMerkleAssets } from './utils/merkleAssetLedger';
import { globalFormalLogicGuard } from './services/segurosFlyCore';
import { encodeHelixBinaryPacket } from './services/helixMathRuntime';

import { MasterControlBar } from './components/MasterControlBar';
import { LiveRealityShoppingBar } from './components/LiveRealityShoppingBar';
import { FloatingMcrDock } from './components/FloatingMcrDock';
import { MasterAuthGate } from './components/MasterAuthGate';
import { OfflineIndicator } from './components/OfflineIndicator';
import SEGUROSFLYTvPC from './components/SegurosFlyTvBackground';
import { CURATED_CHANNELS } from './data/curatedChannels';
import {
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
  QueuedPreviewItem,
} from './types';
import Hls from 'hls.js';
import {
  Radio,
  Calendar,
  Film,
  Volume2,
  Type,
  ShoppingBag,
  Activity,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';

type StudioDrawerId = 'schedule' | 'media' | 'audio' | 'cg' | 'shopping' | 'ledger' | 'diagnostic';

const INITIAL_MEDIA_CLIPS: MediaClip[] = [];

function sanitizeMediaUrl(url?: string, _fallbackIndex = 1, stripBlob = false): string {
  if (!url || typeof url !== 'string') return '';
  if (url.includes('/media-segurosfly/viaje-')) {
    return '';
  }
  if (stripBlob && url.startsWith('blob:')) return '';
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

  // Master Console Authentication (Token held strictly in JS memory, never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [authNeedsSetup, setAuthNeedsSetup] = useState<boolean>(false);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState<boolean>(false);
  const [serverLogs, setServerLogs] = useState<string[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState<boolean>(false);

  useEffect(() => {
    if (isReporterMode || isViewerMode || isBroadcastPopout || isLiveOverlay) {
      setAuthChecked(true);
      return;
    }
    let cancelled = false;
    fetch('/api/auth/status')
      .then(async (res) => {
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) throw new Error('STATIC_HOST');
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setAuthNeedsSetup(Boolean(data?.needsSetup));
        setAuthChecked(true);
      })
      .catch(() => {
        if (cancelled) return;
        const localSaved = localStorage.getItem('segurosfly_local_pass_hash');
        setAuthNeedsSetup(!localSaved);
        setAuthChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [isReporterMode, isViewerMode, isBroadcastPopout, isLiveOverlay]);

  const handleFetchServerLogs = async () => {
    setIsLogsModalOpen(true);
    if (!authToken) return;
    setIsLoadingLogs(true);
    try {
      const res = await fetch('/api/logs', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setServerLogs(Array.isArray(data.lines) ? data.lines : []);
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingLogs(false);
    }
  };

  // Master Video Switcher state: Red Screen (PGM) boots on Studio Cam 1 and Green Preview (PVW) on Señal 3 (Programación)
  const [pgmSourceId, setPgmSourceId] = useState<SourceId>('cam1');
  const [pvwSourceId, setPvwSourceId] = useState<SourceId>('external');
  const [pipSourceId, setPipSourceId] = useState<SourceId>('cam2');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('full');
  const [mediaSyncVersion, setMediaSyncVersion] = useState<number>(0);
  const [pvwQueuedMeta, setPvwQueuedMeta] = useState<QueuedPreviewItem | null>(null);
  const [isPanicMode, setIsPanicMode] = useState<boolean>(false);
  const [showBugLogo, setShowBugLogo] = useState<boolean>(true);
  const [cauchyGpuEnabled, setCauchyGpuEnabled] = useState<boolean>(true);
  const [receiptsVersion, setReceiptsVersion] = useState<number>(0);
  const onAirSessionRef = useRef<{
    sessionKey: string;
    sourceBus: SourceId;
    title: string;
    sponsor: string;
    assetId?: string;
    startedAt: number;
  } | null>(null);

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
  const broadcastConnsRef = useRef<Map<string, DataConnection>>(new Map());
  const activePeerMediaCallsRef = useRef<Map<string, number>>(new Map());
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
  const tickerOffset = 0;
  const helixSeqRef = useRef<number>(0);

  // Scrub any stale template capsule URLs from localStorage on boot
  useEffect(() => {
    try {
      const prog = localStorage.getItem('SEGUROSFLY_tv_active_prog_url');
      if (prog && prog.includes('/media-segurosfly/viaje-')) {
        localStorage.removeItem('SEGUROSFLY_tv_active_prog_url');
      }
      const media = localStorage.getItem('SEGUROSFLY_tv_active_media_url');
      if (media && media.includes('/media-segurosfly/viaje-')) {
        localStorage.removeItem('SEGUROSFLY_tv_active_media_url');
      }
    } catch (_) {}
  }, []);

  // 15-Day TV Grid Schedule state with localStorage persistence (starts clean; IndexedDB restores user videos)
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>(() => {
    try {
      const saved = localStorage.getItem('segurosfly_tv_schedule_v1');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed
            .filter((it: ScheduleItem) => !it.id?.startsWith('travel-') && !it.mediaUrl?.includes('/media-segurosfly/viaje-'))
            .map((it: ScheduleItem, idx: number) => ({
              ...it,
              mediaUrl: sanitizeMediaUrl(it.mediaUrl, idx + 1, true),
              items: Array.isArray(it.items)
                ? it.items
                    .filter((c: ScheduleClipItem) => !c.mediaUrl?.includes('/media-segurosfly/viaje-'))
                    .map((c: ScheduleClipItem) => ({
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

  const [playoutMode, setPlayoutMode] = useState<PlayoutMode>('manual');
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
          return parsed
            .map((c: MediaClip, idx: number) => ({
              ...c,
              url: sanitizeMediaUrl(c.url, idx + 1, true),
              isLocal: false,
            }))
            .filter((c: MediaClip) => Boolean(c.url));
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

  // Collapsible Cockpit Drawers & Modals state (keeps secondary tools out of main live scroll)
  const [activeDrawer, setActiveDrawer] = useState<StudioDrawerId | null>(null);
  const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false);

  // Global Audio Unlock state (browser autoplay compliance)
  const [isAudioUnmuted, setIsAudioUnmuted] = useState(false);

  // PC Camera & Mic Hardware State for Studio Cam Bar
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);
  const [isGraphicsActive, setIsGraphicsActive] = useState(true);

  // Hls.js instance references for cleanup
  const hlsExtRef = useRef<Hls | null>(null);
  const hlsPvwRef = useRef<Hls | null>(null);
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

  // Handler to unpause/unlock HTML5 audio and sync audioChannels so React mixer effect never mutes it back
  const activateOrToggleAudio = (explicitTarget?: 'pgm' | 'pvw') => {
    const switchingTarget = Boolean(explicitTarget && audioMonitorSource !== explicitTarget);
    const nextState = explicitTarget
      ? (switchingTarget || !isAudioUnmuted ? true : false)
      : !isAudioUnmuted;

    const effectiveMonitorMode = explicitTarget ?? audioMonitorSource;
    if (explicitTarget && audioMonitorSource !== explicitTarget) {
      setAudioMonitorSource(explicitTarget);
    }
    setIsAudioUnmuted(nextState);

    const monitorTargetId: SourceId =
      effectiveMonitorMode === 'pvw'
        ? pvwSourceId
        : effectiveMonitorMode === 'pgm'
        ? pgmSourceId
        : effectiveMonitorMode;

    const effectiveBusId: SourceId =
      monitorTargetId === 'pvw_deck' && pvwQueuedMeta ? pvwQueuedMeta.targetBus : monitorTargetId;

    if (nextState) {
      setAudioChannels((prev) =>
        prev.map((c) => {
          if (c.id === 'master' || c.id === effectiveBusId) {
            return { ...c, muted: false, solo: false, volume: c.volume < 0.2 ? 0.9 : c.volume };
          }
          return c.solo ? { ...c, solo: false } : c;
        })
      );
    }

    sourcesMapRef.current.forEach((video, id) => {
      if (!video) return;
      if (nextState) {
        const shouldUnmuteNow = id === monitorTargetId;
        if (video.getAttribute('src') || video.srcObject) {
          playVideoSafely(video, shouldUnmuteNow);
        } else {
          video.muted = !shouldUnmuteNow;
        }
      } else {
        video.muted = true;
      }
    });
  };

  const handleToggleAudioUnmute = () => activateOrToggleAudio();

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
        setTimeout(() => requestAnimationFrame(drawStandby), 90);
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
              console.warn('Unrecoverable HLS error:', data);
              hls.destroy();
              if (matchedChannel.fallbackUrl) {
                video.src = matchedChannel.fallbackUrl;
                video.play().catch(() => {});
                setMediaSyncVersion((v) => v + 1);
              }
              break;
          }
        }
      });

      hlsExtRef.current = hls;
    } else if (video.canPlayType('application/vnd.apple.mpegurl') && streamUrl) {
      video.src = streamUrl;
      video.play().catch(() => {});
      setMediaSyncVersion((v) => v + 1);
    } else {
      const resolvedUrl = matchedChannel.fallbackUrl || streamUrl;
      if (resolvedUrl) {
        video.src = resolvedUrl;
        video.play().catch(() => {});
        setMediaSyncVersion((v) => v + 1);
      }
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
      fallbackUrl: '',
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
          videoCam1.srcObject = null;
          videoCam1.removeAttribute('src');
          videoCam1.load();
          setIsCameraActive(false);
          setIsMicActive(false);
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
      videoCam1.removeAttribute('src');
      videoCam1.load();
      setIsCameraActive(false);
      setIsMicActive(false);
    }
  };

  // Setup Video Elements on Startup (skipped until Master is authenticated and skipped on remote/viewer modes)
  useEffect(() => {
    if (isReporterMode || isViewerMode || isBroadcastPopout || isLiveOverlay || !authToken) return;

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
        setIsCameraActive(false);
        setIsMicActive(false);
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

    // 3. Setup SEÑAL 3 Video (PROGRAMACIÓN TV 24/7)
    const videoExt = document.createElement('video');
    videoExt.preload = 'metadata';
    videoExt.autoplay = true;
    videoExt.muted = true;
    videoExt.loop = true;
    videoExt.playsInline = true;
    const initialProgUrl = sanitizeMediaUrl(
      scheduleItems[0]?.mediaUrl || scheduleItems[0]?.items?.[0]?.mediaUrl,
      1
    );
    if (initialProgUrl) {
      videoExt.src = initialProgUrl;
      playVideoSafely(videoExt, false);
    }
    videoExt.onended = () => {
      onProgEndedRef.current();
    };
    sourcesMapRef.current.set('external', videoExt);

    // 4. Setup SEÑAL 4 Video (COMERCIALES, SPOTS 15-30s, PAUTA CORPORATIVA)
    const videoMedia = document.createElement('video');
    videoMedia.preload = 'metadata';
    videoMedia.autoplay = true;
    videoMedia.muted = true;
    videoMedia.loop = false;
    videoMedia.playsInline = true;
    if (mediaClips[0]?.url) {
      videoMedia.src = mediaClips[0].url;
      playVideoSafely(videoMedia, false);
    }
    videoMedia.onended = () => {
      onMediaEndedRef.current();
    };
    sourcesMapRef.current.set('media', videoMedia);

    // 5. Setup Independent PVW Deck (A/B Cue Monitor for next video/commercial without interrupting PGM)
    const videoPvwDeck = document.createElement('video');
    videoPvwDeck.preload = 'auto';
    videoPvwDeck.autoplay = true;
    videoPvwDeck.muted = true;
    videoPvwDeck.loop = true;
    videoPvwDeck.playsInline = true;
    sourcesMapRef.current.set('pvw_deck', videoPvwDeck);

    return () => {
      if (hlsExtRef.current) {
        hlsExtRef.current.destroy();
        hlsExtRef.current = null;
      }
      if (hlsPvwRef.current) {
        hlsPvwRef.current.destroy();
        hlsPvwRef.current = null;
      }
      sourcesMapRef.current.forEach((v) => {
        if (v) {
          v.pause();
          v.removeAttribute('src');
          v.srcObject = null;
          v.load();
        }
      });
    };
  }, [isReporterMode, isViewerMode, isBroadcastPopout, isLiveOverlay, authToken]);

  // Preload first real schedule video into SEÑAL 3 once IndexedDB vault resolves
  useEffect(() => {
    if (isReporterMode || isViewerMode || isBroadcastPopout || isLiveOverlay || !authToken) return;
    const extVideo = sourcesMapRef.current.get('external');
    if (!extVideo || extVideo.getAttribute('src') || extVideo.srcObject) return;
    const firstUrl = sanitizeMediaUrl(
      scheduleItems[0]?.mediaUrl || scheduleItems[0]?.items?.[0]?.mediaUrl,
      1
    );
    if (firstUrl) {
      extVideo.src = firstUrl;
      extVideo.loop = playoutMode !== 'autopilot';
      extVideo.load();
      playVideoSafely(extVideo, false);
      setMediaSyncVersion((v) => v + 1);
    }
  }, [scheduleItems, authToken, isReporterMode, isViewerMode, isBroadcastPopout, isLiveOverlay, playoutMode]);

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

  // Keep SEÑAL 3 video loop flag synced with playoutMode (manual loops seamlessly; autopilot advances schedule)
  useEffect(() => {
    const extVideo = sourcesMapRef.current.get('external');
    if (extVideo) {
      extVideo.loop = playoutMode !== 'autopilot';
    }
  }, [playoutMode]);

  // Helper to build live canvas MediaStream for WebRTC Public Viewers & Clean Output window
  const buildLiveMasterStream = (): MediaStream | null => {
    const canvas = pgmCanvasElRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function') return null;
    try {
      const stream = canvas.captureStream(30);
      stream.getVideoTracks().forEach((track) => {
        try {
          if ('contentHint' in track) track.contentHint = 'motion';
        } catch {}
      });
      const activePgmId = peerContextRef.current.pgmSourceId;
      const pgmVideo = sourcesMapRef.current.get(activePgmId);
      if (pgmVideo) {
        if (pgmVideo.srcObject instanceof MediaStream) {
          pgmVideo.srcObject.getAudioTracks().forEach((track) => {
            try {
              const cloned = track.clone();
              if ('contentHint' in cloned) cloned.contentHint = 'music';
              stream.addTrack(cloned);
            } catch {}
          });
        } else {
          try {
            const videoWithCapture = pgmVideo as HTMLVideoElement & {
              captureStream?: () => MediaStream;
              mozCaptureStream?: () => MediaStream;
            };
            const elStream = videoWithCapture.captureStream?.() || videoWithCapture.mozCaptureStream?.();
            elStream?.getAudioTracks().forEach((track) => {
              try {
                const cloned = track.clone();
                if ('contentHint' in cloned) cloned.contentHint = 'music';
                stream.addTrack(cloned);
              } catch {}
            });
          } catch {}
        }
      }
      return stream;
    } catch {
      return null;
    }
  };

  // Refs for PeerJS callbacks & heartbeat so adding clips/switching channels NEVER tears down WebRTC Master Node
  const fullTickerText = tickerItems
    .filter((t) => t.active)
    .map((t) => `[${t.category}] ${t.text}`)
    .join('  ///  ');

  const peerContextRef = useRef({
    pgmSourceId,
    pvwSourceId,
    pipSourceId,
    layoutMode,
    lowerThird,
    fullTickerText,
    showBugLogo,
    isPanicMode,
    currentChannel,
    mediaClips,
    scheduleItems,
    isAudioUnmuted,
    isPhoneConnected,
    currentlyPlayingItemId,
    currentlyPlayingClipId,
    activeClipId,
  });
  peerContextRef.current = {
    pgmSourceId,
    pvwSourceId,
    pipSourceId,
    layoutMode,
    lowerThird,
    fullTickerText,
    showBugLogo,
    isPanicMode,
    currentChannel,
    mediaClips,
    scheduleItems,
    isAudioUnmuted,
    isPhoneConnected,
    currentlyPlayingItemId,
    currentlyPlayingClipId,
    activeClipId,
  };
  const peerActionsRef = useRef({
    onPlayClipOnAir: (_clip: MediaClip) => {},
    onDirectPlayScheduleItem: (_item: ScheduleItem) => {},
    onExecuteCut: () => {},
  });

  // Master WebRTC Studio Node for Mobile Reporter & Public Viewer Connections
  useEffect(() => {
    if (isReporterMode || isViewerMode || isBroadcastPopout || isLiveOverlay || !authToken) return;

    let isSubscribed = true;
    let peerInstance: Peer | null = null;
    let heartbeatInterval: ReturnType<typeof setInterval> | null = null;

    const registerWithServer = async (masterId: string) => {
      try {
        await fetch('/api/webrtc/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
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
          registerWithServer(id);
        });

        peerInstance.on('call', (incomingCall) => {
          if (!isSubscribed) return;
          activeCallRef.current = incomingCall;

          const videoCam1 = sourcesMapRef.current.get('cam1');
          let returnStream: MediaStream | undefined = undefined;

          if (videoCam1 && videoCam1.srcObject instanceof MediaStream) {
            returnStream = videoCam1.srcObject;
          }

          incomingCall.answer(returnStream);

          incomingCall.on('stream', (remoteStream) => {
            if (!isSubscribed) return;
            const videoCam2 = sourcesMapRef.current.get('cam2');
            if (videoCam2) {
              videoCam2.srcObject = remoteStream;
              videoCam2.muted = true;
              videoCam2.setAttribute('playsinline', 'true');
              videoCam2.setAttribute('autoplay', 'true');
              videoCam2.play().catch(() => {});
            }

            setIsPhoneConnected(true);
            const metaName = (incomingCall.metadata && incomingCall.metadata.name) || 'REPORTERO MÓVIL (EXTERIORES)';
            const metaLoc = (incomingCall.metadata && incomingCall.metadata.location) || 'ASISTENCIA INTERNACIONAL +190 PAÍSES';
            setMobileReporterName(metaName);
            setMobileReporterLocation(metaLoc);

            setLowerThird((prev) => ({
              ...prev,
              title: metaName.toUpperCase(),
              subtitle: 'REPORTERO DE EXTERIORES EN VIVO // ENLACE MÓVIL',
              location: metaLoc.toUpperCase(),
            }));

            setAudioChannels((prev) =>
              prev.map((c) => (c.id === 'cam2' ? { ...c, muted: false, volume: 1 } : c))
            );
          });

          incomingCall.on('close', () => {
            if (!isSubscribed) return;
            setIsPhoneConnected(false);
            resetCam2ToStandby();
          });

          incomingCall.on('error', () => {
            if (!isSubscribed) return;
            setIsPhoneConnected(false);
            resetCam2ToStandby();
          });
        });

        peerInstance.on('connection', (conn) => {
          if (!isSubscribed) return;
          const role = conn.metadata?.role;
          const isViewer = role === 'viewer';
          const isBroadcastOutput = role === 'broadcast';

          if (isViewer || isBroadcastOutput) {
            if (isViewer) {
              viewerConnsRef.current.set(conn.peer, conn);
              setViewerCount(viewerConnsRef.current.size);
            }
            if (isBroadcastOutput) {
              broadcastConnsRef.current.set(conn.peer, conn);
            }

            const dispatchLiveStreamToPeer = (targetPeerId: string) => {
              const now = Date.now();
              const lastCalledAt = activePeerMediaCallsRef.current.get(targetPeerId) || 0;
              if (now - lastCalledAt < 1800) return;
              const liveStream = buildLiveMasterStream();
              if (liveStream && peerInstance) {
                activePeerMediaCallsRef.current.set(targetPeerId, now);
                try {
                  const mediaCall = peerInstance.call(targetPeerId, liveStream, {
                    metadata: { role: 'master-broadcast' },
                  });
                  setTimeout(() => {
                    try {
                      const pc = mediaCall?.peerConnection;
                      if (!pc) return;
                      pc.getSenders().forEach((sender) => {
                        if (sender.track?.kind === 'video') {
                          const params = sender.getParameters();
                          params.degradationPreference = 'maintain-framerate';
                          if (!params.encodings || params.encodings.length === 0) {
                            params.encodings = [{}];
                          }
                          params.encodings[0].maxBitrate = 3_500_000;
                          sender.setParameters(params).catch(() => {});
                        }
                      });
                    } catch {}
                  }, 600);
                } catch {}
              }
            };

            const sendOutputSync = () => {
              const ctx = peerContextRef.current;
              const mediaVideo = sourcesMapRef.current.get('media');
              const extVideo = sourcesMapRef.current.get('external');
              if (isViewer) {
                conn.send({
                  type: 'VIEWER_STATE_SYNC',
                  pgmSourceId: ctx.pgmSourceId,
                  isPanicMode: ctx.isPanicMode,
                  lowerThird: ctx.lowerThird,
                  tickerText: ctx.fullTickerText,
                });
              }
              if (isBroadcastOutput) {
                conn.send({
                  type: 'SYNC_STATE',
                  pgmSourceId: ctx.pgmSourceId,
                  pvwSourceId: ctx.pvwSourceId,
                  pipSourceId: ctx.pipSourceId,
                  layoutMode: ctx.layoutMode,
                  lowerThird: ctx.lowerThird,
                  tickerText: ctx.fullTickerText,
                  showBugLogo: ctx.showBugLogo,
                  isPanicMode: ctx.isPanicMode,
                  currentChannel: ctx.currentChannel,
                  mediaUrl: mediaVideo?.src || '',
                  progUrl: extVideo?.src || '',
                });
              }
            };

            conn.on('open', () => {
              sendOutputSync();
              dispatchLiveStreamToPeer(conn.peer);
            });

            conn.on('data', (raw: any) => {
              if (raw && raw.type === 'VIEWER_SUBSCRIBE') {
                sendOutputSync();
                dispatchLiveStreamToPeer(raw.viewerPeerId || conn.peer);
              }
            });

            conn.on('close', () => {
              activePeerMediaCallsRef.current.delete(conn.peer);
              if (isViewer) {
                viewerConnsRef.current.delete(conn.peer);
                setViewerCount(viewerConnsRef.current.size);
              }
              if (isBroadcastOutput) {
                broadcastConnsRef.current.delete(conn.peer);
              }
            });

            return;
          }

          activeDataConnRef.current = conn;
          setIsPhoneConnected(true);

          conn.on('open', () => {
            sendMasterSyncState(conn);
          });

          conn.on('data', (data: any) => {
            if (!isSubscribed) return;
            if (!data || typeof data !== 'object') return;
            const ctx = peerContextRef.current;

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
                setPgmSourceId(data.sourceId);
                if (data.sourceId === 'external') {
                  const extVid = sourcesMapRef.current.get('external');
                  if (extVid) {
                    extVid.muted = !ctx.isAudioUnmuted;
                    extVid.play().catch(() => {});
                  }
                }
              }
            } else if (data.type === 'SWITCH_PVW') {
              if (data.sourceId) setPvwSourceId(data.sourceId);
            } else if (data.type === 'TRIGGER_SPOT') {
              const spot = ctx.mediaClips.find((c) => c.id === data.clipId) || ctx.mediaClips[0];
              if (spot) peerActionsRef.current.onPlayClipOnAir(spot);
            } else if (data.type === 'PLAY_PROGRAM') {
              const item = ctx.scheduleItems.find((i) => i.id === data.itemId) || ctx.scheduleItems[0];
              if (item) peerActionsRef.current.onDirectPlayScheduleItem(item);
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
        if (roomData && roomData.reporterOnline && !peerContextRef.current.isPhoneConnected) {
          setIsPhoneConnected(true);
          if (roomData.reporterName) setMobileReporterName(roomData.reporterName);
        }
      } catch (_) {}
    }, 6000);

    return () => {
      isSubscribed = false;
      if (heartbeatInterval) clearInterval(heartbeatInterval);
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
      broadcastConnsRef.current.forEach((bc) => {
        try {
          bc.close();
        } catch {}
      });
      broadcastConnsRef.current.clear();
      activePeerMediaCallsRef.current.clear();
      if (peerInstance) {
        try {
          peerInstance.destroy();
        } catch (_) {}
      }
    };
  }, [isReporterMode, isViewerMode, isBroadcastPopout, isLiveOverlay, authToken, roomId]);

  // Load ANY upcoming video/spot/URL into independent PVW Deck without interrupting PGM broadcast
  const handleCuePreviewVideo = (queued: QueuedPreviewItem) => {
    const cleanUrl = sanitizeMediaUrl(queued.url, 1);
    if (!cleanUrl) return;

    const pvwVideo = sourcesMapRef.current.get('pvw_deck');
    if (pvwVideo) {
      if (hlsPvwRef.current) {
        hlsPvwRef.current.destroy();
        hlsPvwRef.current = null;
      }
      pvwVideo.onended = null;
      pvwVideo.loop = queued.targetBus === 'external';

      if (Hls.isSupported() && cleanUrl.includes('.m3u8')) {
        const hls = new Hls({ enableWorker: true, lowLatencyMode: true, backBufferLength: 20 });
        hls.loadSource(cleanUrl);
        hls.attachMedia(pvwVideo);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          playVideoSafely(pvwVideo, isAudioUnmuted && audioMonitorSource === 'pvw');
        });
        hlsPvwRef.current = hls;
      } else {
        pvwVideo.src = cleanUrl;
        pvwVideo.load();
        try {
          pvwVideo.currentTime = 0;
        } catch (_) {}
        playVideoSafely(pvwVideo, isAudioUnmuted && audioMonitorSource === 'pvw');
      }
    }

    setPvwQueuedMeta({ ...queued, url: cleanUrl });
    setPvwSourceId('pvw_deck');
    setMediaSyncVersion((v) => v + 1);
  };

  // Switcher Cut / Take Execution (zero-reload A/B swap when pvw_deck is cued, or direct PVW <-> PGM swap)
  const handleExecuteCut = () => {
    setIsAudioUnmuted(true);
    if (audioMonitorSource === 'pvw') {
      setAudioMonitorSource('pgm');
    }

    if (pvwSourceId === 'pvw_deck' && pvwQueuedMeta) {
      const targetBus = pvwQueuedMeta.targetBus;
      const pvwDeckVideo = sourcesMapRef.current.get('pvw_deck');
      const busVideo = sourcesMapRef.current.get(targetBus);

      if (pvwDeckVideo && busVideo) {
        // Swap HTMLVideoElements in place so cued PVW keeps playing seamlessly on PGM without black-frame reload
        sourcesMapRef.current.set(targetBus, pvwDeckVideo);
        sourcesMapRef.current.set('pvw_deck', busVideo);

        if (targetBus === 'external') {
          const oldExtHls = hlsExtRef.current;
          hlsExtRef.current = hlsPvwRef.current;
          hlsPvwRef.current = oldExtHls;
          pvwDeckVideo.loop = playoutMode !== 'autopilot';
          pvwDeckVideo.onended = () => onProgEndedRef.current();
        } else {
          pvwDeckVideo.loop = false;
          pvwDeckVideo.onended = () => onMediaEndedRef.current();
        }
        busVideo.onended = null;
        busVideo.muted = true;
        busVideo.pause();
        playVideoSafely(pvwDeckVideo, true);
      }

      if (targetBus === 'external') {
        setActiveClipId(null);
        setCurrentlyPlayingItemId(pvwQueuedMeta.itemId || null);
        setCurrentlyPlayingClipId(null);
        try {
          localStorage.setItem('SEGUROSFLY_tv_active_prog_url', pvwQueuedMeta.url);
        } catch (_) {}
      } else {
        setActiveClipId(pvwQueuedMeta.clipId || null);
        setCurrentlyPlayingClipId(pvwQueuedMeta.clipId || null);
        try {
          localStorage.setItem('SEGUROSFLY_tv_active_media_url', pvwQueuedMeta.url);
        } catch (_) {}
      }

      setAudioChannels((prev) =>
        prev.map((c) => {
          if (c.id === 'master') return { ...c, muted: false, solo: false };
          if (c.id === targetBus) return { ...c, muted: false, solo: false, volume: c.volume < 0.2 ? 0.9 : c.volume };
          return { ...c, muted: true, solo: false };
        })
      );

      setLowerThird({
        enabled: true,
        title: pvwQueuedMeta.title,
        subtitle: pvwQueuedMeta.sponsor
          ? `AUSPICIA: ${pvwQueuedMeta.sponsor}`
          : pvwQueuedMeta.category
          ? `CATEGORÍA: ${pvwQueuedMeta.category}`
          : 'SEGUROSFLY TV • EN VIVO',
        location: 'SEGUROSFLY TV • ASISTENCIA INTERNACIONAL +190 PAÍSES',
        theme: 'SEGUROSFLY',
        priceTag: 'DESDE USD $0.99/DIA',
        whatsapp: '+1 936 548 6775',
        maskHeight: 'tall_broadcast',
      });

      const prevPgm = pgmSourceId;
      setPgmSourceId(targetBus);
      setPvwSourceId(prevPgm === targetBus ? 'pvw_deck' : prevPgm);
      setPvwQueuedMeta(null);
      setMediaSyncVersion((v) => v + 1);
      return;
    }

    const targetToStart = pvwSourceId;
    const targetVideo = sourcesMapRef.current.get(targetToStart);
    if (targetVideo) {
      if (!targetVideo.getAttribute('src') && !targetVideo.srcObject) {
        const fallbackUrl =
          targetToStart === 'media'
            ? mediaClips[0]?.url || ''
            : targetToStart === 'external'
            ? sanitizeMediaUrl(scheduleItems[0]?.mediaUrl || scheduleItems[0]?.items?.[0]?.mediaUrl, 1)
            : '';
        if (fallbackUrl) {
          targetVideo.src = fallbackUrl;
          targetVideo.load();
          setMediaSyncVersion((v) => v + 1);
        }
      } else if (targetVideo.ended) {
        try {
          targetVideo.currentTime = 0;
        } catch (_) {}
      }
      if (targetVideo.getAttribute('src') || targetVideo.srcObject) {
        playVideoSafely(targetVideo, true);
      }
    }

    const activeAudioBus = targetToStart === 'pvw_deck' && pvwQueuedMeta ? pvwQueuedMeta.targetBus : targetToStart;
    setAudioChannels((prev) =>
      prev.map((c) => {
        if (c.id === 'master') return { ...c, muted: false, solo: false };
        if (c.id === activeAudioBus) return { ...c, muted: false, solo: false, volume: c.volume < 0.2 ? 0.9 : c.volume };
        return { ...c, muted: true, solo: false };
      })
    );

    const prevPgm = pgmSourceId;
    setPgmSourceId(targetToStart);
    setPvwSourceId(prevPgm);
  };

  const handleSelectPgmAndGoLive = (src: SourceId) => {
    setIsAudioUnmuted(true);
    if (audioMonitorSource === 'pvw') {
      setAudioMonitorSource('pgm');
    }
    setPgmSourceId(src);
    setAudioChannels((prev) =>
      prev.map((c) => {
        if (c.id === 'master') return { ...c, muted: false, solo: false };
        if (c.id === src) return { ...c, muted: false, solo: false, volume: c.volume < 0.2 ? 0.9 : c.volume };
        return { ...c, muted: true, solo: false };
      })
    );
    const targetVideo = sourcesMapRef.current.get(src);
    if (targetVideo) {
      if (!targetVideo.getAttribute('src') && !targetVideo.srcObject) {
        const fallbackUrl =
          src === 'media'
            ? mediaClips[0]?.url || ''
            : src === 'external'
            ? sanitizeMediaUrl(scheduleItems[0]?.mediaUrl || scheduleItems[0]?.items?.[0]?.mediaUrl, 1)
            : '';
        if (fallbackUrl) {
          targetVideo.src = fallbackUrl;
          targetVideo.load();
          setMediaSyncVersion((v) => v + 1);
        }
      } else if (targetVideo.ended) {
        try {
          targetVideo.currentTime = 0;
        } catch (_) {}
      }
      if (targetVideo.getAttribute('src') || targetVideo.srcObject) {
        playVideoSafely(targetVideo, true);
      }
    }
  };

  // Play clip on air from COMERCIALES (SEÑAL 4) with clean audio and safe playback
  const handlePlayClipOnAir = (clip: MediaClip) => {
    const resolvedUrl = sanitizeMediaUrl(clip.url, 1);
    if (!resolvedUrl) return;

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
    setMediaSyncVersion((v) => v + 1);

    // Mute background programming video during commercial break
    const extVideo = sourcesMapRef.current.get('external');
    if (extVideo) {
      extVideo.muted = true;
    }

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
    if (!targetUrl) return;

    const targetTitle = targetClip?.title || item.title;
    const targetSponsor = targetClip?.sponsor || item.sponsor || 'SEGUROSFLY TV';

    setActiveClipId(null);
    setCurrentlyPlayingItemId(item.id);
    setCurrentlyPlayingClipId(targetClip ? targetClip.id : null);

    try {
      localStorage.setItem('SEGUROSFLY_tv_active_prog_url', targetUrl);
    } catch (_) {}

    if (progVideo) {
      progVideo.src = targetUrl;
      progVideo.loop = playoutMode !== 'autopilot';
      progVideo.load();
      try {
        progVideo.currentTime = 0;
      } catch (_) {}
      playVideoSafely(progVideo, true);
    }
    setMediaSyncVersion((v) => v + 1);

    // Silence commercial video
    const mediaVideo = sourcesMapRef.current.get('media');
    if (mediaVideo) {
      mediaVideo.muted = true;
    }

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

  // Bind fresh callbacks for PeerJS & keep Tally/Viewers synced + Ticker running
  peerActionsRef.current = {
    onPlayClipOnAir: handlePlayClipOnAir,
    onDirectPlayScheduleItem: handleDirectPlayScheduleItem,
    onExecuteCut: handleExecuteCut,
  };

  useEffect(() => {
    if (isReporterMode || isViewerMode || isBroadcastPopout || isLiveOverlay || !authToken) return;
    sendMasterSyncState();
    const mediaVideo = sourcesMapRef.current.get('media');
    const extVideo = sourcesMapRef.current.get('external');
    viewerConnsRef.current.forEach((conn) => {
      if (conn.open) {
        conn.send({
          type: 'VIEWER_STATE_SYNC',
          pgmSourceId,
          isPanicMode,
          lowerThird,
          tickerText: fullTickerText,
        });
      }
    });
    broadcastConnsRef.current.forEach((conn) => {
      if (conn.open) {
        conn.send({
          type: 'SYNC_STATE',
          pgmSourceId,
          pvwSourceId,
          pipSourceId,
          layoutMode,
          lowerThird,
          tickerText: fullTickerText,
          showBugLogo,
          isPanicMode,
          currentChannel,
          mediaUrl: mediaVideo?.src || '',
          progUrl: extVideo?.src || '',
        });
      }
    });
  }, [pgmSourceId, pvwSourceId, pipSourceId, layoutMode, lowerThird, fullTickerText, showBugLogo, isPanicMode, currentChannel, currentlyPlayingItemId, activeClipId, mediaSyncVersion, isReporterMode, isViewerMode, isBroadcastPopout, isLiveOverlay, authToken]);

  // Real-time Audio Mixer Routing (PGM vs PVW Headphones Cue + Per-channel volume/mute/solo + Pause idle decoders)
  useEffect(() => {
    if (isReporterMode || isViewerMode || isBroadcastPopout || isLiveOverlay || !authToken) return;

    const masterCh = audioChannels.find((c) => c.id === 'master');
    const masterMuted = masterCh?.muted ?? false;
    const masterVol = masterCh ? masterCh.volume : 1;
    const soloCh = audioChannels.find((c) => c.id !== 'master' && c.solo);

    sourcesMapRef.current.forEach((video, id) => {
      if (!video) return;

      const isActiveInLayout =
        id === pgmSourceId ||
        id === pvwSourceId ||
        (layoutMode !== 'full' && id === pipSourceId);

      // Pause idle file/HLS videos (keep WebRTC srcObject streams always live)
      if (!video.srcObject && video.getAttribute('src')) {
        if (!isActiveInLayout && !video.paused) {
          video.pause();
        } else if (isActiveInLayout && video.paused && !video.ended) {
          video.play().catch(() => {});
        }
      }

      const effectiveBusId: SourceId = id === 'pvw_deck' && pvwQueuedMeta ? pvwQueuedMeta.targetBus : id;
      const chState = audioChannels.find((c) => c.id === effectiveBusId);
      const chVol = chState ? chState.volume : 1;
      const chMuted = chState ? chState.muted : false;

      let shouldListen = false;
      if (isAudioUnmuted && !masterMuted) {
        if (soloCh) {
          shouldListen = id === soloCh.id || (id === 'pvw_deck' && pvwQueuedMeta?.targetBus === soloCh.id);
        } else if (audioMonitorSource === 'pvw') {
          shouldListen = id === pvwSourceId;
        } else if (audioMonitorSource === 'pgm') {
          const inPgm = id === pgmSourceId || (layoutMode !== 'full' && id === pipSourceId);
          shouldListen = inPgm && !chMuted;
        } else {
          shouldListen = id === audioMonitorSource && !chMuted;
        }
      }

      video.muted = !shouldListen;
      try {
        video.volume = Math.min(1, Math.max(0, chVol * masterVol));
      } catch (_) {}
    });
  }, [
    isReporterMode,
    isViewerMode,
    isBroadcastPopout,
    isLiveOverlay,
    authToken,
    isAudioUnmuted,
    audioMonitorSource,
    audioChannels,
    pgmSourceId,
    pvwSourceId,
    pipSourceId,
    layoutMode,
    pvwQueuedMeta,
    mediaSyncVersion,
  ]);

  // Broadcast Hotkeys ([1-4] PGM, [Shift+1-4] PVW, [Space]/[A] Cut, [C] Commercial, [P] Wait Plate)
  useEffect(() => {
    if (isReporterMode || isViewerMode || isBroadcastPopout || isLiveOverlay || !authToken) return;

    const codeToSource: Record<string, SourceId> = {
      Digit1: 'cam1',
      Digit2: 'cam2',
      Digit3: 'external',
      Digit4: 'media',
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Escape') {
        setActiveDrawer(null);
        return;
      }

      if (codeToSource[e.code]) {
        e.preventDefault();
        const src = codeToSource[e.code];
        if (e.shiftKey) {
          setPvwSourceId(src);
        } else {
          handleSelectPgmAndGoLive(src);
        }
        return;
      }

      if (e.code === 'Space' || e.code === 'KeyA') {
        e.preventDefault();
        peerActionsRef.current.onExecuteCut();
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        const firstClip = peerContextRef.current.mediaClips[0];
        if (firstClip) peerActionsRef.current.onPlayClipOnAir(firstClip);
      } else if (e.code === 'KeyP') {
        e.preventDefault();
        setIsPanicMode((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isReporterMode, isViewerMode, isBroadcastPopout, isLiveOverlay, authToken]);

  // Keep video onended handlers bound to fresh state via refs (prevents stale closures)
  useEffect(() => {
    onProgEndedRef.current = () => {
      if (playoutMode === 'autopilot') {
        if (currentlyPlayingItemId) {
          handlePlayNextInSequence(currentlyPlayingItemId, currentlyPlayingClipId || undefined);
        } else if (scheduleItems.length > 0) {
          handleDirectPlayScheduleItem(scheduleItems[0]);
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
    if (playoutMode !== 'autopilot') return;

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

  // Automatic Cryptographic On-Air Session Accounting (ECDSA P-256 Signed Receipts)
  useEffect(() => {
    if (isReporterMode || isViewerMode || isBroadcastPopout || isLiveOverlay || !authToken) return;

    globalFormalLogicGuard.validateBusTransition(pgmSourceId, 'pgm');

    let currentTitle = 'Cámara Estudio 1';
    let currentSponsor = 'SEGUROSFLY STUDIO';
    let currentAssetId: string | undefined;

    if (pgmSourceId === 'cam2') {
      currentTitle = mobileReporterName || 'Corresponsal Móvil';
    } else if (pgmSourceId === 'external') {
      const prog = scheduleItems.find((s) => s.id === currentlyPlayingItemId);
      currentTitle = prog?.title || currentChannel.name || 'Programación 24/7';
      currentSponsor = prog?.sponsor || 'SEGUROSFLY TV';
      currentAssetId = prog?.id;
    } else if (pgmSourceId === 'media') {
      const clip = mediaClips.find((c) => c.id === activeClipId);
      currentTitle = clip?.title || 'Bloque Comercial';
      currentSponsor = clip?.sponsor || 'PAUTA COMERCIAL';
      currentAssetId = clip?.id;
    }

    const nextSessionKey = `${pgmSourceId}:${currentAssetId || ''}:${currentTitle}`;
    const prev = onAirSessionRef.current;

    if (prev && prev.sessionKey !== nextSessionKey) {
      const now = Date.now();
      if (now - prev.startedAt >= 2000) {
        const matchedAsset = prev.assetId
          ? loadMerkleAssets().find((a) => a.assetId === prev.assetId)
          : undefined;
        createSignedEmissionReceipt({
          assetTitle: prev.title,
          sourceBus: prev.sourceBus,
          merkleRoot: matchedAsset?.merkleRoot,
          sponsor: prev.sponsor,
          startedAt: prev.startedAt,
          endedAt: now,
        })
          .then(() => setReceiptsVersion((v) => v + 1))
          .catch(() => {});
      }
      onAirSessionRef.current = {
        sessionKey: nextSessionKey,
        sourceBus: pgmSourceId,
        title: currentTitle,
        sponsor: currentSponsor,
        assetId: currentAssetId,
        startedAt: now,
      };
    } else if (!prev) {
      onAirSessionRef.current = {
        sessionKey: nextSessionKey,
        sourceBus: pgmSourceId,
        title: currentTitle,
        sponsor: currentSponsor,
        assetId: currentAssetId,
        startedAt: Date.now(),
      };
    }
  }, [
    pgmSourceId,
    currentlyPlayingItemId,
    activeClipId,
    authToken,
    isReporterMode,
    isViewerMode,
    isBroadcastPopout,
    isLiveOverlay,
    mobileReporterName,
    scheduleItems,
    mediaClips,
    currentChannel.name,
  ]);

  // Synchronize MCR states with Popout Clean Broadcast Window via BroadcastChannel & localStorage snapshot
  useEffect(() => {
    if (isReporterMode || isViewerMode || isBroadcastPopout || isLiveOverlay || !authToken) return;

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('SEGUROSFLY_mcr_sync_channel');
      const mediaVideo = sourcesMapRef.current.get('media');
      const extVideo = sourcesMapRef.current.get('external');
      const currentMediaUrl = mediaVideo?.src || '';
      const currentProgUrl = extVideo?.src || '';

      const buildSyncPayload = () => ({
        type: 'SYNC_STATE' as const,
        pgmSourceId,
        pvwSourceId,
        pipSourceId,
        layoutMode,
        lowerThird,
        tickerText: fullTickerText,
        showBugLogo,
        isPanicMode,
        cauchyGpuEnabled,
        currentChannel,
        mediaUrl: currentMediaUrl,
        progUrl: currentProgUrl,
        updatedAt: Date.now(),
      });

      const sendSync = () => {
        const payload = buildSyncPayload();
        helixSeqRef.current += 1;
        const binPacket = encodeHelixBinaryPacket({
          pgmSourceId,
          pvwSourceId,
          pipSourceId,
          layoutMode,
          isPanicMode,
          showBugLogo,
          cauchyGpuEnabled,
          sequence: helixSeqRef.current,
        });
        try {
          localStorage.setItem('segurosfly_mcr_live_state_v1', JSON.stringify(payload));
        } catch (_) {}
        bc?.postMessage(payload);
        bc?.postMessage({ type: 'HELIX_BIN_FRAME', packet: binPacket });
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
  }, [
    pgmSourceId,
    pvwSourceId,
    pipSourceId,
    layoutMode,
    lowerThird,
    fullTickerText,
    showBugLogo,
    isPanicMode,
    cauchyGpuEnabled,
    currentChannel,
    currentlyPlayingItemId,
    activeClipId,
    mediaSyncVersion,
    isReporterMode,
    isViewerMode,
    isBroadcastPopout,
    isLiveOverlay,
    authToken,
  ]);

  // If in live public viewer mode (opened on phone or web to watch what the world sees)
  if (isViewerMode) {
    return (
      <>
        <LiveViewerView
          roomId={roomId}
          onSwitchToStudio={() => {
            setIsViewerMode(false);
            const u = new URL(window.location.href);
            u.searchParams.delete('mode');
            window.history.pushState({}, '', u.toString());
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  // If in reporter mode (opened from QR or URL parameter on phone)
  if (isReporterMode) {
    return (
      <>
        <MobileReporterView
          roomId={roomId}
          authToken={authToken}
          onSwitchToStudio={() => {
            setIsReporterMode(false);
            const u = new URL(window.location.href);
            u.searchParams.delete('mode');
            window.history.pushState({}, '', u.toString());
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  // If in clean broadcast output mode (independent 16:9 TV screen)
  if (isBroadcastPopout) {
    return (
      <>
        <CleanBroadcastPopoutView />
        <OfflineIndicator />
      </>
    );
  }

  // If in independent live graphic overlay mode
  if (isLiveOverlay) {
    return (
      <>
        <SegurosFlyLivingOverlay />
        <OfflineIndicator />
      </>
    );
  }

  // Master Console Authentication Gate
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#0b2236] flex items-center justify-center text-white text-sm font-bold">
        Verificando consola Master SEGUROSFLY TV...
      </div>
    );
  }

  if (!authToken) {
    return (
      <>
        <MasterAuthGate
          needsSetup={authNeedsSetup}
          onAuthenticated={(token) => {
            setAuthNeedsSetup(false);
            setAuthToken(token);
          }}
          onOpenViewerMode={() => {
            setIsViewerMode(true);
            const u = new URL(window.location.href);
            u.searchParams.set('mode', 'viewer');
            window.history.pushState({}, '', u.toString());
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-screen lg:h-[100dvh] lg:overflow-hidden bg-transparent text-[#123550] font-sans flex flex-col selection:bg-[#F8B133] selection:text-[#123550] relative z-0">
      <div className="fixed inset-0 z-[-1] pointer-events-none">
        <SEGUROSFLYTvPC />
      </div>
      <main className="flex-1 min-h-0 max-w-[1920px] w-full mx-auto px-2 sm:px-3.5 pt-1.5 pb-2 flex flex-col gap-3">
        {/* ========================================================================= */}
        {/* FRANJA SUPERIOR FIJA: MONITORES PVW/PGM + RIELES LATERALES DE OPERADOR   */}
        {/* ========================================================================= */}
        <section className="shrink-0 w-full z-30">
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
            isPanicMode={isPanicMode}
            pvwQueuedMeta={pvwQueuedMeta}
            scheduleItems={scheduleItems}
            mediaClips={mediaClips}
            onCuePreviewVideo={handleCuePreviewVideo}
            audioMonitorSource={audioMonitorSource}
            onSelectAudioMonitorSource={setAudioMonitorSource}
            isAudioUnmuted={isAudioUnmuted}
            onToggleAudioUnmute={handleToggleAudioUnmute}
            onMonitorAudioClick={activateOrToggleAudio}
            onExecuteCut={handleExecuteCut}
            onOpenViewerModal={() => setIsViewerModalOpen(true)}
            viewerCount={viewerCount}
            roomId={roomId}
            onPgmCanvasMount={(el) => {
              pgmCanvasElRef.current = el;
            }}
            cauchyGpuEnabled={cauchyGpuEnabled}
            onToggleCauchyGpu={() => setCauchyGpuEnabled((prev) => !prev)}
            onOpenLogs={handleFetchServerLogs}
            onLogout={() => setAuthToken(null)}
          />
        </section>

        {/* ========================================================================= */}
        {/* ZONA INFERIOR DESPLAZABLE: CONTROLES Y MÓDULOS (LAS PANTALLAS NO SE MUEVEN) */}
        {/* ========================================================================= */}
        <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto flex flex-col gap-3 pb-3 pr-0.5 text-center">

            {/* BARRA DE MÓDULOS REPLEGABLES */}
            <nav
              aria-label="Módulos del estudio"
              className="w-full cauchy-glass border-2 border-[#F8B133]/70 rounded-2xl px-2.5 py-2"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveDrawer(null)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wide transition cursor-pointer border ${
                    activeDrawer === null
                      ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A] shadow-sm'
                      : 'bg-[#0b2236] hover:bg-[#1a496e] text-white border-[#295478]'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5 shrink-0" />
                  <span>Consola en Vivo</span>
                </button>

                {(
                  [
                    {
                      id: 'schedule' as StudioDrawerId,
                      label: `Videoteca (${scheduleItems.length})`,
                      Icon: Calendar,
                    },
                    {
                      id: 'media' as StudioDrawerId,
                      label: `Comerciales (${mediaClips.length})`,
                      Icon: Film,
                    },
                    {
                      id: 'audio' as StudioDrawerId,
                      label: 'Audio y Mic',
                      Icon: Volume2,
                    },
                    {
                      id: 'cg' as StudioDrawerId,
                      label: 'Cintillos',
                      Icon: Type,
                    },
                    {
                      id: 'shopping' as StudioDrawerId,
                      label: 'Vitrina Planes',
                      Icon: ShoppingBag,
                    },
                    {
                      id: 'ledger' as StudioDrawerId,
                      label: 'Activos y Merkle',
                      Icon: ShieldCheck,
                    },
                    {
                      id: 'diagnostic' as StudioDrawerId,
                      label: 'Diagnóstico',
                      Icon: Activity,
                    },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const isOpen = activeDrawer === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveDrawer((prev) => (prev === id ? null : id))}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                        isOpen
                          ? 'bg-emerald-500 text-[#0b2236] border-emerald-300 font-extrabold shadow-sm'
                          : 'bg-[#0b2236] hover:bg-[#1a496e] text-slate-100 border-[#295478]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* CABECERA ACTIVA CUANDO UN MÓDULO ESTÁ DESPLEGADO */}
            {activeDrawer !== null && (
              <div className="w-full bg-[#123550] text-white border-2 border-emerald-400/70 rounded-2xl px-4 py-2.5 shadow-md flex flex-wrap items-center justify-between gap-2 text-left">
                <div className="min-w-0">
                  <span className="text-[11px] uppercase tracking-wider font-extrabold text-emerald-300 block">
                    Panel Desplegable · Monitores PVW y PGM Fijos Arriba
                  </span>
                  <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
                    {activeDrawer === 'schedule' && 'Parrilla 24/7 y Videoteca Descargada'}
                    {activeDrawer === 'media' && 'Banco de Comerciales y Spots'}
                    {activeDrawer === 'audio' && 'Consola de Audio, Audífonos y Cámara / Micrófono PC'}
                    {activeDrawer === 'cg' && 'Generador de Caracteres, Cintillo y Ticker Inferior'}
                    {activeDrawer === 'shopping' && 'Vitrina Comercial de Planes SegurosFly'}
                    {activeDrawer === 'ledger' && 'Activos Digitales, Árbol de Merkle y Regalías'}
                    {activeDrawer === 'diagnostic' && 'Diagnóstico Técnico de Señal, SoA y Óptica GPU'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDrawer(null)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F8B133] hover:bg-[#e5a12e] text-[#123550] font-extrabold text-xs uppercase tracking-wide transition cursor-pointer shrink-0 shadow-sm"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Volver a Consola (Esc)</span>
                </button>
              </div>
            )}

            {/* CABINA PRINCIPAL EN VIVO (2 COLUMNAS EN PC DEBAJO DE LOS MONITORES FIJOS) */}
            <div className={activeDrawer === null ? 'grid grid-cols-1 xl:grid-cols-12 gap-2.5 items-start' : 'hidden'}>
              <div className="xl:col-span-6">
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
                scheduleItems={scheduleItems}
                mediaClips={mediaClips}
                pvwQueuedMeta={pvwQueuedMeta}
                onChangeExternalChannel={loadExternalStream}
                onConnectCustomExternalUrl={handleConnectCustomExternalUrl}
                onCueCustomExternalUrl={(url) =>
                  handleCuePreviewVideo({
                    url,
                    title: 'STREAM / VIDEO EXTERNO EN PREVIA',
                    category: 'STREAM EN VIVO',
                    targetBus: 'external',
                  })
                }
                onCuePreviewVideo={handleCuePreviewVideo}
                onSelectPvw={setPvwSourceId}
                onSelectPgm={handleSelectPgmAndGoLive}
                onOpenMobileModal={() => setIsMobileModalOpen(true)}
                onOpenScheduleLibrary={() => setActiveDrawer('schedule')}
                onOpenMediaLibrary={() => setActiveDrawer('media')}
                isPhoneConnected={isPhoneConnected}
                reporterName={mobileReporterName}
              />
              </div>

              <div className="xl:col-span-6 flex flex-col gap-2.5">
              {/* 1.2 T-BAR SWITCHER & TRANSITION CONTROLS */}
              <TBarSwitcher
                pgmSourceId={pgmSourceId}
                pvwSourceId={pvwSourceId}
                layoutMode={layoutMode}
                pipSourceId={pipSourceId}
                isPanicMode={isPanicMode}
                playoutMode={playoutMode}
                autoReturnToStudio={autoReturnToStudio}
                isPhoneConnected={isPhoneConnected}
                reporterName={mobileReporterName}
                pvwQueuedMeta={pvwQueuedMeta}
                onOpenMobileModal={() => setIsMobileModalOpen(true)}
                onSelectPvw={setPvwSourceId}
                onSelectPgm={handleSelectPgmAndGoLive}
                onSelectPip={setPipSourceId}
                onSetLayoutMode={setLayoutMode}
                onExecuteCut={handleExecuteCut}
                onExecuteAuto={handleExecuteCut}
                onTogglePanicMode={() => setIsPanicMode((prev) => !prev)}
                onTogglePlayoutMode={() =>
                  setPlayoutMode((prev) => (prev === 'autopilot' ? 'manual' : 'autopilot'))
                }
                onToggleAutoReturn={() => setAutoReturnToStudio((prev) => !prev)}
                onTriggerCommercialBreak={() => {
                  const clip = mediaClips[0];
                  if (clip) handlePlayClipOnAir(clip);
                }}
              />

              {/* OPERATIONAL CONTROL BAR */}
              <MasterControlBar
                isPhoneConnected={isPhoneConnected}
                onOpenMobileModal={() => setIsMobileModalOpen(true)}
                isDiagnosticOpen={activeDrawer === 'diagnostic'}
                onToggleDiagnostic={() =>
                  setActiveDrawer((prev) => (prev === 'diagnostic' ? null : 'diagnostic'))
                }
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
              </div>
            </div>

            {/* CAJONES REPLEGABLES (MONTADOS CON HIDDEN PARA MANTENER INDEXEDDB Y HARDWARE ACTIVOS) */}
            <div className={activeDrawer === 'shopping' ? 'block' : 'hidden'}>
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
            </div>

            <div className={activeDrawer === 'ledger' ? 'block' : 'hidden'}>
              <AssetLedgerPanel
                scheduleItems={scheduleItems}
                mediaClips={mediaClips}
                lowerThird={lowerThird}
                tickerItems={tickerItems}
                cauchyGpuEnabled={cauchyGpuEnabled}
                receiptsVersion={receiptsVersion}
              />
            </div>

            <div className={activeDrawer === 'diagnostic' ? 'block' : 'hidden'}>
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
                cauchyGpuEnabled={cauchyGpuEnabled}
              />
            </div>

            <div className={activeDrawer === 'audio' ? 'flex flex-col gap-4' : 'hidden'}>
              <AudioConsole
                channels={audioChannels}
                audioMonitorSource={audioMonitorSource}
                onChangeMonitorSource={setAudioMonitorSource}
                onVolumeChange={handleVolumeChange}
                onToggleMute={handleToggleMute}
                onToggleSolo={handleToggleSolo}
              />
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
            </div>

            <div className={activeDrawer === 'schedule' ? 'block' : 'hidden'}>
              <UnifiedBroadcastScheduleManager
                onScheduleUpdated={(items) => {
                  setScheduleItems(items);
                  const extVideo = sourcesMapRef.current.get('external');
                  if (extVideo && !extVideo.getAttribute('src') && !extVideo.srcObject) {
                    const firstUrl = sanitizeMediaUrl(
                      items[0]?.mediaUrl || items[0]?.items?.[0]?.mediaUrl,
                      1
                    );
                    if (firstUrl) {
                      extVideo.src = firstUrl;
                      extVideo.loop = playoutMode !== 'autopilot';
                      extVideo.load();
                      playVideoSafely(extVideo, false);
                      setMediaSyncVersion((v) => v + 1);
                    }
                  }
                }}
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
                    extVideo.loop = playoutMode !== 'autopilot';
                    extVideo.load();
                    try {
                      extVideo.currentTime = 0;
                    } catch (_) {}
                    playVideoSafely(extVideo, true);
                  }
                  setMediaSyncVersion((v) => v + 1);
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
                onCuePreviewVideo={(url, title, sponsor, category, itemId) =>
                  handleCuePreviewVideo({
                    url,
                    title,
                    sponsor,
                    category,
                    itemId,
                    targetBus: 'external',
                  })
                }
                currentlyPlayingVideoId={currentlyPlayingItemId}
                cuedPreviewVideoId={pvwSourceId === 'pvw_deck' ? pvwQueuedMeta?.itemId || null : null}
                playoutMode={playoutMode}
                onTogglePlayoutMode={() =>
                  setPlayoutMode((prev) => (prev === 'autopilot' ? 'manual' : 'autopilot'))
                }
              />
            </div>

            <div className={activeDrawer === 'cg' ? 'block' : 'hidden'}>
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
            </div>

            <div className={activeDrawer === 'media' ? 'block' : 'hidden'}>
              <MediaPoolManager
                clips={mediaClips}
                activeClipId={activeClipId ?? undefined}
                cuedClipId={pvwSourceId === 'pvw_deck' ? pvwQueuedMeta?.clipId : undefined}
                autoReturnToStudio={autoReturnToStudio}
                onToggleAutoReturn={() => setAutoReturnToStudio(!autoReturnToStudio)}
                onAddClip={(clip) => setMediaClips([...mediaClips, clip])}
                onRemoveClip={(id) => setMediaClips(mediaClips.filter((c) => c.id !== id))}
                onPlayClipOnAir={handlePlayClipOnAir}
                onCueClipPreview={(clip) =>
                  handleCuePreviewVideo({
                    url: clip.url,
                    title: clip.title,
                    sponsor: clip.sponsor,
                    category: clip.category,
                    clipId: clip.id,
                    targetBus: 'media',
                  })
                }
              />
            </div>
        </div>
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
        authToken={authToken}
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
        showBugLogo={isGraphicsActive}
        isPanicMode={isPanicMode}
        isAudioUnmuted={isAudioUnmuted}
        onToggleAudioUnmute={handleToggleAudioUnmute}
        onOpenViewerModal={() => setIsViewerModalOpen(true)}
        roomId={roomId}
        cauchyGpuEnabled={cauchyGpuEnabled}
      />

      {/* Persistent Server Logs Modal */}
      {isLogsModalOpen && (
        <div className="fixed inset-0 cauchy-glass-modal z-50 flex items-center justify-center p-4">
          <div className="bg-[#123550] border-2 border-[#F8B133] rounded-2xl max-w-3xl w-full p-5 shadow-2xl text-white flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#F8B133] uppercase">
                  Registro Persistente del Servidor (logs/segurosfly-tv.log)
                </h2>
                <p className="text-xs text-slate-300">
                  Últimos eventos registrados en disco con rotación automática de archivos
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFetchServerLogs}
                  className="px-3 py-1.5 rounded-xl bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold text-xs cursor-pointer"
                >
                  Actualizar
                </button>
                <button
                  type="button"
                  onClick={() => setIsLogsModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-[#0b2236] hover:bg-[#1a496d] text-white border border-[#35648c] font-bold text-xs cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#071624] border border-[#254e73] rounded-xl p-3 font-mono text-xs text-emerald-300 space-y-1">
              {isLoadingLogs ? (
                <div className="text-slate-300">Cargando logs del servidor...</div>
              ) : serverLogs.length === 0 ? (
                <div className="text-slate-300">No hay registros disponibles todavía.</div>
              ) : (
                serverLogs.map((line, i) => (
                  <div key={i} className="break-all leading-relaxed">
                    {line}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
















