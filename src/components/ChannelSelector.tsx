import React, { useState } from 'react';
import { Plus, Trash2, Globe, CheckCircle2, Tv, Play, RadioTower, Flame } from 'lucide-react';
import { Channel, ChannelCategory } from '../types';
import { CHANNEL_CATEGORIES } from '../data/curatedChannels';

interface ChannelSelectorProps {
  channels?: Channel[];
  currentChannel: Channel;
  onSelectChannel: (channel: Channel, toPgm?: boolean) => void;
  onAddCustomChannel: (channel: Channel) => void;
  onRemoveCustomChannel: (id: string) => void;
}

export const ChannelSelector: React.FC<ChannelSelectorProps> = ({
  channels = [],
  currentChannel,
  onSelectChannel,
  onAddCustomChannel,
  onRemoveCustomChannel,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<ChannelCategory>('TODOS');
  const [searchQuery, setSearchQuery] = useState('');
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<ChannelCategory>('INSTITUCIONAL');
  const [customUrl, setCustomUrl] = useState('');
  const [customError, setCustomError] = useState('');

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || !customUrl.trim()) {
      setCustomError('Ingresa un nombre y una URL válida (.m3u8 o .mp4)');
      return;
    }
    if (
      !customUrl.startsWith('http://') &&
      !customUrl.startsWith('https://') &&
      !customUrl.startsWith('/')
    ) {
      setCustomError('La URL debe comenzar con https://, http:// o /');
      return;
    }

    const newChan: Channel = {
      id: `custom-${Date.now()}`,
      name: customName.trim().toUpperCase(),
      url: customUrl.trim(),
      streamUrl: customUrl.trim(),
      category: customCategory,
      isCustom: true,
      badge: 'SEÑAL PROPIA',
      description: 'Señal corporativa incorporada manualmente por el operador.',
    };

    onAddCustomChannel(newChan);
    onSelectChannel(newChan, false);
    setCustomName('');
    setCustomUrl('');
    setCustomError('');
    setShowAddModal(false);
  };

  const filteredChannels = channels.filter((chan) => {
    const matchesCategory = selectedCategory === 'TODOS' || chan.category === selectedCategory;
    const matchesSearch =
      chan.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (chan.description && chan.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (chan.category && chan.category.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <div
      id="channel-selector-panel"
      className="w-full bg-[#123550] border-2 border-[#254e73] rounded-2xl p-4 sm:p-6 my-4 shadow-xl select-none"
    >
      {/* Top Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-4 mb-4 border-b border-[#2a547a] gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#0b2236] border border-[#F8B133]/50 text-[#F8B133] shrink-0">
            <Tv className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-white font-extrabold text-base sm:text-lg uppercase tracking-wide">
              Rejilla Maestra de Señales SegurosFly (Señal 3)
            </h2>
            <p className="text-[13px] text-slate-200 mt-0.5">
              Selecciona una señal para cargarla en <strong className="text-[#F8B133]">Previa (PVW)</strong> o enviarla directo a <strong className="text-[#F8B133]">Programa (PGM)</strong>.
            </p>
          </div>
        </div>

        <button
          type="button"
          id="btn-add-custom-signal"
          onClick={() => setShowAddModal(!showAddModal)}
          className="inline-flex items-center gap-2 bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] px-4 py-2.5 rounded-xl text-[13px] sm:text-sm font-extrabold transition-all shadow cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Agregar Enlace Propio (.m3u8 / MP4)</span>
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-3">
        {CHANNEL_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          const count =
            cat.id === 'TODOS'
              ? channels.length
              : channels.filter((c) => c.category === cat.id).length;

          return (
            <button
              type="button"
              key={cat.id}
              id={`cat-btn-${cat.id.toLowerCase()}`}
              onClick={() => {
                setSelectedCategory(cat.id);
                if (cat.id !== 'TODOS') {
                  const firstOfCat = channels.find((c) => c.category === cat.id);
                  if (firstOfCat) {
                    onSelectChannel(firstOfCat, false);
                  }
                }
              }}
              className={`shrink-0 px-3.5 py-2 rounded-xl border text-[13px] font-bold transition-all inline-flex items-center gap-2 cursor-pointer ${
                isSelected
                  ? 'bg-[#F8B133] text-[#123550] border-[#F8B133] font-extrabold shadow'
                  : 'bg-[#0b2236] text-white border-[#2a547a] hover:border-[#F8B133]'
              }`}
            >
              <span className="whitespace-nowrap">{cat.label}</span>
              <span
                className={`text-[13px] px-2 py-0.5 rounded-lg font-extrabold ${
                  isSelected ? 'bg-[#123550] text-white' : 'bg-[#123550] text-[#F8B133]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search Bar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar señal SegurosFly: Schengen, VIP, eSIM, Mascotas..."
          className="flex-1 bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-semibold px-3.5 py-2.5 text-sm rounded-xl outline-none"
        />
        {selectedCategory !== 'TODOS' && (
          <button
            type="button"
            onClick={() => setSelectedCategory('TODOS')}
            className="px-3.5 py-2.5 bg-[#0b2236] hover:bg-[#1a496d] text-white text-[13px] font-bold rounded-xl border border-[#35648c] cursor-pointer"
          >
            Ver Todas
          </button>
        )}
      </div>

      {/* Channels Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto pr-1">
        {filteredChannels.map((chan) => {
          const isActive = chan.id === currentChannel.id;
          return (
            <div
              key={chan.id}
              id={`channel-card-${chan.id}`}
              onClick={() => onSelectChannel(chan, false)}
              className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-all relative cursor-pointer ${
                isActive
                  ? 'bg-[#1b4a70] border-[#F8B133] shadow-lg'
                  : 'bg-[#0b2236] border-[#2a547a] hover:border-[#F8B133]/70'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-[13px] px-2.5 py-0.5 rounded-xl font-extrabold uppercase bg-[#F8B133] text-[#123550]">
                    {chan.badge || chan.category}
                  </span>

                  {chan.isCustom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveCustomChannel(chan.id);
                      }}
                      className="text-slate-300 hover:text-red-400 p-1.5 rounded-xl cursor-pointer"
                      title="Eliminar señal personalizada"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <h3 className="text-sm font-extrabold text-white leading-snug mb-1.5 inline-flex items-center gap-2">
                  {isActive && <RadioTower className="w-4 h-4 text-[#F8B133] animate-pulse shrink-0" />}
                  <span>{chan.name}</span>
                </h3>

                <p className="text-[13px] text-slate-200 leading-snug line-clamp-2">
                  {chan.description || 'Señal de televisión continua de alta fidelidad.'}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#2a547a]">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-slate-200">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isActive ? 'bg-emerald-400 animate-ping' : 'bg-slate-400'
                    }`}
                  />
                  <span>{isActive ? 'Señal 3 Activa' : 'Disponible'}</span>
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectChannel(chan, false);
                    }}
                    className={`px-3 py-1.5 text-[13px] font-bold rounded-xl inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#123550] hover:bg-[#1a496d] text-white border border-[#35648c]'
                    }`}
                    title="Cargar señal en Previa (PVW)"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>PVW</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectChannel(chan, true);
                    }}
                    className="px-3 py-1.5 text-[13px] font-extrabold rounded-xl inline-flex items-center gap-1.5 bg-red-600 hover:bg-red-500 text-white transition-all shadow cursor-pointer"
                    title="Enviar inmediatamente a Programa (PGM)"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Al Aire</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Inline Form for Custom Stream Input */}
      {showAddModal && (
        <form
          onSubmit={handleAddSubmit}
          className="mt-4 p-4 sm:p-5 bg-[#0b2236] border border-[#F8B133] rounded-2xl text-left shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between mb-3 gap-2">
            <h3 className="text-[#F8B133] font-extrabold text-sm sm:text-base uppercase inline-flex items-center gap-2">
              <Globe className="w-4 h-4 shrink-0" />
              <span>Sintonizar Enlace Propio (.m3u8 / MP4)</span>
            </h3>
            <span className="text-[13px] text-slate-200 font-semibold">SegurosFly IPTV Engine</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-3 text-sm">
            <div>
              <label className="text-[13px] text-white font-bold block mb-1">Categoría:</label>
              <select
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value as ChannelCategory)}
                className="w-full bg-white border border-slate-300 text-[#123550] font-bold px-3 py-2.5 rounded-xl outline-none"
              >
                <option value="INSTITUCIONAL">SPOTS Y PLANES SEGUROSFLY</option>
                <option value="GLOBAL">EUROPA Y ESPACIO SCHENGEN</option>
                <option value="NOTICIAS">AEROPUERTOS, eSIM Y SALAS VIP</option>
                <option value="CULTURA">FAMILIA Y MASCOTAS</option>
                <option value="CIENCIA">CENTRAL MÉDICA 24/7</option>
              </select>
            </div>

            <div>
              <label className="text-[13px] text-white font-bold block mb-1">
                Nombre de la Señal:
              </label>
              <input
                type="text"
                placeholder="Ej: Señal Corporativa SegurosFly"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-semibold px-3 py-2.5 rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="text-[13px] text-white font-bold block mb-1">
                URL (.m3u8 o .mp4):
              </label>
              <input
                type="text"
                placeholder="https://servidor.com/live/stream.m3u8"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-semibold px-3 py-2.5 rounded-xl outline-none"
              />
            </div>
          </div>

          {/* Quick SegurosFly Presets */}
          <div className="flex flex-wrap items-center gap-2 my-3 pt-3 border-t border-[#2a547a] text-[13px]">
            <span className="text-slate-200 font-bold">Señales SegurosFly:</span>
            <button
              type="button"
              onClick={() => {
                setCustomName('SegurosFly Señal Matriz HD');
                setCustomUrl('/media-segurosfly/viaje-1.mp4');
                setCustomCategory('INSTITUCIONAL');
              }}
              className="px-3 py-1.5 bg-[#123550] hover:bg-[#F8B133] text-white hover:text-[#123550] font-bold rounded-xl border border-[#35648c] cursor-pointer"
            >
              Matriz Corporativa 24/7
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomName('SegurosFly Europa Schengen');
                setCustomUrl('/media-segurosfly/viaje-2.mp4');
                setCustomCategory('GLOBAL');
              }}
              className="px-3 py-1.5 bg-[#123550] hover:bg-[#F8B133] text-white hover:text-[#123550] font-bold rounded-xl border border-[#35648c] cursor-pointer"
            >
              Especial Europa Schengen
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomName('SegurosFly eSIM & VIP Pass');
                setCustomUrl('/media-segurosfly/viaje-4.mp4');
                setCustomCategory('NOTICIAS');
              }}
              className="px-3 py-1.5 bg-[#123550] hover:bg-[#F8B133] text-white hover:text-[#123550] font-bold rounded-xl border border-[#35648c] cursor-pointer"
            >
              Aeropuertos & VIP Pass
            </button>
          </div>

          {customError && <p className="text-red-300 font-bold text-[13px] my-2">{customError}</p>}

          <div className="flex justify-end gap-2.5 mt-4">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 bg-[#123550] text-white font-bold text-[13px] rounded-xl border border-[#35648c] hover:bg-[#1a496d] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#F8B133] text-[#123550] font-extrabold text-[13px] rounded-xl hover:bg-[#ffc352] inline-flex items-center gap-2 shadow cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Sintonizar Señal</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
