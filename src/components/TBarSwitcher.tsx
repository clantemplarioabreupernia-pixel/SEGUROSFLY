import React, { useState } from 'react';
import { Sliders, Zap, Film, Layers, Play, Split, Maximize2, AlertTriangle, Clock, Radio, RotateCcw } from 'lucide-react';
import { SourceId, LayoutMode, PlayoutMode, QueuedPreviewItem } from '../types';

interface TBarSwitcherProps {
  pvwSourceId: SourceId;
  pgmSourceId: SourceId;
  pipSourceId: SourceId;
  layoutMode: LayoutMode;
  isPanicMode?: boolean;
  commercialCountdown?: number;
  playoutMode?: PlayoutMode;
  autoReturnToStudio?: boolean;
  isPhoneConnected?: boolean;
  reporterName?: string;
  pvwQueuedMeta?: QueuedPreviewItem | null;
  onSelectPvw: (id: SourceId) => void;
  onSelectPgm: (id: SourceId) => void;
  onSelectPip: (id: SourceId) => void;
  onSetLayoutMode: (mode: LayoutMode) => void;
  onExecuteCut: () => void;
  onExecuteAuto: () => void;
  onTriggerCommercialBreak: () => void;
  onTogglePanicMode?: () => void;
  onTogglePlayoutMode?: () => void;
  onToggleAutoReturn?: () => void;
  onOpenMobileModal?: () => void;
}

