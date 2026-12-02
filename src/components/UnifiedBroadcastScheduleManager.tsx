import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Upload,
  Film,
  Clock,
  Trash2,
  ArrowUp,
  ArrowDown,
  Play,
  CheckCircle2,
  Plus,
  X,
  Copy,
  Radio,
  RefreshCw,
  Repeat,
} from 'lucide-react';
import { ScheduleItem, PlayoutMode } from '../types';
import {
  DEFAULT_TRAVEL_PLAYLIST,
  buildDefaultTravelScheduleItems,
} from '../data/defaultTravelPlaylist';
import {
  StoredLocalVideo,
  getAllStoredVideos,
  saveStoredVideo,
  updateStoredVideo,
  deleteStoredVideo,
  clearAllStoredVideos,
} from '../utils/localVideoDb';

interface UnifiedBroadcastScheduleManagerProps {
  onScheduleUpdated: (items: ScheduleItem[]) => void;
  onPlayDirectVideo?: (url: string, title: string, sponsor?: string, category?: string, itemId?: string) => void;
  currentlyPlayingVideoId?: string | null;
  activeLoopSlotId?: string | null;
  onStartFullLoopOnAir?: () => void;
  currentProgramTitle?: string;
  currentSponsor?: string;
  playoutMode?: PlayoutMode | 'loop';
  onTogglePlayoutMode?: () => void;
}

const CATEGORY_OPTIONS: Array<{
  value: StoredLocalVideo['category'];
  label: string;
}> = [
  { value: 'NOTICIAS', label: 'Informativo / Viajes' },
  { value: 'CINE_CLASICO', label: 'Especial / Documental HD' },
  { value: 'NOVELA', label: 'Serie / Historias de Viaje' },
  { value: 'REALITY_SHOW', label: 'Vitrina Comercial en Vivo' },
  { value: 'DOCUMENTAL', label: 'Destinos y Asistencia' },
  { value: 'DEPORTES', label: 'Cobertura Deportiva' },
  { value: 'MUSICAL', label: 'Ambientación / Lounge VIP' },
  { value: 'PUBLICIDAD', label: 'Publicidad / Spot SegurosFly' },
  { value: 'CULTURA', label: 'Institucional / Corporativo' },
  { value: 'ESPECIAL', label: 'Especial +190 Países' },
];

