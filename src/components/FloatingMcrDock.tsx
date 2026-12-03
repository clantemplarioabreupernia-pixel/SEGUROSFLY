import React, { useRef, useEffect } from 'react';
import { Volume2, ExternalLink, Scissors, Smartphone, Shield, Radio, Repeat, SkipForward } from 'lucide-react';
import { SourceId, LayoutMode, LowerThirdConfig } from '../types';
import { renderProgramCanvas, spawnSegurosFlyParticles, ActiveTravelSlotInfo } from '../utils/canvasRenderer';
import { DEFAULT_TRAVEL_PLAYLIST } from '../data/defaultTravelPlaylist';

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
  isStartupCover?: boolean;
  onToggleStartupCover?: () => void;
  activeTravelSlot?: ActiveTravelSlotInfo | null;
  playoutMode?: 'manual' | 'autopilot' | 'loop';
  onTogglePlayoutMode?: () => void;
  onSelectTravelLoopSlot?: (index: number, goLive?: boolean) => void;
  audioMonitorSource?: 'pgm' | 'pvw' | SourceId;
  onSelectAudioMonitorSource?: (mode: 'pgm' | 'pvw' | SourceId) => void;
  isAudioUnmuted?: boolean;
  onToggleAudioUnmute?: () => void;
  onExecuteCut?: () => void;
  onOpenViewerModal?: () => void;
  viewerCount?: number;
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
  isStartupCover = false,
  onToggleStartupCover,
  activeTravelSlot = null,
  playoutMode = 'loop',
  onTogglePlayoutMode,
  onSelectTravelLoopSlot,
  audioMonitorSource = 'pgm',
  onSelectAudioMonitorSource,
  isAudioUnmuted = false,
  onToggleAudioUnmute,
  onExecuteCut,
  onOpenViewerModal,
  viewerCount = 0,
  onPgmCanvasMount,
}) => {
  const pgmCanvasRef = useRef<HTMLCanvasElement | null>(null);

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
            stationName: 'SEGUROSFLY TV',
            isStartupCover,
            activeTravelSlot,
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
    isStartupCover,
    activeTravelSlot,
  ]);

  const handlePgmAudioClick = () => {
    onSelectAudioMonitorSource?.('pgm');
    if (!isAudioUnmuted) {
      onToggleAudioUnmute?.();
    } else if (audioMonitorSource === 'pgm') {
      onToggleAudioUnmute?.();
    }
  };

  return (
    <div className="flex flex-col gap-3 select-none w-full max-w-[720px] mx-auto">
      {/* PANTALLA ROJA DE REVISIÓN / MASTER PGM AL AIRE */}
      <div className="flex flex-col bg-[#123550] border-2 border-red-500 rounded-2xl p-3 sm:p-3.5 shadow-2xl relative">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b2236] px-3 py-2.5 mb-2.5 rounded-xl border border-red-500/40">
          <div className="inline-flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isStartupCover ? 'bg-[#F8B133] animate-pulse' : 'bg-red-500 animate-ping'
              }`}
            />
            <span className="text-white font-extrabold text-[13px] sm:text-sm tracking-wide uppercase">
              {isStartupCover ? 'PGM · Carátula Inicio' : 'Pantalla Roja · Revisión PGM'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onToggleStartupCover && (
              <button
                type="button"
                onClick={onToggleStartupCover}
                className={`px-2.5 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
                  isStartupCover
                    ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A] font-extrabold'
                    : 'bg-[#123550] text-white border-[#35648c] hover:bg-[#1a496d]'
                }`}
                title="Mostrar u ocultar Carátula Oficial SegurosFly en la Pantalla Roja"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{isStartupCover ? 'Portada ON' : 'Carátula'}</span>
              </button>
            )}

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

            <button
              type="button"
              onClick={() => {
                const u = new URL(window.location.href);
                u.searchParams.set('mode', 'broadcast');
                window.open(
                  u.toString(),
                  'SEGUROSFLYBroadcastPGM',
                  'width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no,resizable=yes'
                );
              }}
              className="bg-[#1b4a70] hover:bg-[#235b87] text-white font-bold px-2.5 py-1.5 rounded-xl text-[13px] inline-flex items-center gap-1.5 border border-[#35648c] transition-all cursor-pointer"
              title="Abrir señal limpia 16:9 en pantalla independiente"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#F8B133]" />
              <span>Señal TV</span>
            </button>

            <button
              type="button"
              onClick={handlePgmAudioClick}
              className={`px-2.5 py-1.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-1.5 transition-all border cursor-pointer ${
                audioMonitorSource === 'pgm' && isAudioUnmuted
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold shadow-sm'
                  : 'bg-[#123550] text-white border-[#35648c] hover:bg-[#1a496d]'
              }`}
              title="Escuchar o silenciar audio de la Pantalla Roja"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{audioMonitorSource === 'pgm' && isAudioUnmuted ? 'Audio ON' : 'Audio'}</span>
            </button>

            <span
              className={`font-extrabold text-[13px] px-2.5 py-1 rounded-xl ${
                isStartupCover ? 'bg-[#F8B133] text-[#123550]' : 'bg-red-600 text-white'
              }`}
            >
              {isStartupCover
                ? 'PORTADA'
                : pgmSourceId === 'external' && activeTravelSlot
                ? `EN VIVO ${activeTravelSlot.index}/${activeTravelSlot.total}`
                : 'ON AIR'}
            </span>
          </div>
        </div>

        {/* 16:9 Monitor Canvas */}
        <div
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = ((e.clientX - rect.left) / rect.width) * 1920;
            const clickY = ((e.clientY - rect.top) / rect.height) * 1080;
            spawnSegurosFlyParticles(8, clickX, clickY);
          }}
          className="relative aspect-video w-full max-h-[54vh] bg-[#071624] rounded-xl overflow-hidden border border-red-500/40 cursor-pointer group shadow-inner mx-auto"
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

        {/* 5-Video Continuous Loop Strip inside Red Review Screen */}
        <div className="mt-2.5 bg-[#0b2236] border border-[#2a547a] rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {onTogglePlayoutMode && (
              <button
                type="button"
                onClick={onTogglePlayoutMode}
                className={`px-2.5 py-1.5 rounded-xl text-[13px] font-extrabold inline-flex items-center gap-1.5 border cursor-pointer transition-all shrink-0 ${
                  playoutMode === 'loop'
                    ? 'bg-red-600 text-white border-red-400'
                    : 'bg-[#123550] text-slate-200 border-[#35648c]'
                }`}
                title="Activar o pausar bucle automático 1 → 5 en Pantalla Roja"
              >
                <Repeat
                  className={`w-3.5 h-3.5 ${playoutMode === 'loop' ? 'animate-spin' : ''}`}
                  style={{ animationDuration: '6s' }}
                />
                <span>{playoutMode === 'loop' ? 'Bucle 1→5 ON' : 'Bucle Pausado'}</span>
              </button>
            )}
            {activeTravelSlot && (
              <span className="text-[13px] text-slate-100 font-bold truncate">
                {activeTravelSlot.fileName}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {DEFAULT_TRAVEL_PLAYLIST.map((slot, idx) => {
              const isCurrent = pgmSourceId === 'external' && !isStartupCover && activeTravelSlot?.index === slot.index;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => onSelectTravelLoopSlot?.(idx, true)}
                  className={`w-8 h-8 rounded-xl text-[13px] font-extrabold border transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A] shadow-sm scale-105'
                      : 'bg-[#123550] text-white border-[#35648c] hover:border-[#F8B133]'
                  }`}
                  title={`Revisar y emitir ${slot.fileName}: ${slot.title}`}
                >
                  {slot.index}
                </button>
              );
            })}
            {onSelectTravelLoopSlot && activeTravelSlot && (
              <button
                type="button"
                onClick={() => onSelectTravelLoopSlot(activeTravelSlot.index % DEFAULT_TRAVEL_PLAYLIST.length, true)}
                className="px-2.5 py-1.5 rounded-xl bg-[#123550] hover:bg-[#1a496d] text-[#F8B133] border border-[#35648c] text-[13px] font-bold inline-flex items-center gap-1 cursor-pointer"
                title="Saltar al siguiente video del bucle en Pantalla Roja"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sig.</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Action Button when Startup Cover is active or another PVW source is queued */}
      {onExecuteCut && isStartupCover && (
        <button
          type="button"
          onClick={() => onSelectTravelLoopSlot?.(activeTravelSlot ? activeTravelSlot.index - 1 : 0, true)}
          className="w-full font-extrabold py-3.5 px-4 rounded-xl text-sm inline-flex items-center justify-center gap-2 shadow-lg border transition-all active:scale-95 uppercase tracking-wide cursor-pointer bg-red-600 hover:bg-red-500 text-white border-red-400"
          title="Quitar portada y lanzar el bucle 1→5 en la Pantalla Roja"
        >
          <Radio className="w-5 h-5 shrink-0 animate-pulse" />
          <span>LANZAR BUCLE 1→5 EN PANTALLA ROJA (AL AIRE)</span>
        </button>
      )}

      {onExecuteCut && !isStartupCover && pvwSourceId !== pgmSourceId && (
        <button
          type="button"
          onClick={onExecuteCut}
          className="w-full font-extrabold py-3 px-4 rounded-xl text-[13px] sm:text-sm inline-flex items-center justify-center gap-2 shadow-lg border transition-all active:scale-95 uppercase tracking-wide cursor-pointer bg-[#123550] hover:bg-red-600 text-white border-red-500/70"
          title="Conmutar la señal en cola de la matriz directamente a la Pantalla Roja"
        >
          <Scissors className="w-4 h-4 shrink-0 text-[#F8B133]" />
          <span>Pasar {pvwSourceId.toUpperCase()} a Pantalla Roja (CUT)</span>
        </button>
      )}
    </div>
  );
};

