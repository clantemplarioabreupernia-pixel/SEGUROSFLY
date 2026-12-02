import React, { useState } from 'react';
import { Film, Upload, Play, Trash2, Plus, Sparkles, RotateCcw } from 'lucide-react';
import { MediaClip, LocalSponsorSpot } from '../types';

const OFFICIAL_SPONSORS_PRESETS: LocalSponsorSpot[] = [
  {
    id: 'spot-smart',
    name: 'Plan Smart · Desde USD 0.99/día',
    category: 'COMERCIAL',
    sponsor: 'SegurosFly Smart',
    duration: '00:20',
    durationSeconds: 20,
    url: '/media-segurosfly/viaje-1.mp4',
    tagline: 'Asistencia médica internacional en +190 países.',
  },
  {
    id: 'spot-schengen',
    name: 'Plan Plus · Requisito Schengen',
    category: 'COMERCIAL',
    sponsor: 'SegurosFly Europa',
    duration: '00:15',
    durationSeconds: 15,
    url: '/media-segurosfly/viaje-2.mp4',
    tagline: 'Certificado migratorio Europa USD 100K.',
  },
  {
    id: 'spot-vip',
    name: 'Salas VIP Priority Pass + eSIM',
    category: 'COMERCIAL',
    sponsor: 'SegurosFly VIP',
    duration: '00:25',
    durationSeconds: 25,
    url: '/media-segurosfly/viaje-4.mp4',
    tagline: 'Datos móviles al aterrizar y acceso VIP por demora.',
  },
  {
    id: 'spot-promo-sf',
    name: 'Promo Institucional · SegurosFly',
    category: 'PROMO',
    sponsor: 'SegurosFly Oficial',
    duration: '00:30',
    durationSeconds: 30,
    url: '/media-segurosfly/viaje-5.mp4',
    tagline: 'Más que un seguro de viaje: respaldo Lloyds 24/7.',
  },
];

interface MediaPoolManagerProps {
  clips?: MediaClip[];
  activeClipId?: string;
  autoReturnToStudio?: boolean;
  onToggleAutoReturn?: () => void;
  onAddClip: (clip: MediaClip) => void;
  onRemoveClip: (id: string) => void;
  onPlayClipOnAir: (clip: MediaClip) => void;
}

