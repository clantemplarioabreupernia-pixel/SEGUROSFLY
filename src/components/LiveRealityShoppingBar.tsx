import React, { useState, useEffect, useRef } from 'react';
import {
  ShoppingBag,
  Sparkles,
  Tag,
  Send,
  CheckCircle2,
  MessageCircle,
  Smartphone,
  MoreVertical,
  Trash2,
  Edit,
  Plus,
  Image as ImageIcon,
  X,
  Upload,
  Flame,
  Zap,
  MapPin,
  FolderOpen,
  ExternalLink,
} from 'lucide-react';
import { LowerThirdConfig, TravelPlanOffer } from '../types';
import { spawnSegurosFlyParticles } from '../utils/canvasRenderer';

export const INITIAL_SEGUROSFLY_PLANS: TravelPlanOffer[] = [
  {
    id: 'sf-plan-smart',
    name: 'PLAN SMART · COBERTURA HASTA USD 60,000',
    price: 'DESDE $0.99/DÍA · 70% OFF',
    description:
      'Asistencia médica en red privada internacional • Cobertura de equipaje y repatriación • Atención en español 24/7',
    storeLocation: 'Koris General Insurance & Lloyds of London',
    badge: 'OFERTA',
    stock: 99,
    imageUrl: '',
    whatsapp: '+1 936 548 6775',
    catalogUrl: 'https://wa.me/19365486775',
  },
  {
    id: 'sf-plan-plus',
    name: 'PLAN PLUS (RECOMENDADO) · COBERTURA USD 100,000',
    price: 'eSIM + SALAS VIP + AIRHELP',
    description:
      'Certificado migratorio Europa Schengen • eSIM incluida para conectividad inmediata • Salas VIP Priority Pass ante demoras',
    storeLocation: 'Cobertura en +190 Países • segurosfly.com',
    badge: 'EXCLUSIVO',
    stock: 99,
    imageUrl: '',
    whatsapp: '+1 936 548 6775',
    catalogUrl: 'https://wa.me/19365486775',
  },
  {
    id: 'sf-plan-max',
    name: 'PLAN MAX · COBERTURA TOTAL USD 200,000',
    price: 'MÁXIMA TRANQUILIDAD',
    description:
      'La mayor cobertura médica internacional • Hospitalización sin deducibles • eSIM, Salas VIP y Cancelación de viaje incluida',
    storeLocation: 'Respaldo Total 24/7 • Atención +1 936 548 6775',
    badge: 'TENDENCIA',
    stock: 99,
    imageUrl: '',
    whatsapp: '+1 936 548 6775',
    catalogUrl: 'https://wa.me/19365486775',
  },
];

interface LiveRealityShoppingBarProps {
  onPutProductOnAir: (
    title: string,
    subtitle: string,
    location: string,
    extra?: {
      imageUrl?: string;
      priceTag?: string;
      whatsapp?: string;
      catalogUrl?: string;
      productBadge?: string;
    }
  ) => void;
  onSetSoldOutOnAir: (productName: string) => void;
  onSendCustomLiveMessage: (message: string) => void;
  lowerThird: LowerThirdConfig;
}

