import React, { useRef, useEffect, useMemo, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Headphones,
  ExternalLink,
  Scissors,
  Smartphone,
  FolderOpen,
  Sparkles,
  Clock,
  FileText,
  LogOut,
  Radio,
} from 'lucide-react';
import {
  SourceId,
  LayoutMode,
  LowerThirdConfig,
  QueuedPreviewItem,
  ScheduleItem,
  MediaClip,
} from '../types';
import {
  renderProgramCanvas,
  spawnSegurosFlyParticles,
  buildBroadcastFrameSignature,
  getSoaParticleStats,
} from '../utils/canvasRenderer';
import { CauchyWebGLProcessor } from '../utils/cauchyWebgl';
import { globalFrameTelemetry } from '../services/segurosFlyCore';
import { evaluateHelixVideoState } from '../services/helixMathRuntime';
import { SegurosFlyEmblem } from './SegurosFlyLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface FloatingMcrDockProps {
  pgmSourceId: SourceId;
  pvwSourceId: SourceId;
  layoutMode: LayoutMode;
  pipSourceId: SourceId;
  sourcesMap: Map<SourceId, HTMLVideoElement | null>;
  lowerThird: LowerThirdConfig;
  tickerText: string;
  tickerOffset: number;
  showBugLogo: boolean;
  isPanicMode?: boolean;
  pvwQueuedMeta?: QueuedPreviewItem | null;
  scheduleItems?: ScheduleItem[];
  mediaClips?: MediaClip[];
  onCuePreviewVideo?: (queued: QueuedPreviewItem) => void;
  audioMonitorSource?: 'pgm' | 'pvw' | SourceId;
  onSelectAudioMonitorSource?: (mode: 'pgm' | 'pvw' | SourceId) => void;
  isAudioUnmuted?: boolean;
  onToggleAudioUnmute?: () => void;
  onMonitorAudioClick?: (target: 'pgm' | 'pvw') => void;
  onExecuteCut?: () => void;
  onOpenViewerModal?: () => void;
  viewerCount?: number;
  roomId?: string;
  onPgmCanvasMount?: (canvas: HTMLCanvasElement | null) => void;
  cauchyGpuEnabled?: boolean;
  onToggleCauchyGpu?: () => void;
  onOpenLogs?: () => void;
  onLogout?: () => void;
}

