import React, { useState } from 'react';
import {
  Type,
  Radio,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Edit3,
  Globe,
  ShieldCheck,
  Save,
  Check,
  RotateCcw,
  BookmarkPlus,
  Upload,
} from 'lucide-react';
import { LowerThirdConfig, TickerItem } from '../types';

interface CustomPreset {
  id: string;
  name: string;
  lowerThird: LowerThirdConfig;
}

interface CharacterGeneratorProps {
  lowerThird: LowerThirdConfig;
  tickerItems?: TickerItem[];
  onUpdateLowerThird: (config: LowerThirdConfig) => void;
  onAddTickerItem: (item: TickerItem) => void;
  onToggleTickerItem: (id: string) => void;
  onRemoveTickerItem: (id: string) => void;
  onSetAllTickerItems?: (items: TickerItem[]) => void;
}

const DETERMINISTIC_SEGUROSFLY_ALERTS: Array<{
  text: string;
  category: TickerItem['category'];
}> = [
  {
    text: 'SEGUROSFLY GLOBAL: ASISTENCIA MÉDICA INTERNACIONAL 24/7 EN MÁS DE 190 PAÍSES',
    category: 'COMUNICADO',
  },
  {
    text: 'PLAN PLUS SCHENGEN: COBERTURA USD 100,000 + CERTIFICADO MIGRATORIO EUROPA',
    category: 'PUBLICIDAD',
  },
  {
    text: 'CYBER WEEK SEGUROSFLY: HASTA 70% OFF EN PLANES SMART, PLUS Y MAX • WHATSAPP +1 936 548 6775',
    category: 'PUBLICIDAD',
  },
  {
    text: 'EXPERIENCIA VIP: DATOS eSIM AL ATERRIZAR + SALAS VIP PRIORITY PASS ANTE DEMORAS',
    category: 'NOTICIA',
  },
  {
    text: 'RESPALDO INTERNACIONAL KORIS GENERAL INSURANCE & LLOYDS OF LONDON • ATENCIÓN EN ESPAÑOL',
    category: 'EVENTO',
  },
];