export const LiveRealityShoppingBar: React.FC<LiveRealityShoppingBarProps> = ({
  onPutProductOnAir,
  onSetSoldOutOnAir,
  onSendCustomLiveMessage,
}) => {
  const [catalog, setCatalog] = useState<TravelPlanOffer[]>(() => {
    try {
      const saved = localStorage.getItem('SEGUROSFLY_planes_viaje_catalog_v4');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((item: TravelPlanOffer) => ({
            ...item,
            badge:
              (item.badge as string) === 'ÚLTIMAS PIEZAS'
                ? 'ÚLTIMOS CUPOS'
                : item.badge,
            storeLocation:
              typeof item.storeLocation === 'string'
                ? item.storeLocation.replace(/Emergencias\s+\+1\s+95\d\s+\d+\s+\d+/i, 'Atención +1 936 548 6775')
                : item.storeLocation,
          }));
        }
      }
      return INITIAL_SEGUROSFLY_PLANS;
    } catch {
      return INITIAL_SEGUROSFLY_PLANS;
    }
  });

  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [customMsg, setCustomMsg] = useState('');
  const [globalWhatsapp, setGlobalWhatsapp] = useState('+1 936 548 6775');
  const [isEditingWhatsapp, setIsEditingWhatsapp] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<TravelPlanOffer | null>(null);
  const [formData, setFormData] = useState<Partial<TravelPlanOffer>>({
    name: '',
    price: '$0.99/día',
    description: '',
    storeLocation: 'Cobertura +190 Países • segurosfly.com',
    badge: 'EXCLUSIVO',
    imageUrl: '',
    whatsapp: '+1 936 548 6775',
    catalogUrl: 'https://wa.me/19365486775',
  });

  const directFileInputRef = useRef<HTMLInputElement>(null);
  const formFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem('SEGUROSFLY_planes_viaje_catalog_v4', JSON.stringify(catalog));
    } catch (e) {
      console.error(e);
    }
  }, [catalog]);

  const [liveComments] = useState<
    Array<{ user: string; text: string; network: string }>
  >([
    {
      user: 'Carlos M. (Madrid)',
      text: 'Excelente cobertura del Plan Plus Schengen, recibí mi certificado en 2 minutos.',
      network: 'WHATSAPP',
    },
    {
      user: 'Laura P. (Miami)',
      text: '¿La eSIM internacional se activa apenas aterrizamos en Estados Unidos?',
      network: 'INSTAGRAM',
    },
    {
      user: 'Sofía R. (Cancún)',
      text: 'Viajo con mi perro la próxima semana, quiero cotizar asistencia veterinaria.',
      network: 'FACEBOOK',
    },
  ]);

  const handleLaunchProduct = (p: TravelPlanOffer) => {
    setActiveProductId(p.id);
    spawnSegurosFlyParticles(10);
    onPutProductOnAir(
      p.name,
      `${p.description} • EMISIÓN DIGITAL INMEDIATA`,
      p.storeLocation.toUpperCase(),
      {
        imageUrl: p.imageUrl,
        priceTag: p.price,
        whatsapp: p.whatsapp || globalWhatsapp,
        catalogUrl: p.catalogUrl || 'https://wa.me/19365486775',
        productBadge: p.badge,
      }
    );
  };

  const handleSoldOut = (p: TravelPlanOffer) => {
    spawnSegurosFlyParticles(6);
    onSetSoldOutOnAir(p.name);
  };

  const handleDeleteProduct = (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    setCatalog((prev) => prev.filter((item) => item.id !== id));
    if (activeProductId === id) setActiveProductId(null);
    setConfirmDeleteId(null);
    setOpenMenuId(null);
  };

  const handleOpenEdit = (p: TravelPlanOffer) => {
    setEditingProduct(p);
    setFormData({ ...p });
    setIsModalOpen(true);
    setOpenMenuId(null);
  };

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      price: 'DESDE $0.99/DÍA',
      description: '',
      storeLocation: 'Cobertura +190 Países • segurosfly.com',
      badge: 'EXCLUSIVO',
      imageUrl: '',
      whatsapp: globalWhatsapp,
      catalogUrl: 'https://wa.me/19365486775',
    });
    setIsModalOpen(true);
  };

  const handleDirectPhotoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const imageResult = String(event.target.result);
        const fileNameClean = file.name.replace(/\.[^/.]+$/, '').toUpperCase();

        setEditingProduct(null);
        setFormData({
          name: fileNameClean || 'PROMOCIÓN OFICIAL SEGUROSFLY',
          price: 'HASTA 70% OFF',
          description: 'Asistencia internacional al viajero 24/7 en +190 países',
          storeLocation: 'Cobertura +190 Países • segurosfly.com',
          badge: 'OFERTA',
          imageUrl: imageResult,
          whatsapp: globalWhatsapp,
          catalogUrl: 'https://wa.me/19365486775',
        });
        setIsModalOpen(true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveForm = (e: React.FormEvent, putDirectlyOnAir = false) => {
    e.preventDefault();
    if (!formData.name?.trim()) return;

    let targetProduct: TravelPlanOffer;

    if (editingProduct) {
      targetProduct = {
        ...editingProduct,
        ...formData,
        name: formData.name.trim().toUpperCase(),
      } as TravelPlanOffer;

      setCatalog((prev) =>
        prev.map((item) => (item.id === editingProduct.id ? targetProduct : item))
      );
    } else {
      targetProduct = {
        id: `prod-${Date.now()}`,
        name: formData.name.trim().toUpperCase(),
        price: formData.price || 'COTIZACIÓN INMEDIATA',
        description:
          formData.description || 'Asistencia internacional al viajero con respaldo 24/7',
        storeLocation: formData.storeLocation || 'Cobertura +190 Países • segurosfly.com',
        badge: (formData.badge as TravelPlanOffer['badge']) || 'EXCLUSIVO',
        imageUrl: formData.imageUrl || '',
        whatsapp: formData.whatsapp || globalWhatsapp,
        catalogUrl: formData.catalogUrl || 'https://wa.me/19365486775',
      };
      setCatalog((prev) => [targetProduct, ...prev]);
    }

    if (putDirectlyOnAir) {
      handleLaunchProduct(targetProduct);
    }

    setIsModalOpen(false);
  };

  const handleFormFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setFormData((prev) => ({ ...prev, imageUrl: String(event.target?.result) }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProjectCommentOnAir = (c: { user: string; text: string }) => {
    spawnSegurosFlyParticles(10);
    onSendCustomLiveMessage(`${c.user}: "${c.text}" • EN VIVO`);
  };

  return (
    <div className="w-full bg-[#123550] border-2 border-[#254e73] rounded-2xl p-4 sm:p-6 my-3 shadow-xl select-none">
      <input
        type="file"
        ref={directFileInputRef}
        onChange={handleDirectPhotoPick}
        accept="image/*"
        className="hidden"
      />

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between pb-4 mb-4 border-b border-[#2a547a] gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#F8B133] flex items-center justify-center shadow-md shrink-0">
            <ShoppingBag className="w-5 h-5 text-[#123550]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-white font-extrabold text-base sm:text-lg uppercase tracking-wide">
                Vitrina Comercial SegurosFly
              </h2>
              <span className="bg-[#0b2236] text-[#F8B133] border border-[#F8B133]/50 text-[13px] font-bold px-2.5 py-0.5 rounded-xl">
                Planes y Coberturas en Vivo
              </span>
            </div>
            <p className="text-slate-200 text-[13px] mt-0.5">
              Promociones oficiales, asistencia internacional y beneficios VIP de SegurosFly
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="bg-[#0b2236] border border-[#35648c] px-3 py-2 rounded-xl inline-flex items-center gap-2 text-[13px]">
            <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-slate-200 font-bold">WhatsApp:</span>
            {isEditingWhatsapp ? (
              <input
                type="text"
                value={globalWhatsapp}
                onChange={(e) => setGlobalWhatsapp(e.target.value)}
                onBlur={() => setIsEditingWhatsapp(false)}
                className="bg-white text-[#123550] font-bold px-2 py-0.5 rounded-lg border border-[#F8B133] text-[13px] w-36 outline-none"
                autoFocus
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingWhatsapp(true)}
                className="text-[#F8B133] font-extrabold hover:underline cursor-pointer"
                title="Clic para editar el número mostrado en zócalos"
              >
                {globalWhatsapp}
              </button>
            )}
            <a
              href="https://wa.me/19365486775"
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1 inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 rounded-lg font-bold transition-all"
              title="Abrir chat oficial de SegurosFly en WhatsApp"
            >
              <span>Abrir</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => directFileInputRef.current?.click()}
            className="bg-[#0b2236] hover:bg-[#1a496d] text-white font-bold px-3.5 py-2 rounded-xl text-[13px] sm:text-sm inline-flex items-center gap-2 border border-[#35648c] transition-all cursor-pointer"
            title="Seleccionar una imagen para configurar una promoción en la cinta"
          >
            <Upload className="w-4 h-4 text-[#F8B133] shrink-0" />
            <span>Subir Banner</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold px-4 py-2 rounded-xl text-[13px] sm:text-sm inline-flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Crear Publicidad</span>
          </button>
        </div>
      </div>

      {/* QUICK BANNER UPLOAD ZONE */}
      <div
        onClick={() => directFileInputRef.current?.click()}
        className="w-full bg-[#0b2236] hover:bg-[#0f2c45] border-2 border-dashed border-[#35648c] hover:border-[#F8B133] rounded-xl p-3.5 mb-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#123550] border border-[#F8B133]/60 flex items-center justify-center text-[#F8B133] shrink-0">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="text-white font-extrabold text-sm uppercase">
                Subir Promoción SegurosFly
              </span>
              <span className="bg-[#F8B133] text-[#123550] text-[13px] px-2.5 py-0.5 rounded-xl font-extrabold">
                Creación Instantánea
              </span>
            </div>
            <p className="text-slate-200 text-[13px] mt-0.5">
              Selecciona una imagen desde tu dispositivo para proyectarla en la cinta inferior al aire.
            </p>
          </div>
        </div>

        <span className="bg-[#123550] group-hover:bg-[#F8B133] text-white group-hover:text-[#123550] border border-[#35648c] px-3.5 py-2 rounded-xl text-[13px] font-extrabold uppercase inline-flex items-center gap-2 transition-all">
          <FolderOpen className="w-4 h-4 shrink-0" />
          <span>Buscar Archivo</span>
        </span>
      </div>

      {/* SHOWROOM GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* COL 1 & 2: PRODUCT CARDS LIST */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#F8B133] text-sm font-extrabold uppercase inline-flex items-center gap-2">
              <Tag className="w-4 h-4 shrink-0" />
              <span>Vitrina Oficial SegurosFly ({catalog.length} activas)</span>
            </span>
            <span className="text-[13px] text-slate-200">
              Usa el menú <strong className="text-white">(⋮)</strong> para editar o eliminar
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
            {catalog.map((p) => {
              const isSelected = activeProductId === p.id;
              const isMenuOpen = openMenuId === p.id;

              return (
                <div
                  key={p.id}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-3 relative ${
                    isSelected
                      ? 'bg-[#1b4a70] border-[#F8B133] shadow-lg'
                      : 'bg-[#0b2236] border-[#2a547a] hover:border-[#F8B133]/70'
                  }`}
                >
                  {/* Top Bar */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[13px] px-2.5 py-0.5 rounded-xl font-extrabold bg-[#F8B133] text-[#123550]">
                        {p.badge}
                      </span>
                      <span className="text-white font-extrabold text-[13px] bg-emerald-600 px-2.5 py-0.5 rounded-xl">
                        {p.price}
                      </span>
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteId(null);
                          setOpenMenuId(isMenuOpen ? null : p.id);
                        }}
                        className="p-2 text-white bg-[#123550] hover:bg-[#1a496d] rounded-xl border border-[#35648c] transition-colors cursor-pointer"
                        title="Opciones de promoción"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {isMenuOpen && (
                        <div
                          className="absolute right-0 top-10 w-52 bg-[#123550] border-2 border-[#F8B133] rounded-xl shadow-2xl z-40 py-1.5 text-[13px]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              handleLaunchProduct(p);
                              setOpenMenuId(null);
                            }}
                            className="w-full text-left px-3 py-2 hover:bg-[#1a496d] text-white inline-flex items-center gap-2 font-bold cursor-pointer"
                          >
                            <Sparkles className="w-4 h-4 text-[#F8B133] shrink-0" />
                            <span>Poner al Aire</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEdit(p)}
                            className="w-full text-left px-3 py-2 hover:bg-[#1a496d] text-white inline-flex items-center gap-2 font-bold cursor-pointer"
                          >
                            <Edit className="w-4 h-4 text-[#F8B133] shrink-0" />
                            <span>Editar Publicidad</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              handleSoldOut(p);
                              setOpenMenuId(null);
                            }}
                            className="w-full text-left px-3 py-2 hover:bg-[#1a496d] text-white inline-flex items-center gap-2 font-bold cursor-pointer"
                          >
                            <Flame className="w-4 h-4 text-[#F8B133] shrink-0" />
                            <span>Últimos Cupos</span>
                          </button>

                          <div className="border-t border-[#2a547a] my-1" />

                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            className="w-full text-left px-3 py-2 hover:bg-red-600 text-red-300 hover:text-white inline-flex items-center gap-2 font-bold cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4 shrink-0" />
                            <span>
                              {confirmDeleteId === p.id ? 'Confirmar Eliminar' : 'Eliminar Anuncio'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Product Body */}
                  <div className="flex gap-3">
                    {p.imageUrl ? (
                      <div className="w-16 h-16 rounded-xl overflow-hidden border border-[#F8B133]/60 shrink-0 bg-[#071624]">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-xl border border-[#35648c] bg-[#123550] flex items-center justify-center shrink-0 text-[#F8B133]">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <h3 className="text-white font-extrabold text-sm leading-snug line-clamp-2 mb-1">
                        {p.name}
                      </h3>
                      <p className="text-slate-200 text-[13px] line-clamp-2 leading-snug mb-1.5">
                        {p.description}
                      </p>
                      <div className="inline-flex items-center gap-1.5 text-[13px] text-[#F8B133] font-bold truncate max-w-full">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{p.storeLocation}</span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Buttons */}
                  <div className="flex items-center gap-2 pt-2.5 border-t border-[#2a547a]">
                    <button
                      type="button"
                      onClick={() => handleLaunchProduct(p)}
                      className={`flex-1 py-2 px-3 rounded-xl font-extrabold text-[13px] inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#F8B133] text-[#123550] shadow-md'
                          : 'bg-[#123550] hover:bg-[#1a496d] text-white border border-[#35648c]'
                      }`}
                    >
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>{isSelected ? 'Al Aire en Cinta' : 'Poner al Aire'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSoldOut(p)}
                      className="py-2 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-[13px] cursor-pointer"
                      title="Mostrar alerta de últimos cupos disponibles"
                    >
                      Últimos Cupos
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* COL 3: LIVE AUDIENCE INTERACTION */}
        <div className="bg-[#0b2236] p-4 rounded-2xl border border-[#2a547a] flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between border-b border-[#2a547a] pb-2.5 mb-3">
              <span className="text-sm font-extrabold text-[#F8B133] uppercase inline-flex items-center gap-2">
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Consultas de Viajeros</span>
              </span>
              <span className="text-[13px] text-slate-200 font-semibold">Canales Oficiales</span>
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {liveComments.map((c, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[#123550] border border-[#35648c] hover:border-[#F8B133] transition-all text-[13px]"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-extrabold text-[#F8B133] inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span>{c.user}</span>
                    </span>
                    <span className="text-slate-200 text-[13px] font-semibold">{c.network}</span>
                  </div>
                  <p className="text-white text-[13px] mb-2 leading-snug">"{c.text}"</p>
                  <button
                    type="button"
                    onClick={() => handleProjectCommentOnAir(c)}
                    className="w-full py-1.5 bg-[#0b2236] hover:bg-[#F8B133] text-white hover:text-[#123550] text-[13px] font-bold rounded-xl inline-flex items-center justify-center gap-1.5 border border-[#35648c] transition-all cursor-pointer"
                  >
                    <span>Mostrar en Cinta</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Custom Message */}
          <div className="pt-3 border-t border-[#2a547a]">
            <label className="text-[13px] text-[#F8B133] font-bold block mb-1.5">
              Enviar mensaje directo a la cinta:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ej: Emisión digital inmediata +190 países"
                value={customMsg}
                onChange={(e) => setCustomMsg(e.target.value)}
                className="flex-1 bg-white border border-slate-300 text-[#123550] font-semibold px-3 py-2 text-sm rounded-xl outline-none focus:border-[#F8B133]"
              />
              <button
                type="button"
                onClick={() => {
                  if (customMsg.trim()) {
                    onSendCustomLiveMessage(customMsg.trim());
                    setCustomMsg('');
                  }
                }}
                className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] px-3.5 py-2 text-sm font-extrabold rounded-xl inline-flex items-center justify-center cursor-pointer"
                title="Enviar mensaje a la cinta"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: CREATE / EDIT BANNER AD */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#123550] border-2 border-[#F8B133] rounded-2xl p-5 sm:p-6 shadow-2xl text-left relative max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#2a547a] mb-4">
              <div className="flex items-center gap-3">
                <Tag className="w-5 h-5 text-[#F8B133] shrink-0" />
                <div>
                  <h3 className="text-white font-extrabold text-base sm:text-lg uppercase">
                    {editingProduct
                      ? 'Editar Publicidad de Banner'
                      : 'Crear Publicidad para la Cinta'}
                  </h3>
                  <span className="text-[13px] text-slate-200">
                    Se proyectará con imagen, precio, WhatsApp y código QR en vivo
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-white hover:bg-[#0b2236] p-2 rounded-xl border border-[#35648c] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => handleSaveForm(e, false)} className="space-y-4 text-sm">
              <div>
                <label className="text-white font-bold block mb-1.5 text-[13px]">
                  Título de la Promoción / Plan:
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ej: CYBER WEEK 70% OFF / PLAN PLUS SCHENGEN"
                  className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-bold px-3.5 py-2.5 rounded-xl outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[#F8B133] font-bold block mb-1.5 text-[13px]">
                    Precio / Tarifa:
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="Ej: Desde $0.99/día"
                    className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-bold px-3.5 py-2.5 rounded-xl outline-none"
                  />
                </div>

                <div>
                  <label className="text-white font-bold block mb-1.5 text-[13px]">
                    Etiqueta / Badge:
                  </label>
                  <select
                    value={formData.badge}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        badge: e.target.value as TravelPlanOffer['badge'],
                      })
                    }
                    className="w-full bg-white border border-slate-300 text-[#123550] font-bold px-3.5 py-2.5 rounded-xl outline-none"
                  >
                    <option value="EXCLUSIVO">EXCLUSIVO</option>
                    <option value="OFERTA">OFERTA</option>
                    <option value="TENDENCIA">TENDENCIA</option>
                    <option value="ÚLTIMOS CUPOS">ÚLTIMOS CUPOS</option>
                  </select>
                </div>
              </div>

              <div className="p-3.5 bg-[#0b2236] rounded-xl border border-[#2a547a]">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-white font-bold text-[13px]">
                    Imagen de la Promoción (Archivo o URL):
                  </label>
                  {formData.imageUrl && (
                    <span className="text-emerald-400 text-[13px] font-bold">Imagen cargada</span>
                  )}
                </div>

                <div className="flex flex-wrap sm:flex-nowrap gap-2">
                  <input
                    type="file"
                    ref={formFileInputRef}
                    onChange={handleFormFileUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => formFileInputRef.current?.click()}
                    className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] px-3.5 py-2 rounded-xl font-extrabold inline-flex items-center gap-2 shrink-0 cursor-pointer text-[13px]"
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>Subir Imagen</span>
                  </button>

                  <input
                    type="text"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="O pega enlace https://..."
                    className="flex-1 bg-white border border-slate-300 text-[#123550] font-medium px-3 py-2 rounded-xl outline-none text-[13px]"
                  />
                </div>

                {formData.imageUrl && (
                  <div className="mt-3 flex items-center gap-3 p-2.5 bg-[#123550] rounded-xl border border-[#35648c]">
                    <img
                      src={formData.imageUrl}
                      alt="Vista previa"
                      className="w-16 h-16 object-cover rounded-xl border border-[#F8B133]"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <span className="text-emerald-300 font-bold text-[13px] block">
                        Vista previa lista para emisión
                      </span>
                      <span className="text-[13px] text-slate-200">
                        Se mostrará en alta definición en la cinta al aire.
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="text-white font-bold block mb-1.5 text-[13px]">
                  Descripción de la Promoción:
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ej: Asistencia médica 24/7 + Salas VIP + eSIM internacional"
                  className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-semibold px-3.5 py-2.5 rounded-xl outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[#F8B133] font-bold block mb-1.5 text-[13px]">
                    Cobertura / Respaldo:
                  </label>
                  <input
                    type="text"
                    value={formData.storeLocation}
                    onChange={(e) => setFormData({ ...formData, storeLocation: e.target.value })}
                    placeholder="Ej: Cobertura +190 Países • segurosfly.com"
                    className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-semibold px-3.5 py-2.5 rounded-xl outline-none"
                  />
                </div>

                <div>
                  <label className="text-emerald-300 font-bold block mb-1.5 text-[13px]">
                    WhatsApp de Cotización:
                  </label>
                  <input
                    type="text"
                    value={formData.whatsapp}
                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                    placeholder="Ej: +1 936 548 6775"
                    className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-[#123550] font-semibold px-3.5 py-2.5 rounded-xl outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-4 border-t border-[#2a547a]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 bg-[#0b2236] hover:bg-[#1a496d] text-white rounded-xl font-bold border border-[#35648c] cursor-pointer text-[13px]"
                >
                  Cancelar
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-[#1b4a70] hover:bg-[#235b87] text-white border border-[#35648c] rounded-xl font-bold inline-flex items-center gap-2 cursor-pointer text-[13px]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#F8B133]" />
                    <span>Guardar en Vitrina</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleSaveForm(e as unknown as React.FormEvent, true)}
                    className="px-4 py-2.5 bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] rounded-xl font-extrabold inline-flex items-center gap-2 shadow-md active:scale-95 cursor-pointer text-[13px]"
                  >
                    <Zap className="w-4 h-4" />
                    <span>Publicar al Aire</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