export const MediaPoolManager: React.FC<MediaPoolManagerProps> = ({
  clips = [],
  activeClipId,
  autoReturnToStudio = true,
  onToggleAutoReturn,
  onAddClip,
  onRemoveClip,
  onPlayClipOnAir,
}) => {
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState<MediaClip['category']>('COMERCIAL');
  const [fileUrl, setFileUrl] = useState('');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    const newClip: MediaClip = {
      id: `clip-${Date.now()}`,
      title: file.name.replace(/\.[^/.]+$/, '').toUpperCase(),
      duration: '00:30',
      durationSeconds: 30,
      url: objectUrl,
      category: customCategory,
      isLocal: true,
    };

    onAddClip(newClip);
  };

  const handleUrlAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim() || !fileUrl.trim()) return;

    const newClip: MediaClip = {
      id: `clip-${Date.now()}`,
      title: customTitle.trim().toUpperCase(),
      duration: '00:30',
      durationSeconds: 30,
      url: fileUrl.trim(),
      category: customCategory,
      isLocal: false,
    };

    onAddClip(newClip);
    setCustomTitle('');
    setFileUrl('');
  };

  const handlePlaySponsorPreset = (spot: LocalSponsorSpot) => {
    const clip: MediaClip = {
      id: spot.id,
      title: spot.name,
      duration: spot.duration,
      durationSeconds: spot.durationSeconds,
      url: spot.url,
      category: spot.category as MediaClip['category'],
      sponsor: spot.sponsor,
    };
    onPlayClipOnAir(clip);
  };

  return (
    <div className="w-full bg-[#123550] border-2 border-[#254e73] rounded-2xl p-4 sm:p-6 my-4 shadow-xl select-none">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between pb-4 mb-5 border-b border-[#2a547a] gap-3">
        <div className="inline-flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#0b2236] border border-[#F8B133]/50 text-[#F8B133] shrink-0">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-white font-extrabold text-base sm:text-lg uppercase tracking-wide">
              Banco de Contenidos y Comerciales (Media Pool)
            </h2>
            <p className="text-[13px] text-slate-200 mt-0.5">
              Ronda instantánea de spots oficiales SegurosFly y videoteca local
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onToggleAutoReturn && (
            <button
              type="button"
              onClick={onToggleAutoReturn}
              className={`text-[13px] sm:text-sm px-3.5 py-2 rounded-xl border font-bold inline-flex items-center gap-2 transition-all cursor-pointer ${
                autoReturnToStudio
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-[#0b2236] text-slate-200 border-[#35648c]'
              }`}
              title="Al terminar el comercial, regresa automáticamente la señal al estudio (CAM 1)"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>{autoReturnToStudio ? 'Auto-Retorno Estudio (ON)' : 'Auto-Retorno (OFF)'}</span>
            </button>
          )}

          <span className="text-[13px] text-[#123550] bg-[#F8B133] px-3 py-2 rounded-xl font-extrabold">
            Señal 4 · Media
          </span>
        </div>
      </div>

      {/* QUICK LAUNCH: SPOTS OFICIALES SEGUROSFLY */}
      <div className="mb-5 bg-[#0b2236] p-4 rounded-2xl border border-[#2a547a]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-sm sm:text-base font-extrabold text-[#F8B133] uppercase inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Ronda Rápida de Spots Oficiales SegurosFly</span>
          </span>
          <span className="text-[13px] text-slate-200 font-semibold">Lanzamiento en 1 clic</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {OFFICIAL_SPONSORS_PRESETS.map((spot) => {
            const isSpotActive = activeClipId === spot.id;
            return (
              <div
                key={spot.id}
                className={`p-3.5 rounded-xl border text-left flex flex-col justify-between gap-2.5 transition-all ${
                  isSpotActive
                    ? 'bg-[#1b4a70] border-red-400 shadow-lg'
                    : 'bg-[#123550] border-[#35648c] hover:border-[#F8B133]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[13px] text-[#F8B133] font-extrabold uppercase truncate">
                    {spot.sponsor}
                  </span>
                  <span className="text-[13px] bg-[#0b2236] text-white px-2 py-0.5 rounded-lg font-bold border border-[#2a547a] shrink-0">
                    {spot.duration}
                  </span>
                </div>
                <p className="text-[13px] text-white line-clamp-2 leading-snug">{spot.tagline}</p>
                <button
                  type="button"
                  onClick={() => handlePlaySponsorPreset(spot)}
                  className={`w-full py-2 text-[13px] font-extrabold rounded-xl inline-flex items-center justify-center gap-2 mt-1 transition-all cursor-pointer ${
                    isSpotActive
                      ? 'bg-red-600 text-white animate-pulse'
                      : 'bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] shadow'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>{isSpotActive ? 'En Aire' : 'Lanzar Spot'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* LEFT: FILE UPLOADER & LINK FORM */}
        <div className="bg-[#0b2236] p-4 sm:p-5 rounded-2xl border border-[#2a547a] flex flex-col justify-between">
          <div>
            <h3 className="text-[#F8B133] font-extrabold text-sm sm:text-base uppercase mb-3 inline-flex items-center gap-2">
              <Upload className="w-4 h-4 shrink-0" />
              <span>Cargar Comercial o Spot Local</span>
            </h3>

            {/* File Picker */}
            <div className="border-2 border-dashed border-[#35648c] hover:border-[#F8B133] rounded-xl p-5 text-center cursor-pointer transition-colors bg-[#123550] mb-4 relative">
              <input
                type="file"
                accept="video/mp4,video/webm"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Upload className="w-8 h-8 text-[#F8B133] mx-auto mb-2" />
              <p className="text-sm text-white font-bold">
                Haz clic o arrastra un video MP4 / WebM
              </p>
              <p className="text-[13px] text-slate-200 mt-1">
                Spots comerciales, cápsulas de asistencia al viajero y cortinillas corporativas.
              </p>
            </div>

            {/* URL Link Form */}
            <form onSubmit={handleUrlAdd} className="space-y-3 text-sm">
              <div>
                <label className="text-slate-100 font-bold text-[13px] block mb-1">
                  Categoría:
                </label>
                <select
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value as MediaClip['category'])}
                  className="w-full bg-white border border-slate-300 text-[#123550] font-bold px-3 py-2.5 rounded-xl outline-none text-sm"
                >
                  <option value="HIMNO">Institucional / Apertura (05:00 AM)</option>
                  <option value="COMERCIAL">Spot Publicitario / Campaña</option>
                  <option value="PROMO">Promo / Identificador SegurosFly</option>
                  <option value="NOTICIA">Informativo / Destinos</option>
                  <option value="DOCUMENTAL">Documental / Viajeros</option>
                  <option value="PELICULA">Cartelera / Especial</option>
                  <option value="NOVELA">Serie Corporativa</option>
                  <option value="INTRO">Cortinilla / Introducción</option>
                </select>
              </div>

              <div>
                <label className="text-slate-100 font-bold text-[13px] block mb-1">
                  Nombre del Comercial:
                </label>
                <input
                  type="text"
                  placeholder="Ej: Spot Plan Plus Schengen"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-semibold px-3 py-2.5 rounded-xl outline-none text-sm"
                />
              </div>

              <div>
                <label className="text-slate-100 font-bold text-[13px] block mb-1">
                  URL de Video (opcional si es remoto):
                </label>
                <input
                  type="url"
                  placeholder="https://servidor.com/video.mp4"
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-semibold px-3 py-2.5 rounded-xl outline-none text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold rounded-xl inline-flex items-center justify-center gap-2 shadow mt-2 cursor-pointer text-sm"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Agregar a la Biblioteca</span>
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT: CLIPS LIBRARY GRID */}
        <div className="lg:col-span-2 bg-[#0b2236] p-4 sm:p-5 rounded-2xl border border-[#2a547a]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-white font-extrabold text-sm sm:text-base uppercase">
              Biblioteca de Clips y Comerciales Disponibles
            </h3>
            <span className="text-[#123550] bg-[#F8B133] px-3 py-1 rounded-xl text-[13px] font-extrabold">
              {clips.length} videos
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
            {clips.map((clip) => {
              const isActive = clip.id === activeClipId;
              return (
                <div
                  key={clip.id}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-all ${
                    isActive
                      ? 'bg-[#1b4a70] border-[#F8B133] shadow-lg'
                      : 'bg-[#123550] border-[#35648c] hover:border-[#F8B133]/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[13px] bg-[#0b2236] text-[#F8B133] px-2.5 py-0.5 rounded-xl font-extrabold uppercase inline-block mb-1.5 border border-[#2a547a]">
                        {clip.category}
                      </span>
                      <h4 className="text-sm font-extrabold text-white truncate">
                        {clip.title}
                      </h4>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveClip(clip.id)}
                      className="text-slate-300 hover:text-red-400 p-1.5 rounded-xl hover:bg-[#0b2236] cursor-pointer shrink-0"
                      title="Eliminar clip"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-[#2a547a]">
                    <span className="text-[13px] text-slate-200 font-bold">{clip.duration}</span>

                    <button
                      type="button"
                      onClick={() => onPlayClipOnAir(clip)}
                      className={`px-3.5 py-2 text-[13px] font-extrabold rounded-xl inline-flex items-center gap-2 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-red-600 text-white animate-pulse shadow'
                          : 'bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] shadow'
                      }`}
                    >
                      <Play className="w-4 h-4 fill-current shrink-0" />
                      <span>{isActive ? 'En Aire' : 'Lanzar en Aire'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
