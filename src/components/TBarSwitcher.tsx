import React, { useState } from 'react';
import { Sliders, Zap, Film, Layers, Play, Split, Maximize2, AlertTriangle, Clock, Radio, RotateCcw, Smartphone } from 'lucide-react';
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
  isPhoneConnected = false,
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
  onOpenMobileModal,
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
    { id: 'external', label: 'PROGRAMACIÓN 24/7', short: 'PROG', keyNum: '3' },
    { id: 'media', label: 'COMERCIALES / ADS', short: 'ADS', keyNum: '4' },
  ];

  return (
    <div className="w-full bg-[#123550] text-white border-2 border-[#F8B133]/70 rounded-2xl p-5 sm:p-6 my-3 shadow-xl select-none">
      <div className="flex flex-wrap items-center justify-between pb-4 mb-5 border-b border-[#254e70] gap-3">
        <div className="inline-flex items-center gap-2.5">
          <Sliders className="w-5 h-5 text-[#F8B133]" />
          <h2 className="text-white font-extrabold text-base sm:text-lg uppercase tracking-wide inline-flex items-center gap-2">
            <span>BANCOS DE MEZCLA Y PALANCA T-BAR (MCR)</span>
            <span className="text-[13px] text-[#F8B133] font-bold hidden sm:inline">[1-4 • ESPACIO]</span>
          </h2>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {isPhoneConnected ? (
            <div className="inline-flex flex-wrap items-center gap-2 bg-[#0b2236] p-1.5 rounded-xl border border-emerald-400/60">
              <button
                type="button"
                onClick={() => {
                  onSelectPgm('cam2');
                  onSetLayoutMode('full');
                }}
                className={`px-3.5 py-2 rounded-xl text-[13px] font-extrabold transition-all inline-flex items-center gap-2 cursor-pointer ${
                  pgmSourceId === 'cam2'
                    ? 'bg-red-600 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
                title="Conmutar instantáneamente la señal del celular al aire"
              >
                <Smartphone className="w-4 h-4" />
                <span>{pgmSourceId === 'cam2' ? 'MÓVIL AL AIRE' : 'DAR PASE AL MÓVIL'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectPgm('cam1');
                  onSetLayoutMode('full');
                }}
                className={`px-3.5 py-2 rounded-xl text-[13px] font-extrabold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                  pgmSourceId === 'cam1'
                    ? 'bg-[#F8B133] text-[#123550]'
                    : 'bg-[#123550] hover:bg-[#1a496e] text-white border border-[#35648c]'
                }`}
              >
                <span>VOLVER A ESTUDIO</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectPgm('media');
                  onSetLayoutMode('full');
                }}
                className={`px-3.5 py-2 rounded-xl text-[13px] font-extrabold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                  pgmSourceId === 'media'
                    ? 'bg-[#F8B133] text-[#123550]'
                    : 'bg-[#123550] hover:bg-[#1a496e] text-white border border-[#35648c]'
                }`}
              >
                <span>A SPOTS</span>
              </button>
            </div>
          ) : (
            onOpenMobileModal && (
              <button
                type="button"
                onClick={onOpenMobileModal}
                className="bg-[#0b2236] hover:bg-[#1a496e] border border-[#F8B133] text-[#F8B133] px-4 py-2 rounded-xl text-[13px] font-extrabold inline-flex items-center gap-2 transition-all cursor-pointer"
                title="Vincular teléfono mediante código QR"
              >
                <Smartphone className="w-4 h-4" />
                <span>VINCULAR MÓVIL (QR)</span>
              </button>
            )
          )}

          {onTogglePlayoutMode && (
            <button
              type="button"
              onClick={onTogglePlayoutMode}
              className={`px-4 py-2 rounded-xl text-[13px] font-extrabold border transition-all inline-flex items-center gap-2 cursor-pointer ${
                playoutMode === 'autopilot'
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-[#0b2236] text-white border-[#35648c] hover:bg-[#1a496e]'
              }`}
            >
              <Radio className="w-4 h-4 text-[#F8B133]" />
              <span>{playoutMode === 'autopilot' ? 'PILOTO AUTOMÁTICO (ON)' : 'CONTROL MANUAL'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onTriggerCommercialBreak}
            className="bg-[#F8B133] hover:bg-[#e5a12e] text-[#123550] font-extrabold text-[13px] px-4 py-2 rounded-xl shadow-md inline-flex items-center gap-2 transition-all cursor-pointer"
            title="Lanzar tanda publicitaria con tecla [C]"
          >
            <Film className="w-4 h-4" />
            <span>PAUSA COMERCIAL [C]</span>
          </button>

          {onTogglePanicMode && (
            <button
              type="button"
              onClick={onTogglePanicMode}
              className={`px-4 py-2 rounded-xl text-[13px] font-extrabold border inline-flex items-center gap-2 transition-all cursor-pointer ${
                isPanicMode
                  ? 'bg-red-600 text-white border-red-300'
                  : 'bg-[#0b2236] text-white border-red-400/70 hover:bg-red-700'
              }`}
              title="Placa institucional de espera con tecla [P]"
            >
              <AlertTriangle className="w-4 h-4 text-[#F8B133]" />
              <span>{isPanicMode ? 'PLACA EN AIRE' : 'PLACA ESPERA [P]'}</span>
            </button>
          )}
        </div>
      </div>

      {commercialCountdown > 0 && (
        <div className="mb-4 bg-[#0b2236] border border-[#F8B133] p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-sm text-white">
          <div className="inline-flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#F8B133]" />
            <span>
              PAUSA COMERCIAL EN CURSO:{' '}
              <strong className="text-[#F8B133] text-base">
                00:{commercialCountdown < 10 ? '0' + commercialCountdown : commercialCountdown} seg
              </strong>{' '}
              restantes
            </span>
          </div>
          {onToggleAutoReturn && (
            <button
              type="button"
              onClick={onToggleAutoReturn}
              className={`text-[13px] font-extrabold px-3 py-1.5 rounded-xl border inline-flex items-center gap-1.5 cursor-pointer ${
                autoReturnToStudio
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-[#123550] text-white border-[#35648c]'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              <span>{autoReturnToStudio ? 'AUTO-RETORNO: ACTIVO' : 'AUTO-RETORNO: INACTIVO'}</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* BUS SELECTORS */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {/* PGM BUS */}
          <div className="bg-[#0b2236] p-4 rounded-2xl border border-[#F8B133]/70 shadow-inner">
            <div className="text-[#F8B133] font-extrabold text-sm uppercase mb-3 flex items-center justify-between">
              <div className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                <span>BANCO PGM (PROGRAMA AL AIRE)</span>
              </div>
              <span className="text-[13px] text-slate-200 font-bold">ATAJOS: [1] [2] [3] [4]</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {sourcesList.map((src) => {
                const isActive = pgmSourceId === src.id;
                return (
                  <button
                    type="button"
                    key={`pgm-${src.id}`}
                    onClick={() => onSelectPgm(src.id)}
                    className={`py-3 px-3 text-[13px] font-extrabold rounded-xl transition-all border flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      isActive
                        ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A] shadow-lg'
                        : 'bg-[#123550] text-white border-[#295478] hover:border-[#F8B133]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full text-[13px]">
                      <span>{src.short}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-lg text-[13px] ${
                          isActive ? 'bg-[#123550] text-white' : 'bg-[#0b2236] text-[#F8B133]'
                        }`}
                      >
                        [{src.keyNum}]
                      </span>
                    </div>
                    <span className="truncate w-full text-center">{src.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PVW BUS */}
          <div className="bg-[#0b2236] p-4 rounded-2xl border border-emerald-400/60 shadow-inner">
            <div className="text-emerald-300 font-extrabold text-sm uppercase mb-3 flex items-center justify-between">
              <div className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span>BANCO PVW (PREVISIÓN / PREVIEW)</span>
              </div>
              <span className="text-[13px] text-slate-200 font-bold">ATAJOS: [Shift + 1-4]</span>
            </div>
            {pvwSourceId === 'pvw_deck' && pvwQueuedMeta && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-emerald-950/70 border border-emerald-400/70 flex items-center justify-between gap-2 text-left text-[13px]">
                <span className="text-emerald-300 font-extrabold truncate">
                  PREPARADO EN PREVIA: {pvwQueuedMeta.title}
                </span>
                <span className="text-white font-bold shrink-0">Pulsa [ESPACIO] o CORTE</span>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {sourcesList.map((src) => {
                const isActive = pvwSourceId === src.id;
                return (
                  <button
                    type="button"
                    key={`pvw-${src.id}`}
                    onClick={() => onSelectPvw(src.id)}
                    className={`py-3 px-3 text-[13px] font-extrabold rounded-xl transition-all border flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      isActive
                        ? 'bg-emerald-500 text-[#0b2236] border-emerald-300 shadow-lg'
                        : 'bg-[#123550] text-white border-[#295478] hover:border-emerald-400'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full text-[13px]">
                      <span>{src.short}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-lg text-[13px] ${
                          isActive ? 'bg-[#0b2236] text-emerald-300' : 'bg-[#0b2236] text-emerald-300'
                        }`}
                      >
                        [⇧{src.keyNum}]
                      </span>
                    </div>
                    <span className="truncate w-full text-center">{src.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* LAYOUT MODES */}
          <div className="bg-[#0b2236] p-4 rounded-2xl border border-[#254e70] flex flex-wrap items-center justify-between gap-3">
            <span className="text-white text-sm font-extrabold uppercase inline-flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#F8B133]" />
              <span>COMPOSICIÓN DE VIDEO (LAYOUT):</span>
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSetLayoutMode('full')}
                className={`px-4 py-2 rounded-xl text-[13px] font-extrabold transition-all border inline-flex items-center gap-2 cursor-pointer ${
                  layoutMode === 'full'
                    ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A]'
                    : 'bg-[#123550] text-white border-[#295478] hover:border-[#F8B133]'
                }`}
              >
                <Maximize2 className="w-4 h-4" />
                <span>PANTALLA COMPLETA</span>
              </button>

              <button
                type="button"
                onClick={() => onSetLayoutMode('split')}
                className={`px-4 py-2 rounded-xl text-[13px] font-extrabold transition-all border inline-flex items-center gap-2 cursor-pointer ${
                  layoutMode === 'split'
                    ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A]'
                    : 'bg-[#123550] text-white border-[#295478] hover:border-[#F8B133]'
                }`}
              >
                <Split className="w-4 h-4" />
                <span>DIVIDIDA (50/50)</span>
              </button>

              <button
                type="button"
                onClick={() => onSetLayoutMode('pip')}
                className={`px-4 py-2 rounded-xl text-[13px] font-extrabold transition-all border inline-flex items-center gap-2 cursor-pointer ${
                  layoutMode === 'pip'
                    ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A]'
                    : 'bg-[#123550] text-white border-[#295478] hover:border-[#F8B133]'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>PIP (RECUADRO)</span>
              </button>
            </div>
          </div>
        </div>

        {/* T-BAR LEVER */}
        <div className="bg-[#0b2236] p-5 rounded-2xl border border-[#254e70] flex flex-col items-center justify-between h-full shadow-inner">
          <span className="text-[#F8B133] font-extrabold text-sm uppercase tracking-wide mb-2 text-center">
            PALANCA T-BAR // TRANSICIÓN
          </span>

          <div className="flex items-center gap-5 my-3 h-40">
            <div className="flex flex-col justify-between h-full text-[13px] font-extrabold">
              <span className="text-[#F8B133]">PGM</span>
              <span className="text-slate-200">50%</span>
              <span className="text-emerald-300">PVW</span>
            </div>

            <div className="relative h-full flex items-center">
              <input
                type="range"
                min="0"
                max="100"
                value={tbarPos}
                onChange={handleTBarChange}
                className="h-36 w-7 accent-[#F8B133] cursor-pointer [writing-mode:vertical-lr] [direction:rtl]"
                aria-label="Palanca T-Bar"
              />
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-sm text-[#F8B133] font-mono font-extrabold bg-[#123550] px-3 py-1.5 rounded-xl border border-[#F8B133]/50">
                {tbarPos}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 w-full mt-2">
            <button
              type="button"
              onClick={onExecuteCut}
              className="py-2.5 px-3 bg-[#F8B133] hover:bg-[#e5a12e] text-[#123550] font-extrabold text-[13px] rounded-xl shadow-md transition-all uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer"
              title="Atajo de teclado: [BARRA ESPACIADORA]"
            >
              <Zap className="w-4 h-4" />
              <span>CORTE [SPACE]</span>
            </button>

            <button
              type="button"
              onClick={onExecuteAuto}
              className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[13px] rounded-xl shadow-md transition-all uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer"
              title="Atajo de teclado: Tecla [A]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>AUTO [A]</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
