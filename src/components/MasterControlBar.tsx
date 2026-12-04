import React, { useState, useEffect } from 'react';
import {
  Activity,
  Tv,
  Camera,
  CameraOff,
  Mic,
  MicOff,
  RefreshCw,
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
  isDiagnosticOpen,
  onToggleDiagnostic,
  onOpenProgramModal,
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
    <div className="w-full cauchy-glass border-2 border-[#254e73] rounded-2xl p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleCamera}
            className={`px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              isCameraActive
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400'
                : 'bg-[#0b2236] hover:bg-[#1a496d] text-white border-[#35648c]'
            }`}
            title={isCameraActive ? 'Desactivar cámara de estudio' : 'Activar cámara de estudio'}
          >
            {isCameraActive ? <Camera className="w-3.5 h-3.5 shrink-0" /> : <CameraOff className="w-3.5 h-3.5 text-[#F8B133] shrink-0" />}
            <span>{isCameraActive ? 'Cám ON' : 'Cám OFF'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMic}
            className={`px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              isMicActive
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400'
                : 'bg-[#0b2236] hover:bg-[#1a496d] text-white border-[#35648c]'
            }`}
            title={isMicActive ? 'Silenciar micrófono de cabina' : 'Activar micrófono de cabina'}
          >
            {isMicActive ? <Mic className="w-3.5 h-3.5 shrink-0" /> : <MicOff className="w-3.5 h-3.5 text-[#F8B133] shrink-0" />}
            <span>{isMicActive ? 'Mic ON' : 'Mic Mute'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleAcousticAudio()}
            className={`px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              isAcousticOn
                ? 'bg-[#1b4a70] hover:bg-[#235b87] text-white border-[#F8B133]/70'
                : 'bg-[#0b2236] hover:bg-[#1a496d] text-slate-200 border-[#35648c]'
            }`}
            title={isAcousticOn ? 'Apagar sonido de efectos corporativos' : 'Activar sonido de efectos corporativos'}
          >
            {isAcousticOn ? <Bell className="w-3.5 h-3.5 text-[#F8B133] shrink-0" /> : <BellOff className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
            <span>{isAcousticOn ? 'Jingle ON' : 'Jingle OFF'}</span>
          </button>

          <button
            type="button"
            onClick={onRefreshSignals}
            className="px-2.5 py-1.5 bg-[#0b2236] hover:bg-[#1a496d] text-white rounded-lg border border-[#35648c] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer"
            title="Refrescar y reconectar todas las fuentes de video"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#F8B133] shrink-0" />
            <span>Reconectar</span>
          </button>

          <button
            type="button"
            onClick={onToggleDiagnostic}
            className={`px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              isDiagnosticOpen
                ? 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold'
                : 'bg-[#0b2236] hover:bg-[#1a496d] text-white border-[#35648c]'
            }`}
            title="Panel de diagnóstico de stream y HELIX VM"
          >
            <Activity className="w-3.5 h-3.5 shrink-0" />
            <span>Diagnóstico</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onToggleGraphics && (
            <button
              type="button"
              onClick={onToggleGraphics}
              className={`px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                isGraphicsActive
                  ? 'bg-[#1b4a70] hover:bg-[#235b87] text-white border-[#F8B133]/70'
                  : 'bg-[#0b2236] hover:bg-[#1a496d] text-slate-200 border-[#35648c]'
              }`}
              title="Conmutar entre grafismo completo o señal limpia (Clean Feed)"
            >
              <Layers className="w-3.5 h-3.5 text-[#F8B133] shrink-0" />
              <span>{isGraphicsActive ? 'CG ON' : 'Clean Feed'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenProgramModal}
            className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold px-3 py-1.5 rounded-lg border border-[#F8B133] shadow-sm inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            title="Abrir ventana limpia de salida de programa en Full HD (Pop-out)"
          >
            <Tv className="w-3.5 h-3.5 shrink-0" />
            <span>Salida Master</span>
          </button>
        </div>
      </div>
    </div>
  );
};
