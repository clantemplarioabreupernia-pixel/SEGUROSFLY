import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Headphones, Wand2 } from 'lucide-react';
import { AudioChannelState, SourceId, AudioDuckingConfig } from '../types';

interface AudioConsoleProps {
  channels?: AudioChannelState[];
  duckingConfig?: AudioDuckingConfig;
  audioMonitorSource?: 'pgm' | 'pvw' | SourceId;
  onChangeMonitorSource?: (mode: 'pgm' | 'pvw' | SourceId) => void;
  onVolumeChange: (id: SourceId | 'master', volume: number) => void;
  onToggleMute: (id: SourceId | 'master') => void;
  onToggleSolo?: (id: SourceId) => void;
  onToggleDucking?: () => void;
}

export const AudioConsole: React.FC<AudioConsoleProps> = ({
  channels = [],
  duckingConfig,
  audioMonitorSource = 'pvw',
  onChangeMonitorSource,
  onVolumeChange,
  onToggleMute,
  onToggleSolo,
  onToggleDucking,
}) => {
  const [vuLeft, setVuLeft] = useState(45);
  const [vuRight, setVuRight] = useState(52);

  useEffect(() => {
    const interval = setInterval(() => {
      const masterCh = channels.find((c) => c.id === 'master');
      const mult = masterCh && !masterCh.muted ? masterCh.volume : 0;

      const randomL = Math.floor(Math.random() * 30 + 40) * mult;
      const randomR = Math.floor(Math.random() * 30 + 45) * mult;

      setVuLeft(Math.min(95, Math.max(5, randomL)));
      setVuRight(Math.min(95, Math.max(5, randomR)));
    }, 150);

    return () => clearInterval(interval);
  }, [channels]);

  return (
    <div className="w-full bg-[#123550] text-white border-2 border-[#F8B133]/70 rounded-2xl p-5 sm:p-6 my-4 shadow-xl select-none">
      <div className="flex flex-wrap items-center justify-between pb-4 mb-5 border-b border-[#254e70] gap-3">
        <div className="inline-flex items-center gap-2.5">
          <Volume2 className="w-5 h-5 text-[#F8B133]" />
          <h2 className="text-white font-extrabold text-base sm:text-lg uppercase tracking-wide">
            MÓDULO DE AUDIO &amp; MONITOREO (MEZCLADOR MCR)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onChangeMonitorSource && (
            <div className="inline-flex flex-wrap items-center gap-2 bg-[#0b2236] p-1.5 rounded-xl border border-[#254e70]">
              <Headphones className="w-4 h-4 text-[#F8B133] ml-1.5" />
              <span className="text-[13px] text-white font-bold px-1">ESCUCHAR:</span>
              <button
                type="button"
                onClick={() => onChangeMonitorSource('pvw')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-extrabold transition-all cursor-pointer ${
                  audioMonitorSource === 'pvw'
                    ? 'bg-emerald-500 text-[#0b2236] shadow-md'
                    : 'bg-[#123550] text-white border border-[#35648c] hover:bg-[#1a496e]'
                }`}
                title="Escuchar la señal seleccionada en Preview (Previa)"
              >
                PREVIA (CUE)
              </button>
              <button
                type="button"
                onClick={() => onChangeMonitorSource('pgm')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-extrabold transition-all cursor-pointer ${
                  audioMonitorSource === 'pgm'
                    ? 'bg-[#F8B133] text-[#123550] shadow-md'
                    : 'bg-[#123550] text-white border border-[#35648c] hover:bg-[#1a496e]'
                }`}
                title="Escuchar la señal que está transmitiendo al aire (Programa)"
              >
                PROGRAMA (PGM)
              </button>
            </div>
          )}

          {onToggleDucking && duckingConfig && (
            <button
              type="button"
              onClick={onToggleDucking}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-extrabold border transition-all cursor-pointer ${
                duckingConfig.enabled
                  ? duckingConfig.isDuckingActive
                    ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A] shadow-md'
                    : 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-[#0b2236] text-white border-[#35648c] hover:bg-[#1a496e]'
              }`}
              title="Atenúa automáticamente la música y señal externa cuando habla el presentador"
            >
              <Wand2 className="w-4 h-4" />
              <span>
                {duckingConfig.enabled
                  ? duckingConfig.isDuckingActive
                    ? 'DUCKING: ATENUANDO (-45%)'
                    : 'AUTO-DUCKING: ACTIVO'
                  : 'AUTO-DUCKING: APAGADO'}
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-stretch">
        {/* VÚMETROS DE AGUJA */}
        <div className="bg-[#0b2236] p-4 rounded-2xl border border-[#254e70] flex flex-col items-center justify-between shadow-inner">
          <span className="text-[#F8B133] font-extrabold text-sm uppercase tracking-wide mb-3 text-center">
            VÚMETROS ANALÓGICOS (L / R)
          </span>

          <div className="grid grid-cols-2 gap-3 w-full my-2">
            <VUMeterDial label="IZQUIERDO (L)" level={vuLeft} />
            <VUMeterDial label="DERECHO (R)" level={vuRight} />
          </div>

          <div className="flex items-center justify-between w-full text-[13px] font-bold mt-3 pt-2 border-t border-[#254e70]">
            <span className="text-slate-200">-20dB</span>
            <span className="text-emerald-300">0dB OK</span>
            <span className="text-[#F8B133]">+3dB CLIP</span>
          </div>
        </div>

        {/* CANALES DE AUDIO */}
        <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-5 gap-3">
          {channels.map((ch) => {
            const isMaster = ch.id === 'master';
            const channelTitle = ch.label || ch.name || String(ch.id).toUpperCase();

            return (
              <div
                key={ch.id}
                className={`p-3.5 rounded-2xl border-2 flex flex-col items-center justify-between transition-all ${
                  isMaster
                    ? 'bg-[#091c2d] border-[#F8B133] shadow-lg'
                    : ch.solo
                    ? 'bg-[#0d2b45] border-[#F8B133] shadow-md'
                    : ch.muted
                    ? 'bg-[#0b2236]/75 border-[#254e70] opacity-85'
                    : 'bg-[#0b2236] border-[#295478]'
                }`}
              >
                <div className="text-center w-full mb-2">
                  <span className="text-[13px] text-[#F8B133] font-bold block uppercase">
                    {isMaster ? 'SALIDA MASTER' : 'CANAL'}
                  </span>
                  <span className="text-sm font-extrabold text-white uppercase truncate block mt-0.5">
                    {channelTitle}
                  </span>
                </div>

                {/* Vertical Fader Slider */}
                <div className="h-28 flex items-center my-2">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={ch.muted ? 0 : ch.volume}
                    onChange={(e) => onVolumeChange(ch.id, parseFloat(e.target.value))}
                    className="h-24 w-6 accent-[#F8B133] cursor-pointer [writing-mode:vertical-lr] [direction:rtl]"
                    aria-label={`Volumen ${channelTitle}`}
                  />
                </div>

                <div className="flex items-center justify-between w-full px-1 text-[13px] font-bold my-1">
                  <span className="text-white font-mono">{Math.round(ch.volume * 100)}%</span>
                  <span className="px-2 py-0.5 rounded-lg bg-[#123550] text-[#F8B133] border border-[#F8B133]/40 font-mono text-[13px]">
                    {isMaster ? '0 dB' : ch.id === 'cam1' || ch.id === 'cam2' ? '-9 dB' : '-22 dB'}
                  </span>
                </div>

                <div className="w-full flex flex-col gap-2 mt-2">
                  {!isMaster && onToggleSolo && (
                    <button
                      type="button"
                      onClick={() => onToggleSolo(ch.id as SourceId)}
                      className={`w-full py-2 px-2 text-[13px] font-extrabold rounded-xl border transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                        ch.solo
                          ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A] shadow-sm'
                          : 'bg-[#123550] text-white border-[#3b6c94] hover:bg-[#1a496e]'
                      }`}
                      title="Escuchar únicamente este canal en los audífonos (SOLO)"
                    >
                      {ch.solo ? 'SOLO ACTIVO' : 'SOLO (CUE)'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleMute(ch.id)}
                    className={`w-full py-2 px-2 text-[13px] font-extrabold rounded-xl inline-flex items-center justify-center gap-2 border transition-colors cursor-pointer ${
                      ch.muted
                        ? 'bg-red-600 text-white border-red-400 hover:bg-red-700'
                        : 'bg-emerald-600 text-white border-emerald-400 hover:bg-emerald-700'
                    }`}
                  >
                    {ch.muted ? (
                      <>
                        <VolumeX className="w-4 h-4" />
                        <span>MUTE</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4" />
                        <span>ON</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const VUMeterDial: React.FC<{ label: string; level: number }> = ({ label, level }) => {
  const angle = -45 + (level / 100) * 90;
  const isClipping = level > 85;

  return (
    <div className="bg-[#123550] border border-[#F8B133]/50 p-3 rounded-xl flex flex-col items-center relative overflow-hidden">
      <div className="text-[13px] text-[#F8B133] font-extrabold mb-2">{label}</div>

      <div className="relative w-28 h-16 bg-gradient-to-b from-[#fef3c7] to-[#f8b133] rounded-t-full border border-[#d9961f] flex items-end justify-center overflow-hidden shadow-inner">
        <div className="absolute inset-0 flex items-center justify-between px-2.5 text-[13px] text-[#123550] font-mono font-extrabold pt-1">
          <span>0</span>
          <span>50</span>
          <span className="text-red-700">100</span>
        </div>

        <div
          className="absolute bottom-0 w-0.5 h-12 bg-[#123550] origin-bottom transition-transform duration-100 shadow"
          style={{ transform: `rotate(${angle}deg)` }}
        />

        <div className="w-3.5 h-3.5 rounded-full bg-[#123550] border border-white absolute bottom-0" />
      </div>

      <div className="inline-flex items-center gap-1.5 mt-2 text-[13px]">
        <span
          className={`w-2.5 h-2.5 rounded-full ${
            isClipping ? 'bg-red-500 animate-ping' : 'bg-emerald-400'
          }`}
        />
        <span className={isClipping ? 'text-[#F8B133] font-extrabold' : 'text-white font-bold'}>
          {isClipping ? 'CLIP' : 'OK'}
        </span>
      </div>
    </div>
  );
};
