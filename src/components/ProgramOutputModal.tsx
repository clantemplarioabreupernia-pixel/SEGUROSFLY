import React, { useRef, useState, useEffect } from 'react';
import {
  Disc,
  Download,
  X,
  Maximize2,
  Radio,
  Volume2,
  VolumeX,
  ExternalLink,
  Eye,
  EyeOff,
  Sparkles,
  Tv,
  Bell,
  BellOff,
  Smartphone,
} from 'lucide-react';
import { LayoutMode, LowerThirdConfig, SourceId } from '../types';
import { renderProgramCanvas, ActiveTravelSlotInfo } from '../utils/canvasRenderer';
import {
  getAcousticAudioEnabled,
  toggleAcousticAudio,
  subscribeAcousticAudioState,
} from '../utils/segurosFlyAudioPulse';

interface ProgramOutputModalProps {
  isOpen: boolean;
  onClose: () => void;
  pgmSourceId: SourceId;
  pvwSourceId: SourceId;
  layoutMode: LayoutMode;
  pipSourceId: SourceId;
  sourcesMap: Map<SourceId, HTMLVideoElement | null>;
  lowerThird: LowerThirdConfig;
  tickerText: string;
  tickerOffset: number;
  showBugLogo?: boolean;
  isStartupCover?: boolean;
  activeTravelSlot?: ActiveTravelSlotInfo | null;
  isAudioUnmuted?: boolean;
  onToggleAudioUnmute?: () => void;
  onOpenViewerModal?: () => void;
}

