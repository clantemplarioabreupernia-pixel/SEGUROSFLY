import React, { useState } from 'react';
import {
  Activity,
  ShieldCheck,
  Cpu,
  Radio,
  BarChart2,
  Info,
  Lock,
  Zap,
  RefreshCw,
  Layers,
} from 'lucide-react';
import { PlayerStats, Channel } from '../types';
import {
  globalSovereignNode,
  HARDWARE_PUF_ROOT,
  PUFVerificationResult,
} from '../services/segurosFlyCore';

interface DiagnosticPanelProps {
  stats: PlayerStats;
  currentChannel: Channel;
}

export const DiagnosticPanel: React.FC<DiagnosticPanelProps> = ({ stats, currentChannel }) => {
  const [activeTab, setActiveTab] = useState<'telemetry' | 'audio' | 'qSEGUROSFLY' | 'nodeInfo'>(
    'qSEGUROSFLY'
  );
  const [pufResult, setPufResult] = useState<PUFVerificationResult>(() =>
    globalSovereignNode.verifyHardwarePUF(HARDWARE_PUF_ROOT)
  );
  const [isVerifying, setIsVerifying] = useState(false);

  const handleReverifyPUF = () => {
    setIsVerifying(true);
    setTimeout(() => {
      const res = globalSovereignNode.verifyHardwarePUF(HARDWARE_PUF_ROOT);
      setPufResult(res);
      setIsVerifying(false);
    }, 200);
  };

  return (
    <div className="w-full max-w-[1000px] mx-auto px-2 sm:px-4 my-6">
      <div className="bg-[#123550] border-2 border-[#254e73] rounded-2xl p-4 sm:p-5 shadow-xl text-left">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between border-b border-[#2a547a] pb-3.5 mb-4 gap-3">
          <div className="flex flex-wrap items-center gap-2 text-[13px] sm:text-sm">
            <button
              type="button"
              onClick={() => setActiveTab('qSEGUROSFLY')}
              className={`px-3.5 py-2 rounded-xl font-extrabold transition-all inline-flex items-center gap-2 cursor-pointer border ${
                activeTab === 'qSEGUROSFLY'
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133]'
                  : 'bg-[#0b2236] text-white border-[#35648c] hover:border-[#F8B133]'
              }`}
            >
              <Cpu className="w-4 h-4 shrink-0" />
              <span>Núcleo SegurosFly</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('telemetry')}
              className={`px-3.5 py-2 rounded-xl font-extrabold transition-all inline-flex items-center gap-2 cursor-pointer border ${
                activeTab === 'telemetry'
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133]'
                  : 'bg-[#0b2236] text-white border-[#35648c] hover:border-[#F8B133]'
              }`}
            >
              <Activity className="w-4 h-4 shrink-0" />
              <span>Señal 60 FPS</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('audio')}
              className={`px-3.5 py-2 rounded-xl font-extrabold transition-all inline-flex items-center gap-2 cursor-pointer border ${
                activeTab === 'audio'
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133]'
                  : 'bg-[#0b2236] text-white border-[#35648c] hover:border-[#F8B133]'
              }`}
            >
              <BarChart2 className="w-4 h-4 shrink-0" />
              <span>Vúmetro de Audio</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('nodeInfo')}
              className={`px-3.5 py-2 rounded-xl font-extrabold transition-all inline-flex items-center gap-2 cursor-pointer border ${
                activeTab === 'nodeInfo'
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133]'
                  : 'bg-[#0b2236] text-white border-[#35648c] hover:border-[#F8B133]'
              }`}
            >
              <Info className="w-4 h-4 shrink-0" />
              <span>Especificaciones</span>
            </button>
          </div>

          <div className="inline-flex items-center gap-2 text-[13px] text-[#F8B133] bg-[#0b2236] px-3 py-1.5 rounded-xl border border-[#2a547a] font-extrabold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Sistema Autónomo 24/7</span>
          </div>
        </div>

        {/* Tab: Núcleo SegurosFly */}
        {activeTab === 'qSEGUROSFLY' && (
          <div className="space-y-4 text-[13px] sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between text-slate-200 text-[13px] uppercase font-bold mb-1">
                    <span>Identificador Local</span>
                    <Lock className="w-4 h-4 text-[#F8B133]" />
                  </div>
                  <div className="text-[#F8B133] font-extrabold text-sm tracking-wide">
                    {HARDWARE_PUF_ROOT}
                  </div>
                  <div className="text-[13px] text-emerald-300 mt-1.5 inline-flex items-center gap-2 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span>Estado: Operación Activa</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#2a547a] flex items-center justify-between text-[13px] text-slate-200">
                  <span>Latencia interna:</span>
                  <span className="text-emerald-300 font-extrabold">
                    {pufResult.measuredLatencyUs} µs
                  </span>
                </div>
              </div>

              <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between text-slate-200 text-[13px] uppercase font-bold mb-1">
                    <span>Motor Determinista</span>
                    <Zap className="w-4 h-4 text-[#F8B133]" />
                  </div>
                  <div className="text-white font-extrabold text-sm">Transmisión Autónoma</div>
                  <div className="text-[13px] text-slate-200 mt-1.5">
                    Sin dependencias externas ni suscripciones
                  </div>
                </div>
                <div className="pt-2 border-t border-[#2a547a] flex items-center justify-between text-[13px] text-slate-200">
                  <span>Verificación:</span>
                  <span className="text-[#F8B133] font-extrabold">100% Determinista</span>
                </div>
              </div>

              <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between text-slate-200 text-[13px] uppercase font-bold mb-1">
                    <span>Renderizado</span>
                    <Layers className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-emerald-300 font-extrabold text-sm">Buffer 60 FPS</div>
                  <div className="text-[13px] text-slate-200 mt-1.5">
                    Mezcla de 4 canales PGM/PVW en tiempo real
                  </div>
                </div>
                <div className="pt-2 border-t border-[#2a547a] flex items-center justify-between text-[13px] text-slate-200">
                  <span>Canal Actual:</span>
                  <span className="text-white font-extrabold truncate max-w-[130px]">
                    {currentChannel.name}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl flex items-center justify-between flex-wrap gap-3">
              <div className="text-[13px] text-slate-100">
                <strong className="text-[#F8B133]">SegurosFly TV Broadcast:</strong> Operando de forma autónoma con emisión continua 24/7.
              </div>
              <button
                type="button"
                onClick={handleReverifyPUF}
                disabled={isVerifying}
                className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold px-4 py-2 rounded-xl text-[13px] inline-flex items-center gap-2 transition-all shadow cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isVerifying ? 'animate-spin' : ''}`} />
                <span>{isVerifying ? 'Verificando...' : 'Verificar Motor'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab: Señal 60 FPS */}
        {activeTab === 'telemetry' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
            <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl">
              <span className="text-slate-200 block uppercase font-bold mb-1">Resolución</span>
              <span className="text-[#F8B133] font-extrabold text-base">{stats.resolution}</span>
            </div>

            <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl">
              <span className="text-slate-200 block uppercase font-bold mb-1">Bitrate</span>
              <span className="text-white font-extrabold text-base">
                {stats.bitrate > 0 ? `${stats.bitrate} kbps` : 'Adaptativo'}
              </span>
            </div>

            <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl">
              <span className="text-slate-200 block uppercase font-bold mb-1">Buffer</span>
              <span className="text-emerald-300 font-extrabold text-base">
                {stats.bufferLength ?? stats.buffer} Segundos
              </span>
            </div>

            <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl">
              <span className="text-slate-200 block uppercase font-bold mb-1">Estado</span>
              <span className="text-white font-extrabold text-base uppercase inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                <span>{stats.status}</span>
              </span>
            </div>
          </div>
        )}

        {/* Tab: Audio */}
        {activeTab === 'audio' && (
          <div className="p-4 bg-[#0b2236] border border-[#2a547a] rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-[13px] text-white font-bold">
              <span>Espectro de Frecuencias de Audio (8 Bandas)</span>
              <span className="text-emerald-300 font-extrabold">Monitor en Tiempo Real</span>
            </div>
            <div className="flex items-end justify-between gap-2 h-24 bg-[#071624] p-3 rounded-xl border border-[#2a547a]">
              {(stats.audioLevels || [25, 45, 65, 50, 70, 40, 30, 20]).map(
                (lvl: number, idx: number) => (
                  <div
                    key={idx}
                    className="flex-1 bg-[#123550] h-full rounded-t-lg overflow-hidden flex flex-col justify-end"
                  >
                    <div
                      className="w-full bg-gradient-to-t from-emerald-500 via-[#F8B133] to-red-500 transition-all duration-300"
                      style={{ height: `${lvl}%` }}
                    />
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* Tab: Especificaciones */}
        {activeTab === 'nodeInfo' && (
          <div className="p-4 bg-[#0b2236] border border-[#2a547a] rounded-xl text-sm text-white leading-relaxed space-y-2">
            <div className="inline-flex items-center gap-2 font-extrabold text-[#F8B133] text-base uppercase">
              <Radio className="w-4 h-4 shrink-0" />
              <span>Centro de Medios SegurosFly TV · Master Broadcast</span>
            </div>
            <p className="text-slate-100 text-[13px] sm:text-sm">
              <strong>Arquitectura:</strong> Consola de transmisión en vivo con 4 señales (Estudio, Corresponsal Móvil WebRTC, Red de Señales HLS/MP4 y Parrilla Comercial 24/7), mezclador T-Bar, generador de caracteres y vitrina comercial.
            </p>
            <p className="text-[#F8B133] font-bold text-[13px] border-t border-[#2a547a] pt-2">
              Asistencia Internacional al Viajero en +190 Países • WhatsApp +1 936 548 6775
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
