import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  QrCode,
  Wifi,
  Copy,
  Check,
  Video,
  Globe,
  X,
  Zap,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
  Radio,
  Sliders,
} from 'lucide-react';
import QRCode from 'qrcode';

interface MobileCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnectCustomStream: (url: string) => void;
  isPhoneConnected?: boolean;
  reporterName?: string;
  roomId?: string;
  onChangeRoomId?: (newRoomId: string) => void;
  authToken?: string | null;
}

export const MobileCameraModal: React.FC<MobileCameraModalProps> = ({
  isOpen,
  onClose,
  onConnectCustomStream,
  isPhoneConnected = false,
  reporterName = 'CAM 2 // REPORTERO MÓVIL',
  roomId = 'segurosfly-tv-live',
  onChangeRoomId,
  authToken,
}) => {
  const [copied, setCopied] = useState(false);
  const [mobileUrl, setMobileUrl] = useState('');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [isEditingRoom, setIsEditingRoom] = useState(false);
  const [inputRoom, setInputRoom] = useState(roomId);
  const [reporterToken, setReporterToken] = useState<string>('');

  useEffect(() => {
    if (!isOpen || !authToken) return;
    let cancelled = false;
    fetch(`/api/auth/reporter-token?roomId=${encodeURIComponent(roomId)}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.reporterToken) {
          setReporterToken(data.reporterToken);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, roomId, authToken]);

  const rtQuery = reporterToken ? `&rt=${encodeURIComponent(reporterToken)}` : '';
  const roomLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?mode=reporter&room=${encodeURIComponent(roomId)}${rtQuery}`
      : `/?mode=reporter&room=${encodeURIComponent(roomId)}${rtQuery}`;

  useEffect(() => {
    setInputRoom(roomId);
  }, [roomId]);

  useEffect(() => {
    if (isOpen) {
      QRCode.toDataURL(roomLink, {
        width: 240,
        margin: 1,
        color: {
          dark: '#123550',
          light: '#FFFFFF',
        },
      })
        .then((url) => setQrCodeDataUrl(url))
        .catch((err) => console.error('Error generando código QR:', err));
    }
  }, [isOpen, roomLink]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(roomLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConnectStream = (e: React.FormEvent) => {
    e.preventDefault();
    if (mobileUrl.trim()) {
      onConnectCustomStream(mobileUrl.trim());
      onClose();
    }
  };

  const handleOpenTestTab = () => {
    window.open(roomLink, '_blank', 'noopener,noreferrer');
  };

  const handleSaveRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputRoom.trim() && onChangeRoomId) {
      onChangeRoomId(inputRoom.trim().toLowerCase().replace(/\s+/g, '-'));
      setIsEditingRoom(false);
    }
  };

  const handleGenerateRandomPin = () => {
    const randomPin = `segurosfly-${Math.floor(1000 + Math.random() * 9000)}`;
    setInputRoom(randomPin);
    if (onChangeRoomId) {
      onChangeRoomId(randomPin);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none">
      <div className="bg-[#123550] border-2 border-[#F8B133] rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto">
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
            <Smartphone className="w-5 h-5 text-[#F8B133] shrink-0" />
            <div>
              <h2 className="text-white font-extrabold text-base sm:text-lg uppercase tracking-wide">
                Enlace Móvil WebRTC · CAM 2
              </h2>
              <span className="text-[13px] text-slate-200">{reporterName}</span>
            </div>
          </div>

          {isPhoneConnected ? (
            <span className="bg-emerald-600 text-white text-[13px] font-extrabold px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 shadow">
              <CheckCircle2 className="w-4 h-4" />
              <span>Móvil en Vivo</span>
            </span>
          ) : (
            <span className="bg-[#F8B133] text-[#123550] text-[13px] font-extrabold px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#123550] animate-ping" />
              <span>Listo para Escanear</span>
            </span>
          )}
        </div>

        {/* Room PIN Box */}
        <div className="bg-[#0b2236] border border-[#2a547a] rounded-xl p-3.5 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2.5">
            <Radio className="w-5 h-5 text-[#F8B133] shrink-0" />
            <div className="text-left">
              <span className="text-[13px] text-slate-200 uppercase block font-bold">
                Código de Sala / PIN de Transmisión:
              </span>
              <strong className="text-[#F8B133] text-sm font-extrabold tracking-wide uppercase">
                {roomId}
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditingRoom(!isEditingRoom)}
              className="bg-[#123550] hover:bg-[#1a496d] text-white text-[13px] px-3 py-1.5 rounded-xl border border-[#35648c] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5 text-[#F8B133]" />
              <span>Cambiar</span>
            </button>
            <button
              type="button"
              onClick={handleGenerateRandomPin}
              className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] text-[13px] px-3 py-1.5 rounded-xl font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              title="Generar nuevo PIN único"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Nuevo PIN</span>
            </button>
          </div>
        </div>

        {isEditingRoom && (
          <form
            onSubmit={handleSaveRoom}
            className="bg-[#0b2236] p-3.5 rounded-xl border border-[#F8B133] mb-4 flex gap-2"
          >
            <input
              type="text"
              value={inputRoom}
              onChange={(e) => setInputRoom(e.target.value)}
              placeholder="Ejemplo: segurosfly-vivo-1"
              className="flex-1 bg-white border border-slate-300 text-sm text-[#123550] font-bold px-3 py-2 rounded-xl outline-none"
            />
            <button
              type="submit"
              className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold text-[13px] px-4 py-2 rounded-xl uppercase cursor-pointer"
            >
              Guardar
            </button>
          </form>
        )}

        <p className="text-[13px] sm:text-sm text-slate-100 leading-relaxed mb-4">
          Transmite la cámara y micrófono de cualquier teléfono directamente al mezclador en{' '}
          <strong className="text-[#F8B133]">CAM 2</strong> con retorno de estudio y baja latencia.
        </p>

        {/* QR Code Box */}
        <div className="bg-[#0b2236] p-4 rounded-xl border border-[#2a547a] mb-4 flex flex-col sm:flex-row items-center gap-4">
          {qrCodeDataUrl ? (
            <div className="bg-white p-2.5 rounded-xl shadow-lg shrink-0 border-2 border-[#F8B133]">
              <img
                src={qrCodeDataUrl}
                alt="Código QR Enlace Corresponsal"
                className="w-36 h-36 sm:w-40 sm:h-40"
                referrerPolicy="no-referrer"
              />
            </div>
          ) : (
            <div className="w-36 h-36 bg-white rounded-xl flex items-center justify-center text-[#123550] shrink-0">
              <QrCode className="w-8 h-8 animate-pulse" />
            </div>
          )}

          <div className="flex flex-col gap-2.5 text-left">
            <span className="text-[#F8B133] font-extrabold text-sm uppercase inline-flex items-center gap-1.5">
              <Zap className="w-4 h-4 shrink-0" />
              <span>1. Escanea el código QR con tu celular</span>
            </span>
            <p className="text-slate-100 text-[13px] leading-relaxed">
              Abre la cámara de tu móvil y enfoca el código QR. Se abrirá la consola móvil y se conectará automáticamente a este estudio.
            </p>
            <button
              type="button"
              onClick={handleOpenTestTab}
              className="bg-[#123550] hover:bg-[#1a496d] text-white border border-[#35648c] px-3.5 py-2 rounded-xl text-[13px] font-bold inline-flex items-center gap-2 transition-colors w-max cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 text-[#F8B133]" />
              <span>Probar en Otra Pestaña</span>
            </button>
          </div>
        </div>

        {/* Share Link */}
        <div className="bg-[#0b2236] p-4 rounded-xl border border-[#2a547a] mb-4 text-left">
          <span className="text-[#F8B133] font-extrabold text-[13px] uppercase inline-flex items-center gap-2 mb-2.5">
            <Wifi className="w-4 h-4 shrink-0" />
            <span>2. Copiar Enlace Directo (WhatsApp / Corresponsal)</span>
          </span>
          <div className="flex gap-2 items-center">
            <input
              type="text"
              readOnly
              value={roomLink}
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

        {/* Custom External Stream */}
        <form
          onSubmit={handleConnectStream}
          className="bg-[#0b2236] p-4 rounded-xl border border-[#2a547a] text-left"
        >
          <span className="text-white font-extrabold text-[13px] uppercase inline-flex items-center gap-2 mb-2.5">
            <Globe className="w-4 h-4 text-[#F8B133] shrink-0" />
            <span>3. Enlace HLS / MP4 Personalizado para CAM 2</span>
          </span>
          <div className="space-y-2.5">
            <input
              type="url"
              placeholder="https://servidor.com/live/corresponsal.m3u8"
              value={mobileUrl}
              onChange={(e) => setMobileUrl(e.target.value)}
              className="w-full bg-white border border-slate-300 focus:border-[#F8B133] text-sm text-[#123550] font-semibold px-3.5 py-2.5 rounded-xl outline-none"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[13px] rounded-xl inline-flex items-center justify-center gap-2 shadow transition-all uppercase cursor-pointer"
            >
              <Video className="w-4 h-4" />
              <span>Asignar Enlace Externo a CAM 2</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
