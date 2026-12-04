import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean; className?: string }> = ({
  compact = false,
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#123550] hover:bg-[#1a496d] text-[#F8B133] border border-[#F8B133] font-extrabold text-[13px] whitespace-nowrap shrink-0 transition shadow-sm cursor-pointer ${className}`}
        title="Instalar SEGUROSFLY TV en PC, Laptop, Tablet o Celular"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{compact ? 'Instalar' : 'Instalar App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#123550] hover:bg-[#1a496d] text-[#F8B133] border border-[#F8B133] font-extrabold text-[13px] whitespace-nowrap shrink-0 transition cursor-pointer"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>Instalar en iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center cauchy-glass-modal p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#123550] border-2 border-[#F8B133] p-5 text-white shadow-2xl relative">
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="absolute top-3 right-3 p-1.5 rounded-lg bg-[#0b2236] text-white cursor-pointer"
                aria-label="Cerrar guía"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-base font-extrabold text-[#F8B133] uppercase">
                Instalar en iPhone / iPad
              </h3>
              <p className="mt-2.5 text-sm text-slate-100 leading-relaxed">
                1. Pulsa el botón <strong>Compartir</strong> en Safari.<br />
                2. Desliza hacia abajo y selecciona <strong>Agregar a inicio</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-xl bg-[#F8B133] hover:bg-[#ffc352] py-2.5 text-sm font-extrabold text-[#123550] cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