export const TBarSwitcher: React.FC<TBarSwitcherProps> = ({
  pvwSourceId,
  pgmSourceId,
  layoutMode,
  isPanicMode = false,
  commercialCountdown = 0,
  playoutMode = 'manual',
  autoReturnToStudio = true,
  pvwQueuedMeta = null,
  onSelectPvw,
  onSelectPgm,
  onSetLayoutMode,
  onExecuteCut,
  onExecuteAuto,
  onTriggerCommercialBreak,
  onTogglePanicMode,
  onTogglePlayoutMode,
  onToggleAutoReturn,
}) => {
  const [tbarPos, setTbarPos] = useState(0);

  const handleTBarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    setTbarPos(val);
    if (val === 100) {
      onExecuteCut();
      setTimeout(() => setTbarPos(0), 200);
    }
  };

  const sourcesList: { id: SourceId; label: string; short: string; keyNum: string }[] = [
    { id: 'cam1', label: 'CAM 1 ESTUDIO', short: 'CAM 1', keyNum: '1' },
    { id: 'cam2', label: 'CAM 2 MÓVIL', short: 'CAM 2', keyNum: '2' },
    { id: 'external', label: 'PROGRAMACIÓN', short: 'PROG', keyNum: '3' },
    { id: 'media', label: 'COMERCIALES', short: 'ADS', keyNum: '4' },
  ];

  return (
    <div className="w-full cauchy-glass text-white border-2 border-[#F8B133]/70 rounded-2xl p-3 sm:p-3.5 select-none">
      <div className="flex flex-wrap items-center justify-between pb-2.5 mb-3 border-b border-[#254e70] gap-2">
        <div className="inline-flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#F8B133]" />
          <h2 className="text-white font-extrabold text-sm uppercase tracking-wide inline-flex items-center gap-1.5">
            <span>Mezclador T-Bar (MCR)</span>
            <span className="text-xs text-[#F8B133] font-bold hidden sm:inline">[1-4 · Espacio]</span>
          </h2>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {onTogglePlayoutMode && (
            <button
              type="button"
              onClick={onTogglePlayoutMode}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold border transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                playoutMode === 'autopilot'
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-[#0b2236] text-white border-[#35648c] hover:bg-[#1a496e]'
              }`}
            >
              <Radio className="w-3.5 h-3.5 text-[#F8B133]" />
              <span>{playoutMode === 'autopilot' ? 'Piloto Auto ON' : 'Manual'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onTriggerCommercialBreak}
            className="bg-[#F8B133] hover:bg-[#e5a12e] text-[#123550] font-extrabold text-xs px-2.5 py-1.5 rounded-lg shadow-sm inline-flex items-center gap-1.5 transition-all cursor-pointer"
            title="Lanzar tanda publicitaria con tecla [C]"
          >
            <Film className="w-3.5 h-3.5" />
            <span>Comercial [C]</span>
          </button>

          {onTogglePanicMode && (
            <button
              type="button"
              onClick={onTogglePanicMode}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                isPanicMode
                  ? 'bg-red-600 text-white border-red-300'
                  : 'bg-[#0b2236] text-white border-red-400/70 hover:bg-red-700'
              }`}
              title="Placa institucional de espera con tecla [P]"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#F8B133]" />
              <span>{isPanicMode ? 'Placa ON' : 'Espera [P]'}</span>
            </button>
          )}
        </div>
      </div>

      {commercialCountdown > 0 && (
        <div className="mb-3 bg-[#0b2236] border border-[#F8B133] p-2.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-white">
          <div className="inline-flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#F8B133]" />
            <span>
              PAUSA COMERCIAL:{' '}
              <strong className="text-[#F8B133]">
                00:{commercialCountdown < 10 ? '0' + commercialCountdown : commercialCountdown}s
              </strong>
            </span>
          </div>
          {onToggleAutoReturn && (
            <button
              type="button"
              onClick={onToggleAutoReturn}
              className={`text-xs font-extrabold px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 cursor-pointer ${
                autoReturnToStudio
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-[#123550] text-white border-[#35648c]'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{autoReturnToStudio ? 'Auto-Retorno ON' : 'Auto-Retorno OFF'}</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
        {/* BUS SELECTORS */}
        <div className="lg:col-span-2 flex flex-col gap-2.5">
          {/* PGM BUS */}
          <div className="bg-[#0b2236] p-2.5 rounded-xl border border-[#F8B133]/70 shadow-inner">
            <div className="text-[#F8B133] font-extrabold text-xs uppercase mb-2 flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span>BANCO PGM (AL AIRE)</span>
              </div>
              <span className="text-[11px] text-slate-300 font-bold">[1–4]</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {sourcesList.map((src) => {
                const isActive = pgmSourceId === src.id;
                return (
                  <button
                    type="button"
                    key={`pgm-${src.id}`}
                    onClick={() => onSelectPgm(src.id)}
                    className={`py-2 px-2 text-xs font-extrabold rounded-lg transition-all border flex flex-col items-center justify-center gap-1 cursor-pointer ${
                      isActive
                        ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A] shadow-md'
                        : 'bg-[#123550] text-white border-[#295478] hover:border-[#F8B133]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full text-[11px]">
                      <span>{src.short}</span>
                      <span
                        className={`px-1 rounded text-[11px] ${
                          isActive ? 'bg-[#123550] text-white' : 'bg-[#0b2236] text-[#F8B133]'
                        }`}
                      >
                        {src.keyNum}
                      </span>
                    </div>
                    <span className="truncate w-full text-center text-[11px]">{src.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PVW BUS */}
          <div className="bg-[#0b2236] p-2.5 rounded-xl border border-emerald-400/60 shadow-inner">
            <div className="text-emerald-300 font-extrabold text-xs uppercase mb-2 flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>BANCO PVW (PREVIA)</span>
              </div>
              <span className="text-[11px] text-slate-300 font-bold">[Shift + 1–4]</span>
            </div>
            {pvwSourceId === 'pvw_deck' && pvwQueuedMeta && (
              <div className="mb-2 px-2.5 py-1 rounded-lg bg-emerald-950/70 border border-emerald-400/70 flex items-center justify-between gap-2 text-left text-xs">
                <span className="text-emerald-300 font-extrabold truncate">
                  En Previa: {pvwQueuedMeta.title}
                </span>
                <span className="text-white font-bold shrink-0">[Espacio]</span>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {sourcesList.map((src) => {
                const isActive = pvwSourceId === src.id;
                return (
                  <button
                    type="button"
                    key={`pvw-${src.id}`}
                    onClick={() => onSelectPvw(src.id)}
                    className={`py-2 px-2 text-xs font-extrabold rounded-lg transition-all border flex flex-col items-center justify-center gap-1 cursor-pointer ${
                      isActive
                        ? 'bg-emerald-500 text-[#0b2236] border-emerald-300 shadow-md'
                        : 'bg-[#123550] text-white border-[#295478] hover:border-emerald-400'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full text-[11px]">
                      <span>{src.short}</span>
                      <span className="px-1 rounded text-[11px] bg-[#0b2236] text-emerald-300">
                        ⇧{src.keyNum}
                      </span>
                    </div>
                    <span className="truncate w-full text-center text-[11px]">{src.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* LAYOUT MODES */}
          <div className="bg-[#0b2236] p-2.5 rounded-xl border border-[#254e70] flex flex-wrap items-center justify-between gap-2">
            <span className="text-white text-xs font-extrabold uppercase inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#F8B133]" />
              <span>Layout:</span>
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSetLayoutMode('full')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition-all border inline-flex items-center gap-1.5 cursor-pointer ${
                  layoutMode === 'full'
                    ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A]'
                    : 'bg-[#123550] text-white border-[#295478] hover:border-[#F8B133]'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Completa</span>
              </button>

              <button
                type="button"
                onClick={() => onSetLayoutMode('split')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition-all border inline-flex items-center gap-1.5 cursor-pointer ${
                  layoutMode === 'split'
                    ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A]'
                    : 'bg-[#123550] text-white border-[#295478] hover:border-[#F8B133]'
                }`}
              >
                <Split className="w-3.5 h-3.5" />
                <span>Dividida</span>
              </button>

              <button
                type="button"
                onClick={() => onSetLayoutMode('pip')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition-all border inline-flex items-center gap-1.5 cursor-pointer ${
                  layoutMode === 'pip'
                    ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A]'
                    : 'bg-[#123550] text-white border-[#295478] hover:border-[#F8B133]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>PIP</span>
              </button>
            </div>
          </div>
        </div>

        {/* T-BAR LEVER */}
        <div className="bg-[#0b2236] p-3 rounded-xl border border-[#254e70] flex flex-col items-center justify-between h-full shadow-inner">
          <span className="text-[#F8B133] font-extrabold text-xs uppercase tracking-wide text-center">
            Palanca T-Bar
          </span>

          <div className="flex items-center gap-3 my-2 h-24">
            <div className="flex flex-col justify-between h-full text-[11px] font-extrabold">
              <span className="text-[#F8B133]">PGM</span>
              <span className="text-slate-300">50%</span>
              <span className="text-emerald-300">PVW</span>
            </div>

            <div className="relative h-full flex items-center">
              <input
                type="range"
                min="0"
                max="100"
                value={tbarPos}
                onChange={handleTBarChange}
                className="h-24 w-6 accent-[#F8B133] cursor-pointer [writing-mode:vertical-lr] [direction:rtl]"
                aria-label="Palanca T-Bar"
              />
            </div>

            <span className="text-xs text-[#F8B133] font-mono font-extrabold bg-[#123550] px-2 py-1 rounded-lg border border-[#F8B133]/50">
              {tbarPos}%
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 w-full">
            <button
              type="button"
              onClick={onExecuteCut}
              className="py-2 px-2 bg-[#F8B133] hover:bg-[#e5a12e] text-[#123550] font-extrabold text-xs rounded-lg shadow-sm transition-all uppercase inline-flex items-center justify-center gap-1 cursor-pointer"
              title="Atajo de teclado: [BARRA ESPACIADORA]"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>CORTE</span>
            </button>

            <button
              type="button"
              onClick={onExecuteAuto}
              className="py-2 px-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-lg shadow-sm transition-all uppercase inline-flex items-center justify-center gap-1 cursor-pointer"
              title="Atajo de teclado: Tecla [A]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>AUTO</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