export const UnifiedBroadcastScheduleManager: React.FC<UnifiedBroadcastScheduleManagerProps> = ({
  onScheduleUpdated,
  onPlayDirectVideo,
  currentlyPlayingVideoId,
  activeLoopSlotId,
  onStartFullLoopOnAir,
  playoutMode = 'loop',
  onTogglePlayoutMode,
}) => {
  const [allVideos, setAllVideos] = useState<StoredLocalVideo[]>([]);
  const [selectedDayOffset, setSelectedDayOffset] = useState<number>(0);
  const [totalDaysCount, setTotalDaysCount] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmClearDay, setConfirmClearDay] = useState<boolean>(false);
  const [confirmClearAll, setConfirmClearAll] = useState<boolean>(false);

  const [cascadeStartTime, setCascadeStartTime] = useState<string>('06:00');
  const [clockTimeStr, setClockTimeStr] = useState<string>('');
  const [clockSecondsStr, setClockSecondsStr] = useState<string>('');

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>('');

  const singleFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setClockTimeStr(
        now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false })
      );
      setClockSecondsStr(String(now.getSeconds()).padStart(2, '0'));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadVault();
  }, []);

  const loadVault = async () => {
    setIsLoading(true);
    try {
      const list = await getAllStoredVideos();
      setAllVideos(list);
      const maxDay = list.reduce((max, v) => Math.max(max, v.dayOffset || 0), 0);
      setTotalDaysCount(Math.max(1, maxDay + 1));
      syncToSchedule(list);
    } catch (err) {
      console.error('Error loading vault videos:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const syncToSchedule = (videos: StoredLocalVideo[]) => {
    if (videos.length === 0) {
      onScheduleUpdated(buildDefaultTravelScheduleItems());
      return;
    }

    const today = new Date();
    const formatted: ScheduleItem[] = videos.map((v) => {
      const d = new Date(today);
      d.setDate(d.getDate() + (v.dayOffset || 0));
      const dateStr = d.toISOString().split('T')[0];

      return {
        id: v.id,
        dayOffset: v.dayOffset || 0,
        dateStr,
        time: v.time,
        title: v.title,
        type: v.category,
        description: `Emisión de ${v.title} en SEGUROSFLY TV.`,
        sponsor: v.sponsor || 'SEGUROSFLY TV',
        mediaUrl: v.objectUrl || '',
        videoFileName: v.fileName,
        videoDuration: v.durationStr,
        videoDurationSeconds: v.durationSeconds,
        items: [
          {
            id: `clip-${v.id}`,
            title: v.title,
            type: 'PROGRAMA',
            duration: v.durationStr,
            durationSeconds: v.durationSeconds,
            mediaUrl: v.objectUrl || '',
            videoFileName: v.fileName,
            sponsor: v.sponsor || 'SEGUROSFLY TV',
          },
        ],
      };
    });

    onScheduleUpdated(formatted);
  };

  const currentDayVideos = useMemo(() => {
    return allVideos
      .filter((v) => (v.dayOffset ?? 0) === selectedDayOffset)
      .sort((a, b) => a.orderIndex - b.orderIndex);
  }, [allVideos, selectedDayOffset]);

  const formatSeconds = (sec: number): string => {
    if (!sec || isNaN(sec)) return '00:00';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const calculateNextTimeForDay = (videosInDay: StoredLocalVideo[]): string => {
    if (videosInDay.length === 0) return '06:00';
    const last = videosInDay[videosInDay.length - 1];
    let [h, m] = (last.time || '06:00').split(':').map((v) => parseInt(v, 10) || 0);

    const durMin = Math.ceil((last.durationSeconds || 1800) / 60);
    m += durMin;
    while (m >= 60) {
      m -= 60;
      h = (h + 1) % 24;
    }
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const handleSingleFileUpload = async (file: File) => {
    if (!file) return;

    setIsUploading(true);
    setStatusMessage(`Guardando ${file.name} en videoteca local...`);

    try {
      const objectUrl = URL.createObjectURL(file);
      const tempVideo = document.createElement('video');
      tempVideo.preload = 'metadata';
      tempVideo.src = objectUrl;

      const durationSeconds = await new Promise<number>((resolve) => {
        const timer = setTimeout(() => resolve(1800), 4000);
        tempVideo.onloadedmetadata = () => {
          clearTimeout(timer);
          resolve(Math.round(tempVideo.duration) || 1800);
        };
        tempVideo.onerror = () => {
          clearTimeout(timer);
          resolve(1800);
        };
      });

      const cleanTitle = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[_.-]+/g, ' ')
        .toUpperCase();

      const nextTime = calculateNextTimeForDay(currentDayVideos);

      const newEntry: StoredLocalVideo = {
        id: `vid-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        fileName: file.name,
        title: cleanTitle,
        blob: file,
        objectUrl,
        durationStr: formatSeconds(durationSeconds),
        durationSeconds,
        category: 'CULTURA',
        sponsor: 'SEGUROSFLY TV',
        time: nextTime,
        dayOffset: selectedDayOffset,
        orderIndex: currentDayVideos.length,
        createdAt: Date.now(),
      };

      await saveStoredVideo(newEntry);

      const updated = [...allVideos, newEntry];
      setAllVideos(updated);
      syncToSchedule(updated);

      setStatusMessage(`Video "${cleanTitle}" guardado para el Día ${selectedDayOffset + 1}.`);
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      console.error('Error saving video:', err);
      setStatusMessage('Error al procesar el archivo de video.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCascadeDayTimes = async (startTime: string = cascadeStartTime) => {
    let [h, m] = startTime.split(':').map((v) => parseInt(v, 10) || 0);

    const otherDays = allVideos.filter((v) => (v.dayOffset ?? 0) !== selectedDayOffset);
    const updatedDay = currentDayVideos.map((video, idx) => {
      const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const durMin = Math.ceil((video.durationSeconds || 1800) / 60);

      m += durMin;
      while (m >= 60) {
        m -= 60;
        h = (h + 1) % 24;
      }

      return {
        ...video,
        time: timeStr,
        orderIndex: idx,
      };
    });

    for (const v of updatedDay) {
      await updateStoredVideo(v.id, { time: v.time, orderIndex: v.orderIndex });
    }

    const combined = [...otherDays, ...updatedDay];
    setAllVideos(combined);
    syncToSchedule(combined);
    setStatusMessage('Horarios de emisión recalculados en cascada.');
    setTimeout(() => setStatusMessage(null), 2500);
  };

  const handleMove = async (indexInDay: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? indexInDay - 1 : indexInDay + 1;
    if (targetIndex < 0 || targetIndex >= currentDayVideos.length) return;

    const copyDay = [...currentDayVideos];
    const temp = copyDay[indexInDay];
    copyDay[indexInDay] = copyDay[targetIndex];
    copyDay[targetIndex] = temp;

    copyDay.forEach((v, idx) => {
      v.orderIndex = idx;
    });

    for (const v of copyDay) {
      await updateStoredVideo(v.id, { orderIndex: v.orderIndex });
    }

    const otherDays = allVideos.filter((v) => (v.dayOffset ?? 0) !== selectedDayOffset);
    const combined = [...otherDays, ...copyDay];
    setAllVideos(combined);
    syncToSchedule(combined);
  };

  const handleUpdateField = async (id: string, updates: Partial<StoredLocalVideo>) => {
    await updateStoredVideo(id, updates);
    const updated = allVideos.map((v) => (v.id === id ? { ...v, ...updates } : v));
    setAllVideos(updated);
    syncToSchedule(updated);
  };

  const handleDeleteVideo = async (id: string) => {
    await deleteStoredVideo(id);
    const updated = allVideos.filter((v) => v.id !== id);
    setAllVideos(updated);
    syncToSchedule(updated);
  };

  const handleClearCurrentDay = async () => {
    if (!confirmClearDay) {
      setConfirmClearDay(true);
      setTimeout(() => setConfirmClearDay(false), 4000);
      return;
    }
    setConfirmClearDay(false);
    for (const v of currentDayVideos) {
      await deleteStoredVideo(v.id);
    }
    const remaining = allVideos.filter((v) => (v.dayOffset ?? 0) !== selectedDayOffset);
    setAllVideos(remaining);
    syncToSchedule(remaining);
    setStatusMessage(`Día ${selectedDayOffset + 1} vaciado.`);
    setTimeout(() => setStatusMessage(null), 2500);
  };

  const handleClearAllScheduleAndVault = async () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      setTimeout(() => setConfirmClearAll(false), 4000);
      return;
    }
    setConfirmClearAll(false);
    await clearAllStoredVideos();
    setAllVideos([]);
    setTotalDaysCount(1);
    setSelectedDayOffset(0);
    syncToSchedule([]);
    try {
      localStorage.removeItem('segurosfly_tv_schedule_v1');
    } catch {
      // ignore
    }
    setStatusMessage('Toda la programación ha sido eliminada por completo.');
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleAddNewDay = () => {
    const nextDay = totalDaysCount;
    setTotalDaysCount(nextDay + 1);
    setSelectedDayOffset(nextDay);
    setStatusMessage(`Se creó el Día ${nextDay + 1}. Ya puedes programar videos para este día.`);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleCopyDayToNext = async () => {
    if (currentDayVideos.length === 0) {
      setStatusMessage('No hay videos en este día para copiar.');
      setTimeout(() => setStatusMessage(null), 2500);
      return;
    }

    const targetDay = selectedDayOffset + 1;
    if (targetDay >= totalDaysCount) {
      setTotalDaysCount(targetDay + 1);
    }

    setIsLoading(true);
    try {
      const newClones: StoredLocalVideo[] = [];
      for (let i = 0; i < currentDayVideos.length; i++) {
        const orig = currentDayVideos[i];
        const clone: StoredLocalVideo = {
          ...orig,
          id: `vid-d${targetDay}-${i}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          dayOffset: targetDay,
          orderIndex: i,
          createdAt: Date.now(),
        };
        await saveStoredVideo(clone);
        newClones.push(clone);
      }

      const updated = [...allVideos, ...newClones];
      setAllVideos(updated);
      syncToSchedule(updated);
      setSelectedDayOffset(targetDay);
      setStatusMessage(`Programación copiada exitosamente al Día ${targetDay + 1}.`);
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      console.error('Error copying day:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const dayTabs = useMemo(() => {
    const tabs = [];
    const today = new Date();
    const dayNames = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];

    for (let i = 0; i < totalDaysCount; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      const dayName =
        i === 0 ? 'HOY (DÍA 1)' : i === 1 ? 'MAÑANA (DÍA 2)' : `DÍA ${i + 1} (${dayNames[d.getDay()]})`;
      const dateShort = `${d.getDate()}/${d.getMonth() + 1}`;
      const count = allVideos.filter((v) => (v.dayOffset ?? 0) === i).length;
      tabs.push({ offset: i, label: dayName, dateStr: dateShort, count });
    }
    return tabs;
  }, [allVideos, totalDaysCount]);

  return (
    <div className="bg-[#123550] border-2 border-[#254e73] rounded-2xl p-4 sm:p-6 text-left shadow-xl space-y-5">
      {/* 1. MASTER HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#2a547a]">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#F8B133] flex items-center justify-center shadow shrink-0">
            <Film className="w-6 h-6 text-[#123550]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base sm:text-lg font-extrabold text-white uppercase tracking-wide">
                Parrilla y Videoteca Maestra 24/7
              </h2>
              <span className="inline-flex items-center gap-1.5 bg-red-600 text-white text-[13px] font-extrabold px-3 py-1 rounded-xl shadow">
                <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                <span>Playout en Vivo</span>
              </span>
            </div>
            <p className="text-[13px] text-slate-200 mt-0.5">
              Gestión por días sin límites: sube tus videos MP4 y programa horarios y auspiciantes.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Studio Clock */}
          <div className="bg-[#0b2236] border border-[#35648c] px-3.5 py-2 rounded-xl inline-flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#F8B133] shrink-0" />
            <div className="text-[13px] sm:text-sm font-bold">
              <span className="text-slate-200">Hora: </span>
              <span className="text-[#F8B133] font-extrabold">{clockTimeStr}</span>
              <span className="text-white">:{clockSecondsStr}</span>
            </div>
          </div>

          {onTogglePlayoutMode && (
            <button
              type="button"
              onClick={onTogglePlayoutMode}
              className={`px-3.5 py-2 rounded-xl border text-[13px] sm:text-sm font-extrabold inline-flex items-center gap-2 transition-all cursor-pointer ${
                playoutMode === 'loop'
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-[#0b2236] text-white border-[#35648c]'
              }`}
              title="Cambiar entre Emisión Continua en Bucle o Control Manual"
            >
              <Repeat className="w-4 h-4 shrink-0" />
              <span>{playoutMode === 'loop' ? 'Bucle Automático Activo' : 'Modo Manual'}</span>
            </button>
          )}

          {allVideos.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllScheduleAndVault}
              className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white border border-red-400 rounded-xl text-[13px] font-extrabold transition-all inline-flex items-center gap-2 cursor-pointer"
              title="Eliminar todos los videos y reiniciar la programación"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>{confirmClearAll ? 'Confirmar Borrar Todo' : 'Borrar Todo'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. DYNAMIC DAY TABS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2.5 border-b border-[#2a547a]">
        {dayTabs.map((tab) => {
          const isSelected = selectedDayOffset === tab.offset;
          return (
            <button
              key={tab.offset}
              type="button"
              onClick={() => {
                setSelectedDayOffset(tab.offset);
                setConfirmClearDay(false);
              }}
              className={`px-4 py-2.5 rounded-xl text-[13px] font-bold transition-all shrink-0 flex flex-col items-center min-w-[120px] border cursor-pointer ${
                isSelected
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold shadow'
                  : 'bg-[#0b2236] text-white border-[#2a547a] hover:border-[#F8B133]'
              }`}
            >
              <span className="leading-tight">{tab.label}</span>
              <span
                className={`text-[13px] mt-0.5 ${
                  isSelected ? 'text-[#123550] font-bold' : 'text-slate-300'
                }`}
              >
                {tab.dateStr} · {tab.count} vids
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={handleAddNewDay}
          className="px-4 py-3 rounded-xl text-[13px] font-bold shrink-0 inline-flex items-center gap-2 bg-[#0b2236] hover:bg-[#1a496d] text-white border border-[#F8B133]/70 transition-all cursor-pointer"
          title="Crear un nuevo día en la programación"
        >
          <Plus className="w-4 h-4 text-[#F8B133]" />
          <span>Agregar Día {totalDaysCount + 1}</span>
        </button>
      </div>

      {/* 3. TOOLBAR */}
      <div className="bg-[#0b2236] border border-[#2a547a] p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-3">
        <input
          ref={singleFileInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/mkv,.mp4,.webm,.mov,.m4v"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleSingleFileUpload(e.target.files[0]);
              e.target.value = '';
            }
          }}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => singleFileInputRef.current?.click()}
            disabled={isUploading}
            className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold px-4 py-2.5 rounded-xl text-[13px] sm:text-sm inline-flex items-center gap-2 shadow transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Subir Video al Día {selectedDayOffset + 1} (MP4)</span>
          </button>

          {currentDayVideos.length > 0 && (
            <button
              type="button"
              onClick={handleCopyDayToNext}
              className="bg-[#123550] hover:bg-[#1a496d] text-white border border-[#35648c] px-3.5 py-2.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-2 transition-all cursor-pointer"
              title="Copiar los videos de este día al día siguiente"
            >
              <Copy className="w-4 h-4 text-[#F8B133] shrink-0" />
              <span>Copiar al Día {selectedDayOffset + 2}</span>
            </button>
          )}

          {currentDayVideos.length > 0 && (
            <button
              type="button"
              onClick={handleClearCurrentDay}
              className="bg-red-600 hover:bg-red-500 text-white border border-red-400 px-3.5 py-2.5 rounded-xl text-[13px] font-bold inline-flex items-center gap-2 transition-all cursor-pointer"
              title="Vaciar solo este día seleccionado"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>{confirmClearDay ? 'Confirmar Limpiar Día' : 'Limpiar Este Día'}</span>
            </button>
          )}
        </div>

        {currentDayVideos.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
            <span className="text-white font-bold">Hora de Arranque:</span>
            <input
              type="time"
              value={cascadeStartTime}
              onChange={(e) => {
                setCascadeStartTime(e.target.value);
                handleCascadeDayTimes(e.target.value);
              }}
              className="bg-white border border-slate-300 text-[#123550] font-bold px-3 py-2 rounded-xl focus:outline-none text-sm"
            />
            <button
              type="button"
              onClick={() => handleCascadeDayTimes()}
              className="bg-[#123550] border border-[#F8B133]/70 text-white px-3.5 py-2 rounded-xl hover:bg-[#1a496d] inline-flex items-center gap-2 font-bold cursor-pointer"
              title="Calcular horarios consecutivos según la duración real de cada video"
            >
              <RefreshCw className="w-4 h-4 text-[#F8B133] shrink-0" />
              <span>Ajustar en Cascada</span>
            </button>
          </div>
        )}
      </div>

      {/* 4. STATUS BANNER */}
      {statusMessage && (
        <div className="bg-emerald-600 border border-emerald-400 text-white px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-2.5 shadow">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* 5. MAIN TABLE */}
      {isLoading ? (
        <div className="p-10 text-center text-[#F8B133] text-sm font-bold animate-pulse">
          Cargando videoteca y programación...
        </div>
      ) : currentDayVideos.length === 0 ? (
        <div className="space-y-4">
          {selectedDayOffset === 0 && (
            <div className="bg-[#0b2236] border border-[#F8B133]/70 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2a547a] pb-3">
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#F8B133] uppercase">
                    Parrilla Continua Precargada · 5 Cápsulas de Viajes en Bucle (PVW)
                  </h3>
                  <p className="text-[13px] text-slate-200 mt-0.5">
                    Rueda automáticamente en la pantalla verde (PVW) usando <code className="text-[#F8B133]">/public/media-segurosfly/viaje-1..5.mp4</code>.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-emerald-600 text-white text-[13px] font-extrabold px-3 py-1.5 rounded-xl">
                    Bucle 24/7 Activo
                  </span>
                  {onStartFullLoopOnAir && (
                    <button
                      type="button"
                      onClick={onStartFullLoopOnAir}
                      className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] text-[13px] font-extrabold px-3.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 shadow cursor-pointer"
                    >
                      <Repeat className="w-4 h-4" />
                      <span>Iniciar Bucle 1→5 al Aire</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {DEFAULT_TRAVEL_PLAYLIST.map((slot) => {
                  const isSlotOnAir = currentlyPlayingVideoId
                    ? currentlyPlayingVideoId === slot.id
                    : activeLoopSlotId === slot.id;
                  return (
                    <div
                      key={slot.id}
                      className={`border rounded-xl p-3 flex flex-col justify-between gap-2 transition-all ${
                        isSlotOnAir
                          ? 'bg-[#1b4a70] border-[#F8B133] shadow-lg'
                          : 'bg-[#123550] border-[#2a547a]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[13px] font-extrabold text-[#F8B133]">
                            #{slot.index} · {slot.time}
                          </span>
                          <span className="text-[13px] font-bold text-slate-200">{slot.fileName}</span>
                        </div>
                        <p className="text-sm font-bold text-white leading-snug">{slot.title}</p>
                        <p className="text-[13px] text-slate-200 mt-0.5">{slot.destination}</p>
                      </div>
                      {onPlayDirectVideo && (
                        <button
                          type="button"
                          onClick={() =>
                            onPlayDirectVideo(slot.mediaUrl, slot.title, slot.sponsor, slot.type, slot.id)
                          }
                          className={`w-full py-2 px-3 rounded-xl font-extrabold text-[13px] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                            isSlotOnAir
                              ? 'bg-red-600 text-white animate-pulse'
                              : 'bg-[#F8B133] hover:bg-[#ffc352] text-[#123550]'
                          }`}
                        >
                          <Radio className="w-4 h-4" />
                          <span>{isSlotOnAir ? 'Al Aire' : 'Emitir en Master'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div
            onClick={() => singleFileInputRef.current?.click()}
            className="border-2 border-dashed border-[#35648c] hover:border-[#F8B133] bg-[#0b2236] rounded-2xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-3"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#123550] border border-[#F8B133]/60 flex items-center justify-center">
              <Film className="w-6 h-6 text-[#F8B133]" />
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-white uppercase tracking-wide">
              Personalizar {selectedDayOffset === 0 ? 'Hoy (Día 1)' : `Día ${selectedDayOffset + 1}`} con tus MP4
            </h3>
            <p className="text-sm text-slate-200 max-w-md">
              Haz clic aquí para subir videos MP4 desde tu computadora y reemplazar o ampliar la parrilla base.
            </p>
            <span className="bg-[#F8B133] text-[#123550] font-extrabold text-sm px-5 py-2.5 rounded-xl shadow">
              Subir Video al Día {selectedDayOffset + 1} (.mp4)
            </span>
          </div>
        </div>
      ) : (
        <div className="bg-[#0b2236] border border-[#2a547a] rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#081a2a] text-[#F8B133] border-b border-[#2a547a] text-[13px] uppercase">
                <tr>
                  <th className="p-3.5 text-center w-20">Orden</th>
                  <th className="p-3.5 w-32">Horario</th>
                  <th className="p-3.5 min-w-[240px]">Título / Programa</th>
                  <th className="p-3.5 min-w-[210px]">Clasificación / Género</th>
                  <th className="p-3.5 w-28">Duración</th>
                  <th className="p-3.5 min-w-[170px]">Patrocinador</th>
                  <th className="p-3.5 text-center w-40">Emisión / Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f4263]">
                {currentDayVideos.map((video, idx) => {
                  const isCurrentOnAir = currentlyPlayingVideoId === video.id;

                  return (
                    <tr
                      key={video.id}
                      className={`transition-colors ${
                        isCurrentOnAir
                          ? 'bg-[#1b4a70] border-l-4 border-l-[#F8B133]'
                          : idx % 2 === 0
                          ? 'bg-[#0b2236]'
                          : 'bg-[#0e2a43]'
                      }`}
                    >
                      <td className="p-3 text-center font-bold text-white">
                        <div className="flex items-center justify-center gap-2">
                          <span className="w-6">{idx + 1}</span>
                          <div className="flex flex-col gap-0.5">
                            <button
                              type="button"
                              onClick={() => handleMove(idx, 'up')}
                              disabled={idx === 0}
                              className="p-1 bg-[#123550] text-white hover:text-[#F8B133] rounded disabled:opacity-30 cursor-pointer"
                              title="Mover arriba"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMove(idx, 'down')}
                              disabled={idx === currentDayVideos.length - 1}
                              className="p-1 bg-[#123550] text-white hover:text-[#F8B133] rounded disabled:opacity-30 cursor-pointer"
                              title="Mover abajo"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </td>

                      <td className="p-3">
                        <input
                          type="time"
                          value={video.time}
                          onChange={(e) => handleUpdateField(video.id, { time: e.target.value })}
                          className="bg-white border border-slate-300 text-[#123550] font-bold px-3 py-2 rounded-xl text-sm focus:outline-none focus:border-[#F8B133]"
                        />
                      </td>

                      <td className="p-3">
                        <input
                          type="text"
                          value={video.title}
                          onChange={(e) => handleUpdateField(video.id, { title: e.target.value })}
                          className="w-full bg-white border border-slate-300 text-[#123550] font-bold px-3 py-2 rounded-xl text-sm focus:outline-none focus:border-[#F8B133]"
                        />
                        <span className="text-[13px] text-slate-200 block truncate mt-1">
                          Archivo: {video.fileName}
                        </span>
                      </td>

                      <td className="p-3">
                        <select
                          value={video.category}
                          onChange={(e) =>
                            handleUpdateField(video.id, {
                              category: e.target.value as StoredLocalVideo['category'],
                            })
                          }
                          className="w-full bg-white border border-slate-300 text-[#123550] font-bold px-3 py-2 rounded-xl text-sm focus:outline-none focus:border-[#F8B133]"
                        >
                          {CATEGORY_OPTIONS.map((cat) => (
                            <option key={cat.value} value={cat.value}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="p-3 text-emerald-300 font-extrabold text-sm">
                        {video.durationStr}
                      </td>

                      <td className="p-3">
                        <input
                          type="text"
                          value={video.sponsor}
                          onChange={(e) => handleUpdateField(video.id, { sponsor: e.target.value })}
                          placeholder="Patrocinador..."
                          className="w-full bg-white border border-slate-300 text-[#123550] font-semibold px-3 py-2 rounded-xl text-sm focus:outline-none focus:border-[#F8B133]"
                        />
                      </td>

                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {onPlayDirectVideo && (
                            <button
                              type="button"
                              onClick={() => {
                                if (video.objectUrl) {
                                  onPlayDirectVideo(
                                    video.objectUrl,
                                    video.title,
                                    video.sponsor,
                                    video.category,
                                    video.id
                                  );
                                }
                              }}
                              className={`px-3 py-2 rounded-xl font-extrabold text-[13px] inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                                isCurrentOnAir
                                  ? 'bg-red-600 text-white animate-pulse'
                                  : 'bg-[#F8B133] hover:bg-[#ffc352] text-[#123550]'
                              }`}
                              title="Emitir este video al aire"
                            >
                              <Radio className="w-4 h-4 shrink-0" />
                              <span>{isCurrentOnAir ? 'Al Aire' : 'Emitir'}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              if (video.objectUrl) {
                                setPreviewUrl(video.objectUrl);
                                setPreviewTitle(video.title);
                              }
                            }}
                            className="p-2 bg-[#123550] hover:bg-[#1a496d] text-[#F8B133] border border-[#35648c] rounded-xl transition-all cursor-pointer"
                            title="Previsualizar video"
                          >
                            <Play className="w-4 h-4 fill-current" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteVideo(video.id)}
                            className="p-2 text-red-300 hover:text-white hover:bg-red-600 bg-[#123550] border border-[#35648c] rounded-xl transition-all cursor-pointer"
                            title="Eliminar de la parrilla"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. PREVIEW VIDEO MODAL */}
      {previewUrl && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-[#123550] border-2 border-[#F8B133] rounded-2xl max-w-2xl w-full p-5 space-y-4">
            <div className="flex items-center justify-between text-white border-b border-[#2a547a] pb-3">
              <span className="font-extrabold text-base truncate">
                Previsualización: {previewTitle}
              </span>
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                className="p-2 hover:bg-[#0b2236] rounded-xl text-white border border-[#35648c] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <video
              src={previewUrl}
              controls
              autoPlay
              preload="metadata"
              className="w-full max-h-[60vh] bg-black rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
