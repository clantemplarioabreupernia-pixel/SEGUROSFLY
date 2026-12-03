import React, { useState, useEffect } from 'react';
import { Clock, MessageCircle, Award, LogOut, FileText } from 'lucide-react';
import { SegurosFlyLogo } from './SegurosFlyLogo';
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
    <header className="sticky top-0 z-40 w-full bg-white border-b-2 border-[#F8B133] shadow-md">
      {/* Cinta superior corporativa SegurosFly */}
      <div className="w-full bg-[#123550] text-white text-[12px] sm:text-sm font-bold py-2 px-3 sm:px-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 tracking-wide">
        <span className="inline-flex items-center gap-1.5">
          <span className="text-[#F8B133]">✦</span>
          <span>
            CYBER WEEK: <strong className="text-[#F8B133]">70% OFF</strong> EN TU ASISTENCIA DE VIAJE
          </span>
        </span>
        <span className="hidden md:inline-flex items-center gap-1.5">
          <span className="text-[#F8B133]">✦</span>
          <span>+2.900 VIAJEROS PROTEGIDOS • +190 PAÍSES • 24/7 ATENCIÓN INMEDIATA</span>
        </span>
        <span className="hidden sm:inline-flex items-center gap-1.5">
          <span className="text-[#F8B133]">✦</span>
          <span>RESPALDO KORIS &amp; LLOYD&apos;S OF LONDON</span>
        </span>
      </div>

      {/* Barra de navegación oficial SegurosFly */}
      <div className="max-w-[1680px] mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <SegurosFlyLogo size="md" showText={true} />

        <nav className="hidden xl:flex items-center gap-6 text-sm font-extrabold text-[#123550]">
          <span className="border-b-2 border-[#F8B133] pb-1">Turismo</span>
          <span>Estudiantes</span>
          <span>Negocios y Nómadas</span>
          <span>Adulto Mayor</span>
          <span>Viajes con Mascotas</span>
          <span>eSIM &amp; Salas VIP</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div className="hidden lg:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#eef2f8] border border-[#cbd5e1] text-[#123550] text-[13px] font-extrabold">
            <Award className="w-4 h-4 text-[#123550]" />
            <span>Meta Verified • AirHelp</span>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#eef2f8] border border-[#cbd5e1] text-[#123550] text-[13px] sm:text-sm font-mono font-extrabold">
            <Clock className="w-4 h-4 text-[#123550]" />
            <span>{timeStr}</span>
          </div>

          <PWAInstallButton compact={true} />

          {onOpenLogs && (
            <button
              type="button"
              onClick={onOpenLogs}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#eef2f8] hover:bg-[#e2e8f0] border border-[#cbd5e1] text-[#123550] font-extrabold text-[13px] transition cursor-pointer"
              title="Ver registro del servidor (logs/segurosfly-tv.log)"
            >
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">Logs</span>
            </button>
          )}

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#eef2f8] hover:bg-red-50 border border-[#cbd5e1] hover:border-red-300 text-[#123550] hover:text-red-700 font-extrabold text-[13px] transition cursor-pointer"
              title="Cerrar sesión de operador Master"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          )}

          <a
            href="https://wa.me/19365486775"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#F8B133] hover:bg-[#e5a12e] text-[#123550] font-extrabold text-[13px] sm:text-sm whitespace-nowrap shrink-0 transition shadow-md"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Cotizar por WhatsApp</span>
            <span className="sm:hidden">WhatsApp</span>
          </a>
        </div>
      </div>
    </header>
  );
};
