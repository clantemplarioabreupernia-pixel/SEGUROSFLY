import React, { useMemo, useState } from 'react';
import {
  Camera,
  Smartphone,
  Globe,
  Film,
  Radio,
  FolderOpen,
  Eye,
  X,
} from 'lucide-react';
import {
  SourceId,
  LayoutMode,
  LowerThirdConfig,
  ScheduleItem,
  MediaClip,
  QueuedPreviewItem,
} from '../types';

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
  scheduleItems?: ScheduleItem[];
  mediaClips?: MediaClip[];
  pvwQueuedMeta?: QueuedPreviewItem | null;
  onChangeExternalChannel?: (channelId: string) => void;
  onConnectCustomExternalUrl?: (url: string) => void;
  onCueCustomExternalUrl?: (url: string) => void;
  onCuePreviewVideo?: (queued: QueuedPreviewItem) => void;
  onSelectPvw: (id: SourceId) => void;
  onSelectPgm: (id: SourceId) => void;
  onOpenMobileModal: () => void;
  isPhoneConnected?: boolean;
  reporterName?: string;
}

export const Multiviewer: React.FC<MultiviewerProps> = ({
  pgmSourceId,
  pvwSourceId,
  scheduleItems = [],
  mediaClips = [],
  pvwQueuedMeta = null,
  onCuePreviewVideo,
  onSelectPvw,
  onSelectPgm,
  onOpenMobileModal,
  isPhoneConnected = false,
  reporterName = 'REPORTERO MÓVIL',
}) => {
  const [showProgPicker, setShowProgPicker] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);

  const downloadedPrograms = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      url: string;
      time?: string;
      duration?: string;
      sponsor?: string;
      category?: string;
    }> = [];
    scheduleItems.forEach((item) => {
      const url = item.mediaUrl || item.items?.[0]?.mediaUrl || '';
      if (url) {
        list.push({
          id: item.id,
          title: item.title,
          url,
          time: item.time,
          duration: item.videoDuration,
          sponsor: item.sponsor,
          category: item.type,
        });
      }
    });
    return list;
  }, [scheduleItems]);

  const scrollToSection = (sectionId: string) => {
    if (typeof document !== 'undefined') {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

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
          subtitle="Destinos, Guías de Viaje & Videos Descargados"
          description="Elige cualquier video ya guardado en tu Videoteca para revisarlo en Previa (PVW) y emitirlo."
          icon={<Globe className="w-5 h-5 text-[#F8B133]" />}
          isPgm={pgmSourceId === 'external'}
          isPvw={pvwSourceId === 'external' || (pvwSourceId === 'pvw_deck' && pvwQueuedMeta?.targetBus === 'external')}
          onSelectPvw={() => {
            onSelectPvw('external');
            setShowProgPicker(true);
          }}
          onSelectPgm={() => onSelectPgm('external')}
          actionButton={
            <div className="flex flex-col gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => {
                  if (downloadedPrograms.length === 0) {
                    scrollToSection('videoteca-maestra');
                  } else {
                    setShowProgPicker(!showProgPicker);
                  }
                }}
                className="w-full bg-[#123550] hover:bg-[#1a496e] text-[#F8B133] border border-[#F8B133]/60 py-2 px-3 text-[13px] font-extrabold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <FolderOpen className="w-4 h-4 shrink-0" />
                <span>
                  {downloadedPrograms.length > 0
                    ? `VIDEOS DESCARGADOS (${downloadedPrograms.length}) · PREVIA`
                    : 'IR A VIDEOS DESCARGADOS'}
                </span>
              </button>

              {showProgPicker && (
                <div className="p-2.5 bg-[#091c2d] border border-emerald-400/60 rounded-xl space-y-2 text-left">
                  <div className="text-[13px] text-emerald-300 font-extrabold flex items-center justify-between gap-2">
                    <span>ELIGE VIDEO PARA PREVIA (PVW):</span>
                    <button
                      type="button"
                      onClick={() => setShowProgPicker(false)}
                      className="text-white hover:text-[#F8B133] p-1 rounded-lg cursor-pointer"
                      aria-label="Cerrar"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {downloadedPrograms.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShowProgPicker(false);
                        scrollToSection('videoteca-maestra');
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-[#F8B133] text-[#123550] font-extrabold text-[13px] cursor-pointer"
                    >
                      Cargar videos en tu Videoteca abajo
                    </button>
                  ) : (
                    <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                      {downloadedPrograms.map((vid) => {
                        const isCued = pvwSourceId === 'pvw_deck' && pvwQueuedMeta?.itemId === vid.id;
                        return (
                          <button
                            key={vid.id}
                            type="button"
                            onClick={() => {
                              onCuePreviewVideo?.({
                                url: vid.url,
                                title: vid.title,
                                sponsor: vid.sponsor,
                                category: vid.category,
                                itemId: vid.id,
                                targetBus: 'external',
                              });
                              setShowProgPicker(false);
                            }}
                            className={`w-full text-left px-3 py-2 rounded-xl border text-[13px] font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                              isCued
                                ? 'bg-emerald-500 text-[#0b2236] border-emerald-300'
                                : 'bg-[#123550] hover:bg-emerald-600/80 text-white border-[#295478]'
                            }`}
                          >
                            <span className="truncate">
                              {vid.time ? `${vid.time} · ` : ''}{vid.title}
                            </span>
                            <span className="inline-flex items-center gap-1 shrink-0 text-xs font-extrabold">
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isCued ? 'En PVW' : 'Previa'}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          }
        />

        <SourceMonitorCard
          id="media"
          title="SEÑAL 4 // COMERCIALES & SPOTS"
          subtitle="Campañas Comerciales & Promos 70% OFF"
          description="Elige cualquier spot o comercial ya cargado para prepararlo en Previa (PVW) con retorno automático."
          icon={<Film className="w-5 h-5 text-[#F8B133]" />}
          isPgm={pgmSourceId === 'media'}
          isPvw={pvwSourceId === 'media' || (pvwSourceId === 'pvw_deck' && pvwQueuedMeta?.targetBus === 'media')}
          onSelectPvw={() => {
            onSelectPvw('media');
            setShowMediaPicker(true);
          }}
          onSelectPgm={() => onSelectPgm('media')}
          actionButton={
            <div className="flex flex-col gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => {
                  if (mediaClips.length === 0) {
                    scrollToSection('banco-comerciales');
                  } else {
                    setShowMediaPicker(!showMediaPicker);
                  }
                }}
                className="w-full bg-[#123550] hover:bg-[#1a496e] text-[#F8B133] border border-[#F8B133]/60 py-2 px-3 text-[13px] font-extrabold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Film className="w-4 h-4 shrink-0" />
                <span>
                  {mediaClips.length > 0
                    ? `COMERCIALES DESCARGADOS (${mediaClips.length}) · PREVIA`
                    : 'IR A BANCO DE COMERCIALES'}
                </span>
              </button>

              {showMediaPicker && mediaClips.length > 0 && (
                <div className="p-2.5 bg-[#091c2d] border border-emerald-400/60 rounded-xl space-y-2 text-left">
                  <div className="text-[13px] text-emerald-300 font-extrabold flex items-center justify-between gap-2">
                    <span>ELIGE SPOT PARA PREVIA (PVW):</span>
                    <button
                      type="button"
                      onClick={() => setShowMediaPicker(false)}
                      className="text-white hover:text-[#F8B133] p-1 rounded-lg cursor-pointer"
                      aria-label="Cerrar"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                    {mediaClips.map((clip) => {
                      const isCued = pvwSourceId === 'pvw_deck' && pvwQueuedMeta?.clipId === clip.id;
                      return (
                        <button
                          key={clip.id}
                          type="button"
                          onClick={() => {
                            onCuePreviewVideo?.({
                              url: clip.url,
                              title: clip.title,
                              sponsor: clip.sponsor,
                              category: clip.category,
                              clipId: clip.id,
                              targetBus: 'media',
                            });
                            setShowMediaPicker(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl border text-[13px] font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                            isCued
                              ? 'bg-emerald-500 text-[#0b2236] border-emerald-300'
                              : 'bg-[#123550] hover:bg-emerald-600/80 text-white border-[#295478]'
                          }`}
                        >
                          <span className="truncate">{clip.title}</span>
                          <span className="inline-flex items-center gap-1 shrink-0 text-xs font-extrabold">
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isCued ? 'En PVW' : 'Previa'}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          }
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
