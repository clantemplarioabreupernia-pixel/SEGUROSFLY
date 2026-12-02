import React, { useState } from 'react';
import {
  Camera,
  Smartphone,
  Globe,
  Film,
  Radio,
  Plus,
  Check,
  X,
} from 'lucide-react';
import { SourceId, LayoutMode, LowerThirdConfig } from '../types';

interface MultiviewerProps {
  pgmSourceId: SourceId;
  pvwSourceId: SourceId;
  layoutMode: LayoutMode;
  pipSourceId: SourceId;
  sourcesMap: Map<SourceId, HTMLVideoElement | null>;
  lowerThird: LowerThirdConfig;
  tickerText: string;
  tickerOffset: number;
  showBugLogo: boolean;
  selectedExternalChannel?: string;
  currentChannelName?: string;
  onChangeExternalChannel?: (channelId: string) => void;
  onConnectCustomExternalUrl?: (url: string) => void;
  onSelectPvw: (id: SourceId) => void;
  onSelectPgm: (id: SourceId) => void;
  onOpenMobileModal: () => void;
  isPhoneConnected?: boolean;
  reporterName?: string;
}

export const Multiviewer: React.FC<MultiviewerProps> = ({
  pgmSourceId,
  pvwSourceId,
  onConnectCustomExternalUrl,
  onSelectPvw,
  onSelectPgm,
  onOpenMobileModal,
  isPhoneConnected = false,
  reporterName = 'REPORTERO MÓVIL',
}) => {
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [customStreamUrl, setCustomStreamUrl] = useState('');

  return (
    <div className="w-full bg-[#123550] text-white border-2 border-[#F8B133]/70 rounded-2xl p-4 sm:p-5 my-2 shadow-xl select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 pb-3 border-b border-[#254e70] gap-2">
        <div className="inline-flex items-center gap-2.5">
          <Radio className="w-5 h-5 text-[#F8B133] animate-pulse" />
          <h3 className="text-white font-extrabold text-base sm:text-lg uppercase tracking-wide text-left">
            CONSOLA DE FUENTES EN VIVO (4 CANALES)
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold">
          <span className="inline-flex items-center gap-1.5 bg-emerald-600 text-white px-3 py-1 rounded-xl">
            <span className="w-2 h-2 rounded-full bg-white" />
            PREPARAR = PVW
          </span>
          <span className="inline-flex items-center gap-1.5 bg-[#F8B133] text-[#123550] font-extrabold px-3 py-1 rounded-xl">
            <span className="w-2 h-2 rounded-full bg-[#123550]" />
            AL AIRE = PGM
          </span>
        </div>
      </div>

      {/* 4 Inputs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <SourceMonitorCard
          id="cam1"
          title="CAM 1 // ESTUDIO CENTRAL"
          subtitle="Estudio Ejecutivo en Vivo (Cámara & Audio)"
          description="Transmisión directa del presentador o asesor de SegurosFly en vivo."
          icon={<Camera className="w-5 h-5 text-[#F8B133]" />}
          isPgm={pgmSourceId === 'cam1'}
          isPvw={pvwSourceId === 'cam1'}
          onSelectPvw={() => onSelectPvw('cam1')}
          onSelectPgm={() => onSelectPgm('cam1')}
        />

        <SourceMonitorCard
          id="cam2"
          title="CAM 2 // REPORTERO MÓVIL"
          subtitle={isPhoneConnected ? reporterName : 'Enlace Móvil desde Aeropuerto / Destino'}
          description={
            isPhoneConnected
              ? 'Teléfono transmitiendo cámara y micrófono en vivo por WebRTC (<50ms).'
              : 'Escanea el código QR con cualquier smartphone para transmitir en vivo sin instalar apps.'
          }
          icon={
            <Smartphone
              className={`w-5 h-5 ${isPhoneConnected ? 'text-emerald-300 animate-pulse' : 'text-[#F8B133]'}`}
            />
          }
          isPgm={pgmSourceId === 'cam2'}
          isPvw={pvwSourceId === 'cam2'}
          onSelectPvw={() => onSelectPvw('cam2')}
          onSelectPgm={() => onSelectPgm('cam2')}
          actionButton={
            <button
              type="button"
              onClick={onOpenMobileModal}
              className={`mt-2.5 w-full py-2 px-3 text-[13px] font-extrabold rounded-xl transition-all inline-flex items-center justify-center gap-2 cursor-pointer border ${
                isPhoneConnected
                  ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                  : 'bg-[#F8B133] hover:bg-[#e5a12e] border-[#FFE08A] text-[#123550]'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>{isPhoneConnected ? 'VER ESTADO DEL CELULAR' : 'CONECTAR CELULAR (QR)'}</span>
            </button>
          }
        />

        <SourceMonitorCard
          id="external"
          title="SEÑAL 3 // PROGRAMACIÓN 24/7"
          subtitle="Destinos, Guías de Viaje & Cobertura Global"
          description="Transmisión continua de cápsulas de asistencia al viajero y programación 24/7."
          icon={<Globe className="w-5 h-5 text-[#F8B133]" />}
          isPgm={pgmSourceId === 'external'}
          isPvw={pvwSourceId === 'external'}
          onSelectPvw={() => onSelectPvw('external')}
          onSelectPgm={() => onSelectPgm('external')}
          actionButton={
            <div className="flex flex-col gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="w-full bg-[#123550] hover:bg-[#1a496e] text-[#F8B133] border border-[#F8B133]/60 py-2 px-3 text-[13px] font-extrabold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>CARGAR VIDEO / URL STREAM (.MP4 / .M3U8)</span>
              </button>

              {showUrlInput && onConnectCustomExternalUrl && (
                <div className="p-2.5 bg-[#091c2d] border border-[#F8B133]/60 rounded-xl space-y-2 text-left">
                  <div className="text-[13px] text-[#F8B133] font-bold flex items-center justify-between">
                    <span>URL DEL VIDEO / STREAM:</span>
                    <button
                      type="button"
                      onClick={() => setShowUrlInput(false)}
                      className="text-white hover:text-[#F8B133] p-1 rounded-lg"
                      aria-label="Cerrar"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="https://.../video.mp4"
                      value={customStreamUrl}
                      onChange={(e) => setCustomStreamUrl(e.target.value)}
                      className="flex-1 bg-white text-[#123550] border border-slate-300 text-sm px-3 py-2 rounded-xl outline-none font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (customStreamUrl.trim()) {
                          onConnectCustomExternalUrl(customStreamUrl.trim());
                          onSelectPvw('external');
                          setCustomStreamUrl('');
                          setShowUrlInput(false);
                        }
                      }}
                      className="px-3.5 py-2 bg-[#F8B133] hover:bg-[#e5a12e] text-[#123550] font-extrabold text-[13px] rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>OK</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          }
        />

        <SourceMonitorCard
          id="media"
          title="SEÑAL 4 // COMERCIALES & SPOTS"
          subtitle="Campañas Comerciales & Promos 70% OFF"
          description="Spots promocionales de Plan Smart, Plan Plus y Plan Max con retorno automático."
          icon={<Film className="w-5 h-5 text-[#F8B133]" />}
          isPgm={pgmSourceId === 'media'}
          isPvw={pvwSourceId === 'media'}
          onSelectPvw={() => onSelectPvw('media')}
          onSelectPgm={() => onSelectPgm('media')}
        />
      </div>
    </div>
  );
};

interface SourceCardProps {
  id: SourceId;
  title: string;
  subtitle: string;
  description?: string;
  icon: React.ReactNode;
  isPgm: boolean;
  isPvw: boolean;
  onSelectPvw: () => void;
  onSelectPgm: () => void;
  actionButton?: React.ReactNode;
}

const SourceMonitorCard: React.FC<SourceCardProps> = ({
  title,
  subtitle,
  description,
  icon,
  isPgm,
  isPvw,
  onSelectPvw,
  onSelectPgm,
  actionButton,
}) => {
  return (
    <div
      className={`p-4 rounded-2xl border-2 transition-all flex flex-col justify-between text-left ${
        isPgm
          ? 'bg-[#0b2236] border-[#F8B133] shadow-lg'
          : isPvw
          ? 'bg-[#0b2236] border-emerald-400 shadow-lg'
          : 'bg-[#0b2236] border-[#254e70] hover:border-[#F8B133]/60'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="inline-flex items-center gap-2 min-w-0">
            {icon}
            <span className="text-white font-extrabold text-sm uppercase tracking-tight truncate">
              {title}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 shrink-0 text-[13px] font-extrabold">
            {isPgm && (
              <span className="bg-[#F8B133] text-[#123550] px-2.5 py-0.5 rounded-xl">
                PGM
              </span>
            )}
            {isPvw && (
              <span className="bg-emerald-500 text-[#0b2236] px-2.5 py-0.5 rounded-xl">
                PVW
              </span>
            )}
          </div>
        </div>

        <p className="text-[#F8B133] text-[13px] font-bold truncate mb-1">{subtitle}</p>
        {description && (
          <p className="text-slate-200 text-[13px] leading-snug line-clamp-2">{description}</p>
        )}
      </div>

      <div className="mt-3.5 pt-3 border-t border-[#254e70]">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onSelectPvw}
            className={`py-2 px-3 rounded-xl text-[13px] font-extrabold border transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
              isPvw
                ? 'bg-emerald-500 text-[#0b2236] border-emerald-300 shadow-sm'
                : 'bg-[#123550] hover:bg-emerald-600 text-white border-emerald-500/60'
            }`}
          >
            PREPARAR (PVW)
          </button>

          <button
            type="button"
            onClick={onSelectPgm}
            className={`py-2 px-3 rounded-xl text-[13px] font-extrabold border transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
              isPgm
                ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A] shadow-sm'
                : 'bg-[#123550] hover:bg-[#F8B133] hover:text-[#123550] text-white border-[#F8B133]/60'
            }`}
          >
            DISPARAR (PGM)
          </button>
        </div>

        {actionButton}
      </div>
    </div>
  );
};
