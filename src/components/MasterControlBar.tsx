import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Activity,
  Tv,
  Volume2,
  VolumeX,
  Camera,
  CameraOff,
  Mic,
  MicOff,
  RefreshCw,
  Sliders,
  Layers,
  Bell,
  BellOff,
} from 'lucide-react';
import { getAcousticAudioEnabled, toggleAcousticAudio, subscribeAcousticAudioState } from '../utils/segurosFlyAudioPulse';

interface MasterControlBarProps {
  isPhoneConnected: boolean;
  onOpenMobileModal: () => void;
  isDiagnosticOpen: boolean;
  onToggleDiagnostic: () => void;
  onOpenProgramModal: () => void;
  isAudioUnmuted: boolean;
  onToggleAudioUnmute: () => void;
  isCameraActive: boolean;
  onToggleCamera: () => void;
  isMicActive: boolean;
  onToggleMic: () => void;
  onRefreshSignals: () => void;
  onSwitchToReporter: () => void;
  isGraphicsActive?: boolean;
  onToggleGraphics?: () => void;
}

export const MasterControlBar: React.FC<MasterControlBarProps> = ({
  isPhoneConnected,
  onOpenMobileModal,
  isDiagnosticOpen,
  onToggleDiagnostic,
  onOpenProgramModal,
  isAudioUnmuted,
  onToggleAudioUnmute,
  isCameraActive,
  onToggleCamera,
  isMicActive,
  onToggleMic,
  onRefreshSignals,
  isGraphicsActive = true,
  onToggleGraphics,
}) => {
  const [isAcousticOn, setIsAcousticOn] = useState(getAcousticAudioEnabled());

  useEffect(() => {
    return subscribeAcousticAudioState((enabled) => setIsAcousticOn(enabled));
  }, []);

  return (
    <div className="w-full bg-[#123550] border-2 border-[#254e73] rounded-2xl p-4 sm:p-5 my-4 shadow-xl">
      <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
        {/* Header Label */}
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-[#0b2236] border border-[#F8B133]/50 text-[#F8B133] shrink-0">
            <Sliders className="w-5 h-5" />
          </div>
          <div className="text-left">
            <div className="inline-flex items-center gap-2">
              <span className="text-base sm:text-lg text-white font-extrabold tracking-wide uppercase">
                Consola de Control Operativo
              </span>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <p className="text-[13px] sm:text-sm text-slate-200 font-medium mt-0.5">
              Comandos de ingesta, monitoreo de señal y conmutación PGM
            </p>
          </div>
        </div>

        {/* Functional Control Groups */}
        <div className="flex flex-wrap items-center gap-3 text-sm w-full xl:w-auto justify-start xl:justify-end">
          {/* GROUP 1: INGESTA */}
          <div className="flex flex-wrap items-center gap-2 bg-[#0b2236] p-2 rounded-xl border border-[#2a547a]">
            <span className="text-[13px] text-[#F8B133] font-extrabold uppercase px-2 hidden sm:inline">
              Ingesta
            </span>

            {/* Cámara PC */}
            <button
              type="button"
              onClick={onToggleCamera}
              className={`px-3.5 py-2 rounded-xl border font-bold inline-flex items-center gap-2 transition-all text-[13px] sm:text-sm cursor-pointer ${
                isCameraActive
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400 shadow-sm'
                  : 'bg-[#123550] hover:bg-[#1a496d] text-white border-[#35648c]'
              }`}
              title={isCameraActive ? 'Desactivar cámara de estudio' : 'Activar cámara de estudio'}
            >
              {isCameraActive ? <Camera className="w-4 h-4 shrink-0" /> : <CameraOff className="w-4 h-4 text-[#F8B133] shrink-0" />}
              <span>{isCameraActive ? 'Cám ON' : 'Cám OFF'}</span>
            </button>

            {/* Micrófono PC */}
            <button
              type="button"
              onClick={onToggleMic}
              className={`px-3.5 py-2 rounded-xl border font-bold inline-flex items-center gap-2 transition-all text-[13px] sm:text-sm cursor-pointer ${
                isMicActive
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400 shadow-sm'
                  : 'bg-[#123550] hover:bg-[#1a496d] text-white border-[#35648c]'
              }`}
              title={isMicActive ? 'Silenciar micrófono de cabina' : 'Activar micrófono de cabina'}
            >
              {isMicActive ? <Mic className="w-4 h-4 shrink-0" /> : <MicOff className="w-4 h-4 text-[#F8B133] shrink-0" />}
              <span>{isMicActive ? 'Mic ON' : 'Mic Mute'}</span>
            </button>

            {/* Móvil QR */}
            <button
              type="button"
              onClick={onOpenMobileModal}
              className={`px-3.5 py-2 rounded-xl border font-bold inline-flex items-center gap-2 transition-all text-[13px] sm:text-sm cursor-pointer ${
                isPhoneConnected
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400 shadow-sm'
                  : 'bg-[#123550] hover:bg-[#1a496d] text-white border-[#F8B133]/70'
              }`}
              title="Vincular teléfono por código QR para enlaces en vivo"
            >
              <Smartphone className="w-4 h-4 text-[#F8B133] shrink-0" />
              <span>{isPhoneConnected ? 'Móvil Conectado' : 'Móvil (QR)'}</span>
            </button>
          </div>

          {/* GROUP 2: AUDIO & RED */}
          <div className="flex flex-wrap items-center gap-2 bg-[#0b2236] p-2 rounded-xl border border-[#2a547a]">
            <span className="text-[13px] text-[#F8B133] font-extrabold uppercase px-2 hidden sm:inline">
              Audio y Red
            </span>

            {/* Audio Master */}
            <button
              type="button"
              onClick={onToggleAudioUnmute}
              className={`px-3.5 py-2 rounded-xl border font-extrabold inline-flex items-center gap-2 transition-all text-[13px] sm:text-sm cursor-pointer ${
                isAudioUnmuted
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400 shadow-sm'
                  : 'bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] border-[#F8B133] shadow-sm'
              }`}
              title="Habilitar o silenciar salida de audio en el navegador"
            >
              {isAudioUnmuted ? <Volume2 className="w-4 h-4 shrink-0" /> : <VolumeX className="w-4 h-4 shrink-0" />}
              <span>{isAudioUnmuted ? 'Audio ON' : 'Activar Audio'}</span>
            </button>

            {/* Sonido Jingle Acústico ON/OFF */}
            <button
              type="button"
              onClick={() => toggleAcousticAudio()}
              className={`px-3.5 py-2 rounded-xl border font-bold inline-flex items-center gap-2 transition-all text-[13px] sm:text-sm cursor-pointer ${
                isAcousticOn
                  ? 'bg-[#1b4a70] hover:bg-[#235b87] text-white border-[#F8B133]/70'
                  : 'bg-[#123550] hover:bg-[#1a496d] text-slate-200 border-[#35648c]'
              }`}
              title={isAcousticOn ? 'Apagar sonido de efectos corporativos' : 'Activar sonido de efectos corporativos'}
            >
              {isAcousticOn ? <Bell className="w-4 h-4 text-[#F8B133] shrink-0" /> : <BellOff className="w-4 h-4 text-slate-300 shrink-0" />}
              <span>{isAcousticOn ? 'Jingle ON' : 'Jingle Mute'}</span>
            </button>

            {/* Diagnóstico de Señal */}
            <button
              type="button"
              onClick={onToggleDiagnostic}
              className={`px-3.5 py-2 rounded-xl border font-bold inline-flex items-center gap-2 transition-all text-[13px] sm:text-sm cursor-pointer ${
                isDiagnosticOpen
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold'
                  : 'bg-[#123550] hover:bg-[#1a496d] text-white border-[#35648c]'
              }`}
              title="Panel de diagnóstico de stream y latencia"
            >
              <Activity className="w-4 h-4 shrink-0" />
              <span>Diagnóstico</span>
            </button>

            {/* Reconectar */}
            <button
              type="button"
              onClick={onRefreshSignals}
              className="px-3.5 py-2 bg-[#123550] hover:bg-[#1a496d] text-white rounded-xl border border-[#35648c] font-bold inline-flex items-center gap-2 transition-all text-[13px] sm:text-sm cursor-pointer"
              title="Refrescar y reconectar todas las fuentes de video"
            >
              <RefreshCw className="w-4 h-4 text-[#F8B133] shrink-0" />
              <span className="hidden md:inline">Reconectar</span>
            </button>
          </div>

          {/* GROUP 3: SALIDA MAESTRA (PGM OUT) */}
          <div className="flex flex-wrap items-center gap-2 bg-[#0b2236] p-2 rounded-xl border border-[#2a547a]">
            {onToggleGraphics && (
              <button
                type="button"
                onClick={onToggleGraphics}
                className={`px-3.5 py-2 rounded-xl border font-bold inline-flex items-center gap-2 transition-all text-[13px] sm:text-sm cursor-pointer ${
                  isGraphicsActive
                    ? 'bg-[#1b4a70] hover:bg-[#235b87] text-white border-[#F8B133]/70'
                    : 'bg-[#123550] hover:bg-[#1a496d] text-slate-200 border-[#35648c]'
                }`}
                title="Conmutar entre señal con grafismo completo o señal limpia (Clean Feed)"
              >
                <Layers className="w-4 h-4 text-[#F8B133] shrink-0" />
                <span>{isGraphicsActive ? 'CG ON' : 'Clean Feed'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenProgramModal}
              className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold px-4 py-2 rounded-xl border border-[#F8B133] shadow-md inline-flex items-center gap-2 transition-all active:scale-95 text-[13px] sm:text-sm cursor-pointer"
              title="Abrir ventana limpia de salida de programa en Full HD (Pop-out)"
            >
              <Tv className="w-4 h-4 shrink-0" />
              <span>Salida de Programa</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