export const CharacterGenerator: React.FC<CharacterGeneratorProps> = ({
  lowerThird,
  tickerItems = [],
  onUpdateLowerThird,
  onAddTickerItem,
  onToggleTickerItem,
  onRemoveTickerItem,
  onSetAllTickerItems,
}) => {
  const [newTickerText, setNewTickerText] = useState('');
  const [newTickerCat, setNewTickerCat] = useState<TickerItem['category']>('NOTICIA');
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [isCreatingPreset, setIsCreatingPreset] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');

  const [customPresets, setCustomPresets] = useState<CustomPreset[]>(() => {
    try {
      const saved = localStorage.getItem('SEGUROSFLY_custom_presets_lt');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const showFeedback = (msg: string) => {
    setSaveSuccessMsg(msg);
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  const handleSaveFullConfig = () => {
    try {
      localStorage.setItem('segurosfly_current_lower_third', JSON.stringify(lowerThird));
      localStorage.setItem('segurosfly_current_ticker_items', JSON.stringify(tickerItems));
      showFeedback('Configuración de zócalos y cinta guardada');
    } catch (e) {
      console.error(e);
      showFeedback('No se pudo guardar en memoria local');
    }
  };

  const handleRestoreSavedConfig = () => {
    try {
      const savedLt = localStorage.getItem('segurosfly_current_lower_third');
      const savedTickers = localStorage.getItem('segurosfly_current_ticker_items');
      if (savedLt) {
        onUpdateLowerThird(JSON.parse(savedLt));
      }
      if (savedTickers && onSetAllTickerItems) {
        onSetAllTickerItems(JSON.parse(savedTickers));
      }
      showFeedback('Configuración restaurada con éxito');
    } catch (e) {
      console.error(e);
      showFeedback('No se pudo restaurar la configuración');
    }
  };

  const handleConfirmCustomPreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPresetName.trim();
    if (!trimmed) return;

    const newPreset: CustomPreset = {
      id: `preset-${Date.now()}`,
      name: trimmed.toUpperCase(),
      lowerThird: { ...lowerThird },
    };

    const updated = [...customPresets, newPreset];
    setCustomPresets(updated);
    try {
      localStorage.setItem('SEGUROSFLY_custom_presets_lt', JSON.stringify(updated));
      showFeedback(`Plantilla "${trimmed}" guardada`);
    } catch {
      // ignore storage quota errors
    }
    setNewPresetName('');
    setIsCreatingPreset(false);
  };

  const handleDeleteCustomPreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customPresets.filter((p) => p.id !== id);
    setCustomPresets(updated);
    try {
      localStorage.setItem('SEGUROSFLY_custom_presets_lt', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const handleAddTicker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTickerText.trim()) return;

    onAddTickerItem({
      id: `tick-${Date.now()}`,
      text: newTickerText.trim().toUpperCase(),
      category: newTickerCat,
      active: true,
    });
    setNewTickerText('');
  };

  const handleLoadSegurosFlyAlerts = () => {
    const existingTexts = new Set(tickerItems.map((t) => t.text.toUpperCase()));
    let added = 0;
    DETERMINISTIC_SEGUROSFLY_ALERTS.forEach((alert, idx) => {
      if (!existingTexts.has(alert.text.toUpperCase())) {
        onAddTickerItem({
          id: `sf-alert-${Date.now()}-${idx}`,
          text: alert.text,
          category: alert.category,
          active: true,
        });
        added++;
      }
    });
    showFeedback(
      added > 0
        ? `Se cargaron ${added} avisos oficiales SegurosFly`
        : 'Los avisos oficiales ya están activos en la cinta'
    );
  };

  const applyPresetLT = (title: string, subtitle: string, location: string) => {
    onUpdateLowerThird({
      ...lowerThird,
      enabled: true,
      title,
      subtitle,
      location,
    });
  };

  return (
    <div className="w-full bg-[#123550] border-2 border-[#254e73] rounded-2xl p-4 sm:p-6 my-4 shadow-xl select-none">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between pb-4 mb-5 border-b border-[#2a547a] gap-3">
        <div className="inline-flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#0b2236] border border-[#F8B133]/50 text-[#F8B133] shrink-0">
            <Type className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-white font-extrabold text-base sm:text-lg uppercase tracking-wide">
              Generador de Caracteres y Cinta LED (Zócalos y Cobertura)
            </h2>
            <p className="text-[13px] text-slate-200 mt-0.5">
              Control corporativo de zócalos inferiores, ofertas en vivo y ticker informativo
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {saveSuccessMsg && (
            <span className="bg-emerald-600 text-white border border-emerald-400 text-[13px] px-3 py-1.5 rounded-xl font-bold inline-flex items-center gap-1.5">
              <Check className="w-4 h-4 shrink-0" />
              <span>{saveSuccessMsg}</span>
            </span>
          )}

          <button
            type="button"
            onClick={handleRestoreSavedConfig}
            className="bg-[#0b2236] hover:bg-[#1a496d] text-white border border-[#35648c] px-3.5 py-2 rounded-xl text-[13px] sm:text-sm font-bold inline-flex items-center gap-2 transition-all cursor-pointer"
            title="Cargar la última configuración guardada de zócalos y cintillo"
          >
            <RotateCcw className="w-4 h-4 text-[#F8B133] shrink-0" />
            <span>Restaurar Guardado</span>
          </button>

          <button
            type="button"
            onClick={handleSaveFullConfig}
            className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] border border-[#F8B133] px-4 py-2 rounded-xl text-[13px] sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
            title="Guardar de forma permanente la configuración actual en el navegador"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span>Guardar Configuración</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT: LOWER THIRD EDITOR */}
        <div className="bg-[#0b2236] p-4 sm:p-5 rounded-2xl border border-[#2a547a] flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4 border-b border-[#2a547a] pb-3">
              <span className="text-[#F8B133] font-extrabold text-sm sm:text-base uppercase inline-flex items-center gap-2">
                <Edit3 className="w-4 h-4 shrink-0" />
                <span>Zócalo de Titulación y Cobertura</span>
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateLowerThird({
                      ...lowerThird,
                      maskHeight: lowerThird.maskHeight === 'compact' ? 'tall_broadcast' : 'compact',
                    })
                  }
                  className={`px-3 py-1.5 rounded-xl text-[13px] font-bold border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                    lowerThird.maskHeight !== 'compact'
                      ? 'bg-[#1b4a70] text-white border-[#F8B133]'
                      : 'bg-[#123550] text-slate-200 border-[#35648c]'
                  }`}
                  title="Activar cobertura amplia para proteger zócalos de señales externas"
                >
                  <ShieldCheck className="w-4 h-4 text-[#F8B133] shrink-0" />
                  <span>
                    {lowerThird.maskHeight !== 'compact' ? 'Cinta Alta (100%)' : 'Cinta Compacta'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateLowerThird({ ...lowerThird, enabled: !lowerThird.enabled })
                  }
                  className={`px-3.5 py-1.5 rounded-xl text-[13px] font-extrabold border transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                    lowerThird.enabled
                      ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                      : 'bg-[#123550] text-slate-200 border-[#35648c]'
                  }`}
                >
                  {lowerThird.enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  <span>{lowerThird.enabled ? 'Al Aire (ON)' : 'Oculto (OFF)'}</span>
                </button>
              </div>
            </div>

            {/* Inputs */}
            <div className="space-y-3.5 text-sm">
              <div>
                <label className="text-slate-100 font-bold text-[13px] block mb-1.5">
                  Ubicación / Badge Superior:
                </label>
                <input
                  type="text"
                  value={lowerThird.location}
                  onChange={(e) =>
                    onUpdateLowerThird({ ...lowerThird, location: e.target.value })
                  }
                  placeholder="Ej: COBERTURA +190 PAÍSES • segurosfly.com"
                  className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-semibold px-3.5 py-2.5 rounded-xl outline-none text-sm"
                />
              </div>

              <div>
                <label className="text-slate-100 font-bold text-[13px] block mb-1.5">
                  Título Principal / Plan o Programa:
                </label>
                <input
                  type="text"
                  value={lowerThird.title}
                  onChange={(e) =>
                    onUpdateLowerThird({ ...lowerThird, title: e.target.value })
                  }
                  placeholder="Ej: PLAN PLUS SCHENGEN // COBERTURA USD 100K"
                  className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-bold px-3.5 py-2.5 rounded-xl outline-none text-sm"
                />
              </div>

              <div>
                <label className="text-slate-100 font-bold text-[13px] block mb-1.5">
                  Subtítulo / Cobertura o Beneficios:
                </label>
                <input
                  type="text"
                  value={lowerThird.subtitle}
                  onChange={(e) =>
                    onUpdateLowerThird({ ...lowerThird, subtitle: e.target.value })
                  }
                  placeholder="Ej: ASISTENCIA MÉDICA 24/7 + SALAS VIP + eSIM"
                  className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-semibold px-3.5 py-2.5 rounded-xl outline-none text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-[#F8B133] font-bold text-[13px] block mb-1.5">
                    Precio / Oferta (Opcional):
                  </label>
                  <input
                    type="text"
                    value={lowerThird.priceTag || ''}
                    onChange={(e) =>
                      onUpdateLowerThird({ ...lowerThird, priceTag: e.target.value })
                    }
                    placeholder="Ej: Desde $0.99/día"
                    className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-bold px-3.5 py-2.5 rounded-xl outline-none text-sm"
                  />
                </div>

                <div>
                  <label className="text-[#F8B133] font-bold text-[13px] block mb-1.5">
                    WhatsApp para Banner:
                  </label>
                  <input
                    type="text"
                    value={lowerThird.whatsapp || ''}
                    onChange={(e) =>
                      onUpdateLowerThird({ ...lowerThird, whatsapp: e.target.value })
                    }
                    placeholder="Ej: +1 936 548 6775"
                    className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-semibold px-3.5 py-2.5 rounded-xl outline-none text-sm"
                  />
                </div>
              </div>

              {/* Direct Photo Upload */}
              <div className="p-3 bg-[#123550] rounded-xl border border-[#35648c]">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[13px] text-white font-bold">
                    Imagen de la Promoción en Cinta:
                  </span>
                  {lowerThird.imageUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdateLowerThird({ ...lowerThird, imageUrl: undefined })}
                      className="text-[13px] text-[#F8B133] hover:underline font-bold cursor-pointer"
                    >
                      Quitar imagen
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap sm:flex-nowrap gap-2">
                  <label className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] px-3.5 py-2 rounded-xl text-[13px] font-extrabold cursor-pointer inline-flex items-center gap-2 shrink-0">
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>Subir Imagen</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            if (event.target?.result) {
                              onUpdateLowerThird({
                                ...lowerThird,
                                imageUrl: String(event.target.result),
                                enabled: true,
                              });
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={lowerThird.imageUrl || ''}
                    onChange={(e) =>
                      onUpdateLowerThird({ ...lowerThird, imageUrl: e.target.value })
                    }
                    placeholder="O pega URL de imagen..."
                    className="flex-1 bg-white border border-slate-300 text-[#123550] font-medium px-3 py-2 rounded-xl text-[13px] outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Quick Presets & Custom Presets */}
            <div className="mt-4 pt-4 border-t border-[#2a547a]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span className="text-[13px] text-[#F8B133] font-extrabold uppercase">
                  Plantillas Rápidas de Cobertura:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setNewPresetName(lowerThird.title || 'Mi Plantilla');
                    setIsCreatingPreset((prev) => !prev);
                  }}
                  className="text-[13px] bg-[#123550] hover:bg-[#1a496d] text-white px-3 py-1.5 rounded-xl border border-[#35648c] inline-flex items-center gap-1.5 font-bold cursor-pointer"
                  title="Guardar el texto actual como una nueva plantilla personalizada"
                >
                  <BookmarkPlus className="w-4 h-4 text-[#F8B133] shrink-0" />
                  <span>Guardar como Plantilla</span>
                </button>
              </div>

              {isCreatingPreset && (
                <form
                  onSubmit={handleConfirmCustomPreset}
                  className="mb-3 p-3 bg-[#123550] border border-[#F8B133]/70 rounded-xl flex flex-wrap items-center gap-2"
                >
                  <input
                    type="text"
                    value={newPresetName}
                    onChange={(e) => setNewPresetName(e.target.value)}
                    placeholder="Nombre de la plantilla..."
                    className="flex-1 bg-white text-[#123550] font-semibold px-3 py-2 rounded-xl text-[13px] outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-[#F8B133] text-[#123550] font-extrabold rounded-xl text-[13px] cursor-pointer"
                  >
                    Guardar
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreatingPreset(false)}
                    className="px-3 py-2 bg-[#0b2236] text-white rounded-xl text-[13px] font-bold cursor-pointer"
                  >
                    Cancelar
                  </button>
                </form>
              )}

              {customPresets.length > 0 && (
                <div className="mb-3 p-2.5 bg-[#123550] rounded-xl border border-[#35648c]">
                  <span className="text-[13px] text-[#F8B133] font-extrabold block mb-2 uppercase">
                    Mis Plantillas Guardadas:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {customPresets.map((cp) => (
                      <div
                        key={cp.id}
                        onClick={() => onUpdateLowerThird({ ...cp.lowerThird, enabled: true })}
                        className="px-3 py-1.5 bg-[#0b2236] hover:bg-[#1a496d] text-white text-[13px] rounded-xl border border-[#35648c] inline-flex items-center gap-2 cursor-pointer transition-all"
                      >
                        <span className="font-bold">{cp.name}</span>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteCustomPreset(cp.id, e)}
                          className="text-slate-300 hover:text-red-400 p-0.5 rounded cursor-pointer"
                          title="Eliminar plantilla"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    applyPresetLT(
                      'PLAN SMART // DESDE USD $0.99/DÍA',
                      'ASISTENCIA MÉDICA INTERNACIONAL EN +190 PAÍSES',
                      'SEGUROSFLY // COBERTURA GLOBAL'
                    )
                  }
                  className="px-3 py-2 bg-[#123550] hover:bg-[#F8B133] text-white hover:text-[#123550] border border-[#35648c] text-[13px] font-extrabold rounded-xl transition-all cursor-pointer"
                >
                  Plan Smart · $0.99/día
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPresetLT(
                      'PLAN PLUS // SCHENGEN USD 100K',
                      'CERTIFICADO MIGRATORIO EUROPA + SALAS VIP PRIORITY PASS',
                      'SEGUROSFLY EUROPA // SCHENGEN'
                    )
                  }
                  className="px-3 py-2 bg-[#123550] hover:bg-[#F8B133] text-white hover:text-[#123550] border border-[#35648c] text-[13px] font-extrabold rounded-xl transition-all cursor-pointer"
                >
                  Plan Plus · Schengen 100K
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPresetLT(
                      'PLAN MAX // COBERTURA USD 200K',
                      'HOSPITALIZACIÓN, REPATRIACIÓN Y EQUIPAJES PROTEGIDOS',
                      'SEGUROSFLY // PROTECCIÓN TOTAL'
                    )
                  }
                  className="px-3 py-2 bg-[#123550] hover:bg-[#F8B133] text-white hover:text-[#123550] border border-[#35648c] text-[13px] font-extrabold rounded-xl transition-all cursor-pointer"
                >
                  Plan Max · USD 200K
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPresetLT(
                      'BENEFICIOS VIP // PRIORITY PASS Y eSIM',
                      'DATOS MÓVILES AL ATERRIZAR + SALA VIP POR DEMORA DE VUELO',
                      'EXPERIENCIA VIP SEGUROSFLY'
                    )
                  }
                  className="px-3 py-2 bg-[#123550] hover:bg-[#F8B133] text-white hover:text-[#123550] border border-[#35648c] text-[13px] font-extrabold rounded-xl transition-all cursor-pointer"
                >
                  Salas VIP + eSIM de Viaje
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPresetLT(
                      'RESPALDO LLOYDS OF LONDON Y AIRHELP',
                      'PÓLIZAS RESPALDADAS POR KORIS GENERAL INSURANCE',
                      'GARANTÍA INTERNACIONAL SEGUROSFLY'
                    )
                  }
                  className="px-3 py-2 bg-[#123550] hover:bg-[#F8B133] text-white hover:text-[#123550] border border-[#35648c] text-[13px] font-extrabold rounded-xl transition-all cursor-pointer"
                >
                  Respaldo Lloyds y AirHelp
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPresetLT(
                      'VIAJA CON TU MASCOTA // ASISTENCIA VET',
                      'CUIDADO VETERINARIO INTERNACIONAL PARA PERROS Y GATOS',
                      'SEGUROSFLY PETS // RUTA SEGURA'
                    )
                  }
                  className="px-3 py-2 bg-[#123550] hover:bg-[#F8B133] text-white hover:text-[#123550] border border-[#35648c] text-[13px] font-extrabold rounded-xl transition-all cursor-pointer"
                >
                  Asistencia para Mascotas
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPresetLT(
                      'ADULTO MAYOR Y FAMILIA EN RUTA',
                      'ATENCIÓN MÉDICA ESPECIALIZADA 24/7 EN ESPAÑOL',
                      'SEGUROSFLY // TRANQUILIDAD FAMILIAR'
                    )
                  }
                  className="px-3 py-2 bg-[#123550] hover:bg-[#F8B133] text-white hover:text-[#123550] border border-[#35648c] text-[13px] font-extrabold rounded-xl transition-all cursor-pointer"
                >
                  Familia y Adulto Mayor
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPresetLT(
                      'CYBER WEEK SEGUROSFLY // HASTA 70% OFF',
                      'COTIZA POR WHATSAPP AL +1 936 548 6775',
                      'PROMOCIÓN OFICIAL SEGUROSFLY'
                    )
                  }
                  className="px-3 py-2 bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] border border-[#F8B133] text-[13px] font-extrabold rounded-xl transition-all cursor-pointer"
                >
                  Cyber Week 70% OFF
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: SCROLLING TICKER TAPE EDITOR */}
        <div className="bg-[#0b2236] p-4 sm:p-5 rounded-2xl border border-[#2a547a] flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between mb-4 border-b border-[#2a547a] pb-3 gap-2.5">
              <div className="inline-flex items-center gap-2">
                <Radio className="w-5 h-5 text-[#F8B133] animate-pulse shrink-0" />
                <span className="text-white font-extrabold text-sm sm:text-base uppercase">
                  Cinta Ticker Inferior
                </span>
                <span className="bg-emerald-600 text-white text-[13px] px-2.5 py-0.5 rounded-xl font-bold">
                  100% Autónomo
                </span>
              </div>

              <button
                type="button"
                onClick={handleLoadSegurosFlyAlerts}
                className="bg-[#123550] hover:bg-[#1a496d] text-white border border-[#F8B133]/70 px-3.5 py-2 text-[13px] font-bold rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
                title="Agregar los avisos oficiales predefinidos de SegurosFly a la cinta"
              >
                <Globe className="w-4 h-4 text-[#F8B133] shrink-0" />
                <span>Cargar Avisos SegurosFly</span>
              </button>
            </div>

            {/* Add New Ticker Text */}
            <form onSubmit={handleAddTicker} className="mb-4">
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={newTickerCat}
                  onChange={(e) => setNewTickerCat(e.target.value as TickerItem['category'])}
                  className="bg-white border border-slate-300 text-[#123550] font-bold text-sm px-3 py-2.5 rounded-xl outline-none"
                >
                  <option value="NOTICIA">NOTICIA</option>
                  <option value="PUBLICIDAD">PUBLICIDAD</option>
                  <option value="COMUNICADO">COMUNICADO</option>
                  <option value="EVENTO">EVENTO</option>
                </select>

                <input
                  type="text"
                  placeholder="Escribe un aviso oficial o promoción..."
                  value={newTickerText}
                  onChange={(e) => setNewTickerText(e.target.value)}
                  className="flex-1 bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-semibold px-3.5 py-2.5 text-sm rounded-xl outline-none"
                />

                <button
                  type="submit"
                  className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] px-4 py-2.5 text-sm font-extrabold rounded-xl inline-flex items-center justify-center gap-1.5 shadow cursor-pointer"
                  title="Agregar aviso a la cinta"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Agregar</span>
                </button>
              </div>
            </form>

            {/* List of active tickers */}
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {tickerItems.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 text-[13px] ${
                    item.active
                      ? 'bg-[#123550] border-[#35648c] text-white'
                      : 'bg-[#081a2a] border-[#1f4263] text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`text-[13px] px-2.5 py-0.5 rounded-xl font-extrabold shrink-0 ${
                        item.category === 'PUBLICIDAD'
                          ? 'bg-[#F8B133] text-[#123550]'
                          : item.category === 'NOTICIA'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-red-600 text-white'
                      }`}
                    >
                      {item.category}
                    </span>
                    <span className="truncate font-semibold">{item.text}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleTickerItem(item.id)}
                      className={`p-2 rounded-xl border cursor-pointer transition-all ${
                        item.active
                          ? 'bg-emerald-600 text-white border-emerald-400'
                          : 'bg-[#0b2236] text-slate-300 border-[#2a547a] hover:text-white'
                      }`}
                      title={item.active ? 'Pausar en cinta' : 'Activar en cinta'}
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveTickerItem(item.id)}
                      className="p-2 rounded-xl bg-[#0b2236] text-red-400 hover:bg-red-600 hover:text-white border border-[#2a547a] cursor-pointer transition-all"
                      title="Eliminar aviso"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
