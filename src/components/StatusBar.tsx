import React, { useState, useEffect } from 'react';
import { Clock, LogOut, FileText, Volume2, VolumeX, Radio } from 'lucide-react';
import { SegurosFlyEmblem } from './SegurosFlyLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface StatusBarProps {
  nodeName?: string;
  isLive?: boolean;
  isAudioUnmuted?: boolean;
  onToggleAudioUnmute?: () => void;
  onOpenLogs?: () => void;
  onLogout?: () => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  isAudioUnmuted = false,
  onToggleAudioUnmute,
  onOpenLogs,
  onLogout,
}) => {
  const [timeStr, setTimeStr] = useState('');

  useEffect(() => {
    const update = () =>
      setTimeStr(
        new Date().toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full cauchy-glass border-b-2 border-[#F8B133]">
      <div className="max-w-[1880px] mx-auto px-3 sm:px-5 py-1.5 flex flex-wrap items-center justify-between gap-2">
        {/* Identidad compacta de operador */}
        <div className="inline-flex items-center gap-2.5 min-w-0">
          <div className="bg-white p-1 rounded-lg shadow-sm shrink-0">
            <SegurosFlyEmblem sizePx={24} />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-white font-extrabold text-sm sm:text-base tracking-tight whitespace-nowrap">
              Seguros<span className="text-[#F8B133]">Fly</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[#0b2236] border border-[#F8B133]/60 text-[#F8B133] text-[11px] font-extrabold uppercase tracking-wider whitespace-nowrap">
              <Radio className="w-3 h-3 text-red-400 animate-pulse" />
              <span>MCR Operador</span>
            </span>
          </div>
        </div>

        {/* Herramientas esenciales del operador */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {onToggleAudioUnmute && (
            <button
              type="button"
              onClick={onToggleAudioUnmute}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-extrabold border transition cursor-pointer ${
                isAudioUnmuted
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400'
                  : 'bg-[#F8B133] hover:bg-[#e5a12e] text-[#123550] border-[#FFE08A]'
              }`}
              title={isAudioUnmuted ? 'Audio habilitado' : 'Activar sonido del estudio en el navegador'}
            >
              {isAudioUnmuted ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{isAudioUnmuted ? 'Audio ON' : 'Activar Audio'}</span>
            </button>
          )}

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0b2236] border border-[#2a547a] text-white text-xs font-mono font-extrabold">
            <Clock className="w-3.5 h-3.5 text-[#F8B133]" />
            <span>{timeStr}</span>
          </div>

          <PWAInstallButton compact={true} />

          {onOpenLogs && (
            <button
              type="button"
              onClick={onOpenLogs}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0b2236] hover:bg-[#1a496e] border border-[#2a547a] text-white font-bold text-xs transition cursor-pointer"
              title="Ver registro del servidor (logs/segurosfly-tv.log)"
            >
              <FileText className="w-3.5 h-3.5 text-[#F8B133]" />
              <span className="hidden sm:inline">Logs</span>
            </button>
          )}

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0b2236] hover:bg-red-700 border border-[#2a547a] hover:border-red-400 text-white font-bold text-xs transition cursor-pointer"
              title="Cerrar sesión de operador Master"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

