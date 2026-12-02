import React, { useEffect, useState } from 'react';
import {
  Tv,
  QrCode,
  Copy,
  Check,
  ExternalLink,
  X,
  Radio,
  Smartphone,
  Users,
  Zap,
} from 'lucide-react';
import QRCode from 'qrcode';

interface PublicViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  viewerCount: number;
  isStartupCover: boolean;
  onGoLiveNow: () => void;
}

export const PublicViewerModal: React.FC<PublicViewerModalProps> = ({
  isOpen,
  onClose,
  roomId,
  viewerCount,
  isStartupCover,
  onGoLiveNow,
}) => {
  const [copied, setCopied] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');

  const viewerUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?mode=viewer&room=${encodeURIComponent(roomId)}`
      : `/?mode=viewer&room=${encodeURIComponent(roomId)}`;

  useEffect(() => {
    if (!isOpen) return;
    QRCode.toDataURL(viewerUrl, {
      width: 240,
      margin: 1,
      color: {
        dark: '#123550',
        light: '#FFFFFF',
      },
    })
      .then((url) => setQrCodeDataUrl(url))
      .catch((err) => console.error('Error generando QR de visor móvil:', err));
  }, [isOpen, viewerUrl]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(viewerUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none">
      <div className="bg-[#123550] border-2 border-[#F8B133] rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto text-left">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-white hover:bg-[#0b2236] p-2 rounded-xl border border-[#35648c] transition-colors cursor-pointer"
          aria-label="Cerrar ventana"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pr-12">
          <div className="inline-flex items-center gap-2.5">
            <Tv className="w-5 h-5 text-[#F8B133] shrink-0" />
            <div>
              <h2 className="text-white font-extrabold text-base sm:text-lg uppercase tracking-wide">
                Visor Público · Lo que ve el Mundo
              </h2>
              <span className="text-[13px] text-slate-200">
                Retransmisión WebRTC directa desde la Pantalla Master (PGM)
              </span>
            </div>
          </div>

          <span className="bg-[#0b2236] border border-[#F8B133] text-[#F8B133] text-[13px] font-extrabold px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            <span>{viewerCount} conectados</span>
          </span>
        </div>

        {/* Status / Go Live Prompt */}
        <div
          className={`p-3.5 rounded-xl border mb-4 flex flex-wrap items-center justify-between gap-3 ${
            isStartupCover
              ? 'bg-[#0b2236] border-[#F8B133]'
              : 'bg-emerald-900/40 border-emerald-400'
          }`}
        >
          <div className="inline-flex items-center gap-2 text-sm font-bold text-white">
            <Radio
              className={`w-4 h-4 shrink-0 ${
                isStartupCover ? 'text-[#F8B133]' : 'text-red-400 animate-ping'
              }`}
            />
            <span>
              {isStartupCover
                ? 'El Master muestra la Carátula Oficial de Inicio.'
                : 'Emisión Al Aire activa en el Master (PGM).'}
            </span>
          </div>

          {isStartupCover && (
            <button
              type="button"
              onClick={onGoLiveNow}
              className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold text-[13px] px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>Sacar Al Aire Ahora</span>
            </button>
          )}
        </div>

        {/* QR Box */}
        <div className="bg-[#0b2236] p-4 rounded-xl border border-[#2a547a] mb-4 flex flex-col sm:flex-row items-center gap-4">
          {qrCodeDataUrl ? (
            <div className="bg-white p-2.5 rounded-xl shadow-lg shrink-0 border-2 border-[#F8B133]">
              <img
                src={qrCodeDataUrl}
                alt="QR Visor Público SegurosFly TV"
                className="w-36 h-36 sm:w-40 sm:h-40"
              />
            </div>
          ) : (
            <div className="w-36 h-36 bg-white rounded-xl flex items-center justify-center text-[#123550] shrink-0">
              <QrCode className="w-8 h-8 animate-pulse" />
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <span className="text-[#F8B133] font-extrabold text-sm uppercase inline-flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>Abre este QR en tu teléfono</span>
            </span>
            <p className="text-slate-100 text-[13px] leading-relaxed">
              Escanea el código desde cualquier celular para ver exactamente la señal que sale al mundo: primero la Carátula de Inicio y al pulsar <strong className="text-[#F8B133]">AL AIRE</strong>, la transmisión completa con zócalos y videos.
            </p>
            <button
              type="button"
              onClick={() => window.open(viewerUrl, '_blank', 'noopener,noreferrer')}
              className="bg-[#123550] hover:bg-[#1a496d] text-white border border-[#35648c] px-3.5 py-2 rounded-xl text-[13px] font-bold inline-flex items-center gap-2 transition-colors w-max cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 text-[#F8B133]" />
              <span>Abrir Visor en Otra Pestaña</span>
            </button>
          </div>
        </div>

        {/* Share Link */}
        <div className="bg-[#0b2236] p-4 rounded-xl border border-[#2a547a]">
          <span className="text-[#F8B133] font-extrabold text-[13px] uppercase block mb-2">
            Enlace Público de Emisión Web (Para enviar al cliente):
          </span>
          <div className="flex gap-2 items-center">
            <input
              type="text"
              readOnly
              value={viewerUrl}
              className="flex-1 bg-white border border-slate-300 text-[13px] text-[#123550] font-bold px-3 py-2.5 rounded-xl outline-none select-all"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold text-[13px] px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 shadow transition-all shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