export const ProgramOutputModal: React.FC<ProgramOutputModalProps> = ({
  isOpen,
  onClose,
  pgmSourceId,
  pvwSourceId,
  layoutMode,
  pipSourceId,
  sourcesMap,
  lowerThird,
  tickerText,
  tickerOffset,
  showBugLogo = true,
  isStartupCover = false,
  activeTravelSlot = null,
  isAudioUnmuted = false,
  onToggleAudioUnmute,
  onOpenViewerModal,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [localBugLogo, setLocalBugLogo] = useState(showBugLogo);
  const [isAcousticOn, setIsAcousticOn] = useState(getAcousticAudioEnabled());
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    return subscribeAcousticAudioState((enabled) => setIsAcousticOn(enabled));
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let animationFrameId: number;

    const renderLoop = () => {
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          renderProgramCanvas({
            canvas: canvasRef.current,
            ctx,
            pgmSourceId,
            pvwSourceId,
            layoutMode,
            pipSourceId,
            sourcesMap,
            lowerThird,
            tickerText,
            tickerOffset,
            showBugLogo: localBugLogo,
            stationName: 'SEGUROSFLY TV',
            isStartupCover,
            activeTravelSlot,
          });
        }
      }
      animationFrameId = requestAnimationFrame(renderLoop);
    };

    renderLoop();
    return () => cancelAnimationFrame(animationFrameId);
  }, [
    isOpen,
    pgmSourceId,
    pvwSourceId,
    layoutMode,
    pipSourceId,
    sourcesMap,
    lowerThird,
    tickerText,
    tickerOffset,
    localBugLogo,
    isStartupCover,
    activeTravelSlot,
  ]);

  if (!isOpen) return null;

  const startRecording = () => {
    setRecordError(null);
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const stream = canvas.captureStream(60);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });

      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `PROGRAMA_SEGUROSFLY_TV_${new Date().toISOString().substring(0, 10)}.webm`;
        a.click();
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (e) {
      console.error(e);
      setRecordError('No se pudo iniciar la grabación en este navegador.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const toggleFullscreen = () => {
    const el = document.getElementById('program-modal-container');
    if (!document.fullscreenElement) {
      el?.requestFullscreen().catch((err) => console.log(err));
    } else {
      document.exitFullscreen().catch((err) => console.log(err));
    }
  };

  const openCleanPopoutWindow = () => {
    const u = new URL(window.location.href);
    u.searchParams.set('mode', 'broadcast');
    window.open(
      u.toString(),
      'SEGUROSFLYBroadcastPGM',
      'width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no,resizable=yes'
    );
  };

  const openLiveOverlay = () => {
    const u = new URL(window.location.href);
    u.searchParams.set('mode', 'overlay');
    window.open(
      u.toString(),
      'SegurosFlyLiveOverlay',
      'width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no,resizable=yes'
    );
  };

  return (
    <div
      id="program-modal-container"
      className="fixed inset-0 bg-[#071624]/95 z-50 flex flex-col p-3 sm:p-4 select-none"
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between bg-[#123550] p-3 sm:p-4 rounded-2xl border-2 border-[#F8B133] mb-3 shadow-xl gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#F8B133] text-[#123550] shrink-0">
            <Tv className="w-5 h-5" />
          </div>
          <div>
            <div className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
              <h2 className="text-white font-extrabold text-base sm:text-lg uppercase tracking-wide">
                SegurosFly TV · Salida Master al Aire (1080p)
              </h2>
            </div>
            <p className="text-[13px] text-slate-200 font-semibold">
              Asistencia al Viajero +190 Países · Emisión Corporativa en Alta Definición
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openLiveOverlay}
            className="bg-[#0b2236] hover:bg-[#1a496d] text-white font-bold text-[13px] px-3.5 py-2 rounded-xl border border-[#35648c] inline-flex items-center gap-2 transition-all cursor-pointer"
            title="Abrir overlay gráfico en vivo en pantalla independiente"
          >
            <ExternalLink className="w-4 h-4 text-[#F8B133]" />
            <span>Overlay en Vivo</span>
          </button>

          <button
            type="button"
            onClick={openCleanPopoutWindow}
            className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold text-[13px] px-3.5 py-2 rounded-xl inline-flex items-center gap-2 shadow transition-all cursor-pointer"
            title="Abrir señal limpia 16:9 sin bordes en ventana independiente"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Señal Limpia 16:9</span>
          </button>

          {onOpenViewerModal && (
            <button
              type="button"
              onClick={onOpenViewerModal}
              className="bg-[#0b2236] hover:bg-[#1a496d] text-white font-bold text-[13px] px-3.5 py-2 rounded-xl border border-[#F8B133] inline-flex items-center gap-2 transition-all cursor-pointer"
              title="Abrir QR para ver la transmisión desde un teléfono"
            >
              <Smartphone className="w-4 h-4 text-[#F8B133]" />
              <span>Ver en Teléfono (QR)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => toggleAcousticAudio()}
            className={`px-3 py-2 rounded-xl border text-[13px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              isAcousticOn
                ? 'bg-[#1b4a70] text-white border-[#F8B133]'
                : 'bg-[#0b2236] text-slate-200 border-[#35648c]'
            }`}
          >
            {isAcousticOn ? <Bell className="w-4 h-4 text-[#F8B133]" /> : <BellOff className="w-4 h-4" />}
            <span>{isAcousticOn ? 'Jingle ON' : 'Jingle OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => setLocalBugLogo(!localBugLogo)}
            className={`px-3 py-2 rounded-xl border text-[13px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              localBugLogo
                ? 'bg-[#1b4a70] text-white border-[#F8B133]'
                : 'bg-[#0b2236] text-slate-200 border-[#35648c]'
            }`}
          >
            {localBugLogo ? <Eye className="w-4 h-4 text-[#F8B133]" /> : <EyeOff className="w-4 h-4" />}
            <span>{localBugLogo ? 'Mosca ON' : 'Mosca OFF'}</span>
          </button>

          {onToggleAudioUnmute && (
            <button
              type="button"
              onClick={onToggleAudioUnmute}
              className={`px-3.5 py-2 rounded-xl border text-[13px] font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                isAudioUnmuted
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-[#F8B133] text-[#123550] border-[#F8B133]'
              }`}
            >
              {isAudioUnmuted ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{isAudioUnmuted ? 'Audio ON' : 'Activar Audio'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="bg-[#0b2236] hover:bg-[#1a496d] text-white font-bold text-[13px] px-3.5 py-2 rounded-xl border border-[#35648c] inline-flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Maximize2 className="w-4 h-4 text-[#F8B133]" />
            <span className="hidden sm:inline">Pantalla Completa</span>
          </button>

          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              className="bg-red-600 hover:bg-red-500 text-white font-extrabold text-[13px] px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Disc className="w-4 h-4" />
              <span>Grabar Master</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="bg-[#F8B133] hover:bg-[#ffc352] text-[#123550] font-extrabold text-[13px] px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 shadow animate-pulse cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Detener y Descargar</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="text-white hover:bg-[#0b2236] p-2 rounded-xl border border-[#35648c] transition-all cursor-pointer"
            aria-label="Cerrar salida de programa"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {recordError && (
        <div className="mb-2 px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-bold">
          {recordError}
        </div>
      )}

      {/* Main 16:9 Canvas Area */}
      <div className="flex-1 bg-black rounded-2xl border-2 border-[#254e73] overflow-hidden flex items-center justify-center relative shadow-2xl">
        <canvas
          ref={canvasRef}
          width={1920}
          height={1080}
          className="w-full h-full object-contain max-h-full aspect-video"
        />

        <div className="absolute top-3 left-3 bg-[#123550]/95 border border-[#F8B133] text-white text-[13px] font-extrabold px-3 py-1.5 rounded-xl shadow inline-flex items-center gap-2 pointer-events-none">
          <Radio className="w-4 h-4 text-red-400 animate-pulse" />
          <span>AL AIRE · PGM 1080p MASTER</span>
        </div>

        <div className="absolute bottom-3 right-3 bg-[#123550]/95 border border-[#35648c] text-white text-[13px] font-semibold px-3.5 py-2 rounded-xl shadow hidden sm:inline-flex items-center gap-2 pointer-events-none">
          <Sparkles className="w-4 h-4 text-[#F8B133]" />
          <span>
            Usa <strong>Señal Limpia 16:9</strong> para emisión en pantalla completa o retransmisión externa 1080p sin bordes.
          </span>
        </div>
      </div>
    </div>
  );
};