export const FloatingMcrDock: React.FC<FloatingMcrDockProps> = ({
  pgmSourceId,
  pvwSourceId,
  layoutMode,
  pipSourceId,
  sourcesMap,
  lowerThird,
  tickerText,
  Math.floor(tickerOffset / 4),
  showBugLogo,
  isPanicMode = false,
  pvwQueuedMeta = null,
  scheduleItems = [],
  mediaClips = [],
  onCuePreviewVideo,
  audioMonitorSource = 'pgm',
  onSelectAudioMonitorSource,
  isAudioUnmuted = false,
  onToggleAudioUnmute,
  onMonitorAudioClick,
  onExecuteCut,
  onOpenViewerModal,
  viewerCount = 0,
  roomId = 'segurosfly-tv-live',
  onPgmCanvasMount,
  cauchyGpuEnabled = true,
  onToggleCauchyGpu,
  onOpenLogs,
  onLogout,
}) => {
  const pgmCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cauchyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cauchyGlRef = useRef<CauchyWebGLProcessor | null>(null);
  const [cauchyReady, setCauchyReady] = useState(false);

  const pvwCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cauchyPvwCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cauchyPvwGlRef = useRef<CauchyWebGLProcessor | null>(null);
  const [cauchyPvwReady, setCauchyPvwReady] = useState(false);

  const lastPgmSigRef = useRef<string>('');
  const lastPvwSigRef = useRef<string>('');
  const [timeStr, setTimeStr] = useState('');

  useEffect(() => {
    const updateClock = () =>
      setTimeStr(
        new Date().toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const broadcastUrl = useMemo(() => {
    if (typeof window === 'undefined') return `?mode=broadcast&room=${encodeURIComponent(roomId)}`;
    const u = new URL(window.location.href);
    u.searchParams.set('mode', 'broadcast');
    u.searchParams.set('room', roomId);
    return u.toString();
  }, [roomId]);

  useEffect(() => {
    if (cauchyGpuEnabled && cauchyReady && cauchyCanvasRef.current) {
      onPgmCanvasMount?.(cauchyCanvasRef.current);
    } else {
      onPgmCanvasMount?.(pgmCanvasRef.current);
    }
    return () => {
      onPgmCanvasMount?.(null);
    };
  }, [onPgmCanvasMount, cauchyGpuEnabled, cauchyReady]);

  useEffect(() => {
    if (cauchyGpuEnabled && cauchyCanvasRef.current) {
      if (!cauchyGlRef.current) {
        cauchyGlRef.current = new CauchyWebGLProcessor();
      }
      const ok = cauchyGlRef.current.init(cauchyCanvasRef.current, true);
      setCauchyReady(ok);
      lastPgmSigRef.current = '';
    } else {
      setCauchyReady(false);
    }

    if (cauchyGpuEnabled && cauchyPvwCanvasRef.current) {
      if (!cauchyPvwGlRef.current) {
        cauchyPvwGlRef.current = new CauchyWebGLProcessor();
      }
      const okPvw = cauchyPvwGlRef.current.init(cauchyPvwCanvasRef.current, false);
      setCauchyPvwReady(okPvw);
      lastPvwSigRef.current = '';
    } else {
      setCauchyPvwReady(false);
    }
  }, [cauchyGpuEnabled]);

  useEffect(() => {
    return () => {
      cauchyGlRef.current?.dispose();
      cauchyGlRef.current = null;
      cauchyPvwGlRef.current?.dispose();
      cauchyPvwGlRef.current = null;
    };
  }, []);

  useEffect(() => {
    let animId: number;
    lastPgmSigRef.current = '';
    lastPvwSigRef.current = '';

    const renderLoop = () => {
      const tickStart = performance.now();
      const helix = evaluateHelixVideoState(tickStart);
      let pgmSkipped = false;

      if (pgmCanvasRef.current) {
        const primaryVideo = sourcesMap.get(pgmSourceId);
        const secondaryVideo = sourcesMap.get(pipSourceId);
        const pgmSig = buildBroadcastFrameSignature({
          sourceId: pgmSourceId,
          layoutMode,
          pipSourceId,
          primaryVideo,
          secondaryVideo,
          lowerThird,
          Math.floor(tickerOffset / 4),
          showBugLogo,
          isPanicMode,
        });

        if (pgmSig !== lastPgmSigRef.current) {
          lastPgmSigRef.current = pgmSig;
          const ctx = pgmCanvasRef.current.getContext('2d', { alpha: false, desynchronized: true });
          if (ctx) {
            renderProgramCanvas({
              canvas: pgmCanvasRef.current,
              ctx,
              pgmSourceId,
              pvwSourceId,
              layoutMode,
              pipSourceId,
              sourcesMap,
              lowerThird,
              tickerText,
              Math.floor(tickerOffset / 4),
              showBugLogo,
              isPanicMode,
              stationName: 'SEGUROSFLY TV',
            });
          }
          if (cauchyGpuEnabled && cauchyReady && cauchyGlRef.current && cauchyCanvasRef.current) {
            cauchyGlRef.current.renderFrame(
              pgmCanvasRef.current,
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
        } else {
          pgmSkipped = true;
        }
      }

      if (pvwCanvasRef.current) {
        const pvwPrimary = sourcesMap.get(pvwSourceId);
        const pvwSecondary = sourcesMap.get(pipSourceId);
        const pvwSig = `${buildBroadcastFrameSignature({
          sourceId: pvwSourceId,
          layoutMode,
          pipSourceId,
          primaryVideo: pvwPrimary,
          secondaryVideo: pvwSecondary,
          lowerThird,
          Math.floor(tickerOffset / 4),
          showBugLogo,
          isPanicMode: false,
        })}|${pvwQueuedMeta?.title || ''}`;

        if (pvwSig !== lastPvwSigRef.current) {
          lastPvwSigRef.current = pvwSig;
          const ctx = pvwCanvasRef.current.getContext('2d', { alpha: false, desynchronized: true });
          if (ctx) {
            const pvwPreviewLowerThird: LowerThirdConfig =
              pvwSourceId === 'pvw_deck' && pvwQueuedMeta
                ? {
                    ...lowerThird,
                    enabled: true,
                    title: pvwQueuedMeta.title,
                    subtitle: pvwQueuedMeta.sponsor
                      ? `EN PREVIA // AUSPICIA: ${pvwQueuedMeta.sponsor}`
                      : pvwQueuedMeta.category
                      ? `EN PREVIA // ${pvwQueuedMeta.category}`
                      : 'EN PREVIA (PVW) // LISTO PARA CORTE AL AIRE',
                  }
                : lowerThird;
            renderProgramCanvas({
              canvas: pvwCanvasRef.current,
              ctx,
              pgmSourceId: pvwSourceId,
              pvwSourceId,
              layoutMode,
              pipSourceId,
              sourcesMap,
              lowerThird: pvwPreviewLowerThird,
              tickerText,
              Math.floor(tickerOffset / 4),
              showBugLogo,
              stationName: 'PREVIEW',
            });
          }
          if (false && cauchyGpuEnabled && cauchyPvwReady && cauchyPvwGlRef.current && cauchyPvwCanvasRef.current) {
            cauchyPvwGlRef.current.renderFrame(
              pvwCanvasRef.current,
              helix.cauchyA,
              helix.cauchyB,
              0.26,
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

      const drawMs = performance.now() - tickStart;
      const soa = getSoaParticleStats();
      globalFrameTelemetry.recordFrame(drawMs, tickStart, pgmSkipped, soa.activeCount, soa.totalBytes);

      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animId);
  }, [
    pgmSourceId,
    pvwSourceId,
    layoutMode,
    pipSourceId,
    sourcesMap,
    lowerThird,
    tickerText,
    Math.floor(tickerOffset / 4),
    showBugLogo,
    isPanicMode,
    pvwQueuedMeta,
    cauchyGpuEnabled,
    cauchyReady,
    cauchyPvwReady,
  ]);

  const handleAudioClick = (target: 'pgm' | 'pvw') => {
    if (onMonitorAudioClick) {
      onMonitorAudioClick(target);
      return;
    }
    onSelectAudioMonitorSource?.(target);
    if (!isAudioUnmuted || audioMonitorSource === target) {
      onToggleAudioUnmute?.();
    }
  };

  return (
    <div className="flex flex-col lg:flex-row items-center lg:items-stretch justify-center gap-2 select-none w-full">
      {/* RIEL LATERAL IZQUIERDO: IDENTIDAD SEGUROSFLY + MCR OPERADOR + RELOJ */}
      <aside className="order-1 lg:order-none w-full lg:w-[98px] xl:w-[110px] shrink-0 cauchy-glass border-2 border-[#F8B133]/75 rounded-xl p-2 flex flex-row lg:flex-col items-center justify-between gap-2">
        <div className="flex flex-row lg:flex-col items-center gap-2 min-w-0">
          <div className="bg-white p-1.5 rounded-lg shadow-sm shrink-0">
            <SegurosFlyEmblem sizePx={26} />
          </div>
          <div className="flex flex-col items-start lg:items-center min-w-0">
            <span className="text-white font-extrabold text-xs xl:text-sm tracking-tight whitespace-nowrap leading-tight">
              Seguros<span className="text-[#F8B133]">Fly</span>
            </span>
            <span className="inline-flex items-center gap-1 mt-0.5 text-[#F8B133] text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap">
              <Radio className="w-2.5 h-2.5 text-red-400 shrink-0" />
              <span>MCR Operador</span>
            </span>
          </div>
        </div>

        <div className="inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-[#0b2236] border border-[#2a547a] text-white text-xs font-mono tabular-nums font-extrabold lg:w-full shrink-0">
          <Clock className="w-3.5 h-3.5 text-[#F8B133] shrink-0" />
          <span>{timeStr}</span>
        </div>
      </aside>

      {/* 1. PVW (PREVIA VERDE - IZQUIERDA AMPLIADA) */}
      <div className="order-3 lg:order-none flex flex-col bg-[#071624] border-2 border-emerald-400/90 ring-1 ring-emerald-400/25 rounded-xl p-1 shadow-[0_8px_28px_rgba(16,185,129,0.18)] w-full lg:flex-1 lg:max-w-[calc(41dvh*16/9)] xl:max-w-[calc(43dvh*16/9)] min-w-0">
        <div className="flex items-center justify-between gap-1.5 cauchy-glass px-2.5 py-1 mb-1 rounded-lg border border-emerald-500/35 min-w-0 whitespace-nowrap">
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="text-emerald-300 font-extrabold text-xs tracking-wide uppercase shrink-0">
              PVW · Previa
            </span>
            <span className="text-white/95 text-[11px] font-bold bg-[#071624]/80 px-2 py-0.5 rounded border border-emerald-500/35 truncate max-w-[180px] xl:max-w-[280px]">
              {pvwSourceId === 'pvw_deck' && pvwQueuedMeta
                ? pvwQueuedMeta.title
                : pvwSourceId.toUpperCase()}
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleAudioClick('pvw')}
            className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 transition-all border cursor-pointer shrink-0 ${
              audioMonitorSource === 'pvw' && isAudioUnmuted
                ? 'bg-emerald-500 text-[#071624] border-emerald-300 font-extrabold'
                : 'bg-[#071624]/80 text-white border-[#35648c] hover:bg-[#1a496d]'
            }`}
            title="Escuchar audio de la señal en Previa"
          >
            <Headphones className="w-3 h-3" />
            <span>{audioMonitorSource === 'pvw' && isAudioUnmuted ? 'Audífonos ON' : 'Audífonos'}</span>
          </button>
        </div>

        <div className="relative w-full aspect-video bg-black rounded-lg overflow-hidden">
          <canvas
            ref={pvwCanvasRef}
            width={1280}
            height={720}
            className={`block w-full h-full object-contain ${cauchyGpuEnabled && cauchyPvwReady ? 'hidden' : ''}`}
          />
          <canvas
            ref={cauchyPvwCanvasRef}
            width={1280}
            height={720}
            className={`block w-full h-full object-contain ${cauchyGpuEnabled && cauchyPvwReady ? '' : 'hidden'}`}
          />
        </div>
      </div>

      {/* PUENTE CENTRAL COMPACTO: CORTE, VIDEO A PREVIA Y SALIDAS */}
      <div className="order-4 lg:order-none flex flex-row lg:flex-col items-stretch justify-between gap-1.5 cauchy-glass border-2 border-[#254e73] rounded-xl p-1.5 w-full lg:w-[152px] xl:w-[166px] shrink-0">
        {onExecuteCut && (
          <button
            type="button"
            onClick={onExecuteCut}
            className="font-extrabold py-2.5 px-2.5 rounded-lg text-xs inline-flex items-center justify-center gap-1.5 shadow-md border transition-all active:scale-95 uppercase tracking-wide cursor-pointer bg-red-600 hover:bg-red-500 text-white border-red-400 shrink-0"
            title="Conmutar Previa Verde directamente al Master Al Aire [Espacio]"
          >
            <Scissors className="w-4 h-4 shrink-0" />
            <span>Corte a PGM</span>
          </button>
        )}

        {onCuePreviewVideo && (
          <div className="flex-1 lg:flex-initial bg-[#0b2236] border border-[#2a547a] rounded-lg p-1.5 flex flex-col justify-center gap-1 min-w-0">
            <div className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-extrabold uppercase">
              <FolderOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Video a Previa</span>
            </div>
            <select
              value={
                pvwSourceId === 'pvw_deck' && pvwQueuedMeta
                  ? pvwQueuedMeta.itemId
                    ? `prog:${pvwQueuedMeta.itemId}`
                    : pvwQueuedMeta.clipId
                    ? `clip:${pvwQueuedMeta.clipId}`
                    : ''
                  : ''
              }
              onChange={(e) => {
                const val = e.target.value;
                if (!val) return;
                if (val.startsWith('prog:')) {
                  const id = val.slice(5);
                  const found = scheduleItems.find((s) => s.id === id);
                  const url = found?.mediaUrl || found?.items?.[0]?.mediaUrl || '';
                  if (found && url) {
                    onCuePreviewVideo({
                      url,
                      title: found.title,
                      sponsor: found.sponsor,
                      category: found.type,
                      itemId: found.id,
                      targetBus: 'external',
                    });
                  }
                } else if (val.startsWith('clip:')) {
                  const id = val.slice(5);
                  const found = mediaClips.find((c) => c.id === id);
                  if (found && found.url) {
                    onCuePreviewVideo({
                      url: found.url,
                      title: found.title,
                      sponsor: found.sponsor,
                      category: found.category,
                      clipId: found.id,
                      targetBus: 'media',
                    });
                  }
                }
              }}
              className="w-full bg-[#123550] text-white border border-emerald-500/50 rounded px-1.5 py-1 text-[11px] font-bold outline-none focus:border-emerald-300 cursor-pointer"
              aria-label="Elegir video ya descargado para Previa"
            >
              <option value="">
                {scheduleItems.some((s) => Boolean(s.mediaUrl || s.items?.[0]?.mediaUrl)) || mediaClips.length > 0
                  ? 'Elegir video...'
                  : 'Sin videos aún'}
              </option>
              {scheduleItems.some((s) => Boolean(s.mediaUrl || s.items?.[0]?.mediaUrl)) && (
                <optgroup label="VIDEOTECA / PARRILLA">
                  {scheduleItems
                    .filter((s) => Boolean(s.mediaUrl || s.items?.[0]?.mediaUrl))
                    .map((s) => (
                      <option key={`prog-${s.id}`} value={`prog:${s.id}`}>
                        {s.time ? `[${s.time}] ` : ''}
                        {s.title}
                      </option>
                    ))}
                </optgroup>
              )}
              {mediaClips.length > 0 && (
                <optgroup label="COMERCIALES & SPOTS">
                  {mediaClips.map((c) => (
                    <option key={`clip-${c.id}`} value={`clip:${c.id}`}>
                      [SPOT] {c.title}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
        )}

        <div className="flex flex-row lg:flex-col gap-1 shrink-0">
          {onToggleCauchyGpu && (
            <button
              type="button"
              onClick={onToggleCauchyGpu}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-all border cursor-pointer ${
                cauchyGpuEnabled
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-[#0b2236] text-slate-200 border-[#35648c] hover:bg-[#1a496d]'
              }`}
              title="Activar sombreador óptico analítico de dispersión Cauchy en WebGL2"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Óptica GPU</span>
            </button>
          )}

          {onOpenViewerModal && (
            <button
              type="button"
              onClick={onOpenViewerModal}
              className="bg-[#0b2236] hover:bg-[#1a496d] text-white font-bold px-2 py-1.5 rounded-lg text-[11px] inline-flex items-center justify-center gap-1 border border-[#F8B133]/70 transition-all cursor-pointer"
              title="QR para espectadores / teléfono"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#F8B133] shrink-0" />
              <span>QR TV{viewerCount > 0 ? ` (${viewerCount})` : ''}</span>
            </button>
          )}

          <a
            href={broadcastUrl}
            target="_blank"
            rel="noopener"
            className="bg-[#0b2236] hover:bg-[#1a496d] text-white font-bold px-2 py-1.5 rounded-lg text-[11px] inline-flex items-center justify-center gap-1 border border-[#35648c] transition-all cursor-pointer"
            title="Abrir señal limpia 16:9 en pantalla independiente"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#F8B133] shrink-0" />
            <span>Señal TV</span>
          </a>
        </div>
      </div>

      {/* 2. PGM (PANTALLA ROJA AL AIRE - DERECHA AMPLIADA) */}
      <div className="order-5 lg:order-none flex flex-col bg-[#071624] border-2 border-red-500/90 ring-1 ring-red-500/25 rounded-xl p-1 shadow-[0_8px_28px_rgba(239,68,68,0.20)] w-full lg:flex-1 lg:max-w-[calc(41dvh*16/9)] xl:max-w-[calc(43dvh*16/9)] min-w-0">
        <div className="flex items-center justify-between gap-1.5 cauchy-glass px-2.5 py-1 mb-1 rounded-lg border border-red-500/40 min-w-0 whitespace-nowrap">
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping shrink-0" />
            <span className="text-white font-extrabold text-xs tracking-wide uppercase shrink-0">
              PGM · Al Aire
            </span>
            <span className="font-extrabold text-[10px] px-1.5 py-0.5 rounded bg-red-600 text-white shrink-0">
              ON AIR
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleAudioClick('pgm')}
            className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 transition-all border cursor-pointer shrink-0 ${
              audioMonitorSource === 'pgm' && isAudioUnmuted
                ? 'bg-[#F8B133] text-[#071624] border-[#FFE08A] font-extrabold'
                : 'bg-[#071624]/80 text-white border-[#35648c] hover:bg-[#1a496d]'
            }`}
            title="Escuchar audio de la señal al aire"
          >
            <Volume2 className="w-3 h-3" />
            <span>{audioMonitorSource === 'pgm' && isAudioUnmuted ? 'Audio ON' : 'Audio'}</span>
          </button>
        </div>

        <div
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = ((e.clientX - rect.left) / rect.width) * 1920;
            const clickY = ((e.clientY - rect.top) / rect.height) * 1080;
            spawnSegurosFlyParticles(8, clickX, clickY);
          }}
          className="relative w-full aspect-video bg-black rounded-lg overflow-hidden cursor-pointer group"
          title="Haz clic sobre la pantalla para emitir reacciones al aire"
        >
          <canvas
            ref={pgmCanvasRef}
            width={1920}
            height={1080}
            className={`block w-full h-full object-contain ${cauchyGpuEnabled && cauchyReady ? 'hidden' : ''}`}
          />
          <canvas
            ref={cauchyCanvasRef}
            width={1920}
            height={1080}
            className={`block w-full h-full object-contain ${cauchyGpuEnabled && cauchyReady ? '' : 'hidden'}`}
          />

          <div className="absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity bg-[#123550]/95 border border-[#F8B133] text-white text-xs font-bold px-2.5 py-1 rounded-lg pointer-events-none">
            Clic para emitir reacción al aire
          </div>
        </div>
      </div>

      {/* RIEL LATERAL DERECHO: AUDIO MASTER + INSTALAR + LOGS + SALIR */}
      <aside className="order-2 lg:order-none w-full lg:w-[98px] xl:w-[110px] shrink-0 cauchy-glass border-2 border-[#254e73] rounded-xl p-1.5 flex flex-row flex-wrap lg:flex-col items-stretch justify-between gap-1.5">
        {onToggleAudioUnmute && (
          <button
            type="button"
            onClick={onToggleAudioUnmute}
            className={`flex-1 lg:flex-initial inline-flex flex-row lg:flex-col items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-extrabold border transition cursor-pointer whitespace-nowrap ${
              isAudioUnmuted
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400'
                : 'bg-[#F8B133] hover:bg-[#e5a12e] text-[#123550] border-[#FFE08A]'
            }`}
            title={isAudioUnmuted ? 'Audio habilitado' : 'Activar sonido del estudio en el navegador'}
          >
            {isAudioUnmuted ? <Volume2 className="w-4 h-4 shrink-0" /> : <VolumeX className="w-4 h-4 shrink-0" />}
            <span>{isAudioUnmuted ? 'Audio ON' : 'Audio OFF'}</span>
          </button>
        )}

        <PWAInstallButton
          compact={true}
          className="px-2 py-2 rounded-lg text-[11px] lg:w-full"
        />

        <div className="flex flex-row lg:flex-col gap-1.5 shrink-0 lg:mt-auto">
          {onOpenLogs && (
            <button
              type="button"
              onClick={onOpenLogs}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#0b2236] hover:bg-[#1a496e] border border-[#2a547a] text-white font-bold text-xs transition cursor-pointer whitespace-nowrap"
              title="Ver registro del servidor (logs/segurosfly-tv.log)"
            >
              <FileText className="w-3.5 h-3.5 text-[#F8B133] shrink-0" />
              <span>Logs</span>
            </button>
          )}

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#0b2236] hover:bg-red-700 border border-[#2a547a] hover:border-red-400 text-white font-bold text-xs transition cursor-pointer whitespace-nowrap"
              title="Cerrar sesión de operador Master"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Salir</span>
            </button>
          )}
        </div>
      </aside>
    </div>
  );
};



