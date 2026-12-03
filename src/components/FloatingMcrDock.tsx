import React, { useRef, useEffect, useMemo } from 'react';
import { Volume2, Headphones, ExternalLink, Scissors, Smartphone, FolderOpen } from 'lucide-react';
import {
  SourceId,
  LayoutMode,
  LowerThirdConfig,
  QueuedPreviewItem,
  ScheduleItem,
  MediaClip,
} from '../types';
import { renderProgramCanvas, spawnSegurosFlyParticles } from '../utils/canvasRenderer';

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
  onExecuteCut?: () => void;
  onOpenViewerModal?: () => void;
  viewerCount?: number;
  roomId?: string;
  onPgmCanvasMount?: (canvas: HTMLCanvasElement | null) => void;
}

export const FloatingMcrDock: React.FC<FloatingMcrDockProps> = ({
  pgmSourceId,
  pvwSourceId,
  layoutMode,
  pipSourceId,
  sourcesMap,
  lowerThird,
  tickerText,
  tickerOffset,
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
  onExecuteCut,
  onOpenViewerModal,
  viewerCount = 0,
  roomId = 'segurosfly-tv-live',
  onPgmCanvasMount,
}) => {
  const pgmCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pvwCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const broadcastUrl = useMemo(() => {
    if (typeof window === 'undefined') return `?mode=broadcast&room=${encodeURIComponent(roomId)}`;
    const u = new URL(window.location.href);
    u.searchParams.set('mode', 'broadcast');
    u.searchParams.set('room', roomId);
    return u.toString();
  }, [roomId]);

  useEffect(() => {
    onPgmCanvasMount?.(pgmCanvasRef.current);
    return () => {
      onPgmCanvasMount?.(null);
    };
  }, [onPgmCanvasMount]);

  useEffect(() => {
    let animId: number;

    const renderLoop = () => {
      if (pgmCanvasRef.current) {
        const ctx = pgmCanvasRef.current.getContext('2d');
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
            tickerOffset,
            showBugLogo,
            isPanicMode,
            stationName: 'SEGUROSFLY TV',
          });
        }
      }

      if (pvwCanvasRef.current) {
        const ctx = pvwCanvasRef.current.getContext('2d');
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
            tickerOffset,
            showBugLogo,
            stationName: 'PREVIEW',
          });
        }
      }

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
    tickerOffset,
    showBugLogo,
    isPanicMode,
    pvwQueuedMeta,
  ]);

  const handleAudioClick = (target: 'pgm' | 'pvw') => {
    onSelectAudioMonitorSource?.(target);
    if (!isAudioUnmuted) {
      onToggleAudioUnmute?.();
    } else if (audioMonitorSource === target) {
      onToggleAudioUnmute?.();
    }
  };

  return (
    <div className="flex flex-col gap-3 select-none w-full max-w-[640px] mx-auto">
      {/* 1. PGM (PANTALLA ROJA DE REVISIÓN / AL AIRE) */}
      <div className="flex flex-col bg-[#123550] border-2 border-red-500 rounded-2xl p-2.5 sm:p-3 shadow-xl relative">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b2236] px-3 py-2 mb-2 rounded-xl border border-red-500/40">
          <div className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
            <span className="text-white font-extrabold text-[13px] sm:text-sm tracking-wide uppercase">
              PGM · Al Aire
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onOpenViewerModal && (
              <button
                type="button"
                onClick={onOpenViewerModal}
                className="bg-[#1b4a70] hover:bg-[#235b87] text-white font-bold px-2.5 py-1.5 rounded-xl text-[13px] inline-flex items-center gap-1.5 border border-[#F8B133]/70 transition-all cursor-pointer"
                title="Abrir código QR para ver en tu teléfono exactamente lo que ve el mundo"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#F8B133]" />
                <span>Teléfono QR{viewerCount > 0 ? ` (${viewerCount})` : ''}</span>
              </button>
            )}

            <a
              href={broadcastUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#1b4a70] hover:bg-[#235b87] text-white font-bold px-2.5 py-1.5 rounded-xl text-[13px] inline-flex items-center gap-1.5 border border-[#35648c] transition-all cursor-pointer"
              title="Abrir señal limpia 16:9 en pantalla independiente"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#F8B133]" />
              <span>Señal TV</span>
            </a>

            <button
              type="button"
              onClick={() => handleAudioClick('pgm')}
              className={`px-2.5 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 transition-all border cursor-pointer ${
                audioMonitorSource === 'pgm' && isAudioUnmuted
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold shadow-sm'
                  : 'bg-[#123550] text-white border-[#35648c] hover:bg-[#1a496d]'
              }`}
              title="Escuchar audio de la señal al aire"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{audioMonitorSource === 'pgm' && isAudioUnmuted ? 'Audio ON' : 'Audio'}</span>
            </button>

            <span className="font-extrabold text-[13px] px-2.5 py-1 rounded-xl bg-red-600 text-white">
              ON AIR
            </span>
          </div>
        </div>

        <div
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = ((e.clientX - rect.left) / rect.width) * 1920;
            const clickY = ((e.clientY - rect.top) / rect.height) * 1080;
            spawnSegurosFlyParticles(8, clickX, clickY);
          }}
          className="relative aspect-video w-full max-h-[38vh] bg-[#071624] rounded-xl overflow-hidden border border-red-500/40 cursor-pointer group shadow-inner mx-auto"
          title="Haz clic sobre la pantalla para emitir reacciones al aire"
        >
          <canvas
            ref={pgmCanvasRef}
            width={1920}
            height={1080}
            className="w-full h-full object-contain bg-[#071624]"
          />

          <div className="absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity bg-[#123550]/95 border border-[#F8B133] text-white text-[13px] font-bold px-3 py-1 rounded-xl pointer-events-none">
            Clic para emitir reacción al aire
          </div>
        </div>
      </div>

      {/* 2. PVW (PREVIA VERDE) */}
      <div className="flex flex-col bg-[#123550] border-2 border-emerald-500 rounded-2xl p-2.5 sm:p-3 shadow-xl relative">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b2236] px-3 py-2 mb-2 rounded-xl border border-[#2a547a]">
          <div className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-300 font-extrabold text-[13px] sm:text-sm tracking-wide uppercase">
              PVW · Previa
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleAudioClick('pvw')}
              className={`px-2.5 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 transition-all border cursor-pointer ${
                audioMonitorSource === 'pvw' && isAudioUnmuted
                  ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                  : 'bg-[#123550] text-white border-[#35648c] hover:bg-[#1a496d]'
              }`}
              title="Escuchar audio de la señal en Previa"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>Audífonos</span>
            </button>

            <span className="text-white text-[13px] font-bold bg-[#123550] px-2.5 py-1 rounded-xl border border-[#35648c] max-w-[230px] truncate">
              {pvwSourceId === 'pvw_deck' && pvwQueuedMeta
                ? `Preparado: ${pvwQueuedMeta.title}`
                : `Canal: ${pvwSourceId.toUpperCase()}`}
            </span>
          </div>
        </div>

        <div className="relative aspect-video w-full max-h-[38vh] bg-[#071624] rounded-xl overflow-hidden border border-[#2a547a] shadow-inner mx-auto">
          <canvas
            ref={pvwCanvasRef}
            width={1280}
            height={720}
            className="w-full h-full object-contain bg-[#071624]"
          />
        </div>

        {/* Direct Quick Selector of Already-Downloaded Videos for PVW */}
        {onCuePreviewVideo && (
          <div className="mt-2 bg-[#0b2236] border border-[#2a547a] rounded-xl px-3 py-2 flex flex-wrap items-center gap-2">
            <FolderOpen className="w-4 h-4 text-emerald-300 shrink-0" />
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
              className="flex-1 min-w-[180px] bg-[#123550] text-white border border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-[13px] font-bold outline-none focus:border-emerald-300 cursor-pointer"
              aria-label="Elegir video ya descargado para Previa"
            >
              <option value="">
                {scheduleItems.some((s) => Boolean(s.mediaUrl || s.items?.[0]?.mediaUrl)) || mediaClips.length > 0
                  ? 'Elegir video descargado para Previa (PVW)...'
                  : 'Sin videos aún — carga tus videos en la Videoteca abajo'}
              </option>
              {scheduleItems.some((s) => Boolean(s.mediaUrl || s.items?.[0]?.mediaUrl)) && (
                <optgroup label="VIDEOTECA / PARRILLA DESCARGADA">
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
                <optgroup label="COMERCIALES & SPOTS DESCARGADOS">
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
      </div>

      {/* Quick Cut / Go Live Bar */}
      {onExecuteCut && (
        <button
          type="button"
          onClick={onExecuteCut}
          className="w-full font-extrabold py-3.5 px-4 rounded-xl text-sm inline-flex items-center justify-center gap-2 shadow-lg border transition-all active:scale-95 uppercase tracking-wide cursor-pointer bg-red-600 hover:bg-red-500 text-white border-red-400"
          title="Conmutar Previa Verde directamente al Master Al Aire"
        >
          <Scissors className="w-4 h-4 shrink-0" />
          <span>Corte Rápido (CUT Directo a PGM)</span>
        </button>
      )}
    </div>
  );
};


