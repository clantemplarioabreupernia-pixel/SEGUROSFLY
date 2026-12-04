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
  onOpenScheduleLibrary?: () => void;
  onOpenMediaLibrary?: () => void;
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
  onOpenScheduleLibrary,
  onOpenMediaLibrary,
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
    <div className="w-full cauchy-glass text-white border-2 border-[#F8B133]/70 rounded-2xl p-3 select-none">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between mb-2.5 pb-2 border-b border-[#254e70] gap-2">
        <div className="inline-flex items-center gap-2">
          <Radio className="w-4 h-4 text-[#F8B133] animate-pulse" />
          <h3 className="text-white font-extrabold text-sm uppercase tracking-wide text-left">
            Fuentes en Vivo (4 Canales)
          </h3>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
          <span className="bg-emerald-600 text-white px-2 py-0.5 rounded-lg">PVW = PREVIA</span>
          <span className="bg-[#F8B133] text-[#123550] px-2 py-0.5 rounded-lg">PGM = AL AIRE</span>
        </div>
      </div>

      {/* 4 Inputs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <SourceMonitorCard
          id="cam1"
          title="CAM 1 · ESTUDIO"
          subtitle="Cámara & Audio Local"
          icon={<Camera className="w-4 h-4 text-[#F8B133]" />}
          isPgm={pgmSourceId === 'cam1'}
          isPvw={pvwSourceId === 'cam1'}
          onSelectPvw={() => onSelectPvw('cam1')}
          onSelectPgm={() => onSelectPgm('cam1')}
        />

        <SourceMonitorCard
          id="cam2"
          title="CAM 2 · MÓVIL"
          subtitle={isPhoneConnected ? reporterName : 'Enlace WebRTC por QR'}
          icon={
            <Smartphone
              className={`w-4 h-4 ${isPhoneConnected ? 'text-emerald-300 animate-pulse' : 'text-[#F8B133]'}`}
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
              className={`mt-2 w-full py-1.5 px-2.5 text-xs font-extrabold rounded-lg transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer border ${
                isPhoneConnected
                  ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                  : 'bg-[#F8B133] hover:bg-[#e5a12e] border-[#FFE08A] text-[#123550]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{isPhoneConnected ? 'Ver Celular' : 'Conectar Celular (QR)'}</span>
            </button>
          }
        />

        <SourceMonitorCard
          id="external"
          title="SEÑAL 3 · PROGRAMACIÓN"
          subtitle="Parrilla 24/7 & Videoteca"
          icon={<Globe className="w-4 h-4 text-[#F8B133]" />}
          isPgm={pgmSourceId === 'external'}
          isPvw={pvwSourceId === 'external' || (pvwSourceId === 'pvw_deck' && pvwQueuedMeta?.targetBus === 'external')}
          onSelectPvw={() => {
            onSelectPvw('external');
            setShowProgPicker(true);
          }}
          onSelectPgm={() => onSelectPgm('external')}
          actionButton={
            <div className="flex flex-col gap-1.5 mt-2">
              <button
                type="button"
                onClick={() => {
                  if (downloadedPrograms.length === 0) {
                    if (onOpenScheduleLibrary) onOpenScheduleLibrary();
                    else scrollToSection('videoteca-maestra');
                  } else {
                    setShowProgPicker(!showProgPicker);
                  }
                }}
                className="w-full bg-[#123550] hover:bg-[#1a496e] text-[#F8B133] border border-[#F8B133]/60 py-1.5 px-2.5 text-xs font-extrabold rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {downloadedPrograms.length > 0
                    ? `Videos (${downloadedPrograms.length}) · Previa`
                    : 'Abrir Videoteca'}
                </span>
              </button>

              {showProgPicker && (
                <div className="p-2 bg-[#091c2d] border border-emerald-400/60 rounded-xl space-y-1.5 text-left">
                  <div className="text-xs text-emerald-300 font-extrabold flex items-center justify-between gap-2">
                    <span>ELIGE VIDEO (PVW):</span>
                    <button
                      type="button"
                      onClick={() => setShowProgPicker(false)}
                      className="text-white hover:text-[#F8B133] p-0.5 rounded-lg cursor-pointer"
                      aria-label="Cerrar"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {downloadedPrograms.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShowProgPicker(false);
                        if (onOpenScheduleLibrary) onOpenScheduleLibrary();
                        else scrollToSection('videoteca-maestra');
                      }}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-[#F8B133] text-[#123550] font-extrabold text-xs cursor-pointer"
                    >
                      Cargar videos en Videoteca
                    </button>
                  ) : (
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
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
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                              isCued
                                ? 'bg-emerald-500 text-[#0b2236] border-emerald-300'
                                : 'bg-[#123550] hover:bg-emerald-600/80 text-white border-[#295478]'
                            }`}
                          >
                            <span className="truncate">
                              {vid.time ? `${vid.time} · ` : ''}{vid.title}
                            </span>
                            <span className="inline-flex items-center gap-1 shrink-0 text-[11px] font-extrabold">
                              <Eye className="w-3 h-3" />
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
          title="SEÑAL 4 · COMERCIALES"
          subtitle="Spots & Retorno Auto"
          icon={<Film className="w-4 h-4 text-[#F8B133]" />}
          isPgm={pgmSourceId === 'media'}
          isPvw={pvwSourceId === 'media' || (pvwSourceId === 'pvw_deck' && pvwQueuedMeta?.targetBus === 'media')}
          onSelectPvw={() => {
            onSelectPvw('media');
            setShowMediaPicker(true);
          }}
          onSelectPgm={() => onSelectPgm('media')}
          actionButton={
            <div className="flex flex-col gap-1.5 mt-2">
              <button
                type="button"
                onClick={() => {
                  if (mediaClips.length === 0) {
                    if (onOpenMediaLibrary) onOpenMediaLibrary();
                    else scrollToSection('banco-comerciales');
                  } else {
                    setShowMediaPicker(!showMediaPicker);
                  }
                }}
                className="w-full bg-[#123550] hover:bg-[#1a496e] text-[#F8B133] border border-[#F8B133]/60 py-1.5 px-2.5 text-xs font-extrabold rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Film className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {mediaClips.length > 0
                    ? `Spots (${mediaClips.length}) · Previa`
                    : 'Banco Comerciales'}
                </span>
              </button>

              {showMediaPicker && mediaClips.length > 0 && (
                <div className="p-2 bg-[#091c2d] border border-emerald-400/60 rounded-xl space-y-1.5 text-left">
                  <div className="text-xs text-emerald-300 font-extrabold flex items-center justify-between gap-2">
                    <span>ELIGE SPOT (PVW):</span>
                    <button
                      type="button"
                      onClick={() => setShowMediaPicker(false)}
                      className="text-white hover:text-[#F8B133] p-0.5 rounded-lg cursor-pointer"
                      aria-label="Cerrar"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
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
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                            isCued
                              ? 'bg-emerald-500 text-[#0b2236] border-emerald-300'
                              : 'bg-[#123550] hover:bg-emerald-600/80 text-white border-[#295478]'
                          }`}
                        >
                          <span className="truncate">{clip.title}</span>
                          <span className="inline-flex items-center gap-1 shrink-0 text-[11px] font-extrabold">
                            <Eye className="w-3 h-3" />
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
  icon,
  isPgm,
  isPvw,
  onSelectPvw,
  onSelectPgm,
  actionButton,
}) => {
  return (
    <div
      className={`p-2.5 rounded-xl border-2 transition-all flex flex-col justify-between text-left ${
        isPgm
          ? 'bg-[#0b2236] border-[#F8B133] shadow-md'
          : isPvw
          ? 'bg-[#0b2236] border-emerald-400 shadow-md'
          : 'bg-[#0b2236] border-[#254e70] hover:border-[#F8B133]/60'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-1.5 mb-0.5">
          <div className="inline-flex items-center gap-1.5 min-w-0">
            {icon}
            <span className="text-white font-extrabold text-xs sm:text-[13px] uppercase tracking-tight truncate">
              {title}
            </span>
          </div>

          <div className="inline-flex items-center gap-1 shrink-0 text-[11px] font-extrabold">
            {isPgm && (
              <span className="bg-[#F8B133] text-[#123550] px-2 py-0.5 rounded-md">
                PGM
              </span>
            )}
            {isPvw && (
              <span className="bg-emerald-500 text-[#0b2236] px-2 py-0.5 rounded-md">
                PVW
              </span>
            )}
          </div>
        </div>

        <p className="text-slate-300 text-xs font-medium truncate">{subtitle}</p>
      </div>

      <div className="mt-2 pt-2 border-t border-[#254e70]">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onSelectPvw}
            className={`py-1.5 px-2 rounded-lg text-xs font-extrabold border transition-all cursor-pointer inline-flex items-center justify-center ${
              isPvw
                ? 'bg-emerald-500 text-[#0b2236] border-emerald-300 shadow-sm'
                : 'bg-[#123550] hover:bg-emerald-600 text-white border-emerald-500/60'
            }`}
          >
            PREVIA (PVW)
          </button>

          <button
            type="button"
            onClick={onSelectPgm}
            className={`py-1.5 px-2 rounded-lg text-xs font-extrabold border transition-all cursor-pointer inline-flex items-center justify-center ${
              isPgm
                ? 'bg-[#F8B133] text-[#123550] border-[#FFE08A] shadow-sm'
                : 'bg-[#123550] hover:bg-[#F8B133] hover:text-[#123550] text-white border-[#F8B133]/60'
            }`}
          >
            AL AIRE (PGM)
          </button>
        </div>

        {actionButton}
      </div>
    </div>
  );
};
